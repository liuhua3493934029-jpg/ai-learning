// Procedural sound plus optional on-device Mandarin speech. No network voices or samples.
export function worldAudio(){
 const C=window.AudioContext||window.webkitAudioContext;
 let ctx,master,dry,rain,fountain,noise,lastFlow=false,lastRewind=false,nextStone=0,dist=0,muted=false;
 let suspended=false; const targets=new WeakMap();
 function target(node,value,seconds){
  if(!node||Math.abs((targets.get(node)??-1)-value)<.003)return;
  targets.set(node,value);
  const t=ctx.currentTime;
  if(node.gain.cancelAndHoldAtTime)node.gain.cancelAndHoldAtTime(t);
  else node.gain.cancelScheduledValues(t);
  node.gain.setTargetAtTime(value,t,seconds);
 }
 function filtered(kind,hz,Q,source,out){
  const f=ctx.createBiquadFilter();f.type=kind;f.frequency.value=hz;f.Q.value=Q;
  source.connect(f);f.connect(out);return f;
 }
 function unlock(){
  if(!C||suspended)return;
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
  try{
   ctx=new C();master=ctx.createGain();master.gain.value=muted?0:.66;master.connect(ctx.destination);
   dry=ctx.createGain();dry.connect(master);
   rain=ctx.createGain();rain.gain.value=0;rain.connect(master);
   fountain=ctx.createGain();fountain.gain.value=0;fountain.connect(master);
   noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2.6),ctx.sampleRate);
   let seed=714;
   const a=noise.getChannelData(0),tail=a.length-128;
   for(let i=0;i<tail;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1;}
   for(let i=0;i<128;i++)a[tail+i]=a[tail-1]+(a[i]-a[tail-1])*i/128;
   const loop=ctx.createBufferSource();loop.buffer=noise;loop.loop=true;
   filtered('bandpass',5200,.36,loop,rain);filtered('bandpass',2450,.83,loop,fountain);
   loop.start();ctx.resume().catch(()=>{});
  }catch{ctx?.close().catch(()=>{});ctx=null;}
 }
 function bump(hz,duration,amount){
  if(!ctx||ctx.state!=='running'||muted)return;
  const osc=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime;
  osc.type='sine';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.63,t+duration);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amount,t+.016);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(g);g.connect(dry);osc.onended=()=>{osc.disconnect();g.disconnect();};
  osc.start(t);osc.stop(t+duration+.02);
 }
 function grit(hz,duration,amount){
  if(!ctx||ctx.state!=='running'||muted)return;
  const src=ctx.createBufferSource();src.buffer=noise;
  const g=ctx.createGain(), t=ctx.currentTime;
  const f=filtered('bandpass',hz,.77,src,g);g.connect(dry);
  g.gain.setValueAtTime(amount,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.onended=()=>{f.disconnect();g.disconnect();};
  src.start(t,.78,duration+.01);
 }
 let lastOffset=null,lastDoor=0,lastLine='',speaking=null;
 const speech=window.speechSynthesis;
 function stopSpeech(){
  if(speaking){speech?.cancel();speaking=null;}
 }
 function announce(line){
  if(!line||line===lastLine||!speech||!window.SpeechSynthesisUtterance)return;
  const voice=speech.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang));
  if(!voice)return;
  lastLine=line;
  const utterance=new SpeechSynthesisUtterance(line);
  utterance.voice=voice;utterance.lang=voice.lang;utterance.volume=.6;utterance.rate=1.12;
  utterance.onend=utterance.onerror=()=>{if(speaking===utterance)speaking=null;};
  speaking=utterance;speech.speak(utterance);
 }
 function arrivalCue(shot){
  if(!shot){stopSpeech();return;}
  if(!ctx||ctx.state!=='running'||muted||suspended)return;
  if(lastOffset!==null){
   if(Math.floor(lastOffset/5)!==Math.floor(shot.offset/5)){
    bump(74,.175,.062);grit(268,.23,.072);
   }
   if(lastOffset<-39&&shot.offset>=-39)bump(842,.67,.058);
   if(lastOffset<-32&&shot.offset>=-32)bump(631,.74,.046);
   if(lastOffset<-3&&shot.offset>=-3)grit(1340,1.08,.061);
   if(lastOffset<0&&shot.offset===0)bump(85,.49,.083);
   if(lastDoor===0&&shot.door>0)grit(760,1.08,.146);
   if(lastDoor<1&&shot.door===1){bump(148,.19,.069);grit(458,.13,.106);}
  }
  lastOffset=shot.offset;lastDoor=shot.door;
  announce(shot.caption);
 }
 function update(dt,player,{flowing=0,rewinding=false,fountainGain=0,bells=0,stepDistance,shot}={}){
  if(!ctx||ctx.state!=='running')return;
  const active=flowing>0;
  target(rain,bells?.047:shot?.offset<0 ? .021 : active?Math.min(.15,.038+flowing*.023):0,active?.34:.24);
  target(fountain,Math.min(.13,fountainGain*.13),.25);
  if(active!==lastFlow){bump(active?365:248,.27,.022);lastFlow=active;}
  if(rewinding!==lastRewind){bump(rewinding?162:220,.36,.044);lastRewind=rewinding;}
  if(rewinding&&ctx.currentTime>=nextStone){
   nextStone=ctx.currentTime+.32;bump(78,.21,.075);grit(487,.18,.057);
  }
  if(player.grounded&&player.speed>.30){
   dist+=player.speed*dt;
   const interval=stepDistance??(player.speed>3.3?.66:.50);
   if(dist>=interval){dist%=interval;bump(101,.095,.060);grit(812,.095,.060);}
  }else dist=0;
 }
 function setMuted(value){muted=value;if(muted)stopSpeech();if(master)target(master,value?0:.66,.11);}
 function setHidden(hidden){
  suspended=hidden;if(hidden)stopSpeech();
  if(ctx&&hidden){target(rain,0,.08);target(fountain,0,.08);ctx.suspend().catch(()=>{});lastFlow=lastRewind=false;}
  if(ctx&&!hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 // Inharmonic partials give the small bell a bright strike and a longer body.
 function chime(hz=392){
  if(!ctx||ctx.state!=='running'||muted)return;
  const at=ctx.currentTime;
  for(const [ratio,volume,life] of [[1,.087,2.4],[2.01,.043,1.6],[2.68,.021,1.2],[4.08,.011,.7]]){
   const tone=ctx.createOscillator(),env=ctx.createGain();
   tone.frequency.value=hz*ratio;
   env.gain.setValueAtTime(.0001,at);
   env.gain.exponentialRampToValueAtTime(volume,at+.012);
   env.gain.exponentialRampToValueAtTime(.0001,at+life);
   tone.connect(env);env.connect(dry);
   tone.onended=()=>{tone.disconnect();env.disconnect();};
   tone.start(at);tone.stop(at+life+.01);
  }
 }
 function wingbeat(){
  if(!ctx||ctx.state!=='running'||muted||suspended)return;
  grit(780,.34,.083);grit(2450,.17,.036);bump(194,.21,.025);
 }
 function ratchet(){
  if(!ctx||ctx.state!=="running"||muted||suspended)return;
  grit(1400,.066,.041);bump(246,.096,.042);
 }
 // A single cast bell. The tail overlaps the next stroke, never scheduled
 // beyond the visible frame. Pausing or muting cannot queue unheard strikes.
 function toll(number){
  if(!ctx||ctx.state!=='running'||muted||suspended)return null;
  const start=ctx.currentTime,linger=number===13?1.42:1;
  grit(1820,.115,.081);bump(77,.29,.13);
  for(const [f,a,t] of [[98,.085,4.4],[197,.14,3.1],[235,.063,2.2],[293,.042,1.6],[401,.046,1.7],[548,.019,.9],[812,.016,.55]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),end=start+t*linger;
   o.frequency.value=f;g.gain.setValueAtTime(.0001,start);
   g.gain.exponentialRampToValueAtTime(a,start+.014);
   g.gain.exponentialRampToValueAtTime(.0001,end);
   o.connect(g);g.connect(dry);o.onended=()=>{o.disconnect();g.disconnect();};
   o.start(start);o.stop(end+.02);
  }
  return start;
 }
 return {toll,narrate(line){if(!line)stopSpeech();else if(!muted&&!suspended)announce(line);},unlock,update,chime,wingbeat,ratchet,arrivalCue,setMuted,setHidden,state:()=>ctx?.state??'locked',dispose:()=>{stopSpeech();ctx?.close().catch(()=>{});ctx=null;}};
}
