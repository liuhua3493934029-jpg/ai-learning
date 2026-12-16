// Deterministic browser-free lifecycle, phase envelope and submission test.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {sphereNormal} from '../dist/zones.js';
import {createWorld} from '../dist/world-lab.js';
import {createLightCycle,lightCycleMode,worldDusk} from '../dist/life/light-cycle.js';

for(const [q,expected] of [['',null],['?light=base',null],['?light=blue','blue'],['?light=cycle','cycle']])
 assert.equal(lightCycleMode(new URLSearchParams(q)),expected);
assert.equal(worldDusk(63,'blue'),1);
assert.equal(worldDusk(63,'afternoon'),0);
assert.equal(worldDusk(0,'cycle'),worldDusk(118,'cycle'));
for(let t=0;t<118;t+=.02)assert(Math.abs(worldDusk(t+.02,'cycle')-worldDusk(t,'cycle'))<.0011);

const parent=new T.Group(),sun=new T.DirectionalLight(0xffddae,2.55),hemi=new T.HemisphereLight(0xfff1dc,0x577b9d,2.18);
const original=()=>[sun.color.getHex(),sun.intensity,hemi.color.getHex(),hemi.groundColor.getHex(),hemi.intensity];
const before=original();
let samples=0,harborVisible=true;
const cycle=createLightCycle({parent,sun,hemi,mode:'cycle',harbor:true,harborVisible:()=>harborVisible,sampleRadius(){samples++;return 10.182;}});
assert(samples>8);
const camera=new T.PerspectiveCamera(83,390/844,.12,160);
function pose(lon,lat,r){
 camera.position.copy(sphereNormal(lon,lat)).multiplyScalar(r);
 camera.lookAt(0,0,0);camera.updateMatrixWorld();
}
pose(73,-31,16);
const stored=parent.children[0].instanceMatrix.version;
cycle.update(1,camera,844);
assert.equal(cycle.data().draws,0);
cycle.update(63,camera,844);
const future=cycle.data();
assert(future.draws===1&&future.windows>=30&&future.windows<=58);
assert(parent.children[0].instanceMatrix.version>stored);
const change=parent.children[0].instanceMatrix.version;
cycle.update(64,camera,844);
assert.equal(parent.children[0].instanceMatrix.version,change,'repeated view uploaded matrices');
pose(169,68,16);
cycle.update(65,camera,844);
const polar=cycle.data();
assert(polar.draws===1&&polar.windows>=84&&polar.windows<=polar.capacity);
pose(0,8,16);
cycle.update(65,camera,844);
const port=cycle.data();
assert(port.draws===1&&port.windows>=8&&port.windows<=port.capacity);
harborVisible=false;cycle.update(65,camera,844);
assert.equal(port.windows-cycle.data().windows,8,'glowing bridge lamps outlived culled fixtures');
pose(-145,-30,11);
cycle.update(65,camera,844);
assert.equal(cycle.data().draws,0,'backside windows submitted in narrow view');
cycle.update(65,camera,844,{inside:true,sub:1});
assert.equal(cycle.data().draws,0);
assert.deepEqual(original(),before,'dive retained custom surface illumination');
cycle.dispose();cycle.dispose();
assert.equal(parent.children.length,0);
assert.deepEqual(original(),before);
console.log({future,polar,port,samples,stableUpload:true,restoresLights:true});

// Test the added emitters against their real opaque fixture meshes, not just
// the mathematical orbit. A short ray from each face must hit the painted
// surface behind it about one millimetre past the emission centre.
const grounds=new T.Group(),model=createWorld(grounds,{interactive:true});
grounds.updateMatrixWorld(true);
const lights=createLightCycle({parent,mode:'blue',harbor:true,sampleRadius:model.sampleRadius});
const mesh=parent.children[0],mx=new T.Matrix4(),normal=new T.Vector3(),p=new T.Vector3();
const ray=new T.Raycaster(undefined,undefined,0,.024);
const anchored={};
for(const [name,lon,lat,num] of [['kingdom',-69,26,8],['east',72,37,16]]){
 pose(lon,lat,14);lights.update(0,camera,844);
 const target=model.bounds.find(x=>x.id===name).root;
 let contacts=0;
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,mx);p.setFromMatrixPosition(mx);normal.setFromMatrixColumn(mx,2).normalize();
  ray.set(p.addScaledVector(normal,.014),normal.negate());
  const hit=ray.intersectObject(target,true)[0];
  if(hit){
   assert(hit.distance>.0147&&hit.distance<.0163,'light is inset into or hovering over its fixture');
   contacts++;
  }
 }
 assert.equal(contacts,num,'not every added light is attached to its region');
 assert.equal(lights.data().draws,1);
 assert(lights.data().triangles<=1896);
 anchored[name]=contacts;
}
assert.equal(lights.data().capacity*12,1896,'world exceeded fixed fixture budget');
lights.dispose();model.dispose();
assert.equal(parent.children.length,0);
console.log({anchored,maxTriangles:1896,additionalDraws:0});
