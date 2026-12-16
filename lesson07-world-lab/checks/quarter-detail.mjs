import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import { createWorld } from '../dist/world-lab.js';
import { createQuarterDetail } from '../dist/life/quarter-detail.js';
import { sphereNormal } from '../dist/zones.js';
import { boatPath } from '../dist/canal.js';
const scene=new T.Group(),world=createWorld(scene,{interactive:true});
const assets=new T.Group();scene.add(assets);
const quarter=createQuarterDetail(assets,world);
assert.equal(assets.children.length,2);
const camera=new T.PerspectiveCamera(70,390/844,.12,170),height=844;
const center=new T.Vector3();
const results={};
for(const id of ['east','future']){
 const M=quarter.anchors[id];center.setFromMatrixPosition(M);
 camera.position.copy(new T.Vector3(1.0,1.5,2.2).applyMatrix4(M));
 camera.lookAt(center);camera.updateMatrixWorld(true);quarter.update(0,camera,height);
 const close=quarter.data()[id];assert.equal(close.draws,2);
 assert.ok(close.tris>0&&close.tris<2700);
 camera.position.copy(center).normalize().multiplyScalar(-32);camera.lookAt(0,0,0);
 camera.updateMatrixWorld(true);quarter.update(0,camera,height);
 assert.equal(quarter.data()[id].draws,0);
 results[id]=close;
}
const distances=[Infinity,Infinity,Infinity];
const vec=new T.Vector3(),tri=new T.Triangle();
function triangles(part){
 const all=[];
 for(const child of part.children){
  const g=child.geometry, a=g.attributes.position,ix=g.index.array;
  for(let i=0;i<ix.length;i+=3){
   const f=k=>new T.Vector3().fromBufferAttribute(a,ix[i+k]);
   const p=f(0),q=f(1),r=f(2);
   all.push([p,q,r]);
  }
 }
 return all;
}
const canal=triangles(assets.children[0]),future=triangles(assets.children[1]);
function distance(P,list,i){
 for(const [a,b,c] of list){
   if(P.distanceToSquared(a)>4)continue;
   tri.set(a,b,c).closestPointToPoint(P,vec);
   distances[i]=Math.min(distances[i],vec.distanceTo(P));
 }
}
const y=sphereNormal(72,37),x=sphereNormal(162,0),z=x.clone().cross(y),p=new T.Vector3();
for(let i=0;i<1800;i++){
 const a=boatPath(i/30);
 p.copy(y).multiplyScalar(10.18).addScaledVector(x,a.x).addScaledVector(z,a.z).normalize().multiplyScalar(10.27);
 distance(p,canal,0);
}
for(const route of world.traffic.routes)if(route.mode==='air'||route.mode==='rail'){
 for(let i=0;i<800;i++){route.point(i/799,p);distance(p,future,route.mode==='rail'?1:2);}
}
assert.ok(distances[0]>.28&&distances[1]>.42&&distances[2]>.45,'new art intrudes into boat, rail, or air centerline envelope');
quarter.dispose();assert.deepEqual(assets.children,[]);world.dispose();
console.log(JSON.stringify({geometry:results,worldUnits:{canalHullCenter:distances[0],railCenter:distances[1],airRouteCenter:distances[2]}},null,2));
