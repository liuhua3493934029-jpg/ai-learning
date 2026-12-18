// Court fountain uses the object's own clock; the fountain and all rain can be
// frozen mid-arc while the traveler, UI and camera stay interactive.
import * as T from '../preflight/package/build/three.module.js';
const TAU=Math.PI*2;
export function makeFountain(scene,R,world,field,{x=-4.90,z=-1.95,arrival=false}={}){
 const group=new T.Group();group.position.set(x,0,z);scene.add(group);
 const time={value:0};
 let wheel,crest;
 if(arrival){
  ({wheel,crest}=orrery(part,time));
 }else{
  const rock=new T.MeshStandardMaterial({color:0x747489,roughness:.82});
  const dark=new T.MeshStandardMaterial({color:0x414d67,roughness:.7});
  const copper=new T.MeshStandardMaterial({color:0x77657a,roughness:.56,metalness:.48});
  const waterMat=new T.MeshStandardMaterial({color:0x254f68,roughness:.29,metalness:.40});
  part(new T.CylinderGeometry(.96,1.03,.17,9),dark,.085);
  part(new T.LatheGeometry([[.883,.145],[.875,.222],[.92,.267],[.94,.29],[.94,.336],[.89,.365],[.82,.344],[.805,.271],[.742,.231]]
   .map(([r,y])=>new T.Vector2(r,y)),32),rock,0);
  const pool=part(new T.CircleGeometry(.803,36),waterMat,.259);pool.rotation.x=-Math.PI/2;
  part(new T.LatheGeometry([[.30,.23],[.27,.29],[.18,.31],[.15,.38],[.13,.67],[.18,.77],[.34,.81],[.36,.86],[.31,.91],[.14,.92],[.095,1.075],[0,1.12]]
    .map(([r,y])=>new T.Vector2(r,y)),24),rock,0);
  wheel=part(new T.TorusGeometry(.26,.026,8,22),copper,1.08);wheel.rotation.y=-.42;
  crest=part(new T.IcosahedronGeometry(.104,1),copper,1.06);crest.scale.set(.75,1.25,.75);
 }
 function part(g,m,y){
  const obj=new T.Mesh(g,m);obj.position.y=y;group.add(obj);return obj;
 }
 const dropMat=new T.MeshBasicMaterial({color:arrival?0xb1edff:0x9fc9d8});
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(.024,0),dropMat,arrival?112:64);
 drops.frustumCulled=false;group.add(drops);
 const temp=new T.Object3D(),q=new T.Vector3();
 const aid=new T.Vector3(0,1,0);
 world.createCollider(R.ColliderDesc.cylinder(.16,.94).setTranslation(x,.16,z));
 world.createCollider(R.ColliderDesc.cylinder(.43,.24).setTranslation(x,.70,z));
 field.register({id:'fountain',position:{x,y:.73,z},loop:true,length:12,initial:0,sample(t){
  time.value=t;
  wheel.rotation.z=t*TAU/12;
  crest.rotation.y=t*TAU/6;
  for(let i=0;i<drops.count;i++){
   const a=(i%8)/8*TAU;
   const u=(t*.75+Math.floor(i/8)*(arrival?1/14:.124)+(i%8)*.037)%1;
   const arc=arrival?(i%2?2.65:1.66):.86;
   const rise=arrival ? .72 : .63;
   const r=.10+.615*u;
   const y=.27+rise*(1-u)+arc*u*(1-u);
   const strength=.62+Math.cos(i*2.873)*.2;
   temp.position.set(r*Math.cos(a),y,r*Math.sin(a));
   q.set(.615*Math.cos(a),-rise+arc*(1-2*u),.615*Math.sin(a)).normalize();
   temp.quaternion.setFromUnitVectors(aid,q);
   temp.scale.set(strength,(arrival?3.1:1.9)*strength,strength);temp.updateMatrix();drops.setMatrixAt(i,temp.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 }});
 return {state:()=>time.value,anchor:{x,y:.73,z}};
}

// An astrolabe supported by a stepped bronze and bluestone bowl. Supply a
// colour at each change in radius, keeping all the masonry in a single draw.
function orrery(part,time) {
 const brass=0xebad60,patina=0x497080,stone=0x727f97,blue=0x314160;
 const profile=[
  [1.01,0,blue],[1.01,.093,stone],[.975,.13,stone],[.92,.14,blue],
  [.92,.17,brass],[.913,.181,brass],[.90,.19,patina],[.90,.272,patina],
  [.935,.289,brass],[.954,.302,brass],[.96,.33,stone],[.914,.378,stone],
  [.836,.378,stone],[.81,.365,brass],[.805,.34,blue],[.804,.23,blue],
  [.30,.23,blue],[.30,.33,patina],[.265,.38,brass],[.237,.393,brass],
  [.17,.408,patina],[.133,.65,blue],[.174,.695,brass],[.174,.74,brass],
  [.212,.792,patina],[.357,.836,patina],[.39,.88,brass],[.39,.90,brass],
  [.32,.916,blue],[.214,.925,blue],[.131,.96,brass],[.117,1.074,brass],
  [.079,1.105,patina],[.081,1.208,brass],[0,1.21,brass]
 ];
 const bowl=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32);
 const colors=[];
 for(let i=0;i<bowl.attributes.position.count;i++){
  const [,y,col]=profile[i%profile.length];
  const c=new T.Color(col);
  if(y>.18&&y<.28&&Math.floor(i/profile.length)%2)c.multiplyScalar(.48);
  colors.push(c.r,c.g,c.b);
 }
 bowl.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 part(bowl,new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.21}),0);

 const water=new T.MeshBasicMaterial({color:0xffffff});
 water.onBeforeCompile=shader=>{
  shader.uniforms.flowTime=time;
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec2 pool;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\npool=position.xy;');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec2 pool;\nuniform float flowTime;')
   .replace('#include <color_fragment>',`
    float r=length(pool);
    float arc=atan(pool.y,pool.x);
    float phase=flowTime*6.2831853;
    float wave=sin(phase*2. + r*47.+.75*sin(arc*8.));
    float sparkle=pow(max(wave,0.),6.);
    float rim=1.-smoothstep(.0,.16,abs(r-.692));
    diffuseColor.rgb=mix(vec3(.016,.066,.14),vec3(.03,.35,.49),rim*.8+.17*wave);
    diffuseColor.rgb+=vec3(.17,.58,.72)*sparkle*(.28+rim*.72);
    diffuseColor.rgb+=vec3(.066,.27,.41)*smoothstep(.765,.817,r);
   `);
 };
 const pool=part(new T.CircleGeometry(.807,40),water,.314);pool.rotation.x=-Math.PI/2;
 const metal=new T.MeshStandardMaterial({color:brass,emissive:0x774821,metalness:.42,roughness:.36});
 const wheel=part(new T.TorusGeometry(.365,.023,6,40),metal,1.56);wheel.rotation.y=-1.15;
 const meridian=new T.Mesh(new T.TorusGeometry(.302,.013,5,36),metal);
 meridian.rotation.y=.92;wheel.add(meridian);
 const crest=part(new T.OctahedronGeometry(.176),new T.MeshStandardMaterial({
   color:0x8bf7ff,emissive:0x268da3,roughness:.24,flatShading:true
 }),1.56);
 crest.scale.set(.68,1.42,.68);
 return {wheel,crest};
}
