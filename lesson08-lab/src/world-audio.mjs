// All sound is synthesized locally. No sample downloads, external voice or later-stage music.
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
 function update(dt,player,{flowing=0,rewinding=false,fountainGain=0}={}){
  if(!ctx||ctx.state!=='running')return;
  const active=flowing>0;
  target(rain,active?Math.min(.15,.038+flowing*.023):0,active?.34:.24);
  target(fountain,Math.min(.13,fountainGain*.13),.25);
  if(active!==lastFlow){bump(active?365:248,.27,.022);lastFlow=active;}
  if(rewinding!==lastRewind){bump(rewinding?162:220,.36,.044);lastRewind=rewinding;}
  if(rewinding&&ctx.currentTime>=nextStone){
   nextStone=ctx.currentTime+.32;bump(78,.21,.075);grit(487,.18,.057);
  }
  if(player.grounded&&player.speed>.30){
   dist+=player.speed*dt;
   const interval=player.speed>3.3?.66:.50;
   if(dist>=interval){dist%=interval;bump(101,.095,.060);grit(812,.095,.060);}
  }else dist=0;
 }
 function setMuted(value){muted=value;if(master)target(master,value?0:.66,.11);}
 function setHidden(hidden){
  suspended=hidden;
  if(ctx&&hidden){target(rain,0,.08);target(fountain,0,.08);ctx.suspend().catch(()=>{});lastFlow=lastRewind=false;}
  if(ctx&&!hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 return {unlock,update,setMuted,setHidden,state:()=>ctx?.state??'locked',dispose:()=>{ctx?.close().catch(()=>{});ctx=null;}};
}
