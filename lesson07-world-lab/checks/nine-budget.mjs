// Deterministic cross-build comparison. Includes settle time, but separates
// settled poses from the transitions. CPU geometry census, not GPU or FPS.
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {existsSync} from 'node:fs';
const dist = path.resolve(process.argv[2] || 'dist');
const from = file => import(pathToFileURL(path.join(dist,file+'.js')));
const T=await from('phase1/vendor/three.module'), {createControls}=await from('phase1/controls'),
 {createWorld}=await from('world-lab'), {sphereNormal}=await from('zones'),
 {STOPS,createJourney}=await from('journey');
const lenses=[];
for (const id of ['canal','polar','desert','volcano']) {
 if (existsSync(path.join(dist,id+'.js'))) lenses.push((await from(id))[id+'Lens']);
}
const width=390,height=844,dt=1/60,scene=new T.Scene(),group=new T.Group();
const camera=new T.PerspectiveCamera(2*Math.atan(Math.tan(.35)*height/width)*180/Math.PI,width/height,.12,160);
const canvas={style:{},setAttribute(){},getAttribute(){},addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({width,height,left:0,top:0})};
scene.add(group);
const world=createWorld(group,{load:1});
const controls=createControls(camera,canvas,{radius:world.radius,maxRadius:world.maxRadius,lens:(...args)=>Math.max(1,...lenses.map(f=>f(...args)))});
const j=createJourney({camera,canvas,input:controls,renderer:{setClearColor(){}},scene});
const frustum=new T.Frustum(),matrix=new T.Matrix4(),buffers=new Set(),phases={};
group.traverse(o=>{
 if(!o.geometry)return;
 for(const a of [...Object.values(o.geometry.attributes),o.geometry.index,o.instanceMatrix,o.instanceColor]){
  if(a?.array)buffers.add(a.array.buffer);
 }
});
let time=0;
function advance(){
 const transit=j.step(dt);
 world.update(dt,time+=dt,camera,height,transit);
 assert(camera.matrixWorld.elements.every(Number.isFinite));
}
function measure(key,count=60){
 let draws=0,tris=0,maxDraws=0,maxTris=0;
 for(let f=0;f<count;f++){
  advance();scene.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let a=0,b=0;
  group.traverseVisible(o=>{
   if(!o.isMesh || o.isInstancedMesh&&!o.count || o.frustumCulled&&!frustum.intersectsObject(o))return;
   const g=o.geometry,range=Math.min((g.index?.count??g.attributes.position.count)-g.drawRange.start,g.drawRange.count);
   if(range>0){a++;b+=range/3*(o.isInstancedMesh?o.count:1)}
  });
  assert(a>0&&b>0);
  draws+=a;tris+=b;maxDraws=Math.max(maxDraws,a);maxTris=Math.max(maxTris,b);
 }
 phases[key]={draws:+(draws/count).toFixed(2),tris:Math.round(tris/count),maxDraws,maxTris};
}
const settle=()=>{for(let i=0;i<145;i++)advance()};
settle();measure('wide');
for (const [name,lon,lat,z] of [['bridge',-1.4,4.3,2.72],['desert',128,-47,3.77],['volcano',-168,-32,3.76],['polar',169,68,3.79]]) {
 controls.focus(sphereNormal(lon,lat),z,true);
 settle();measure(name);
}
j.goTo(2);settle();measure('reef');j.enter(.96);measure('waterline');measure('deep');
assert(j.data().inside);j.leave();settle();
for (const n of [7,8]){
 if(!STOPS[n])continue;
 j.goTo(n);settle();const start=camera.position.clone(),rot=camera.quaternion.clone();
 j.next();assert.equal(j.data().excursion,STOPS[n].id);measure(STOPS[n].id+'-tour',840);
 assert.equal(j.data().selected,n);assert(j.data().reached);assert(!j.data().excursion);
 assert(start.distanceTo(camera.position)<.02);assert(rot.angleTo(camera.quaternion)<.01);
}
j.dispose();controls.dispose();world.dispose();assert(!group.children.length);
console.log(JSON.stringify({scope:'Node 390x844 projected mesh estimates only, load=1, 60Hz, 60 frames after 145 steps per pose; waterline 60 frames from entry; tours 840 frames each; no GPU estimates',
 bufferBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0),phases},null,2));
