// Nine Horizons • original, procedural miniature-world ambience.
// No fetch, microphone, third-party audio, or audio initialization at boot.
import {REGIONS} from '../regions.js';

const R=10.18, hz=12000, {sin,cos,min,max,exp}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const position=REGIONS.map(({id,lon,lat})=>{
 const a=lon*Math.PI/180,b=lat*Math.PI/180,c=cos(b),r=id==='sky'?12.35:R;
 return {id,x:r*sin(a)*c,y:r*sin(b),z:r*cos(a)*c};
});

// Radial proximity sets the atmosphere. Facing and distance steer the image;
// riding doesn't hard-switch the region each time the player turns around.
export function ambientMix(camera,{sky=false,inside=false,ride=null}={},keep=[]){
 const {position:p,matrixWorld}=camera, e=matrixWorld.elements;
 const radius=Math.hypot(p.x,p.y,p.z)||R;
 const overall=inside ? .81 : ride ? .88 : sky ? .86 : .24+.76*(1-smooth(4,31,radius-R));
 const zone=[];
 for(const a of position){
  if(inside&&a.id!=='reef')continue;
  if(!sky&&a.id==='sky'&&ride!=='air')continue;
  const dx=a.x-p.x,dy=a.y-p.y,dz=a.z-p.z,d=Math.hypot(dx,dy,dz)||.001;
  const ahead=clamp(-(dx*e[8]+dy*e[9]+dz*e[10])/d,-1,1);
  const radial=(a.x*p.x+a.y*p.y+a.z*p.z)/(radius*Math.hypot(a.x,a.y,a.z));
  const angle=Math.acos(clamp(radial,-1,1));
  const listening=ride ? .84+.16*smooth(-.4,.8,ahead) : .73+.27*smooth(-.1,.9,ahead);
  let score=exp(-angle*angle*3.3)/(1+.05*max(0,d-4.6))*listening;
  if(sky){if(a.id==='sky')score=max(score,.87);else score*=.45;}
  if(ride==='boat'&&a.id==='reef')score=max(score,.43*(1-smooth(3,10,d)));
  const pan=clamp((dx*e[0]+dy*e[1]+dz*e[2])/d,-1,1)*(.66-.24*(ride==='air'));
  zone.push({id:a.id,score,pan});
 }
 zone.sort((a,b)=>(b.score+.045*keep.includes(b.id))-(a.score+.045*keep.includes(a.id)));
 const live=zone.slice(0,2).filter(z=>z.score>=.08);
 const total=live.reduce((v,x)=>v+x.score**1.35,0)||1;
 const weight=overall*(.60+.40*smooth(.23,.85,live[0]?.score??0));
 return live.map(z=>({id:z.id,pan:z.pan,gain:weight*z.score**1.35/total,
  cutoff:inside?610:ride==='rail'?1450:ride==='boat'?2600:ride==='air'?3150:1600+2150*overall}));
}

