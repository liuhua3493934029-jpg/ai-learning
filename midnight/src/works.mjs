// One escapement, two opposed racks. Dimensions in the inverted street's
// frame, relative to the belvedere. Render geometry uses these same spans.
import {HIGH,CZ} from './gravity.mjs';
import {TOP} from './flight.mjs';
import {FEET_OFFSET} from './walker.mjs';
export const BASE=HIGH-TOP, RISE=3, PERIOD=9;
export const banks=[[85.5,88.5,0,2.4],[94.5,99,0,3],[104,112,RISE,3.8]];
// The tall return rail keeps the projecting lamp base from being a stair.
export const railHeight=(x,puzzles)=>puzzles&&x>88&&x<89?1.6:1.1;
export const stages=[[88.5,94.5],[99,104]], radius=1.77;
export function stroke(time){
 const u=Math.max(0,Math.min(1,(Math.min(time,PERIOD-time)-1.15)/2.6));
 return u*u*(3-2*u);
}
// Flush pressure tiles on the two safe banks. The player must be
// standing on the tile, never merely passing above it during a jump.
export const plates=[[83.86,1.81],[96.68,1.65]],padHalf=1.08;
export function pressure(p){
 if(!p.grounded||p.up!==-1||Math.abs(p.y+FEET_OFFSET-BASE)>.085)return -1;
 return plates.findIndex(([x,z])=>Math.abs(p.x-x)<=padHalf&&Math.abs(CZ-p.z-z)<=padHalf);
}
export function makeWorks(R,world,field,puzzles=false,finale=false){
 const box=(x,h,z,w,b,d)=>world.createCollider(R.ColliderDesc.cuboid(w/2,b/2,d/2).setTranslation(x,BASE-h,CZ-z));
 for(const [a,b,h,r] of banks){
  box((a+b)/2,h-2.5,0,b-a,5,2*r);
  for(const s of [-1,1]){
   box((a+b)/2,h+.55,s*(r-.08),b-a,1.1,.16);
   for(const x of [a+.09,b-.09]){
    if(x<86||x>111)continue;
    const H=railHeight(x,puzzles);
    box(x,h+H/2,s*(r+radius)/2,.18,H,r-radius);
    if(puzzles)box(x,h+1.08,s*1.91,.28,2.16,.28);
   }
  }
 }
 if(!finale)box(111.84,RISE+.6,0,.32,1.2,7.6);
 const decks=stages.map(([a,b],i)=>{
  const x=(a+b)/2,h=puzzles?(i?RISE:3.8)*.57:i?RISE:-3.8;
  const depth=puzzles?4.08:.48;
  return {x,h,next:h,depth,slab:box(x,h-depth/2,0,b-a-.04,depth,radius*2)};
 });
 let phase=0,saved=0;
 // Loaded plates lower both racks together. The released counterweight
 // runs faster so a sprint off the tile cannot beat the returning face.
 const transmission=puzzles?{
  initial:.43*2.2,length:2.2,drive:p=>pressure(p)>=0?1:-1.6
 }:{initial:1.15,length:PERIOD,loop:true};
 field.register({id:'works',...transmission,range:13.6,position:{x:96,y:BASE-1.45,z:CZ},
  sample(time){
   phase=puzzles?time/2.2:stroke(time);
   decks[0].next=(puzzles?3.8:-3.8)*(1-phase);
   decks[1].next=RISE*(1-phase);
  }});
 function carry(c){
  const d=decks.find(d=>c.handle===d.slab.handle);
  return d?d.h-d.next:0;
 }
 function sync(){
  for(const d of decks)if(d.h!==d.next){
   d.h=d.next;
   d.slab.setTranslation({x:d.x,y:BASE-d.h+d.depth/2,z:CZ});
  }
 }
 function below(p){
  return stages.findIndex(([a,b])=>p.x>a&&p.x<b&&Math.abs(p.z-CZ)<=radius+.13);
 }
 function ground(p){
  const bank=banks.find(([a,b,h,r])=>p.x>=a&&p.x<=b&&Math.abs(p.z-CZ)<r);
  if(bank)return BASE-bank[2];
  const i=below(p);
  if(i>=0)return BASE-decks[i].h;
 }
 function checkpoint(w){
  const p=w.pose();
  if(p.x<85.5){saved=0;return;}
  if(!p.grounded||p.up!==-1)return;
  const n=banks.findIndex(([a,b,h,r])=>p.x>a+.35&&p.x<b-.35&&Math.abs(p.z-CZ)<r&&Math.abs(p.y+FEET_OFFSET-BASE+h)<.08);
  if(n<0||saved===n+1)return;
  saved=n+1;
  w.checkpoint({x:[86.6,96.75,106.5][n],y:BASE-banks[n][2]-.93,z:CZ});
 }
 function state(p){
  const i=below(p);
  const support=i>=0&&p.grounded&&Math.abs(p.y+FEET_OFFSET-BASE+decks[i].h)<.08?i:-1;
  return {...field.get('works'),plate:puzzles?pressure(p):-1,phase,saved,support,levels:decks.map(d=>d.h)};
 }
 return {carry,sync,checkpoint,ground,state};
}
