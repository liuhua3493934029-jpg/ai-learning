// npm-free staging and upload regression: node checks/life-ranges.mjs
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorldLife} from '../dist/life/runtime.js';

// Two far cells throttled at 30 Hz flank a near cell updated each frame.
// Make the middle cell change size and disappear; the trailing far cell
// must move even if its own simulation has not been ticked.
const root=new T.Group(), camera=new T.PerspectiveCamera(60,1,.1,120);
camera.position.z=20;
camera.updateMatrixWorld();
const tint=new T.Color(0x236180).multiplyScalar(2);
let visible=true,count=1;
const make=(id,lon,color)=>({id,anchor:[lon,0,10],capacity:2,wedges:2,radius:.5,
 step(r,t){
   for(let i=0;i<(id==='near'?count:1);i++){
     r.frame(t,.1,i*.2);
     r.box(color,0,0,0,.1,.05,.1);
     r.wedge(color,0,.07,0,.07,.05,.1);
   }
 }});
const life=createWorldLife(root,null,[make('left',-175,0xefde93),make('near',0,tint),make('right',175,0x247dfc)]);
const test={intersects:s=>s.center.z<0||visible,beyond:()=>false};
const gpu=new Map();
function draw(t,begin,n,instances,consume=true){
 life.update(t,camera,844,test);
 for(const mesh of root.children){
   assert.equal(mesh.count,instances);
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     if(!gpu.has(attr))gpu.set(attr,new Float32Array(attr.array.length));
     const i=attr.itemSize,mirror=gpu.get(attr);
     assert.deepEqual(attr.updateRanges,n?[{start:begin*i,count:n*i}]:[]);
     if(!consume)continue;
     for(const r of attr.updateRanges)mirror.set(attr.array.subarray(r.start,r.start+r.count),r.start);
     assert.deepEqual(mirror.subarray(0,instances*i),attr.array.subarray(0,instances*i));
     attr.clearUpdateRanges();
   }
 }
}
draw(0,0,3,3);
draw(.003,1,1,3);
count=2;draw(.009,1,3,4);
visible=false;draw(.013,1,1,2);
draw(.016,0,0,2);
visible=true;draw(.021,1,3,4,false); // skip the actual GL draw
count=1;draw(.027,1,3,3);             // union with the earlier unsent range
draw(.04,0,3,3);
const expected=Float32Array.from(tint.toArray());
for(const mesh of root.children)assert.deepEqual(mesh.instanceColor.array.subarray(3,6),expected);
life.sleep();draw(3.11,0,3,3);
life.dispose();assert.equal(root.children.length,0);
console.log('Life: two instance banks, sparse/repacked ranges, omitted draw, linear tint and re-entry passed');
