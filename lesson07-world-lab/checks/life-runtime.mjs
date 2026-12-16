// Deterministic engine-level tests, no GL or browser needed.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {createVisibility} from '../dist/zones.js';
const group=new T.Group(),view=createVisibility(),camera=new T.PerspectiveCamera(60,1,.1,120);
const story={
 id:'near',anchor:[0,0,10],radius:1,capacity:40,wedges:2,
 step(r,t,lod){
  r.person(Math.sin(t),0,0,1.2,0x009462,0xffdd00,{walk:Math.cos(t)});
  r.wedge(0xffa042,0,.32,0,.16,.11,.05);return t;
 }
};
const life=createWorldLife(group,null,[story,{...story,id:'far',anchor:[180,0,10]}]);
function at(z,t){
 camera.position.set(0,0,z);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 view.start(camera,844);life.update(t,camera,844,view);
 return life.data();
}
const start=at(50,2);
assert.equal(start.cells[0].lod,0);
assert(!start.cells[1].active);
assert.equal(start.draws,2);
assert.equal(start.triangles,44);
assert.deepEqual(at(50,2.01).cells,start.cells);
assert.equal(at(38,3).cells[0].lod,1);
assert.equal(at(22,4).cells[0].lod,2);
assert.equal(at(22,4).cells[0].updates,3);
assert.equal(at(-50,30).cells[0].updates,3);
assert.equal(at(-50,31).cells[1].action,31);
life.sleep();
assert.equal(life.data().draws,0);
const restored=at(50,33);
assert.equal(restored.cells[0].action,33);
assert.equal(restored.cells[0].updates,4);
for(const o of group.children)assert(o.instanceMatrix.array.every(Number.isFinite));
life.dispose();assert.equal(group.children.length,0);
console.log('Life: LOD, update throttle, back-side sleep, clock wake and disposal passed');
