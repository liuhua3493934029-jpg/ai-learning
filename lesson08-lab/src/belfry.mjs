// Everything here uses the inverted street's local coordinates. The landing,
// hand and clock are real meshes. During fitting we project the axle to the HUD.
import * as T from '../preflight/package/build/three.module.js';
import {batch,halos,tau} from './station-art.mjs';
import {BASE,RISE} from './works.mjs';
import {CZ} from './gravity.mjs';
export const DECK=BASE-RISE, CX=118, DIAL=123.15;
const gold=0xffc778,lit=0xffefbf,sky=0x93f8ff,ink=0x101c36,blue=0x293f64,brass=0xa36d42;
const ease=(t,a=0,b=1)=>T.MathUtils.smoothstep(t,a,b);
const at=(a,r,h)=>[CX+r*Math.cos(a),h,r*Math.sin(a)];
export function inHall(p){return p.up<0&&Math.hypot(p.x-CX,p.z-CZ)<7.25;}
function enamel(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024;
 const c=cv.getContext('2d');c.translate(512,512);
 const g=c.createRadialGradient(0,0,30,0,0,506);
 ['#518394','#1a435d','#0e2842','#08142c'].forEach((v,i)=>g.addColorStop(i/3,v));
 c.fillStyle=g;c.beginPath();c.arc(0,0,510,0,tau);c.fill();
 function ring(r,w,color='#f1ca85'){c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();}
 for(const r of [59,68,195,279,287,307,385,430,438,480,489,503])ring(r,r===489?9:2);
 const marks=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 c.textAlign='center';c.textBaseline='middle';c.font='52px Georgia,serif';
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60);c.fillStyle='#ffedb3';
  c.fillRect(-2,-476,4,i%5?20:35);
  if(!(i%5)){
   c.fillText(marks[i/5],0,-386);
   c.beginPath();c.moveTo(0,-76);c.quadraticCurveTo(-107,-202,0,-278);
   c.quadraticCurveTo(107,-202,0,-76);c.strokeStyle='#d9ad6f';c.stroke();
   c.rotate(Math.PI/4);c.fillRect(-233,-233,12,12);
  }
  c.restore();
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function skyline(root){
 const town=batch(root),windows=[batch(root),batch(root),batch(root),batch(root)];
 for(let i=0;i<87;i++){
  const a=i*2.39996,r=15+(i*41%27),h=-5.5-(i*3%11)+Math.cos(17*i)*3;
  if(Math.cos(a)<-.6&&Math.abs(Math.sin(a))<.48)continue;
  const [x,,z]=at(a,r,0),w=1.2+(i%5)*.26;
  town.box(i%2?blue:ink,x,h-8,z,w*2,16,w*2);
  town.round(i%3?0x203554:0x483954,x,h+w,z,w*1.45,w*2.4,true);
  if(i%4===0){
   town.round(ink,x,h+3,z,.55,5);town.round(brass,x,h+6.4,z,.75,2.6,true);
   town.round(gold,x,h+7.7,z,.045,1.4);
  }
  for(let j=0;j<4;j++)for(const s of [-1,1]){
   const b=windows[(i+j)%4],y=h-.75-j*1.35;
   b.box(j%2?gold:lit,x+s*.52,y,z-Math.sign(z)*(w+.01),.27,.65,.05);
   b.box(gold,x-Math.sign(x-CX)*(w+.01),y,z+s*.57,.05,.65,.27);
  }
 }
 town.finish();
 const rows=windows.map(a=>a.finish());
 return count=>rows.forEach((m,i)=>m.visible=i===0||count>=7+i);
}
export function belfry(scene,R,world,field){
 const root=new T.Group();scene.add(root);root.position.set(0,DECK,CZ);root.rotation.x=Math.PI;
 const art=batch(root),lamps=[],town=skyline(root);
 const collider=(shape,x,y,z)=>world.createCollider(shape.setTranslation(x,DECK-y,CZ-z));
 collider(R.ColliderDesc.cylinder(.55,7),CX,-.55,0);
 collider(R.ColliderDesc.cuboid(.55,.38,3.2),112.52,-.38,0);
 art.box(ink,112.52,-.39,0,1.1,.77,6.4);
 const stone=new T.Mesh(new T.CylinderGeometry(7,6.92,1.1,80),new T.MeshBasicMaterial({color:0x253854}));
 stone.position.set(CX,-.55,0);root.add(stone);
 for(let i=0;i<72;i++){
  const a=i*tau/72,b=(i+1)*tau/72;
  for(const r of [1.04,1.18,3.42,5.5,5.64,6.66])
   art.beam(r===3.42?sky:gold,at(a,r,.012),at(b,r,.012),.027);
  art.beam(i%6?brass:lit,at(a,i%6?5.26:1.2,.015),at(a,5.5,.015),i%6?.04:.061);
  if(i%6===0)art.box(sky,...at(a,3.42,.021),.23,.034,.23,0,-a+.785);
  if(i>=30&&i<42)continue;
  for(const y of [.09,.87])art.beam(y>.5?gold:blue,at(a,6.84,y),at(b,6.84,y),y>.5?.059:.19);
  art.round(brass,...at(a,6.84,.44),.047,.86);
  collider(R.ColliderDesc.cuboid(.09,.45,.31).setRotation({x:0,y:Math.sin((a+b)/4),z:0,w:Math.cos((a+b)/4)}),...at((a+b)/2,6.84,.45));
  if(i%6===0){
   for(const [h,r,l,c] of [[.74,.19,1.48,ink],[1.5,.24,.12,brass],[1.85,.16,.6,lit],[2.22,.24,.28,gold]])
    art.round(c,...at(a,6.84,h),r,l,h>2);
   lamps.push([...at(a,6.84,1.84),1.5]);
  }
 }
 for(const s of [-1,1])art.box(lit,114,.015,s*.19,4,.023,.04);
 const dial=new T.Group();dial.position.set(DIAL,3.48,0);root.add(dial);
 const face=new T.Mesh(new T.CircleGeometry(3.26,96),new T.MeshBasicMaterial({map:enamel(),side:T.DoubleSide}));
 face.rotation.y=-Math.PI/2;dial.add(face);
 collider(R.ColliderDesc.cuboid(.16,3.38,3.28),DIAL,3.38,0);
 const trim=batch(dial);
 for(let i=0;i<60;i++){
  const a=i*tau/60;
  trim.box(i%5?brass:gold,0,3.3*Math.cos(a),3.3*Math.sin(a),.31,i%5?.16:.42,.235,a);
 }
 trim.disc(gold,-.106,0,0,.27,true);trim.disc(sky,-.123,0,0,.14);
 trim.finish().material.side=T.DoubleSide;
 function hand(length,w,color,x){
  const b=batch(dial);
  b.box(color,0,length*.39,0,.045,length*1.12,w);
  b.box(color,0,length*.92,0,.063,w*1.95,w*1.95,Math.PI/4);
  b.disc(color,-.051,-length*.16,0,w*1.58,true);
  const m=b.finish();m.material.side=T.DoubleSide;m.position.x=x;return m;
 }
 const hour=hand(1.52,.139,gold,-.04),minute=hand(2.32,.081,lit,-.107);
 // The page reappears as a cyan quill, with an enamel border that remains
 // legible against the brass engraved rings even on a narrow display.
 const quill=batch(dial);
 quill.box(ink,0,1.03,0,.078,3.17,.18);
 quill.box(0x68faff,-.05,1.03,0,.04,3.17,.084);
 for(const sign of [-1,1]){
  quill.beam(sky,[-.056,2.25,0],[-.056,2.53,.147*sign],.072);
  quill.beam(lit,[-.056,2.53,.147*sign],[-.056,2.89,0],.072);
 }
 quill.disc(ink,-.08,0,0,.187);
 quill.disc(sky,-.09,0,0,.135);
 quill.disc(gold,-.08,-.55,0,.14);
 const second=quill.finish();second.material.side=T.DoubleSide;
 halos(second,[[0,2.54,0,.79],[0,0,0,1.08]]);
 const spark=new T.Mesh(new T.IcosahedronGeometry(.042,1),new T.MeshBasicMaterial({color:0xfff1c4}));
 halos(spark,[[0,0,0,.45]]);root.add(spark);
 const core=new T.Group();root.add(core);core.position.set(CX,2.28,0);
 const shells=[];
 for(const s of [-1,1]){
  const half=new T.Group();core.add(half);
  const shell=new T.Mesh(new T.SphereGeometry(1.52,40,24,0,tau,s===1?0:Math.PI/2,Math.PI/2),
   new T.MeshBasicMaterial({color:0x6bcfff,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}));
  half.add(shell);
  const ribs=batch(half);
  for(let i=0;i<48;i++){
   const a=tau*i/48,pt=(v,h)=>[Math.cos(v)*1.53*Math.cos(h),s*1.53*Math.sin(h),Math.sin(v)*1.53*Math.cos(h)];
   ribs.beam(gold,pt(a,0),pt(a+tau/48,0),.041);
   ribs.beam(brass,pt(a,.13),pt(a+tau/48,.13),.022);
   if(i%6===0)for(let j=0;j<10;j++)ribs.beam(j%3?brass:lit,pt(a,j*.157),pt(a,(j+1)*.157),.031);
   if(i%2===0)ribs.box(sky,...pt(a,.068),.045,.074,.045);
  }
  ribs.round(lit,0,s*1.53,0,.14,.18);
  ribs.finish();shells.push(half);
 }
 const orbit=batch(core);
 for(let i=0;i<60;i++){
  const a=tau*i/60;
  orbit.box(i%5?gold:lit,0,1.82*Math.cos(a),1.82*Math.sin(a),.048,i%5?.09:.23,.068,a);
 }
 orbit.disc(gold,0,0,0,1.76,true);
 const ring=orbit.finish();ring.material.side=T.DoubleSide;
 const book=new T.Group();root.add(book);
 const leaves=[-1,1].map(s=>{
  const b=batch(book);
  b.box(0x803634,0,-.055,s*.282,.78,.045,.572);
  b.box(lit,0,0,s*.27,.73,.078,.53);
  for(const x of [-.255,.255])b.box(gold,x,-.082,s*.282,.032,.018,.57);
  for(let i=0;i<7;i++)b.box(i?brass:ink,-.22+.068*i,.043,s*.272,.012,.006,i%3?.36:.26);
  b.box(gold,0,-.09,s*.29,.18,.024,.18,0,.785);
  return b.finish();
 });
 const leaf=batch(root);leaf.box(lit,0,0,0,.74,.018,.54);
 const last=leaf.finish();
 const soul=new T.Group();book.add(soul);halos(soul,[[0,0,0,1.55]]);
 art.finish();halos(root,lamps);
 let ticks=0;
 field.register({id:'celestial',position:{x:CX,y:DECK-1,z:CZ},range:11,sample:t=>ticks=t});
 const handPoint=new T.Vector3();
 function render({p,time,opening,reach,fold,fitting,grab,offset,catchLight,count,midnight,awakeTime,clockSeen,player}){
  root.visible=p.up<0&&p.x>75;
  if(!root.visible)return;
  town(count);
  const leave=clockSeen||count>0;
  core.visible=!leave&&reach<1;
  shells.forEach((h,i)=>{
   h.position.y=(i?1:-1)*opening*.62;h.rotation.y=(i?1:-1)*(ticks*.44+opening*1.7);
  });
  core.scale.setScalar(Math.max(.001,1-reach));
  ring.rotation.set(ticks*.32,.36+opening*.75,.26);
  book.visible=!leave&&fold<.96;
  book.position.set(CX,2.28+Math.sin(time*1.6)*.044,0);
  spark.visible=catchLight>0;
  if(reach>0||spark.visible){
   player.updateMatrixWorld();
   const wrist=player.getObjectByName('rightHand');
   wrist.getWorldPosition(handPoint);root.worldToLocal(handPoint);handPoint.y+=.115;
   book.position.lerp(handPoint,reach);
   spark.position.copy(handPoint);spark.position.y+=1.85*(1-ease(catchLight,0,.74));
   spark.scale.setScalar(.9+.3*ease(catchLight,.72,1));
  }
  book.rotation.z=.55-.37*reach;
  book.scale.setScalar((1.26-.78*reach)*(1-ease(fold,.6,1)));
  leaves.forEach((m,i)=>m.rotation.x=(i?1:-1)*(.17+1.39*(1-opening+ease(fold,0,.43))));
  last.visible=fold>.22&&fold<1&&!count;
  last.position.copy(book.position);
  const rise=ease(fold,.22,.84);
  last.position.y+=rise*1.48;
  last.position.x+=rise*.25;
  last.scale.set(1-ease(fold,.4,.94)*.82,1,1+ease(fold,.46,.9)*2);
  last.rotation.set(-ease(fold,.4,.94)*1.57,0,.93*(1-rise));
  last.material.color.setRGB(1-.55*rise,1,1+rise);
  const seated=midnight>0||count>0;
  const seconds=count?awakeTime:midnight-1;
  second.visible=fitting||seated;
  if(fitting&&!seated){
   second.position.set(-.32,offset?.y??(-1.42+1.42*grab),offset?.z??(-1.63+1.63*grab));
   second.rotation.x=.69*(1-grab)-tau/60;
   second.scale.setScalar(.72+.28*grab);
  }else{
   second.position.set(-.215,0,0);second.rotation.x=tau*seconds/60;second.scale.setScalar(1);
  }
  minute.rotation.x=tau*seconds/3600;hour.rotation.x=tau*seconds/43200;
 }
 return {render};
}
