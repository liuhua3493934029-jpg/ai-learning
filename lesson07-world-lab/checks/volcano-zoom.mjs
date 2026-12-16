// Optical shoulder regression from independent QA. Probe a ring of ground
// rays when 3.53x scale enters the close-focus lens on a portrait viewport.
import assert from 'node:assert/strict';
const src=f=>import(new URL('../dist/'+f,import.meta.url));
const T=await src('phase1/vendor/three.module.js'),{createControls}=await src('phase1/controls.js'),{desertLens}=await src('desert.js'),{canalLens}=await src('canal.js'),{polarLens}=await src('polar.js'),{volcanoLens}=await src('volcano.js'),{sphereNormal}=await src('zones.js');
const w=390,h=844,dom={style:{},setAttribute(){},getAttribute(){},addEventListener(){},removeEventListener(){}},c=new T.PerspectiveCamera(Math.max(39,Math.atan(Math.tan(.35)*h/w)*360/Math.PI),w/h,.12,160);
const input=createControls(c,dom,{radius:10,maxRadius:14.4,lens:(n,p,a)=>Math.max(desertLens(n,p,a),canalLens(n,p,a),polarLens(n,p,a),volcanoLens(n,p,a))});
const p0=sphereNormal(-168,-32),north=new T.Vector3(0,1,0),east=north.cross(p0).normalize(),south=east.clone().cross(p0),cast=new T.Raycaster(),sphere=new T.Sphere(new T.Vector3(),10),log=[];
for(let dir=0;dir<360;dir+=22.5)for(let l=13;l<=32;l+=2)for(let [x,y]of [[.73,.44],[.32,.44],[.69,.59],[.37,.58],[.5,.40],[.5,.63],[.81,.48],[.23,.49]]){
 const n=p0.clone().multiplyScalar(1/Math.tan(l*Math.PI/180)).addScaledVector(east,Math.cos(dir*Math.PI/180)).addScaledVector(south,Math.sin(dir*Math.PI/180)).normalize();
 input.focus(n,3.53,true);for(let i=0;i<28;i++)input.update(1/20);
 const a=new T.Vector2(x*2-1,1-y*2);cast.setFromCamera(a,c);const p=cast.ray.intersectSphere(sphere,new T.Vector3());if(!p)continue;
 input.zoomBy(1.31,a);
 let err=0;for(let i=0;i<45;i++){input.update(1/60);const b=p.clone().project(c);err=Math.max(err,Math.hypot((b.x-a.x)*w/2,(b.y-a.y)*h/2))}
 log.push([err,dir,l,x,y]);
}
assert.equal(log.length,1280);
const peak=Math.max(...log.map(row=>row[0]));
assert(peak<1.5,'volcano ground-ray drift: '+peak+'px');
console.log({samples:log.length,maximumDriftCssPx:peak});
input.dispose();
