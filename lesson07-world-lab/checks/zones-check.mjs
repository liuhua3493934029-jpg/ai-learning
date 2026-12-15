import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/prototype-base.js';
import {partitionGeometry,createVisibility,sphereNormal} from '../dist/zones.js';
import {REGIONS,LINKS} from '../dist/regions.js';
import {routeProfile} from '../dist/traffic.js';
assert.equal(REGIONS.length,9);
const ids=REGIONS.reduce((m,x)=>m.set(x.id,x),new Map());
for(const link of LINKS){assert(ids.has(link.from));assert(ids.has(link.to));}
assert.equal(ids.size,9);
const baseGroup=new T.Group();
const world=createWorld(baseGroup);
const renderMeshes=baseGroup.children.filter(x=>!x.isInstancedMesh);
const clippedTest=new T.BufferGeometry();
clippedTest.setAttribute("position",new T.Float32BufferAttribute([0,0,10, 1,0,10, 0,1,10, 0,0,10, -1,0,10, 0,-1,10],3));
clippedTest.setIndex([0,1,2,3,4,5]);clippedTest.setDrawRange(0,3);
const clippedTiles=partitionGeometry(clippedTest);
assert.equal(clippedTiles.reduce((n,t)=>n+t.triangleCount,0),1);
clippedTiles.forEach(t=>t.geometry.dispose());clippedTest.dispose();
const all=renderMeshes.flatMap(x=>partitionGeometry(x.geometry));
const triangleCount=all.reduce((a,x)=>a+x.triangleCount,0);
assert.equal(triangleCount,renderMeshes.reduce((a,x)=>a+x.geometry.index.count/3,0));
const vis=createVisibility(),camera=new T.PerspectiveCamera(57,390/844,.12,160);
let culled=0,tested=0,min=Infinity,max=0,verifiedPoints=0,sameVisibleDirection=0;
const psi=Math.PI*(3-Math.sqrt(5)), occluder=9.88,v=new T.Vector3(),ray=new T.Vector3(),from=new T.Vector3();
for(const radius of [13.3,17,25,35,46])for(let a=0;a<97;a++){
 const y=1-2*(a+.5)/97,r=Math.sqrt(1-y*y),ang=a*psi;
 camera.position.set(r*Math.sin(ang),y,r*Math.cos(ang)).multiplyScalar(radius);
 camera.lookAt(0,0,0);camera.updateMatrixWorld();vis.start(camera,844);
 let projected=0;
 for(const z of all){
  tested++;if(!vis.beyond(z.dir,z.cap,z.rmax)){
   if(vis.intersects(z.geometry.boundingSphere))projected+=z.triangleCount;
   continue;
  }
  culled++;
  const pos=z.geometry.getAttribute('position');
  for(let j=0;j<pos.count;j+=Math.max(1,Math.floor(pos.count/48))){
   v.fromBufferAttribute(pos,j);from.copy(camera.position);ray.subVectors(v,from);
   const t=-from.dot(ray)/ray.lengthSq();
   assert(t>0&&t<1,'horizon projection must occlude every sampled vertex, even tall silhouettes');
   assert(from.addScaledVector(ray,t).length()<occluder,'near side clipped behind planet');
   verifiedPoints++;
  }
 }
 min=Math.min(min,projected);max=Math.max(max,projected);
 if(projected<triangleCount)sameVisibleDirection++;
}
for(const l of LINKS.filter(x=>['rail','air'].includes(x.mode))){
 const route=routeProfile(l,ids,world),p=new T.Vector3(),q=new T.Vector3();assert(route);
 route.point(.037,p);route.point(.038,q);assert(p.distanceTo(q)>0);
 assert(Math.abs(p.distanceTo(q)/route.len-.001)<.0003);
}
for(const t of all)t.geometry.dispose();world.dispose();
console.log(JSON.stringify({splitTiles:all.length,staticTriangles:triangleCount,views:485,checks:tested,physicalHorizonCulls:culled,sampledCulledVerticesConfirmedObscured:verifiedPoints,sameVisibleDirection,minCandidateTriangles:min,maxCandidateTriangles:max,scope:'Node visibility math only, not drawn FPS'}));
