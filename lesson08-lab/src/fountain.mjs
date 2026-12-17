// Court fountain uses the object's own clock; the fountain and all rain can be
// frozen mid-arc while the traveler, UI and camera stay interactive.
import * as T from '../preflight/package/build/three.module.js';
const TAU=Math.PI*2;
export function makeFountain(scene,R,world,field,{x=-4.90,z=-1.95}={}){
 const group=new T.Group();group.position.set(x,0,z);scene.add(group);
 const rock=new T.MeshStandardMaterial({color:0x747489,roughness:.82});
 const dark=new T.MeshStandardMaterial({color:0x414d67,roughness:.7});
 const copper=new T.MeshStandardMaterial({color:0x77657a,roughness:.56,metalness:.48});
 const waterMat=new T.MeshStandardMaterial({color:0x254f68,roughness:.29,metalness:.40});
 const dropMat=new T.MeshBasicMaterial({color:0x9fc9d8});
 function part(g,m,y){
  const obj=new T.Mesh(g,m);obj.position.y=y;group.add(obj);return obj;
 }
 part(new T.CylinderGeometry(.96,1.03,.17,9),dark,.085);
 part(new T.LatheGeometry([[.883,.145],[.875,.222],[.92,.267],[.94,.29],[.94,.336],[.89,.365],[.82,.344],[.805,.271],[.742,.231]]
  .map(([r,y])=>new T.Vector2(r,y)),32),rock,0);
 const pool=part(new T.CircleGeometry(.803,36),waterMat,.259);pool.rotation.x=-Math.PI/2;
 part(new T.LatheGeometry([[.30,.23],[.27,.29],[.18,.31],[.15,.38],[.13,.67],[.18,.77],[.34,.81],[.36,.86],[.31,.91],[.14,.92],[.095,1.075],[0,1.12]]
   .map(([r,y])=>new T.Vector2(r,y)),24),rock,0);
 const wheel=part(new T.TorusGeometry(.26,.026,8,22),copper,1.08);wheel.rotation.y=-.42;
 const crest=part(new T.IcosahedronGeometry(.104,1),copper,1.06);crest.scale.set(.75,1.25,.75);
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(.024,0),dropMat,64);
 drops.frustumCulled=false;group.add(drops);
 const temp=new T.Object3D(),q=new T.Vector3();
 const aid=new T.Vector3(0,1,0);
 world.createCollider(R.ColliderDesc.cylinder(.16,.94).setTranslation(x,.16,z));
 world.createCollider(R.ColliderDesc.cylinder(.43,.24).setTranslation(x,.70,z));
 let clock=0;
 field.register({id:'fountain',position:{x,y:.73,z},loop:true,length:12,initial:0,sample(t){
  clock=t;
  wheel.rotation.z=t*TAU/12;
  crest.rotation.y=t*TAU/6;
  for(let i=0;i<64;i++){
   const a=(i%8)/8*TAU;
   const u=(t*.75+Math.floor(i/8)*.124+(i%8)*.037)%1;
   const r=.10+.615*u;
   const y=.27+.63*(1-u)+.86*u*(1-u);
   const strength=.62+Math.cos(i*2.873)*.2;
   temp.position.set(r*Math.cos(a),y,r*Math.sin(a));
   q.set(.615*Math.cos(a),-.63+.86*(1-2*u),.615*Math.sin(a)).normalize();
   temp.quaternion.setFromUnitVectors(aid,q);
   temp.scale.set(strength,1.9*strength,strength);temp.updateMatrix();drops.setMatrixAt(i,temp.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 }});
 return {state:()=>clock,anchor:{x,y:.73,z}};
}
