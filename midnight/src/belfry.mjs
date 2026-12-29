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
 // Recessed chapter ring, fine engine turning and the silver minute track.
 for(let i=0;i<96;i++){
  c.save();c.rotate(i*tau/96);c.strokeStyle='#8bd6de38';c.lineWidth=1.5;
  c.beginPath();c.ellipse(0,-169,32,109,0,0,tau);c.stroke();c.restore();
 }
 for(const r of [306,442,494]){
  ring(r,10,'#020b1b');ring(r-4,2,'#986337');ring(r+4,3,'#ffdd90');
 }
 for(const r of [59,68,195,279,287,307,430,438,480,489,503])ring(r,r===489?9:2);
 for(let i=0;i<12;i++){
  c.save();c.rotate(i*tau/12+tau/24);c.fillStyle='#6fded8';
  c.beginPath();c.arc(0,-344,5,0,tau);c.fill();c.restore();
 }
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
// Both flyleaves are cut from one illuminated spread. Only the hinge
// moves, all vellum shading, gilding and engraving is baked once.
function flyleaf(){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=704;
 const c=cv.getContext('2d'),wash=c.createRadialGradient(500,260,0,500,350,646);
 wash.addColorStop(0,'#fff6dd');wash.addColorStop(.76,'#efdfb9');wash.addColorStop(1,'#c58b52');
 c.fillStyle=wash;c.fillRect(0,0,1024,704);
 for(let i=0;i<22;i++){
  c.fillStyle='rgba(101,47,16,'+(.013+i*.0008)+')';c.fillRect(456+i*2,0,112-i*4,704);
 }
 for(const x of [256,768]){
  c.save();c.translate(x,352);c.strokeStyle='#a57239';
  for(const m of [0,7]){c.lineWidth=m?1:3;c.strokeRect(-230+m,-328+m,460-2*m,656-2*m);}
  for(let i=0;i<4;i++){
   c.save();c.scale(i%2?-1:1,i<2?-1:1);c.translate(206,306);
   c.beginPath();c.moveTo(-85,4);c.quadraticCurveTo(2,1,4,-85);c.quadraticCurveTo(11,13,-85,4);c.stroke();
   c.fillStyle='#9a5727';c.rotate(.785);c.fillRect(-6,-6,12,12);c.restore();
  }
  if(x===256){
   for(let j=0;j<6;j++){
    c.save();c.rotate(j*Math.PI/6);c.beginPath();c.ellipse(0,0,132,51,0,0,tau);c.stroke();c.restore();
   }
   for(const r of [19,95,134,148,154]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
   }
   for(let j=0;j<60;j++){
    c.rotate(tau/60);c.fillStyle='#805029';c.fillRect(-1.5,-147,3,j%5?5:12);
    if(j%15===0){c.beginPath();c.moveTo(-13,0);c.lineTo(0,-103);c.lineTo(13,0);c.fill();}
   }
   c.fillRect(-1,-245,2,78);c.fillRect(-1,167,2,78);
  }else{
   c.fillStyle='#88532b';c.fillRect(-80,-228,160,6);
   for(let j=0;j<17;j++){
    c.fillStyle=j%6===0?'#59422f':'#af8253';
    for(let k=0;k<(j%6===5?3:6);k++)c.fillRect(-166+k*56,-170+j*22,37+(k+j*7)%13,3);
   }
   c.rotate(.785);c.fillRect(152,152,18,18);
  }
  c.restore();
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}
// Prelit radial stonework. Light spills and occlusion are stable underneath
// the rotating rings and independent of device pixel density.
function marble(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024;
 const c=cv.getContext('2d');c.translate(512,512);
 const pool=(x,y,r,a,b)=>{
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 };
 c.fillStyle='#0e182a';c.fillRect(-512,-512,1024,1024);
 for(const [r,R,n] of [[0,85,1],[88,151,12],[153,248,24],[252,343,36],[346,399,36],[414,481,48],[484,512,48]]){
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   c.beginPath();c.arc(0,0,R,a,b);c.arc(0,0,r,b,a,true);c.closePath();
   c.fillStyle=['#2c4260','#203855','#263b56','#21354f'][(i*17+r)%4];
   c.fill();c.strokeStyle='#82aac553';c.lineWidth=1.8;c.stroke();
  }
 }
 for(let i=0;i<12;i++){
  c.rotate(tau/12);
  pool(465,0,145,'#ffbb6a89','#cf935400');
  c.save();c.rotate(tau/24);
  c.fillStyle='#a78859';c.beginPath();c.moveTo(92,0);c.lineTo(180,-8);
  c.lineTo(225,0);c.lineTo(180,8);c.closePath();c.fill();c.restore();
 }
 pool(0,0,245,'#95f5ffd9','#3ea4b300');
 pool(0,0,109,'#ffe3a198','#ffd87400');
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function skyline(root){
 const town=batch(root),windows=[batch(root),batch(root),batch(root),batch(root)];
 for(let i=0;i<87;i++){
  const a=i*2.39996,r=15+(i*41%27),h=-5.5-(i*3%11)+Math.cos(17*i)*3;
  if(Math.cos(a)<-.6&&Math.abs(Math.sin(a))<.48)continue;
  const [x,,z]=at(a,r,0),w=1.2+(i%5)*.26;
  town.box(i%2?blue:ink,x,h-8,z,w*2,16,w*2);
  town.box(0x354762,x,h-.21,z,w*2.12,.29,w*2.12);
  if(i%3===0)town.box(brass,x,h-.37,z,w*2.13,.055,w*2.13);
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
 const stone=new T.Mesh(new T.CylinderGeometry(7,6.92,1.1,80),new T.MeshBasicMaterial({map:marble()}));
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
   for(const [y,r,h,c] of [[.12,.33,.24,blue],[.27,.28,.08,brass],[1.33,.23,.07,gold],[2.12,.248,.07,brass],[2.39,.04,.26,brass]])
    art.round(c,...at(a,6.84,y),r,h);
   for(const t of [-.13,.13]){
    const [x,y,z]=at(a,6.84,1.84);art.round(brass,x,y,z+t,.023,.63);
   }
   lamps.push([...at(a,6.84,1.84),2.14]);
  }
 }
 for(const s of [-1,1])art.box(lit,114,.015,s*.19,4,.023,.04);
 const dial=new T.Group();dial.position.set(DIAL,3.48,0);root.add(dial);
 const face=new T.Mesh(new T.CircleGeometry(3.26,96),new T.MeshBasicMaterial({map:enamel(),side:T.DoubleSide}));
 face.rotation.y=-Math.PI/2;dial.add(face);
 collider(R.ColliderDesc.cuboid(.16,3.38,3.28),DIAL,3.38,0);
 const trim=batch(dial);
 // Stepped brass bezel and a pair of carved piers carry the weight of the dial.
 for(const s of [-1,1]){
  const z=s*2.48;
  trim.box(ink,.13,-2.56,z,.46,1.8,.52);
  trim.box(blue,-.10,-2.56,z,.06,1.8,.39);
  trim.box(brass,-.145,-2.56,z,.05,1.8,.086);
  for(const y of [-3.32,-3.05,-2.14])trim.box(gold,.035,y,z,.53,.086,.61);
 }
 trim.disc(0x855130,-.02,0,0,3.34,true);
 trim.disc(0xffdc95,-.035,0,0,3.26,true);
 trim.disc(0x60391f,-.043,0,0,3.21,true);
 trim.disc(0xca944e,-.057,0,0,3.18,true);
 for(let i=0;i<60;i++){
  const a=i*tau/60;
  if(i%5===0){
   trim.box(ink,-.168,3.32*Math.cos(a),3.32*Math.sin(a),.051,.245,.18,a);
   trim.box(sky,-.201,3.32*Math.cos(a),3.32*Math.sin(a),.024,.092,.092,a+.786);
  }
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
   new T.MeshBasicMaterial({color:0x6bcfff,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}));
  // A glass edge, using the existing shell pass rather than a reflection map.
  shell.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying float limb;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    limb=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz))),2.);
   `);
   shader.fragmentShader='varying float limb;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a+=limb*.63;
    outgoingLight+=vec3(.43,.68,.75)*limb;
    #include <opaque_fragment>
   `);
  };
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
 const ring=orbit.finish();ring.material.side=T.DoubleSide;ring.material.transparent=true;ring.material.depthWrite=false;
 const book=new T.Group();root.add(book);
 const parchment=flyleaf();
 const leaves=[-1,1].map(s=>{
  const b=batch(book);
  b.box(0x803634,0,-.055,s*.282,.78,.045,.572);
  b.box(lit,0,0,s*.27,.73,.078,.53);
  for(const x of [-.255,.255])b.box(gold,x,-.082,s*.282,.032,.018,.57);
  for(const y of [-.03,-.01,.01,.03])b.box(0xd89e59,0,y,s*.27,.732,.005,.532);
  for(const x of [-.36,.36])b.box(gold,x,-.049,s*.539,.064,.048,.052);
  b.box(gold,0,-.09,s*.29,.18,.024,.18,0,.785);
  const cover=b.finish();
  const g=new T.PlaneGeometry(.532,.732);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,.5*uv.getX(i)+(s>0?.5:0));
  const page=new T.Mesh(g,parchment);
  page.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
   new T.Vector3(0,0,1),new T.Vector3(1,0,0),new T.Vector3(0,1,0)));
  page.position.set(0,.042,s*.27);cover.add(page);
  return cover;
 });
 const leaf=batch(root);leaf.box(lit,0,0,0,.74,.018,.54);
 for(const side of [-1,1]){
  leaf.box(brass,0,.011,.245*side,.704,.004,.01);
  leaf.box(brass,.35*side,.011,0,.01,.004,.5);
 }
 for(let i=0;i<9;i++)leaf.box(brass,-.25+i*.062,.011,0,.012,.005,.29+(i%3)*.042);
 const last=leaf.finish();
 const soul=new T.Group();book.add(soul);halos(soul,[[0,0,0,1.55]]);
 art.finish();halos(root,lamps);
 let ticks=0;
 field.register({id:'celestial',position:{x:CX,y:DECK-1,z:CZ},range:11,sample:t=>ticks=t});
 const handPoint=new T.Vector3();
 function render({p,remote,time,opening,reach,fold,fitting,grab,offset,catchLight,count,midnight,awakeTime,clockSeen,player}){
  root.visible=!remote&&p.up<0&&p.x>75;
  if(!root.visible)return;
  town(count);
  const leave=clockSeen||count>0;
  const part=ease(reach,0,.53);
  core.visible=!leave&&part<1;
  shells.forEach((h,i)=>{
   h.position.y=(i?1:-1)*opening*.62+part*1.18;h.rotation.y=(i?1:-1)*(ticks*.44+opening*1.7);
  });
  for(const half of shells)half.scale.setScalar(1-part);
  ring.material.opacity=1-part;
  ring.rotation.set(ticks*.32,.36+opening*.75,.26);
  book.visible=!leave&&fold<.65;
  book.position.set(CX-1.05*reach,2.28+.37*reach+Math.sin(time*1.6)*.044*(1-reach),0);
  soul.visible=reach<.32;
  spark.visible=catchLight>0;
  if(spark.visible){
   player.updateMatrixWorld();
   const wrist=player.getObjectByName('rightHand');
   wrist.getWorldPosition(handPoint);root.worldToLocal(handPoint);handPoint.y+=.115;

   spark.position.copy(handPoint);spark.position.y+=1.85*(1-ease(catchLight,0,.74));
   spark.scale.setScalar(.9+.3*ease(catchLight,.72,1));
  }
  book.rotation.z=.55+(Math.PI/2-.55)*ease(reach,0,.79);
  const vanish=ease(fold,.22,.65);
  book.position.y-=vanish*.38;
  book.scale.setScalar(1.26*(1-vanish));
  leaves.forEach((m,i)=>m.rotation.x=(i?1:-1)*((.17+1.39*(1-opening))*(1-ease(reach,0,.85))-1.42*ease(fold,.09,.51)));
  const rise=ease(fold,.07,.87);
  last.visible=fold>.035&&fold<.9&&!count;
  last.position.set(CX-1.13+(DIAL-CX+.81)*rise,2.65+1.33*Math.sin(rise*Math.PI)+.11*rise,.34-1.52*rise);
  last.scale.set(.97-.85*rise,1,1.2+rise*2.4);
  last.rotation.set(-rise*.985,0,Math.PI/2);
  last.scale.multiplyScalar(1-ease(fold,.858,.91));
  last.material.color.setRGB(1-.55*rise,1,1+rise);
  const seated=midnight>0||count>0;
  const seconds=count?awakeTime:midnight-1;
  second.visible=fitting||seated||fold>.84;
  if((fitting||fold>.84)&&!seated){
   second.position.set(-.32,offset?.y??(-1.42+1.42*grab),offset?.z??(-1.63+1.63*grab));
   second.rotation.x=.69*(1-grab)-tau/60;
   second.scale.setScalar((.72+.28*grab)*(fold?ease(fold,.84,.94):1));
  }else{
   second.position.set(-.215,0,0);second.rotation.x=tau*seconds/60;second.scale.setScalar(1);
  }
  minute.rotation.x=tau*seconds/3600;hour.rotation.x=tau*seconds/43200;
 }
 return {render};
}
