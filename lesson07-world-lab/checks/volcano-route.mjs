// Ember Cape • exercise the real flight curve, mesh bounds, aircraft clearance
// and near/far ornament selection. Not a measurement of Android frame times.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {sphereNormal} from '../dist/zones.js';
import {routeProfile} from '../dist/traffic.js';
import {REGIONS,LINKS} from '../dist/regions.js';
import {volcanoLens} from '../dist/volcano.js';
const g=new T.Group(),w=createWorld(g);
g.updateMatrixWorld(true);
const station=g.getObjectByName('火山禁区');
const detail=g.getObjectByName('volcano: ornament');
assert.equal(station.children.length,2,'no extra lava pass');
const camera=new T.PerspectiveCamera(53,390/844,.12,160);
const axis=sphereNormal(-168,-32);
function measure(r){
 camera.position.copy(axis).multiplyScalar(r);
 camera.lookAt(0,0,0);camera.updateMatrixWorld();w.update(.016,1,camera,844);
 assert(station.visible);
 return detail.visible;
}
assert(!measure(52));assert(measure(18));assert(!measure(52));
assert(Math.abs(volcanoLens(axis,1,.46)-1.89)<1e-7);assert.equal(volcanoLens(axis,1,1.6),1);
const V=T.Vector3,p=new V(),tri=new T.Triangle(),origin=new V();
const stations=REGIONS.map(r=>r.id==='volcano'?{...r,lon:179.18,lat:-38.15}:r);
const ids=new Map(stations.map(r=>[r.id,r]));
const flights=LINKS.filter(l=>l.mode==='air'&&l.to==='volcano').map(link=>routeProfile(link,ids,w));
assert.equal(flights.length,1);
const triangles=[];
for(const {geometry} of station.children){
 const point=i=>new V().fromBufferAttribute(geometry.attributes.position,geometry.index.getX(i));
 for(let i=0;i<geometry.index.count;i+=3){
   const a=point(i),b=point(i+1),c=point(i+2),box=new T.Box3().setFromPoints([a,b,c]);
   assert(Number.isFinite(a.length()+b.length()+c.length()));
   triangles.push({a,b,c,box});
 }
}
// A slightly expanded rectangular envelope around body, wings and tail.
// Test triangles in aircraft coordinates, not just the route centreline.
const envelope=new T.Box3(new V(-.235,-.089,-.22),new V(.235,.124,.22));
const basis=new T.Matrix4(),area=new T.Sphere(origin,.366);
const frame=new T.Matrix4(),up=new V(),travel=new V(),side=new V();
let sections=0;
for(const [i,r] of flights.entries()){
 for(let j=0;j<=600;j++){
  const t=1-j*.01/r.len;
  r.point(t,p);up.copy(p).normalize();r.point(t+(t>.998?-.001:.001),travel).sub(p);
  side.crossVectors(travel,up).normalize();travel.crossVectors(up,side).normalize();
  frame.copy(basis.makeBasis(travel,up,side).setPosition(p)).invert();
  origin.copy(p);
  for(const {a,b,c,box} of triangles){
   if(!area.intersectsBox(box))continue;
   tri.a.copy(a).applyMatrix4(frame);tri.b.copy(b).applyMatrix4(frame);tri.c.copy(c).applyMatrix4(frame);
   assert(!envelope.intersectsTriangle(tri),'geometry clips aircraft at '+i+' / '+j);
  }
  sections++;
 }
}
console.log({sections,triangles:triangles.length,batches:station.children.length});
w.dispose();assert.equal(g.children.length,0);
