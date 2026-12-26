// The camera and hero never consult this registry. Ambient tracks run only in the held field.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createTimeField({radius=5.6,exitMargin=.24}={}){
 const entries=new Map();
 let selected=null;
 function register({id,position,length=Infinity,initial=0,loop=false,reversible=false,sample,canSample,drive,range=radius}){
  if(entries.has(id))throw Error('duplicate time track: '+id);
  if(!(length>0)||(loop&&!Number.isFinite(length)))throw Error('invalid time track length: '+id);
  let time=clamp(initial,0,length);
  const entry={id,position,length,loop,reversible,sample,canSample,drive,range,time,near:false,direction:0};
  sample(time,{direction:0,previous:time});
  entries.set(id,entry);
  return ()=>{if(selected===id)selected=null;entries.delete(id);};
 }
 function step(dt,player,{flow=false,rewind=false,bells=0}={}){
  const seconds=clamp(dt,0,.05);
  let flowing=0,rewinding=false;
  for(const e of entries.values()){
   const p=typeof e.position==='function'?e.position():e.position;
   const r=e.range+(e.near?exitMargin:0);
   e.near=!!p&&(p.x-player.x)**2+(p.y-player.y)**2+(p.z-player.z)**2<=r*r;
   // Rewind takes precedence on the selected track; nearby unrelated effects can still flow.
   let dir=e.near?(rewind&&e.id===selected?-1:flow?1:0):0;
   // Only city-life tracks wake globally. Never drive a collision puzzle remotely.
   const waking=bells>0&&(e.id.startsWith('rain')||e.id.startsWith('mist')||e.id.startsWith('streetRain')||
    (bells>=2&&e.id==='fountain')||(bells>=5&&(e.id.startsWith('watch')||['almanac','orrery','escapement','plazaClock','plazaGear','gorgeGear','vistaClock','celestial'].includes(e.id))));
   if(waking)dir=1;
   // A physical linkage can turn either way under forward power. Rewind
   // still belongs only to the selected object, independent of the linkage.
   const ratio=dir===1&&e.drive?e.drive(player):1;
   let next=e.time+dir*ratio*seconds;
   next=e.loop?((next%e.length)+e.length)%e.length:clamp(next,0,e.length);
   if(!dir||next===e.time||e.canSample?.(next,e.time,player,dir)===false){next=e.time;dir=0;}
   if(next!==e.time||dir!==e.direction)e.sample(next,{direction:dir,previous:e.time});
   e.time=next;e.direction=dir;
   if(dir>0&&!waking)flowing++;
   if(dir<0)rewinding=true;
  }
  return {flowing,rewinding};
 }
 function restore(id,t){
  const e=entries.get(id);
  if(!e||!Number.isFinite(t))return;
  const previous=e.time;
  e.time=clamp(t,0,e.length);e.direction=0;e.near=false;
  e.sample(e.time,{direction:0,previous});
 }
 return {register,step,restore,select(id){selected=entries.get(id)?.reversible?id:null;return selected;},
   get selected(){return selected;},get(id){const e=entries.get(id);return e&&{time:e.time,near:e.near,direction:e.direction};}};
}
