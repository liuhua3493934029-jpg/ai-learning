/* Original procedural foley and score. All sources are produced inside Web Audio. */
const spaceRoomAudio = (() => {
  const floor=.0001;
  const roomMix={
    closed:{air:.012,filter:340,music:floor},
    dust:{air:.022,filter:510,music:floor},
    room:{air:.020,filter:2350,music:floor},
    turning:{air:.029,filter:790,music:floor},
    sky:{air:.011,filter:2800,music:.13}
  };

  function create(_asset,{context:prepared}={}) {
    const Audio=window.AudioContext||window.webkitAudioContext;
    let context, output, effects, noise, roomTone, roomFilter, celestialTone, suspension, resumePending;
    let feet, wheelBus, wheelTone, wheelLevel=0;
    let mix='closed', muted=false, hidden=false, disposed=false, fading=false, stepCount=0;
    const transients=new Set();

    function release(source,at) {
      transients.add(source);
      source.onended=()=>transients.delete(source);
      source.stop(at);
    }

    function filteredNoise(at,length,level,from,to=from,{type='bandpass',q=.75,attack=.007,bus=effects}={}) {
      const source=context.createBufferSource();
      const filter=context.createBiquadFilter();
      const envelope=context.createGain();
      filter.type=type;
      filter.Q.value=q;
      filter.frequency.setValueAtTime(from,at);
      if(to!==from) filter.frequency.exponentialRampToValueAtTime(to,at+length);
      envelope.gain.setValueAtTime(floor,at);
      envelope.gain.exponentialRampToValueAtTime(level,at+Math.min(length*.4,attack));
      envelope.gain.exponentialRampToValueAtTime(floor,at+length);
      source.buffer=noise;
      source.connect(filter).connect(envelope).connect(bus);
      source.start(at,Math.random()*Math.min(.85,noise.duration-length));
      release(source,at+length+.012);
    }

    function resonance(at,frequency,duration,level,{end=frequency,wave='sine',attack=.005,bus=effects}={}) {
      const source=context.createOscillator();
      const envelope=context.createGain();
      source.type=wave;
      source.frequency.setValueAtTime(frequency,at);
      if(end!==frequency) source.frequency.exponentialRampToValueAtTime(end,at+duration);
      envelope.gain.setValueAtTime(floor,at);
      envelope.gain.exponentialRampToValueAtTime(level,at+Math.min(duration*.4,attack));
      envelope.gain.exponentialRampToValueAtTime(floor,at+duration);
      source.connect(envelope).connect(bus);
      source.start(at);
      release(source,at+duration+.012);
    }

    function footprint(at,data) {
      const hard=data?.surface==='wall'||data?.surface==='rotated';
      const weight=Math.min(1.25,Math.max(.55,data?.weight||1));
      const alternate=stepCount++%2===0?.91:1.06;
      filteredNoise(at,hard?.19:.15,.12*weight,hard?640:410,hard?230:130,{q:1.24});
      filteredNoise(at+.013,.065,.068*weight,hard?2460:1420,hard?1280:670);
      resonance(at,hard?139:102,.16,.11*weight,{end:(hard?85:63)*alternate});
      if (hard) resonance(at+.014,283*alternate,.13,.028*weight);
    }

    function stoneBody(at,heavy) {
      filteredNoise(at,heavy?1.12:.62,heavy?.29:.20,heavy?950:390,105,{type:'lowpass',q:1.05,attack:.005});
      resonance(at,heavy?88:62,heavy?.73:.48,heavy?.28:.22,{end:heavy?37:31});
      filteredNoise(at,.29,heavy?.34:.12,heavy?1850:710,160,{q:.8,attack:.004});
      filteredNoise(at+.057,heavy?.31:.13,heavy?.10:.075,1120,330);
    }

    function dustRoom(next) {
      mix=next;
      if(!context) return;
      const {air,filter,music}=roomMix[next];
      const now=context.currentTime;
      roomTone.gain.setTargetAtTime(air,now,next==='dust'?.07:.42);
      roomFilter.frequency.setTargetAtTime(filter,now,.33);
      celestialTone.gain.setTargetAtTime(music,now,mix==='sky'?1.05:.36);
    }

    function setWheelMotion(value) {
      if(!wheelBus) return;
      const level=muted||hidden?0:value;
      if(level===wheelLevel || (level>0&&Math.abs(level-wheelLevel)<.02)) return;
      wheelLevel=level;
      const now=context.currentTime;
      wheelBus.gain.setTargetAtTime(level*.27,now,level>.03?.055:.070);
      wheelTone.frequency.setTargetAtTime(42+level*21,now,.08);
    }

    function cue(name,data) {
      // Track the ambience even when the browser has gated audio before a first gesture.
      switch(name) {
        case 'stone-rumble': dustRoom('closed');break;
        case 'stone-strike':
        case 'stone-ground': dustRoom('dust');break;
        case 'dust-brighten':
        case 'ready':
        case 'settle': dustRoom('room');break;
        case 'wheel-start': dustRoom('turning');break;
        case 'wheel-latch': dustRoom('room');break;
        case 'stars':
        case 'read': dustRoom('sky');break;
      }
      if (!context||muted||hidden||(context.state!=='running'&&!resumePending)) return;
      const at=context.currentTime;
      switch(name) {
        case 'stone-rumble':
          filteredNoise(at,.27,.082,580,270,{q:1.12,attack:.012});
          filteredNoise(at,1.57,.19,340,590,{type:'lowpass',q:1.45,attack:.083});
          resonance(at,59,1.34,.14,{end:40,attack:.16});
          filteredNoise(at+.34,.86,.086,1080,410,{q:2.3,attack:.31});
          break;
        case 'stone-chip': {
          const pitch=1+Math.random()*.33;
          filteredNoise(at,.17,.15,pitch*2300,440,{q:1.12,attack:.003});
          resonance(at,400*pitch,.13,.08,{end:331});
          filteredNoise(at+.045,.16,.09,1250*pitch,320);
          break;
        }
        case 'stone-strike':
          stoneBody(at,true);
          break;
        case 'stone-ground':
          stoneBody(at,false);
          filteredNoise(at+.04,.50,.086,620,210,{type:'lowpass',attack:.053});
          break;
        case 'dust-brighten':
          filteredNoise(at,.95,.045,500,2500,{q:.64,attack:.20});
          break;
        case 'rise-brace':
          filteredNoise(at,.18,.096,550,210,{q:.68,attack:.013});
          resonance(at,99,.18,.086,{end:66,attack:.008});
          filteredNoise(at+.08,.24,.060,1420,530,{q:.56,attack:.034});
          break;
        case 'rise-shift':
          filteredNoise(at,.28,.109,763,328,{q:.75,attack:.038});
          filteredNoise(at+.14,.13,.042,1735,690,{q:.77,attack:.016});
          resonance(at+.11,125,.18,.052,{end:79});
          break;
        case 'step':
          footprint(at,data);
          break;
        case 'pickup':
          filteredNoise(at,.07,.108,1950,820,{attack:.003});
          resonance(at,1320,.20,.085);
          resonance(at+.025,2458,.19,.046);
          resonance(at+.054,1890,.16,.032);
          break;
        case 'place':
          filteredNoise(at,.12,.15,940,300);
          resonance(at,554,.20,.082);
          resonance(at,1628,.18,.044);
          break;
        case 'lock':
          filteredNoise(at,.12,.17,1810,530,{attack:.004});
          resonance(at,449,.13,.12,{end:288,wave:'triangle'});
          filteredNoise(at+.085,.12,.16,970,300,{attack:.004});
          resonance(at+.085,219,.19,.11,{end:94});
          break;
        case 'wheel-grip':
          filteredNoise(at,.14,.11,770,290,{q:1.2,attack:.009});
          resonance(at,167,.14,.074,{end:113,wave:'triangle'});
          break;
        case 'wheel-start':
          filteredNoise(at,.29,.16,820,235,{q:1.23,attack:.006});
          resonance(at,124,.26,.16,{end:57,wave:'triangle'});
          break;
        case 'wheel-tooth': {
          const pitch=(data?.tooth||0)%2===0?1:.89;
          filteredNoise(at,.093,.14,1800*pitch,360,{attack:.003,q:1.27});
          resonance(at,181*pitch,.14,.12,{end:88,wave:'triangle'});
          break;
        }
        case 'wheel-latch':
          filteredNoise(at,.22,.26,1650,330,{attack:.003,q:1.18});
          resonance(at,172,.28,.22,{end:63,wave:'triangle'});
          resonance(at+.03,64,.33,.12,{end:36});
          break;
        case 'roll-drag':
          filteredNoise(at,.46,.16,530,1190,{q:1.41,attack:.075});
          resonance(at,163,.37,.069,{end:109,wave:'triangle',attack:.09});
          break;
        case 'roll-drop':
          filteredNoise(at,.31,.26,1170,240,{q:.92,attack:.004});
          resonance(at,169,.42,.16,{end:93,wave:'triangle'});
          resonance(at+.037,410,.24,.060,{end:349,attack:.004});
          break;
        case 'roll-rattle':
          filteredNoise(at,.17,.083,1910,470,{q:1.4,attack:.004});
          resonance(at,873,.25,.065,{end:826});
          resonance(at+.041,1269,.16,.034,{end:1172});
          break;
        case 'settle':
          footprint(at,{surface:'wall',weight:data?.weight||1.12});
          filteredNoise(at+.011,.32,.11,432,153,{q:.89,attack:.012});
          resonance(at,74,.31,.13,{end:41});
          break;
        case 'door':
          filteredNoise(at,.70,.085,460,127,{attack:.048,q:1.65});
          resonance(at+.016,133,.67,.062,{wave:'triangle',end:92,attack:.037});
          filteredNoise(at,.15,.074,1670,570,{attack:.004});
          break;
        case 'stars':
          filteredNoise(at,1.10,.061,650,1900,{q:.59,attack:.14});
          resonance(at,220,1.83,.033,{attack:.32});
          break;
        case 'threshold':
          filteredNoise(at,1.06,.041,1370,3410,{q:.61,attack:.12});
          resonance(at+.08,329.63,1.45,.025,{attack:.36});
          break;
        default:
          return;
      }
      return at;
    }

    function ambientPad() {
      const notes=[55,82.407,130.813,164.814,246.942];
      for (const [i,note] of notes.entries()) {
        const tone=context.createOscillator();
        const breath=context.createOscillator();
        const swell=context.createGain();
        const voice=context.createGain();
        const position=context.createStereoPanner?.();
        tone.frequency.value=note;
        tone.detune.value=[-2,3,-4,4,1][i];
        breath.frequency.value=.091+i*.017;
        voice.gain.value=[.15,.108,.073,.052,.027][i];
        swell.gain.value=voice.gain.value*.31;
        breath.connect(swell).connect(voice.gain);
        tone.connect(voice);
        if (position) {
          position.pan.value=[0,-.54,.52,.72,-.77][i];
          voice.connect(position).connect(celestialTone);
        } else {
          voice.connect(celestialTone);
        }
        tone.start();
        breath.start();
      }
    }

    function setup() {
      context=prepared&&prepared.state!=='closed'?prepared:new Audio({latencyHint:'interactive'});
      prepared=null;
      output=context.createGain();
      output.gain.value=muted||hidden?0:.78;
      const headroom=context.createDynamicsCompressor();
      headroom.threshold.value=-10;
      headroom.knee.value=19;
      headroom.ratio.value=3;
      headroom.attack.value=.004;
      headroom.release.value=.17;
      output.connect(headroom).connect(context.destination);
      effects=context.createGain();
      effects.connect(output);
      feet=[-.13,.13].map(pan=>{
        const position=context.createStereoPanner?.();
        if(!position) return effects;
        position.pan.value=pan;
        position.connect(effects);
        return position;
      });
      const roomReflection=context.createBiquadFilter();
      roomReflection.type='lowpass';
      roomReflection.frequency.value=1280;
      effects.connect(roomReflection);
      for (const [delay,level] of [[.034,.102],[.069,.062]]) {
        const bounce=context.createDelay(.09);
        const reflection=context.createGain();
        bounce.delayTime.value=delay;
        reflection.gain.value=level;
        roomReflection.connect(bounce).connect(reflection).connect(output);
      }
      noise=context.createBuffer(1,Math.ceil(context.sampleRate*2.95),context.sampleRate);
      const grain=noise.getChannelData(0);
      for(let i=0;i<grain.length;i++) grain[i]=Math.random()*2-1;

      const flow=context.createBuffer(1,Math.ceil(context.sampleRate*6),context.sampleRate);
      const bed=flow.getChannelData(0);
      let memory=0;
      for (let i=0;i<bed.length;i++) {
        memory=memory*.983+(Math.random()*2-1)*.017;
        bed[i]=(memory*2+(Math.random()*2-1)*.13)*(.80+Math.sin(i/bed.length*Math.PI*2)*.16);
      }
      const room=context.createBufferSource();
      room.buffer=flow;
      room.loop=true;
      roomTone=context.createGain();
      roomFilter=context.createBiquadFilter();
      roomFilter.type='lowpass';
      roomFilter.Q.value=.54;
      roomTone.gain.value=roomMix[mix].air;
      roomFilter.frequency.value=roomMix[mix].filter;
      room.connect(roomFilter).connect(roomTone).connect(output);
      room.start();

      wheelBus=context.createGain();
      wheelBus.gain.value=0;
      wheelBus.connect(effects);
      wheelTone=context.createOscillator();
      wheelTone.type='triangle';
      wheelTone.frequency.value=42;
      const rumble=context.createGain();
      rumble.gain.value=.55;
      wheelTone.connect(rumble).connect(wheelBus);
      wheelTone.start();
      const rollers=context.createBufferSource();
      rollers.buffer=noise;
      rollers.loop=true;
      const body=context.createBiquadFilter();
      body.type='lowpass';
      body.frequency.value=235;
      body.Q.value=1.1;
      rollers.connect(body).connect(wheelBus);
      rollers.start();

      celestialTone=context.createGain();
      celestialTone.gain.value=roomMix[mix].music;
      celestialTone.connect(output);
      ambientPad();
    }

    function unlock() {
      if ((!Audio&&!prepared)||disposed||muted||hidden) return Promise.resolve(false);
      if (!context) {
        try {setup();}
        catch {
          context?.close().catch(()=>{});
          context=null;
          return Promise.resolve(false);
        }
      }
      if(context.state==='running') return Promise.resolve(true);
      if(!resumePending) {
        const current=context;
        resumePending=current.resume().then(()=>current.state==='running',()=>false).finally(()=>{
          if(context===current) resumePending=null;
        });
      }
      return resumePending;
    }

    function alterOutput(resume) {
      clearTimeout(suspension);
      if (!context) return;
      const current=context;
      const gain=output.gain;
      const time=current.currentTime;
      gain.cancelScheduledValues(time);
      gain.setTargetAtTime(muted||hidden||fading?0:.78,time,.042);
      if (!muted&&!hidden) {
        if(resume) unlock();
        return;
      }
      setWheelMotion(0);
      // Drop queued echoes and long effects before suspension so they cannot
      // emerge out of time when the player returns or unmutes.
      for (const source of transients) source.stop(current.currentTime+.13);
      suspension=setTimeout(()=>{
        if(context===current&&(muted||hidden)&&current.state==='running') {
          current.suspend().then(()=>{
            if (context===current&&!muted&&!hidden) unlock();
          }).catch(()=>{});
        }
      },300);
    }

    return {
      unlock,cue,setWheelMotion,
      fadeOut(duration){
        fading=true;
        if(!context || muted || hidden) return;
        const now=context.currentTime;
        const gain=output.gain;
        if(gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
        else gain.setValueAtTime(gain.value,now);
        gain.linearRampToValueAtTime(0,now+duration/1000);
      },
      restore(){if(fading) {fading=false;alterOutput(false);}},
      setMuted(value){if(muted!==value) {muted=value;alterOutput(false);}},
      pause(value){if(hidden!==value) {hidden=value;alterOutput(true);}},
      close(){
        disposed=true;
        clearTimeout(suspension);
        (context||prepared)?.close().catch(()=>{});
        transients.clear();
        context=prepared=null;
      }
    };
  }
  return {create};
})();
