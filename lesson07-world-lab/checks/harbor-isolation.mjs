// Node geometry/lifecycle checks (not browser/GPU FPS).
// sh build.sh && node checks/harbor-isolation.mjs
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {sphereNormal} from '../dist/zones.js';
import {skyCenter,skyEye} from '../dist/sky-camera.js';
const pairs=[false,true].map(harborUpgrade=>{
 const group=new T.Group();
 return {group,w:createWorld(group,{interactive:true,harborUpgrade})};
});
const cam=new T.PerspectiveCamera(75,390/844,.12,160);
const frustum=new T.Frustum(),proj=new T.Matrix4();
function pose(lon,lat,r,look) {
 const n=sphereNormal(lon,lat);
 cam.position.copy(n).multiplyScalar(r);cam.up.set(0,1,0);
 cam.lookAt(look??n.clone().multiplyScalar(6));cam.updateMatrixWorld();
 frustum.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
}
function totals(group){
 let draws=0,tris=0;
 group.updateMatrixWorld(true);
 group.traverseVisible(o=>{
  if(!o.isMesh||o.frustumCulled&&!frustum.intersectsObject(o))return;
  const g=o.geometry, m=o.isInstancedMesh?o.count:1, n=Math.min((g.index?.count??g.attributes.position?.count??0)-g.drawRange.start,g.drawRange.count);
  if(m&&n>0){draws++;tris+=m*n/3;}
 });
 return [draws,tris];
}
function compare(t,transit){
 const [a,b]=pairs.map(({group,w})=>{w.update(1/60,t,cam,844,transit);return totals(group);});
 return b.map((n,i)=>n-a[i]);
}
assert.deepEqual(pairs[0].w.data(),pairs[1].w.data(),'existing world totals changed');
const [a,b]=pairs.map(p=>p.w);
assert.equal(a.harbor(),null);
assert(b.harbor()?.life&&b.harbor()?.detail);
pose(160,-8,17);
for(let t=0;t<61;t++)assert.deepEqual(compare(t),[0,0],'harbor work submitted offscreen');
const max=[0,0],min=[Infinity,Infinity];
pose(-15,-.5,16.9,sphereNormal(-17,0).multiplyScalar(10.2));
for(let i=0;i<60*30;i++){const d=compare(i/30);d.forEach((n,j)=>{max[j]=Math.max(max[j],n);min[j]=Math.min(min[j],n);});}
assert(max[0]>0&&max[1]>0,'harbor geometry missing');
assert(max[0]<=17&&max[1]<=10000,'harbor exceeds prototype draw budget '+max);
pose(2,-38,9.71);
assert.deepEqual(compare(61,{inside:true,dive:.99}),[0,0],'harbor submitted underwater');
assert.equal(b.data().active,0);
skyEye(.46,.31,Math.max(7.6,4.12/cam.aspect),cam.position);cam.up.copy(sphereNormal(101,-9));
cam.lookAt(skyCenter);cam.updateMatrixWorld();
frustum.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
assert.deepEqual(compare(62,{sky:true}),[0,0],'harbor submitted in sky viewport');
for(const {group,w} of pairs){w.dispose();assert.equal(group.children.length,0);}
console.log(JSON.stringify({offscreenDelta:[0,0],underwaterDelta:[0,0],skyDelta:[0,0],quayAt390x844:{min,max},routeCount:a.data().routeCount,secondsSampled:60}));
