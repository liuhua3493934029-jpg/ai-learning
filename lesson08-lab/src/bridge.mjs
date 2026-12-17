import {FEET_OFFSET} from './walker.mjs';

// An authored, reversible breakdown, not a recording of global rigidbody history.
// The same sampled centers drive visible stone and colliders.
export const BRIDGE={x0:0,y:-.23,z:0,count:6,width:2.8,length:6,duration:2.8};
const HALF=.23;
// Alternating slabs are frozen in different moments of the collapse. The highest
// ones remain well below the upper bank, and off the centerline.
const DROP=[1.02,1.70,3.38,1.28,2.64,4.30];
const smooth=t=>t*t*(3-2*t);
const clamp=t=>Math.max(0,Math.min(1,t));
export function stoneAt(index,time,s=BRIDGE){
 const phase=clamp(time/s.duration);
 const p=smooth(clamp((phase-index*.027)/(1-index*.027)));
 const x=s.x0+(index+.5)*s.length/s.count;
 const side=index%2?-1:1;
 return {x:x+p*(index-s.count*.5)*.12,y:s.y-p*(DROP[index]??(2.75+index*.32)),
   z:s.z+side*p*(1.72+index*.17)};
}
export function attachBridge(R,world,field,{spec=BRIDGE,stone,heroRadius=.32}={}){
 const hx=spec.length/spec.count*.5,hz=spec.width*.5;
 const stones=Array.from({length:spec.count},(_,i)=>{
  const p=stoneAt(i,spec.duration,spec);
  return {collider:world.createCollider(R.ColliderDesc.cuboid(hx,HALF,hz)
   .setTranslation(p.x,p.y,p.z)),mesh:stone?.(i,{x:hx,y:HALF,z:hz}),pose:p};
 });
 const render=()=>{
  for(const {mesh,pose} of stones)if(mesh)mesh.position.set(pose.x,pose.y,pose.z);
 };
 const unregister=field.register({id:'bridge',
  position:{x:spec.x0+spec.length*.5,y:0,z:spec.z},
  initial:spec.duration,length:spec.duration,reversible:true,
  canSample(next,prior,hero){
   // Keep the authored moving volume out of the player. Also keep the supporting
   // stone under a stationary player instead of letting the stone drag them sideways.
   const feet=hero.y-FEET_OFFSET,head=hero.y+FEET_OFFSET;
   return stones.every((s,i)=>{
    const a=s.pose,b=stoneAt(i,next,spec),margin=heroRadius+.02;
    const within=(n,u,v,r)=>n>=Math.min(u,v)-r&&n<=Math.max(u,v)+r;
    if(!within(hero.x,a.x,b.x,hx+margin)||!within(hero.z,a.z,b.z,hz+margin))return true;
    const lowest=Math.min(a.y,b.y)-HALF,highest=Math.max(a.y,b.y)+HALF;
    return !(head>lowest&&feet<highest+.075);
   });
  },
  sample(time,{previous}){
   if(time===previous)return;
   for(let i=0;i<stones.length;i++){
    const s=stones[i];s.pose=stoneAt(i,time,spec);
    s.collider.setTranslation(s.pose);
   }
  },
 });
 render();
 return {render,stones,dispose(){unregister();for(const s of stones)world.removeCollider(s.collider,true);}};
}
