// Matching brass seams and luminous clock indices connect the time objects.
// Broken circles turn backwards; their missing wedges fill as the bridge mends.
import * as T from '../preflight/package/build/three.module.js';
import {batch,tau} from './station-art.mjs';
import {CX,CZ,RADIUS} from './gravity.mjs';
export function resonance(scene,field,reduced){
 const brass=0xffc270,ice=0x91ebff,violet=0xc0afff;
 const inlay=batch(scene);
 for(const s of [-1,1]){
  for(const [a,b,y,z] of [[-27,-.05,.018,0],[6,14,.018,0],[31,38.4,1.14,5.94]]){
   inlay.box(brass,(a+b)/2,y,z+s*.19,b-a,.022,.033);
  }
  for(const x of [-.3,6.3]){
   inlay.round(0x3c4165,x,.47,s*1.58,.145,.94);
   inlay.round(violet,x,.98,s*1.58,.192,.22);
  }
  // Wrap the blind corner with a luminous skirting visible above the traveller.
  inlay.box(brass,26.52,1.6,.66, .045,.054,4.04);
  inlay.box(brass,28.88,1.6,2.705,4.79,.054,.045);
 }
 inlay.finish();
 const clocks=[];
 function indices(x,y,z,r,id,colour){
  const dial=new T.Group();scene.add(dial);dial.position.set(x,y,z);
  const b=batch(dial);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   b.box(colour,Math.cos(a)*r,0,Math.sin(a)*r,.14,.04,i%3?.048:.15,0,-a);
  }
  b.finish();clocks.push({dial,id});
 }
 for(const [x,y,z,r,id] of [[-8,.05,0,1.29,'fountain'],[-1.35,.05,0,1.04,'bridge'],
  [17.68,.05,0,1.28,'grille'],[34.91,1.17,5.94,1.38,'bell']])
  indices(x,y,z,r,id,id==='bridge'?violet:ice);
 const trail=batch(scene);
 for(let i=0;i<6;i++){
  const a=i*tau/6;
  trail.box(violet,0,Math.cos(a)*.49,Math.sin(a)*.49,.05,.18,.065,a);
 }
 const ghost=trail.finish();ghost.position.set(1.6,.76,0);
 const rain=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(108*6),3);
 rain.setAttribute('position',p);
 const column=new T.LineSegments(rain,new T.LineBasicMaterial({color:ice,transparent:true,opacity:.54,depthWrite:false}));
 column.position.set(CX,1.18,CZ);scene.add(column);column.frustumCulled=false;
 let time=0;
 return (player,dt,g)=>{
  time+=reduced?0:dt;
  const mended=field.get('bridge').time===0;
  for(const {dial,id} of clocks){
   const item=field.get(id);
   dial.visible=player.x>dial.position.x-17&&player.x<dial.position.x+13&&!(id==='bridge'&&mended);
   dial.rotation.y=item.time*2;
   dial.position.y=(id==='bell'?1.17:.05)+(item.direction?.24:item.near?.06+.044*Math.sin(time*4):0);
  }
  ghost.visible=!mended&&player.x>-8&&player.x<3;
  ghost.rotation.x=-time*1.55;ghost.scale.setScalar(.47+.53*field.get('bridge').time/2.8);
  column.visible=player.x>28;
  if(column.visible){
   for(let i=0;i<108;i++){
    const a=i*2.4,r=RADIUS-.28*Math.sin(i),h=(i*3.51+time*1.17)%11.7;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    p.setXYZ(i*2,x,h,z);p.setXYZ(i*2+1,x,h+.09+g.charge*.54,z);
   }
   p.needsUpdate=true;
  }
  const reverse=!mended&&player.x>-2.55&&player.x<3&&Math.abs(player.z)<3.35;
  const flow=g.near||player.up<0&&player.x>54||['grille','bell','fountain'].some(id=>{
   const e=field.get(id);
   return e.near&&!(id==='bell'&&e.time>=2.4)&&!(id==='grille'&&player.x>=19.2);
  });
  document.body.classList.toggle('resonate',flow&&!reverse);
  document.body.classList.toggle('unwind',reverse);
 };
}
