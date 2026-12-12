/* Original, small Web Audio score and effects. Source samples are documented beside the art. */
const spaceDragonAudio = (() => {
  const samples = {step:.31,swipe:.45,hit:.51,gate:.72,page:.45};
  const themes = {
    meadow:{beat:.31,root:57,scale:[0,4,7,9,12,16],line:[0,2,4,3,2,1,3,-1,0,1,2,4,3,2,1,-1]},
    cave:{beat:.39,root:48,scale:[0,3,7,10,12,15],line:[0,-1,1,0,2,-1,3,2,0,-1,1,0,4,-1,3,2]},
    rescue:{beat:.34,root:60,scale:[0,4,7,9,12,16],line:[0,1,2,4,3,2,1,-1,0,2,3,5,4,3,2,-1]}
  };

  function create(asset) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    const clips = new Map();
    let output, context, noise, interval, next, cursor=0, theme='meadow', silent=false, parked=false;

    function tone(midi, delay, length, level, waveform='sine', bend=0) {
      const at=context.currentTime+delay;
      const oscillator=context.createOscillator(), envelope=context.createGain();
      oscillator.type=waveform;
      oscillator.frequency.setValueAtTime(440*2**((midi-69)/12),at);
      if (bend) oscillator.frequency.exponentialRampToValueAtTime(440*2**((midi+bend-69)/12),at+length);
      envelope.gain.setValueAtTime(.0001,at);
      envelope.gain.exponentialRampToValueAtTime(level,at+.028);
      envelope.gain.exponentialRampToValueAtTime(.0001,at+length);
      oscillator.connect(envelope).connect(output);
      oscillator.start(at);
      oscillator.stop(at+length+.02);
    }

    function air(length, volume, from, to, delay=0) {
      const now=context.currentTime+delay;
      const source=context.createBufferSource(), filter=context.createBiquadFilter(), shape=context.createGain();
      source.buffer=noise;
      filter.type='bandpass';
      filter.Q.value=.58;
      filter.frequency.setValueAtTime(from,now);
      filter.frequency.exponentialRampToValueAtTime(to,now+length);
      shape.gain.setValueAtTime(.0001,now);
      shape.gain.exponentialRampToValueAtTime(volume,now+.032);
      shape.gain.exponentialRampToValueAtTime(.0001,now+length);
      source.connect(filter).connect(shape).connect(output);
      source.start(now,Math.random()*.25);
      source.stop(now+length);
    }

    function updateMusic() {
      if (context.state!=='running' || parked || silent) return;
      const now=context.currentTime;
      const tune=themes[theme];
      if (next<now) next=now+.035;
      while (next<now+.14) {
        const index=cursor%tune.line.length;
        const note=tune.line[index];
        const delay=next-now;
        if (note>=0) {
          tone(tune.root+tune.scale[note]+12,delay,.55,.043,'triangle');
          if (index%2===0) tone(tune.root+tune.scale[note]+19,delay,.34,.018);
        }
        if (index%4===0) tone(tune.root-12+tune.scale[index>=8?1:0],delay,1.17,.041);
        cursor++;
        next+=tune.beat;
      }
    }

    function unlock() {
      if (!Audio) return;
      if (!context) {
        context=new Audio();
        output=context.createGain();
        output.gain.value=silent||parked?0:.78;
        output.connect(context.destination);
        noise=context.createBuffer(1,Math.ceil(context.sampleRate*1.5),context.sampleRate);
        const buffer=noise.getChannelData(0);
        for (let i=0;i<buffer.length;i++) buffer[i]=Math.random()*2-1;
        next=context.currentTime+.04;
        interval=setInterval(updateMusic,85);
        const current=context;
        for (const key of Object.keys(samples)) {
          fetch(asset('dragon-assets/'+key+'.mp3')).then(resp=>{
            if(!resp.ok) throw Error('audio response');
            return resp.arrayBuffer();
          }).then(bytes=>current.decodeAudioData(bytes)).then(clip=>{
            if (context===current) clips.set(key,clip);
          }).catch(()=>{});
        }
      }
      context.resume().catch(()=>{});
    }

    function cue(name,data) {
      if (!context || context.state!=='running' || silent || parked) return;
      const clip=clips.get(name);
      if (clip) {
        const player=context.createBufferSource(), volume=context.createGain();
        player.buffer=clip;
        volume.gain.value=samples[name];
        player.connect(volume).connect(output);
        player.start();
      }
      if (name==='jump') tone(61,0,.16,.081,'triangle',8);
      if (name==='land') air(.16,.17,290,100);
      if (name==='flap') air(.31,.25,650,142);
      if (name==='wind') air(.87,.14,360,760);
      if (name==='pencil') {
        air(.12,.064,2350,1350);
        air(.095,.039,1950,3100,.15);
        air(.14,.050,2800,1250,.27);
      }
      if (name==='brush') {
        air(.115,.095,2100,1200);
        air(.072,.035,3050,1950,.036);
      }
      if (name==='front-tell') {
        tone(40,0,.56,.09,'triangle',-7);
        air(.47,.13,480,220);
      }
      if (name==='sky-tell') {
        tone(43,0,.53,.076,'triangle',9);
        air(.52,.17,260,840);
      }
      if (name==='front-fire') {
        air(1.05,.42,440,210);
        air(.74,.21,1040,390,.13);
      }
      if (name==='sky-fire') {
        air(.62,.42,410,1760);
        tone(49,0,.43,.07,'triangle',15);
      }
      if (name==='roar' || name==='dragon-down') {
        tone(42,0,.74,.105,'sawtooth',-16);
        tone(37,.025,.66,.13,'triangle',-10);
        air(.76,.34,560,129);
      }
      if (name==='impact' || name==='lunge') {
        air(.31,.53,790,85);
        tone(40,0,.28,.21,'triangle',-17);
      }
      if (name==='warning') {
        air(.65,.23,560,320);
        tone(56,0,.19,.05);
      }
      if (name==='guard') {
        tone(76,0,.23,.12,'triangle',1);
        air(.11,.18,1800,320);
      }
      if (name==='hurt') {
        if (data?.source==='front-fire') {
          air(.31,.37,1350,510);
          air(.14,.21,2450,1160,.07);
          tone(46,0,.24,.12,'triangle',-9);
        } else if (data?.source==='fireball') {
          air(.13,.38,860,290);
          air(.24,.28,470,108,.024);
          tone(39,0,.25,.17,'triangle',-12);
        } else {
          air(.12,.32,2260,840);
          tone(57,0,.16,.12,'triangle',-9);
        }
      }
      if (name==='moss-down' || name==='window') tone(71,0,.31,.068,'triangle',-7);
      if (name==='defeat') [59,53,48].forEach((note,i)=>tone(note,i*.10,.64,.084));
      if (name==='rescue' || name==='slate') [60,64,67,72,76].forEach((note,i)=>tone(note,i*.092,.76,.074,'triangle'));
    }

    function volume() {
      if (context) output.gain.setTargetAtTime(silent||parked?0:.78,context.currentTime,.065);
    }
    return {unlock,cue,
      setMuted(muted){silent=muted;volume();},
      pause(hidden){parked=hidden;volume();},
      score(name){if (theme!==name) {theme=name;cursor=0;}},
      close(){
        clearInterval(interval);
        context?.close().catch(()=>{});
        context=null;
        clips.clear();
      }
    };
  }
  return {create};
})();
