// Voices are local renders, not browser speech. All sources share an interruptible master bus.
export const durations = Object.freeze({"open01": 4440, "l01": 2328, "open02": 3144, "open03": 2736, "open04": 6144, "l03": 3336, "l04": 2040, "l05": 1992, "l06": 2736, "l07": 2640, "l08": 2640, "l09a": 3336, "l09b": 3144, "l10": 3336, "l11": 3024, "l12": 5328, "l13": 3144, "l14": 2328, "l15": 3432, "l16": 2928, "l17": 3744, "l18": 3432, "l19": 4632, "paper01": 2232, "paperRead": 2688, "planetNext": 2592, "planetFarewell": 1992}); // RENDERED_DURATIONS
let ctx, out, score, duck, room, lastVoice, silent=false, run=0, ticket=0, step='', ending=false;
const decoded=new Map(), live=new Set();
const t=()=>ctx.currentTime;
const gain=(v,parent)=>{const g=ctx.createGain();g.gain.value=v;g.connect(parent);return g};
function fade(g,v,sec) {
  const a=g.gain, now=t();
  if(a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(now);
  else {const prev=a.value;a.cancelScheduledValues(now);a.setValueAtTime(prev,now)}
  a.linearRampToValueAtTime(v,now+sec);
}
function audio(name){
  if(decoded.has(name))return decoded.get(name);
  const p=fetch(new URL('./audio/'+name+'.mp3',import.meta.url)).then(r=>{
    if(!r.ok)throw Error(r.status+' audio/'+name);
    return r.arrayBuffer();
  }).then(b=>{
    // Preserve the original score file but avoid 64 MB of live decoded PCM on a phone.
    const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const d=(O&&name==='score')?new O(2,1,24000):ctx;
    return d.decodeAudioData(b);
  }).catch(e=>{decoded.delete(name);console.warn('Audio unavailable',name,e);return null});
  decoded.set(name,p);return p;
}
function play(buf,bus,volume,loop=false,delay=0,done){
  const node=ctx.createBufferSource(), f=gain(volume,bus);
  node.buffer=buf;node.loop=loop;node.connect(f);live.add(node);
  node.onended=()=>{live.delete(node);node.disconnect();f.disconnect();done?.()};
  node.start(t()+delay);return {node,f};
}
export function unlock(){
  if(!ctx){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return Promise.resolve(false);
    ctx=new AC();out=gain(silent?0:1,ctx.destination);duck=gain(1,out);
    score=gain(0,duck);room=gain(0,out);
  }
  const resume=ctx.resume();
  play(ctx.createBuffer(1,1,ctx.sampleRate),out,0);
  audio('open01');audio('l01');audio('score');
  return resume;
}
export function setMuted(on){
  silent=!!on;if(ctx){if(!silent&&ctx.state!=='running')ctx.resume().catch(()=>{});fade(out,silent?0:1,.045)}
}
// Gentle moving air from the open window, mechanical shutter, chimes, and paper rustle.
// The sounds are procedural; no samples from the previous story or third-party sources.
const fx={};
function makeFX(name){
  if(fx[name])return fx[name];
  const sr=ctx.sampleRate, seconds={window:7,shutter:.255,tick:.182,print:.54}[name];
  if(!seconds)return null;
  const b=ctx.createBuffer(1,Math.ceil(sr*seconds),sr), a=b.getChannelData(0);
  let seed=8132,lo=0,mid=0;
  for(let i=0;i<a.length;i++){
    const x=i/sr;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const r=seed/2147483648-1; lo+=.034*(r-lo);mid+=.22*(r-mid);
    const s=(hz,q=x)=>Math.sin(2*Math.PI*hz*q);
    if(name==='window')a[i]=(lo-.26*mid)*(.026+.006*s(1/7)+.003*s(3/7))*Math.min(1,x*3,(seconds-x)*3);
    if(name==='tick')a[i]=.097*(s(987.77)+.13*s(1975.54))*Math.min(1,x*300)*Math.exp(-x*26);
    if(name==='print')a[i]=.12*(mid-lo)*Math.sin(Math.PI*x/seconds)**2*(.65+.35*s(3.8));
    if(name==='shutter'){
      for(const [start,v,f] of [[0,1,1100],[.019,.42,1480],[.087,.84,620],[.108,.3,420]]){
        const q=x-start;
        if(q>=0)a[i]+=v*(.54*(mid-lo)+.14*r+.1*s(f,q)+.10*s(f*.45,q))*Math.min(1,q*2300)*Math.exp(-q*58);
      }
    }
  }
  return fx[name]=b;
}
export function music(){
  if(!ctx)return;
  const token=++run;ending=false;step='';
  fade(score,0,.01);fade(duck,1,.01);fade(room,1,.9);
  play(makeFX('window'),room,1,true);
  audio('score').then(buf=>{
    if(!buf||token!==run||ending)return;
    play(buf,score,.84,true);fade(score,1,1.15);
  });
  // Avoid racing the first background with twenty simultaneous requests.
  (async()=>{for(const key of [...Object.keys(durations),'tail']){
    if(token!==run||ending)break;await audio(key);
  }})();
}
export function prepareVoices(keys){if(ctx)for(const key of keys)if(key in durations)audio(key)}
export function stopVoice(){
  ++ticket;
  if(!ctx)return;
  if(lastVoice){fade(lastVoice.f,0,.018);lastVoice.node.stop(t()+.021);lastVoice=null}
  fade(duck,1,.56);
}
export async function voice(key){
  if(!ctx||!(key in durations))return false;
  stopVoice();const v=ticket;const buf=await audio(key);
  if(!buf||ticket!==v)return false;
  fade(duck,.48,.115);
  lastVoice=play(buf,out,.95,false,.022,()=>{
    if(v===ticket){lastVoice=null;fade(duck,1,.66)}
  });
  return true;
}
export function effect(key){
  if(!ctx||!['tick','print','shutter'].includes(key))return;
  play(makeFX(key),out,key==='shutter'?.8:1);
}
export function scene(id){
  if(!ctx||step===id)return;
  step=id;
  if(id==='S09'||id==='S23')effect('print');
  if(id==='S16')fade(score,.65,.7);
  if(id==='S17')fade(score,.32,.86);
  if(id==='S18')fade(score,.56,1.3);
  if(id==='S19')fade(score,.5,.85);
  if(id==='S20')fade(score,.95,1.25);
  if(id==='S22')fade(score,.77,.9);
  if(id==='S23'&&!ending){
    ending=true;const token=run;
    audio('tail').then(b=>{
      if(token!==run||step==='end')return;
      if(b){fade(score,0,1.4);play(b,duck,1.16)}
    });
  }
  if(id==='S24'){fade(room,0,7.8);fade(score,0,5)}
  if(id==='end'){
    fade(score,0,.72);fade(room,0,.85);
    for(const n of live)if(n.loop)n.stop(t()+.95);
  }
}
export function stop(){
  ++run;stopVoice();step='';ending=false;
  if(!ctx)return;
  for(const n of live)n.stop();
  fade(score,0,.01);fade(room,0,.01);
}
export function dispose(){
  stop();
  live.clear();
  decoded.clear();
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
}
export default {unlock,music,scene,voice,effect,stopVoice,stop,setMuted,durations};
