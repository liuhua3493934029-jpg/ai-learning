import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {createVisibility} from '../dist/zones.js';
import {createFleet} from '../dist/ride-fleet.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {createSouthDispatch,routeLinkScenes} from '../dist/life/route-links.js';

const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,390/844,.12,100);
const world=createWorld(scene,{interactive:true,lifeUpgrade:true,harborUpgrade:true});
const rails=world.traffic.routes.filter(r=>r.mode==='rail');
assert.deepEqual(routeLinkScenes([]),[]);
const trip=createSouthDispatch(rails),fleet=createFleet(scene,world);
const car=fleet.lines.find(l=>l.id==='south').cars[1];
const slots=routeLinkScenes(rails);
const v=createVisibility(),centre=new T.Vector3(),off=new T.Vector3(),actual=new T.Vector3();
const lifeRoot=new T.Group();scene.add(lifeRoot);
const life=createWorldLife(lifeRoot,world,slots);
const first=trip.period-7.1, at=(elapsed)=>first+elapsed;
const phases=[];
let error=0,minHidden=Infinity,maxGeom=0;
for(let i=-69;i<2*trip.period*24;i++){
 const elapsed=i/24,t=at(elapsed),r=trip.at(t);
 fleet.update(t);
 if(phases.at(-1)!==r.stage)phases.push(r.stage);
 if(['load','receive'].includes(r.stage))assert(r.waiting,'freight handled only at existing stationary stops');
 if(r.stage==='train'){
  let count=0;
  slots[2].step({
   frame(x,y,z,yaw,pitch,roll){
    centre.set(x,y,z);off.setFromMatrixPosition(slots[2].anchor);
    centre.applyMatrix4(slots[2].anchor);
    actual.set(0,0,0).applyQuaternion(car.quaternion).add(car.position);
    error=Math.max(error,actual.distanceTo(centre));
    const quat=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
    quat.premultiply(new T.Quaternion().setFromRotationMatrix(slots[2].anchor));
    assert(car.quaternion.angleTo(quat)<.000001);
   },box(){count++;}
  },t,2,{});
  assert.equal(count,6);
 }
 for(const spot of [trip.origin,trip.destination,trip.middle]){
  const point=new T.Vector3().setFromMatrixPosition(spot);
  camera.position.copy(point).setLength(17.4);camera.lookAt(point);camera.updateMatrixWorld();
  v.start(camera,844);
  life.update(t,camera,844,v);
  const cells=life.data().cells;
  assert(cells.every(x=>x.boxes<=slots.find(s=>s.id===x.id).capacity));
  assert(cells.filter(x=>x.action&&x.action===r.stage&&x.action!=='idle').length<=1);
  maxGeom=Math.max(maxGeom,life.data().triangles);
 }
}
assert(error<1e-7);
assert.deepEqual(phases.slice(0,5),['load','train','receive','delivered','return']);
for(const [name,anchor,t] of [['load',trip.origin,at(-1.9)],['receive',trip.destination,at(trip.leg+1.05)]]){
 const k=new T.Vector3().setFromMatrixPosition(anchor);
 // Floor and landing clearances are measured against the regular update's
 // real visible world (no isolated test model or generated cargo-only set).
 camera.position.copy(k).setLength(16.45);camera.lookAt(k);camera.updateMatrixWorld();
 world.update(.016,t,camera,844,null);fleet.update(t);fleet.lod(camera);scene.updateMatrixWorld();
 const models=[];scene.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)models.push(o)});
 for(const x of [-.133,0,.133,.218])for(const z of (name==='load'?[.28,.42]:[.238,.312])){
  const g=new V(x,0,z).applyMatrix4(anchor);
  const rad=g.length(),dir=g.clone().normalize();
  const hit=new T.Raycaster(g.clone().addScaledVector(dir,1.6),dir.negate(),0,1.9).intersectObjects(models,false)[0];
  assert(hit,'no terrain at '+name);
  const h=hit.point.length()-rad;
  assert(h<.06,'loader obscured by '+hit.object.name+' '+name+' '+x+','+z+' '+h);
  minHidden=Math.min(minHidden,h);
 }
}
// Moving to the far side should sleep all three batches, even mid-trip.
centre.setFromMatrixPosition(trip.middle);camera.position.copy(centre).setLength(-22);
camera.lookAt(centre);camera.updateMatrixWorld();v.start(camera,844);
life.update(at(3),camera,844,v);assert(life.data().cells.every(x=>!x.active));
const stats={period:trip.period,oneWay:trip.leg,phaseOrder:phases.slice(0,5),roofDelta:error,maxTriangles:maxGeom,lowestTerrain:minHidden};
console.log(JSON.stringify(stats));
life.dispose();fleet.dispose();world.dispose();
function V(x,y,z){return new T.Vector3(x,y,z)}