export function createAmbient({button,doc=globalThis.document}={}){
 let ctx, master, on=false, connected=false, disposed=false, parked=false, modal=false, pending=0, tickAt=-Infinity;
 let latestCamera=null,latestOptions,ready=null, timer=null, voices=[];
 const cache=new Map();
 const W=doc?.defaultView??globalThis;
 const Audio=W.AudioContext||W.webkitAudioContext, WorkerCtor=W.Worker;
 const supported=!!(Audio&&WorkerCtor);
 let worker=null,inflight=null;
 function reflect(){
  if(!button)return;
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'关闭环境声音':'开启环境声音';
 }
 if(!button||!supported){
  if(button){button.disabled=true;button.title='此浏览器不支持后台生成环境声音';button.setAttribute('aria-pressed','false');}
  return {update(){},dispose(){},stats:()=>({supported,on:false,state:'idle',zones:[],buffers:0,connected:false})};
 }
 const asleep=()=>parked||modal||doc.hidden;
 function drop(v){
  try{v.source.stop();}catch{}
  for(const n of [v.source,v.filter,v.gain,v.pan])n?.disconnect();
 }
 function shut(){
  ++pending;
  W.clearTimeout(timer);timer=null;ready=null;tickAt=-Infinity;
  worker?.terminate();worker=null;inflight=null;
  if(!ctx)return;
  for(const v of voices)drop(v);
  voices=[];
  if(connected){master.disconnect();connected=false;}
  if(ctx.state!=='closed')ctx.suspend().catch(()=>{});
 }
 function failed(){
  on=false;shut();reflect();
  button.title='声音未开启；点按重试';
 }
 async function wake(){
  if(!on||asleep()||disposed)return;
  const epoch=++pending;
  try{
   if(!ctx){
    ctx=new Audio();master=ctx.createGain();master.gain.value=.73;
   }
   // Called synchronously by the trusted button handler on first enable.
   await ctx.resume();
   if(epoch!==pending||disposed||!on||asleep())return;
   if(ctx.state!=='running'){failed();return;}
   if(!connected){master.connect(ctx.destination);connected=true;}
   tickAt=-Infinity;
   if(latestCamera)plan(latestCamera,latestOptions);
  }catch{if(epoch===pending&&!disposed)failed();}
 }
 function queue(){
  if(timer===null)timer=W.setTimeout(apply,0);
 }
 function request(id){
  if(inflight||asleep()||!on||!connected)return;
  if(!worker){
   try{
    const local=new WorkerCtor(new URL('./ambient-worker.js',import.meta.url),{type:'module',name:'nine-horizons-ambience'});
    worker=local;
    local.onmessage=({data})=>{
     if(worker!==local||asleep()||!on||!connected)return;
     if(!inflight||data.id!==inflight||!data.pcm?.length||data.pcm.length>17*hz){failed();return;}
     inflight=null;
     try{
      const buffer=ctx.createBuffer(1,data.pcm.length,hz);
      buffer.getChannelData(0).set(data.pcm);
      cache.set(data.id,buffer);if(cache.size>4)cache.delete(cache.keys().next().value);
      queue();
     }catch{failed();}
    };
    const error=event=>{event.preventDefault?.();if(worker===local)failed();};
    local.onerror=local.onmessageerror=error;
   }catch{failed();return;}
  }
  inflight=id;
  try{worker.postMessage({id});}catch{failed();}
 }
 function source(id,buffer){
  cache.delete(id);cache.set(id,buffer);
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
  source.loop=true;source.buffer=buffer;filter.type='lowpass';filter.Q.value=.45;gain.gain.value=0;
  source.connect(filter);filter.connect(gain);
  if(pan){gain.connect(pan);pan.connect(master);}else gain.connect(master);
  source.start();
  return {id,source,filter,gain,pan,end:0,level:0};
 }
 function apply(){
  timer=null;
  if(!connected||asleep()||ctx.state!=='running'||!ready)return;
  const now=ctx.currentTime, targets=ready;
  voices=voices.filter(v=>{
   if(v.end&&now>=v.end&&!targets.some(t=>t.id===v.id)){drop(v);return false;}
   return true;
  });
  for(const v of voices){
   if(!targets.some(t=>t.id===v.id)&&!v.end){
    v.gain.gain.setTargetAtTime(0,now,.067);v.end=now+.27;v.level=0;
   }
  }
  // Never reserve a third audible voice while a departing layer fades.
  // Wait for its tiny tail instead of spawning more node graphs.
  let built=false;
  for(const t of targets){
   let v=voices.find(v=>v.id===t.id);
   if(!v&&voices.length<2&&!built){
    const buffer=cache.get(t.id);
    if(!buffer){request(t.id);if(!connected)return;continue;}
    v=source(t.id,buffer);voices.push(v);built=true;
   }
   if(!v)continue;
   v.end=0;v.level=t.gain;
   const time=ctx.currentTime;
   v.gain.gain.setTargetAtTime(t.gain,time,.12);
   v.filter.frequency.setTargetAtTime(t.cutoff,time,.15);
   v.pan?.pan.setTargetAtTime(t.pan,time,.15);
  }
 }
 function plan(camera,opts){
  if(!connected||!on||asleep()||ctx?.state!=='running')return;
  const now=ctx.currentTime;
  if(now-tickAt<.16)return;
  tickAt=now;
  ready=ambientMix(camera,opts,voices.filter(v=>!v.end).map(v=>v.id));
  // One transferable buffer in flight. No synthesis on the rendering thread.
  queue();
 }
 function click(event){
  if(!event.isTrusted||disposed)return;
  on=!on;reflect();if(on)wake();else shut();
 }
 function showing(){if(asleep())shut();else if(on)wake();}
 function leaving(){parked=true;shut();}
 function returning(){parked=false;showing();}
 reflect();
 button.addEventListener('click',click);
 doc.addEventListener('visibilitychange',showing);
 W.addEventListener('pagehide',leaving);
 W.addEventListener('pageshow',returning);
 return {
  setModal(value){if(modal!==value){modal=value;showing();}},
  update(camera,opts){latestCamera=camera;latestOptions=opts;plan(camera,opts);},
  stats:()=>({supported:true,on,state:ctx?.state??'idle',zones:voices.map(({id,level:gain})=>({id,gain})),buffers:cache.size,connected,worker:!!worker,pending:inflight}),
  dispose(){
   if(disposed)return;disposed=true;on=false;shut();reflect();
   button.removeEventListener('click',click);doc.removeEventListener('visibilitychange',showing);
   W.removeEventListener('pagehide',leaving);W.removeEventListener('pageshow',returning);
   if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
   cache.clear();latestCamera=null;latestOptions=null;
  }
 };
}
