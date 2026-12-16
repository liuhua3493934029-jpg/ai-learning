// node checks/sky-scenes.mjs. Real flight paths; this checks geometric eye
// clearance, not the player's judgment of how good the cabin view looks.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {skyScenes} from '../dist/life/sky-scenes.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {createWorld} from '../dist/world-lab.js';
import {createFleet} from '../dist/ride-fleet.js';
import {basis} from '../dist/vertical/model.js';
const scene=new T.Group(),world=createWorld(scene,{interactive:true}),{sky}=world;
const fleet=createFleet(scene,world),air=fleet.lines.filter(l=>l.mode==='air');
assert.equal(air.length,2);
const rig=new T.Group(),life=createWorldLife(rig,world,skyScenes,{sky}),mesh=rig.children[0];
const [cell]=skyScenes, frame=basis(cell.anchor), inverse=frame.clone().invert();
const point=new T.Vector3(),matrix=new T.Matrix4(),m=new T.Matrix4(),rot=new T.Quaternion(),scale=new T.Vector3();
const visible={intersects:()=>true,beyond:()=>false},camera=new T.PerspectiveCamera(45,390/844,.1,150);
const center=new T.Vector3().setFromMatrixPosition(frame),eye=new T.Vector3(),test=new T.Vector3();
const mailbox=new T.Vector3(.413,.133,.451).applyMatrix4(frame),minEye={};
let peak=0,maxHop=0,slot=1,releaseError=1;
const phases=new Set(),prev=new T.Vector3();
function step(t){
  fleet.update(t);
  life.update(t,camera,844,visible);
  const stats=life.data();
  assert.equal(stats.draws,1);assert.equal(stats.cells[0].boxes,mesh.count);
  phases.add(stats.cells[0].action);peak=Math.max(peak,mesh.count);
}
// Same three eye mounts as ride-director.js; the two chase limits bracket
// landscape and portrait. Free yaw/pitch does not translate the eye.
function mount(line,key,xyz) {
 const origin=xyz.clone().applyQuaternion(line.q).add(line.p);
 for(let j=0;j<mesh.count;j++){
   mesh.getMatrixAt(j,matrix);
   matrix.decompose(point,rot,scale);
   assert(matrix.elements.every(Number.isFinite));
   assert(point.distanceTo(center)+scale.length()/2<cell.radius);
   slot=Math.min(slot,mailbox.distanceTo(point)-scale.length()/2);
   eye.copy(origin).sub(point).applyQuaternion(rot.invert());
   test.set(Math.max(Math.abs(eye.x)-scale.x*.5,0),Math.max(Math.abs(eye.y)-scale.y*.5,0),Math.max(Math.abs(eye.z)-scale.z*.5,0));
   const k=line.id+':'+key;minEye[k]=Math.min(minEye[k]??100,test.length());
 }
}
camera.position.copy(center).setLength(21);camera.updateProjectionMatrix();
for(let i=0;i<=72*20;i++){
 const t=i/20;step(t);
 for(const l of air){
   const global=l.id==='aero';
   for(const d of [0,.61])mount(l,'chase'+d,new T.Vector3(-(global?3.61:2.04)-d,global?2.72+d:1.03,.68));
   mount(l,'front',new T.Vector3(.271,-.256,0));
   mount(l,'window',new T.Vector3(0,-.216,.138));
 }
}
assert.equal(phases.size,5);
assert(peak<=cell.capacity);assert(slot>.14,'mailbox blocked');
assert(Math.min(...Object.values(minEye))>.05,'seat clearance');
const t0=(Math.PI*2-Math.asin(.12/2.04)-.55)/.23;
for(let i=-42;i<=258;i++){
 step(t0+i/30);
 mesh.getMatrixAt(0,matrix);m.multiplyMatrices(inverse,matrix);
 point.setFromMatrixPosition(m);
 if(i===0){releaseError=Math.hypot(point.x+.12,point.y-.107,point.z-1.512);assert(releaseError<.025)}
 if(i===250)assert(point.z<.43&&point.y>.20,'not delivered');
 if(i> -42)maxHop=Math.max(maxHop,point.distanceTo(prev));
 prev.copy(point);
}
assert(maxHop<.028);
for(const [i,r] of [88,47,21].entries()){
 camera.position.copy(center).setLength(r);
 step(t0);assert.equal(life.data().cells[0].lod,i);
}
life.sleep();assert.equal(life.data().draws,0);
step(724.5);life.dispose();assert.equal(rig.children.length,0);
console.log({phases:[...phases],peak,slot,minEye,releaseError,maxHop});
fleet.dispose();world.dispose();
