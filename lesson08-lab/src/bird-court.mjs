import * as T from '../preflight/package/build/three.module.js';
import {HIGH,CZ} from './gravity.mjs';
import {EDGE,END,TOP,CENTRES,makeFlight} from './flight.mjs';
import {facade} from './court-facade.mjs';
import {diveGauge} from './puzzle-art.mjs';
import {whitewing} from './whitewing.mjs';
import {batch,halos,tau} from './station-art.mjs';
import {wetPaving} from './district-weather.mjs';

const ivory=0xffe5a5,brass=0xca8b4c,blue=0x88edff,ink=0x152444,slate=0x465981;
export function birdCourt(scene,R,world,field,tower=false,puzzles=false){
 const flight=makeFlight(R,world,field,tower,puzzles),root=new T.Group();
 root.position.set(0,HIGH,CZ);root.rotation.x=Math.PI;scene.add(root);
 const art=batch(root),tiles=batch(root),{round,box,beam}=art,lights=[];
 const rise=facade(root,art,lights);
 const birds=CENTRES.map((x,i)=>{
  const b=whitewing(root,i?-1:1);b.root.position.x=x;return b;
 });
 const gauge=puzzles?diveGauge(root,birds[1].root):null;
 function rail(x,h,z,w,d){
  box(ink,x,h+.14,z,w,.28,d);
  box(brass,x,h+1.02,z,w,.078,d);
  const n=Math.ceil(Math.max(w,d)/.42);
  for(let j=0;j<=n;j++){
   const X=x+(w>d?w*(j/n-.5):0),Z=z+(d>w?d*(j/n-.5):0);
   box(slate,X,h+.64,Z,.058,.84,.058);
   box(ivory,X,h+.7,Z,.085,.13,.085,0,0,.71);
  }
 }
 function landing(a,b,h,r){
  const x=(a+b)/2,w=b-a,n=Math.ceil(w/.87);
  box(ink,x,h-1.21,0,w,2.3,2*r);
  for(let i=0;i<n;i++)for(let j=0;j<10;j++)
   tiles.box(new T.Color(0x596d91).multiplyScalar(.74+.21*Math.cos(i*79+j*5)),
    a+w*(i+.5)/n,h-.056,(j-4.5)*r/5,w/n-.009,.11,r/5-.01);
  for(const side of [-1,1]){
   rail(x,h,side*(r-.08),w,.16);
   for(const X of [a+.25,b-.25]){
    const z=side*(r-.24);
    round(ink,X,h+.93,z,.162,1.86);
    for(const v of [.16,1.55,1.81])round(brass,X,h+v,z,.237,.1);
    round(ivory,X,h+2,z,.19,.42);round(brass,X,h+2.48,z,.31,.57,true);
    lights.push([X,h+2,z,1.65]);
    round(slate,X,h-6.04,z,.56,12);
    for(const v of [-1,-1.54,-3.82])round(brass,X,h+v,z,.6,.13);
   }
   box(brass,x,h+.012,side*.19,w,.012,.036);
   box(ivory,x,h-.49,side*r,w,.09,.054);
   // A fan of engraved quills spreads from the centre seam.
   for(let j=0;j<7;j++){
    const X=(h? a+2.85:b-3.63)+j*.385;
    beam(j%2?ivory:brass,[X,h+.019,side*.24],[X-.52,h+.019,side*(.53+.105*j)],.035);
   }
  }
  const lip=h?a:b;
  box(brass,lip,h-.15,0,.1,.27,2*r);
  for(let j=-5;j<=5;j++)box(ivory,lip+(h?.1:-.1),h+.018,j*.364,.15,.025,.22);
 }
 landing(61.6,EDGE,0,2.92);landing(END,85.5,TOP,3.8);
 if(tower)for(const s of [-1,1]){
  rail(85.42,TOP,s*3.1,.16,1.4);
  world.createCollider(R.ColliderDesc.cuboid(.08,.54,.7).setTranslation(85.42,HIGH-TOP-.54,CZ-s*3.1));
 }
 else rail(85.42,TOP,0,.16,7.6);
 for(const s of [-1,1]){
  rail(61.5,0,s*3.84,.16,1.92);
  // A pair of low flying buttresses ends in the broken arch over the ravine.
  for(const [x,h,dir] of [[EDGE,0,1],[END,TOP,-1]]){
   beam(slate,[x,h-5.41,s*2.34],[x+dir*1.71,h-2.4,s*2.34],.45);
   beam(brass,[x,h-1.4,s*2.34],[x+dir*1.83,h-2.28,s*2.34],.15);
  }
  // Buildings descend far below both cliff edges, leaving a clear landing line.
  for(let j=0;j<13;j++){
   const X=67+j*2.86,z=s*(9+4.6*Math.sin(j*8)*Math.sin(j*8)),h=-5.9+Math.cos(j*5+s)*3.4;
   round(0x293a5e,X,h-7,z,1.5,14);
   round(ink,X,h+1.84,z,1.73,3.68,true);
   round(brass,X,h,z,1.64,.13);
   for(let k=0;k<3;k++)box(j%3?ivory:brass,X-1.41,h-1.1-k*2,z,.06,1.14,.46);
  }
  for(let i=0;i<3;i++){
   const X=92+i*2.55,z=s*(5+i*3);
   round(slate,X,-4.75,z,1.1,17);
   round(ink,X,6,z,1.37,4.56,true);
   round(brass,X,3.74,z,1.22,.13);
   for(let k=0;k<4;k++)box(brass,X-1.06,2.41-2.08*k,z,.083,1.28,.34);
  }
 }
 // The distant clock sits on a tall masonry drum, outside playable space.
 if(!tower){
 round(ink,104,-8,0,3.35,18);round(brass,104,1,0,3.62,.18);
 for(let i=0;i<20;i++){
  const a=i*tau/20;box(slate,104+3.35*Math.cos(a),-6,3.35*Math.sin(a),.35,14,.35);
 }
 }
 // Two lanterns and a feather crest light on arrival at the belvedere.
 const crest=new T.Group();root.add(crest);crest.position.set(85.29,TOP+1.08,0);
 const seal=batch(crest);
 for(const s of [-1,1])for(let j=0;j<7;j++){
  seal.beam(ivory,[0,.21,s*(.26+.19*j)],[0,.45+.145*j,s*(.6+.19*j)],.067);
 }
 seal.disc(blue,0,.26,0,.42,true);seal.finish();
 art.finish();halos(root,lights);
 wetPaving(tiles.finish().material,lights.map(([x,h,z])=>[x,HIGH-h,CZ-z]));
 const motes=batch(root);
 for(let i=0;i<45;i++){
  const x=69+Math.sin(i*921)*1.7+4.5*(i%2),z=Math.cos(i*723)*3.37;
  motes.box(i%4?blue:ivory,x,Math.sin(i*7)*.68,z,.035,.07,.035,.5,i,.5);
 }
 const glitter=motes.finish();
 let beat=-1,last=-1,arrived=false,aligned=false;
 function render(p,audio,remote=false){
  root.visible=!remote&&p.up<0&&p.x>40;
  if(!root.visible){document.body.classList.remove('lift-off');return;}
  const state=flight.state(p),t=state.time;
  birds.forEach(({root:mesh,sample},i)=>{
   mesh.position.y=state.heights[i];sample((i&&puzzles?state.dive.time:t)+i*.37);
  });
  gauge?.(p,state,audio);
  rise(state.heights[0]);
  glitter.position.y=state.heights[0]+.63;
  const next=Math.floor((state.dive?.direction===-1?state.dive.time:t)*1.5);
  if((state.direction||state.dive?.direction)&&next!==beat)audio.wingbeat();
  beat=next;
  const level=state.heights[0]>.1&&state.heights[0]<.32||(puzzles?state.heights[0]>1.54:state.heights[1]>1.88);
  if(level&&!aligned)audio.chime(state.heights[1]>1?659:494);
  aligned=level;
  if(state.support>=0&&last!==state.support)audio.chime(state.support?587:440);
  last=state.support;
  if(state.saved===2&&!arrived){arrived=true;audio.chime(784);audio.chime(523);}
  crest.visible=arrived&&!tower;
  // The existing jump control catches the same warm light as the ledge
  // only when a frozen surface ahead is within the traveller's jump height.
  const [first,second]=state.heights;
  const reachable=state.support===0?second-first<.6&&(!puzzles||second>1.74):
   state.support===1?TOP-second<.6:p.x>66&&p.x<=EDGE&&Math.abs(first)<.54;
  document.body.classList.toggle('lift-off',p.grounded&&reachable&&!state.direction&&!state.dive?.direction);
  if(state.near){
   document.body.classList.add('resonate');
   document.body.style.setProperty('--held',(100*(state.heights[0]+1.16)/2.75).toFixed(2)+'%');
  }
 }
 function hint(p){
  const s=flight.state(p);
  if(s.support===1)return s.heights[1]<1.67?'按住倒流让脚下的白鸟回升':'松手定格，朝高台助跑跳跃';
  if(s.support===0){
   if(s.heights[0]<1.4)return '按住流动，乘近鸟升到高处再松手';
   return s.heights[1]>2.25?'倒得太远，恢复流动让远鸟降低':'紫环只牵引远鸟，倒流到金色刻度后松手';
  }
  return '近鸟上升时，等翅膀接近崖面，松手跳上去';
 }
 return {...flight,render,hint};
}
