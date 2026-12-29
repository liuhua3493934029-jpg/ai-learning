// Matching brass seams and luminous clock indices connect the time objects.
// The paired bank dials visibly unwind while the player restores the slabs.
import * as T from '../preflight/package/build/three.module.js';
import {batch,tau} from './station-art.mjs';
import {CX,CZ,RADIUS} from './gravity.mjs';
export function resonance(scene,field,reduced,audio){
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
 }
 // Wrap the blind corner with a luminous skirting visible above the traveller.
 inlay.box(brass,26.36,1.6,1.91,.045,.054,1.94);
 inlay.box(brass,28.88,1.6,2.88,5.07,.054,.045);
 // The paired strips bend into the side passage even in the narrow portrait crop.
 for(const s of [-1,1]){
  inlay.box(0xffe4a3,24.64+s*.17,1.135,3.04,.064,.012,6.04);
  inlay.box(0xffe4a3,27.8,1.135,5.94+s*.17,6.3,.012,.064);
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
 const hands=[];
 for(const s of [-1,1]){
  const b=batch(scene);
  b.disc(violet,-.3,1.45,s*1.58,.43,true);
  b.disc(0x64477f,-.31,1.45,s*1.58,.345,true);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   b.box(violet,-.32,1.45+Math.cos(a)*.39,s*1.58+Math.sin(a)*.39,.062,.13,.044,a);
  }
  b.box(violet,-.33,1.61,s*1.58,.048,.32,.056);
  const hand=b.finish();
  // Spin the complete face above the corresponding bank marker.
  hand.geometry.translate(.3,-1.45,-s*1.58);
  hand.position.set(-.3,1.45,s*1.58);
  hands.push(hand);
 }
 const rain=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(108*6),3);
 rain.setAttribute('position',p);
 const column=new T.LineSegments(rain,new T.LineBasicMaterial({color:ice,transparent:true,opacity:.54,depthWrite:false}));
 column.position.set(CX,1.18,CZ);scene.add(column);column.frustumCulled=false;
 let time=0,wasMended=false,wasOpen=false,chargeTone=0,flower=false;
 return (player,dt,g)=>{
  time+=reduced?0:dt;
  const mended=field.get('bridge').time===0;
  for(const {dial,id} of clocks){
   const item=field.get(id);
   dial.visible=player.x>dial.position.x-17&&player.x<dial.position.x+13&&!(id==='bridge'&&mended);
   dial.rotation.y=item.time*2;
   dial.position.y=(id==='bell'?1.17:.05)+(item.direction?.24:item.near?.06+.044*Math.sin(time*4):0);
  }
  for(const hand of hands){
   hand.visible=player.x>-12&&player.x<7;
   hand.rotation.x=field.get('bridge').time*tau/2.8;
   hand.material.color.set(mended?0x91ffaa:0xffffff);
  }
  const lift=field.get('grille').time;
  const open=lift>1.63&&lift<4.37;
  if(mended&&!wasMended)audio.chime(494);
  if(open&&!wasOpen)audio.chime(330);
  const tone=Math.floor(g.charge*4);
  if(tone>chargeTone)audio.chime([0,294,392,494][tone]);
  chargeTone=tone;wasOpen=open;wasMended=mended;
  column.visible=player.x>28;
  if(column.visible){
   for(let i=0;i<108;i++){
    const a=i*2.4,r=RADIUS-.28*Math.sin(i),h=(i*3.51+time*1.17)%11.7;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    p.setXYZ(i*2,x,h,z);p.setXYZ(i*2+1,x,h+.09+g.charge*.54,z);
   }
   p.needsUpdate=true;
  }
  const reverse=!mended&&player.x>-2.55&&player.x<8.55&&Math.abs(player.z)<3.35;
  const flowerTime=field.get('astrolabe').time;
  if(!flower&&flowerTime>=1.8){flower=true;audio.chime(523);audio.chime(784);}
  const flow=g.near||['astrolabe','orrery','grille','bell','fountain'].some(id=>{
   const e=field.get(id);
   return e.near&&!(id==='astrolabe'&&flower)&&!(id==='bell'&&e.time>=2.4)&&!(id==='grille'&&open);
  });
  const held=reverse?1-field.get('bridge').time/2.8:g.near?g.charge:
   field.get('astrolabe').near?flowerTime/1.8:field.get('bell').near?field.get('bell').time/2.4:field.get('grille').near?Math.min(1,lift/1.65):0;
  document.body.style.setProperty('--held',(100*held).toFixed(1)+'%');
  document.body.classList.toggle('resonate',flow&&!reverse);
  document.body.classList.toggle('unwind',reverse);
 };
}
