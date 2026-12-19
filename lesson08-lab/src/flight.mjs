// The court continues on the inverted side. Heights are measured away from
// its pavement; conversion to Rapier world Y only happens at the boundaries.
import {HIGH,CZ} from './gravity.mjs';
import {FEET_OFFSET} from './walker.mjs';
export const EDGE=68.65, END=77.45, TOP=2.31, CENTRES=[70.8,75.35];
const halfX=1.68,halfZ=1.55;
const smooth=t=>t*t*(3-2*t);
export function height(i,t){
 const low=i?-1.56:-1.16,mid=i?.54:.18,high=i?1.98:1.59;
 // A broad glide at each landing height, with a complete return stroke.
 const a=t<=6?t:12-t;
 if(a<2.4)return low+(mid-low)*smooth(a/2.4);
 if(a<3.6)return mid;
 if(a<5.6)return mid+(high-mid)*smooth((a-3.6)/2);
 return high;
}
// The far bird is partway through a dive. Its glide crosses the landing
// for 2.4 s. Rewinding all the way leaves it above the near wing.
export function diveHeight(t){
 if(t<1.65)return 3.62-1.64*smooth(t/1.65);
 if(t<=4.05)return 1.98;
 return 1.98-3.54*smooth((t-4.05)/3.15);
}
export function makeFlight(R,world,field,tower=false,puzzles=false){
 const collider=(x,y,z,w,h,d)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
 function bank(a,b,h,r){
  collider((a+b)/2,HIGH-h+1.15,CZ,b-a,2.3,r*2);
  for(const s of [-1,1])collider((a+b)/2,HIGH-h-.54,CZ+s*(r-.08),b-a,1.08,.16);
 }
 bank(61.6,EDGE,0,2.92);bank(END,85.5,TOP,3.8);
 if(!tower)collider(85.42,HIGH-TOP-.57,CZ,.16,1.14,7.6);
 const diveStart=5.64;
 const wings=CENTRES.map((x,i)=>{
  const y=HIGH-(puzzles&&i?diveHeight(diveStart):height(i,0));
  const wing=collider(x,y+.12,CZ,2*halfX,.24,2*halfZ);
  const body=collider(x,y,CZ+(i?1:-1)*2.03,2.4,1.02,.92);
  return {x,y,wing,body};
 });
 let saved=0;
 field.register({id:'flock',length:12,loop:true,range:8.52,
  position:{x:73,y:HIGH-1.7,z:CZ},
  sample(t){
   wings[0].next=HIGH-height(0,t);
   if(!puzzles)wings[1].next=HIGH-height(1,t);
  }});
 if(puzzles)field.register({id:'dive',length:7.2,initial:diveStart,reversible:true,
  position:{x:73,y:HIGH-1.7,z:CZ},range:8.52,
  sample(t){wings[1].next=HIGH-diveHeight(t);}});

 // Rapier sweeps against the previous pose. A ground contact with a wing
 // shares its displacement, including the first frame of a landing. Update
 // both collision shapes before stepping the world. No carry on jump.
 function carry(collider){
  const w=wings.find(w=>w.wing.handle===collider.handle);
  return w?w.next-w.y:0;
 }
 function sync(){
   wings.forEach((w,i)=>{
    if(w.y===w.next)return;
    w.y=w.next;
    w.wing.setTranslation({x:w.x,y:w.y+.12,z:CZ});
    w.body.setTranslation({x:w.x,y:w.y,z:CZ+(i?1:-1)*2.03});
   });
 }
 function beneath(p){
  if(p.up!==-1||Math.abs(p.z-CZ)>halfZ+.14)return -1;
  return wings.findIndex(w=>Math.abs(p.x-w.x)<halfX+.14);
 }
 function contact(p){
  const i=beneath(p);
  return i>=0&&p.grounded&&Math.abs(p.y+FEET_OFFSET-wings[i].y)<.08?i:-1;
 }
 function ground(p){
  if(p.x<=EDGE)return HIGH;
  if(p.x>=END)return HIGH-TOP;
  return wings[beneath(p)]?.y;
 }
 function checkpoint(walker){
  const p=walker.pose();
  if(tower&&p.x>=85.5){saved=0;return;}
  if(p.x<59)saved=0;
  if(p.up!==-1||!p.grounded||p.x<61.6)return;
  const next=p.x>=END+.38?2:p.x>63&&p.x<EDGE-.35?1:0;
  if(next&&saved!==next){
   saved=next;
   walker.checkpoint({x:next===1?66.25:79.45,y:HIGH-(next===1?0:TOP)-.93,z:CZ});
  }
 }
 return {carry,sync,ground,contact,checkpoint,state:p=>({...field.get('flock'),dive:field.get('dive'),support:contact(p),saved,
   heights:wings.map(w=>HIGH-w.y)})};
}
