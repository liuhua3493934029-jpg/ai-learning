// Nine Horizons • original, procedural miniature-world ambience.
// No fetch, microphone, third-party audio, or audio initialization at boot.
import {REGIONS} from '../regions.js';

const R=10.18, hz=12000, TAU=2*Math.PI, {sin,cos,sqrt,abs,min,max,exp}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// seconds, noise seed, bed colour; accents are synthesized separately.
const palette={
 port: [13,411,.90], kingdom:[17,861,.74], future:[13,257,.50],
 east:[15,389,1.30], polar:[17,491,.89], desert:[16,277,.81],
 volcano:[14,673,.70], reef:[16,317,1.16], sky:[15,233,.93]
};
const position=REGIONS.map(({id,lon,lat})=>{
 const a=lon*Math.PI/180,b=lat*Math.PI/180,c=cos(b),r=id==='sky'?12.35:R;
 return {id,x:r*sin(a)*c,y:r*sin(b),z:r*cos(a)*c};
});

export function renderAmbience(id){
 const [seconds,seed,scale]=palette[id], n=seconds*hz, out=new Float32Array(n);
 let rng=seed,slow=0,mid=0,high=0,pink=0,steady=0,sum=0;
 for(let i=0;i<n;i++){
  rng=(Math.imul(1664525,rng)+1013904223)>>>0;
  const w=rng/2147483648-1,t=i/hz;
  slow+=(w-slow)*.025;mid+=(w-mid)*.086;high+=(w-high)*.35;
  pink+=(w-pink)*.006;steady+=(slow-steady)*.00065;
  const ripple=.68+.22*sin(TAU*t*3/seconds)+.10*sin(TAU*t*7/seconds+.8);
  const hush=.74+.16*sin(TAU*t*4/seconds+1.4)+.1*sin(TAU*t*9/seconds);
  const gust=slow-steady;
  let x=0;
  switch(id){
  case 'port': x=(gust*.90+.32*(mid-pink))*ripple+.45*(high-mid)*ripple**4;break;
  case 'kingdom': x=(gust*.9+.32*(mid-pink))*hush+.14*(high-mid)*ripple;break;
  case 'future': x=.34*gust+.13*(mid-pink)+.16*sin(TAU*61*t)*hush+.10*sin(TAU*91*t+.42*sin(TAU*t*2/seconds));break;
  case 'east': x=(.74*gust+.50*(mid-pink))*hush+.27*(high-mid)*ripple;break;
  case 'polar': x=(1.20*gust+.28*(mid-pink))*ripple**2;break;
  case 'desert': x=(.80*gust+.39*(high-mid))*hush**2;break;
  case 'volcano': x=(1.10*gust+.12*(mid-pink))*ripple+.10*sin(TAU*44*t)*hush;break;
  case 'reef': x=(1.17*gust+.30*(mid-pink))*ripple+.46*(high-mid)*ripple**3;break;
  case 'sky': x=(gust*1.0+.27*(mid-pink))*ripple**2+.08*sin(TAU*53*t)*hush;break;
  }
  // Start/end at zero with a 55 ms feather to keep looping noise click-free.
  out[i]=x*scale*smooth(0,.055,t)*smooth(seconds,seconds-.055,t);
 }
 function accent(at,len,f,sweep,amp,voice){
  for(let i=0,j=Math.floor(at*hz);i<len*hz&&j<n;i++,j++){
   const t=i/hz,q=t/len, a=TAU*(f*t+.5*sweep*t*q);
   const e=smooth(0,voice==='wood' ? .012 : .06,t)*smooth(1,.68,q)*exp(-q*1.8);
   let s=sin(a);
   if(voice==='bell')s=(s+.36*sin(a*2.68)*exp(-5*q)+.19*sin(a*4.15)*exp(-7*q))*.68;
   if(voice==='whistle')s=(s+.24*sin(2*a+.33*sin(TAU*11*t)))*(.82+.18*sin(TAU*11*t));
   if(voice==='horn')s=(s+.54*sin(2*a)+.3*sin(3*a))*(.73+.25*sin(TAU*3.8*t));
   if(voice==='wood')s=(s+.45*sin(a*1.39)+.4*sin(a*2.21))*exp(-q*4);
   out[j]+=s*amp*e;
  }
 }
 // A small repeating scene, not a song: irregular timings and no melody bed.
 switch(id){
 case 'port':
  accent(1.9,.45,690,-150,.22,'whistle');accent(2.43,.31,573,-155,.14,'whistle');
  accent(9.3,1.35,112,-9,.25,'horn');break;
 case 'kingdom':
  accent(3.05,.61,478,-22,.15,'whistle');accent(8.3,2.3,231,0,.34,'bell');
  accent(9.37,2.3,231,0,.25,'bell');break;
 case 'future':
  accent(2.4,1.6,84,61,.25,'horn');accent(4.2,.42,267,57,.19,'whistle');
  accent(9.1,1.4,126,-42,.15,'horn');break;
 case 'east':
  for(const [t,f] of [[1.9,520],[2.07,630],[2.38,690],[6.7,470],[6.83,560],[11.1,623],[11.34,490]])
   accent(t,.17,f,-330,.18,'wood');
  accent(8.84,.6,300,-103,.14,'wood');break;
 case 'polar':
  accent(3.2,1.36,287,0,.20,'bell');accent(3.63,1.05,348,0,.15,'bell');break;
 case 'desert':
  accent(2.5,.63,356,0,.15,'bell');accent(2.8,.54,466,0,.15,'bell');
  accent(3.26,.65,398,0,.16,'bell');accent(11.1,.6,191,-78,.13,'wood');break;
 case 'volcano':
  for(const t of [2.34,2.69,3.04,7.7,8.18,8.55,11.6])
   accent(t,.34,117,-67,.25,'wood');break;
 case 'reef':
  accent(3.6,1.9,132,97,.23,'whistle');accent(5.67,1.15,195,-87,.20,'whistle');break;
 case 'sky':
  accent(3.2,1.4,159,-62,.16,'horn');accent(7.7,.4,310,-161,.15,'wood');
  accent(7.98,.46,237,-81,.13,'wood');break;
 }
 let peak=0;
 for(const x of out){sum+=x*x;peak=max(peak,abs(x));}
 const k=min(.067/sqrt(sum/n),.39/peak);
 for(let i=0;i<n;i++)out[i]*=k;
 return out;
}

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
 let ctx, master, on=false, connected=false, disposed=false, parked=false, pending=0, tickAt=-Infinity;
 let latestCamera=null,latestOptions,ready=null, timer=null, voices=[];
 const cache=new Map();
 const W=doc?.defaultView??globalThis;
 const Audio=W.AudioContext||W.webkitAudioContext;
 function reflect(){
  if(!button)return;
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'关闭环境声音':'开启环境声音';
 }
 if(!button||!Audio){
  if(button){button.disabled=true;button.title='此浏览器不支持环境声音';button.setAttribute('aria-pressed','false');}
  return {update(){},dispose(){},stats:()=>({supported:!!Audio,on:false,state:'idle',zones:[],buffers:0,connected:false})};
 }
 const asleep=()=>parked||doc.hidden;
 function drop(v){
  try{v.source.stop();}catch{}
  for(const n of [v.source,v.filter,v.gain,v.pan])n?.disconnect();
 }
 function shut(){
  ++pending;
  W.clearTimeout(timer);timer=null;ready=null;tickAt=-Infinity;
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
 function source(id){
  let buffer=cache.get(id);
  if(buffer){cache.delete(id);cache.set(id,buffer);}
  else{
   const pcm=renderAmbience(id);
   buffer=ctx.createBuffer(1,pcm.length,hz);
   buffer.getChannelData(0).set(pcm);cache.set(id,buffer);
   if(cache.size>4)cache.delete(cache.keys().next().value);
  }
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
   if(!v&&voices.length<2&&!built){v=source(t.id);voices.push(v);built=true;}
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
  // Lifecyle and directional math are empty when disabled. Warm one short
  // region buffer at a time off the render callback.
  if(timer===null)timer=W.setTimeout(apply,0);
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
  update(camera,opts){latestCamera=camera;latestOptions=opts;plan(camera,opts);},
  stats:()=>({supported:true,on,state:ctx?.state??'idle',zones:voices.map(({id,level:gain})=>({id,gain})),buffers:cache.size,connected}),
  dispose(){
   if(disposed)return;disposed=true;on=false;shut();reflect();
   button.removeEventListener('click',click);doc.removeEventListener('visibilitychange',showing);
   W.removeEventListener('pagehide',leaving);W.removeEventListener('pageshow',returning);
   if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
   cache.clear();latestCamera=null;latestOptions=null;
  }
 };
}
