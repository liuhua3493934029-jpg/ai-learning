// A small, inset water window in the existing mesh. No second sea sphere,
// RTT, flat screen overlay or transparent objects behind transparent water.
import * as T from '../phase1/vendor/three.module.js';
import {build} from './model.js';
const {cos,sin,PI}=Math,TAU=2*PI;
const {smoothstep}=T.MathUtils;
const mode=new URLSearchParams(globalThis.location?.search||'').get('ocean');
export const surfaceOnly=mode==='shoal', coastTrial=surfaceOnly||mode==='dive';
export const bellName='浅礁 · 水镜钟';
export const bellAnchor=[.846,-.33,.168];
const brass=0xffb33c, blue=0x195078,teal=0x348994,ivory=0xffefb3;
const painted=(b,name)=>{
 const g=b.flush(),c=g.attributes.color,n=g.attributes.normal;
 const p=g.attributes.position;
 for(let i=0;i<c.count;i++){
  let light=.68+.33*n.getY(i)+.22*n.getZ(i)-.17*n.getX(i);
  if(p.getY(i)<-.639&&p.getY(i)>-.74){
   // Break the artificial circular outline of the submerged sandbanks.
   const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),d=Math.hypot(x,z);
   if(d>.8&&d<1.5){
    const k=1+.071*sin(4*a)+.103*cos(3*a+.3)+.044*cos(7*a);
    p.setX(i,x*k);p.setZ(i,z*k);
    light*=.78+.161*sin(3*a-.8)+.059*cos(6*a);
   }
  }
  c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light*1.06);
 }
 g.deleteAttribute('normal');
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));m.name=name;return m;
};
function oldPost(){
 const b=build();
 // Bowl under a thick, completely opaque rim. Sand path and column shadows
 // carry the envelope motif of the old post office at a readable scale.
 b.drum(0x175f7b,0,-.77,0,2.31,2.32,.16,32);
 b.drum(0x2b9b9e,0,-.695,0,1.22,1.31,.06,28);
 b.drum(0xa9d4ad,0,-.661,0,.91,1.01,.043,24);
 for(let j=0;j<13;j++){
  const a=j*2.4,l=.54+.23*cos(a*4),x=l*cos(a),w=l*sin(a);
  b.rock(j%3?0x6bb6a2:0xffe0a6,x,-.643,w,.12+.047*cos(a*6),.021,.064+.035*sin(a*4),[0,-a,0]);
 }
 b.rock(0x57a898,-.12,-.635,-.32,1.34,.024,.46);
 for(let i=0;i<7;i++)b.box(i%2?0xffde96:0xcde5ad,-.15+.046*sin(i),-.633,i*.122-.23,.29,.018,.099,[0,i*.035,0]);
 const c=-.16,r=.283,z=-.37;
 for(const x of [c-r,c+r,-.81]){
  b.drum(blue,x,-.481,z,.077,.088,.336,7);
  b.drum(teal,x,-.338,z,.093,.099,.069,7);
  b.drum(brass,x,-.373,z,.09,.092,.029,7);
  b.drum(teal,x,-.613,z,.107,.12,.079,7);
 }
 for(let i=0;i<11;i++){
  const a=(i+.5)*PI/11;
  b.box(i===5?ivory:i%2?0x5fbfaf:0x2a858d,c+r*cos(a),-.324+.213*sin(a),z,.103,.093,.131,[0,0,a]);
 }
 // Tilt the gilded air-mail seal upwards for the view from above the sea.
 b.box(blue,c,-.231,z+.088,.336,.218,.045,[-.56,0,0]);
 b.box(ivory,c,-.209,z+.111,.299,.184,.033,[-.56,0,0]);
 for(const s of [-1,1])b.line(0xc94832,[c+.143*s,-.118,z+.098],[c,-.212,z+.154],.016);
 for(let i=0;i<18;i++){
  const a=i*2.4,l=.87+.29*sin(i*1.05)**2,x=l*cos(a),w=l*sin(a),h=.198+.101*sin(a*2);
  b.rock(i%2?0x368c91:0x23778b,x,-.57,w,.32,h,.321);
  if(i%3===0||Math.hypot(x-bellAnchor[0],w-bellAnchor[2])<.32)continue;
  for(let j=-1;j<=1;j++){
   const q=a+.59*j,cy=-.42+h*.43-.04*Math.abs(j);
   b.line(i%3===1?0xff8b69:0xffc465,[x,-.54,w],[x+.141*cos(q),cy,w+.141*sin(q)],.025);
   b.rock(ivory,x+.141*cos(q),cy,w+.141*sin(q),.072,.063,.072);
  }
 }
 return painted(b,'浅礁 · 拱廊与珊瑚');
}
function bell(){
 const b=build();
 b.drum(blue,0,-.224,0,.16,.19,.162,10);
 b.drum(brass,0,-.06,0,.155,.196,.202,12);
 b.ball(0xff792e,0,.03,0,.33,.305,.33);
 b.drum(ivory,0,.041,0,.171,.175,.036,12);
 b.drum(blue,0,.181,0,.067,.088,.058,8);
 b.rock(0x92ffff,0,.222,0,.103,.075,.103);
 for(let j=0;j<6;j++){
  const a=j*PI/3;
  b.rock(blue,.159*sin(a),-.031,.159*cos(a),.094,.11,.094);
 }
 const o=painted(b,bellName);o.position.set(...bellAnchor);return o;
}
function turtle(){
 const b=build();
 b.rock(0x198576,0,0,0,.311,.12,.235);
 b.rock(0x7abf62,0,.039,0,.24,.092,.178);
 b.rock(0xa3cc75,.164,.016,0,.113,.086,.078);
 for(const side of [-1,1]){
  b.rock(blue,.181,.027,.032*side,.036,.021,.021);
  b.rock(0x25a281,.053,-.008,side*.139,.08,.029,.155,[0,.43*side,0]);
  b.rock(0x42b188,-.113,-.005,side*.077,.073,.024,.095,[0,-.61*side,0]);
 }
 return painted(b,'浅礁 · 绿蠵龟');
}
function school(){
 const b=build();
 b.rock(0xffb734,0,0,0,.153,.057,.059);
 b.rock(ivory,-.081,0,0,.049,.026,.084);
 const base=painted(b,'浅礁 · 迎潮鱼群');
 const o=new T.InstancedMesh(base.geometry,base.material,9);o.name=base.name;
 o.boundingSphere=new T.Sphere(new T.Vector3(0,-.19,.19),1.23);
 o.instanceMatrix.setUsage(T.DynamicDrawUsage);return o;
}
export function makeShoal(parent){
 const root=new T.Group(),post=oldPost(),bronze=bell(),green=turtle(),fins=school();
 root.add(post,bronze,green,fins);parent.add(root);root.visible=false;
 const center=new T.Vector3().setFromMatrixPosition(parent.matrix),axis=center.clone().normalize();
 const view=new T.Vector3(),m=new T.Matrix4();
 let last=-Infinity;
 return Object.assign(function(t,dive,inside,camera,height){
  if(inside||dive>=.53||!camera){root.visible=false;return 0;}
  const distance=view.copy(camera.position).sub(center).length();
  const ppm=height*camera.projectionMatrix.elements[5]/(2*distance);
  const facing=view.dot(axis)/distance;
  // Never open a view through the globe at grazing angles or from behind.
  const light=smoothstep(ppm,15,34)*smoothstep(facing,.28,.57)*(1-smoothstep(dive,.44,.53));
  root.visible=light>.006;
  if(!root.visible){last=-Infinity;return 0;}
  if(t-last>=(ppm<38?1/12:1/40)||last>t){
   last=t;
   const a=t*.51,x=.48*sin(a),z=.376+.214*cos(a);
   green.position.set(x,-.17+.014*cos(a*3),z);
   green.rotation.set(0,Math.atan2(.214*sin(a),.48*cos(a)),.055*sin(a*5));
   for(let i=0;i<fins.count;i++){
    const u=t*.82-i*.164,l=.62+.042*(i%3);
    m.makeRotationY(Math.atan2(-.113*cos(u),.48*sin(u)));
    m.setPosition(-.09-.48*cos(u),-.13-.018*(i%3),-.693+l*.166*sin(u)+.057*(i%3));
    fins.setMatrixAt(i,m);
   }
   fins.instanceMatrix.needsUpdate=true;
  }
  return .81*light;
 },{root});
}
