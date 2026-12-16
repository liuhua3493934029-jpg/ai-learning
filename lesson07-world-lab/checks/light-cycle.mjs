// Deterministic browser-free lifecycle, phase envelope and submission test.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {sphereNormal} from '../dist/zones.js';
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
