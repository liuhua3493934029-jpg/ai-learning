// Three.js r180 / no display. Check the authored event clocks, vessel clearances,
// LOD budgets and exact restoration when cells are reactivated mid-scene.
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {createVisibility,coords} from '../dist/zones.js';
import {basis} from '../dist/vertical/model.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {harborScenes,regattaPose} from '../dist/life/harbor-scenes.js';
import assert from 'node:assert/strict';

const root=new T.Group(),world=createWorld(root,{interactive:true,harborUpgrade:true});
const view=createVisibility(),camera=new T.PerspectiveCamera(76,390/844,.1,120);
const local=new T.Group(),life=createWorldLife(local,null,harborScenes);
const boatBasis=basis(harborScenes[0].anchor),p=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
const phases=Object.fromEntries(harborScenes.map(c=>[c.id,new Set()]));
const peaks=[0,0,0],state={};
let water=0,spacing=100,ferry=100,lights=100;
function look(x,y,z){
 camera.position.set(x,y,z);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 view.start(camera,844);
}
for(let i=0;i<=2700;i++){
 const t=i/30;
 world.ferry.pose(t);
 for(let j=0;j<3;j++){
   regattaPose(t,j,state);
   p[j].set(state.x,state.y,state.z).applyMatrix4(boatBasis);
   water=Math.max(water,world.sampleRadius(...coords(p[j])));
   for(let k=0;k<j;k++)spacing=Math.min(spacing,p[j].distanceTo(p[k]));
   ferry=Math.min(ferry,p[j].distanceTo(world.ferry.boat.position));
   for(const l of world.ferry.places)lights=Math.min(lights,p[j].distanceTo(l));
 }
 for(const [z,level] of [[46,0],[29,1],[18.3,2]]){
   look(0,0,z);life.update(t,camera,844,view);
   const d=life.data();assert(d.draws<=2);
   for(const a of d.cells)if(a.active)phases[a.id].add(a.action);
   peaks[level]=Math.max(peaks[level],d.triangles);
   if(i%45===0)for(const o of local.children){
     assert(o.instanceMatrix.array.every(Number.isFinite));
     assert(o.instanceColor.array.every(Number.isFinite));
   }
 }
}
look(0,0,-38);life.update(95,camera,844,view);
assert.equal(life.data().draws,0);
look(0,0,45);life.update(96,camera,844,view);
assert(life.data().cells.every(c=>c.active));
assert.equal(water,9.96);assert(spacing>.87);assert(ferry>.76);assert(lights>.55);
assert(phases['harbor-angler'].has('catch'));assert(phases['harbor-kite'].has('soar'));
assert(phases['harbor-terns'].has('skim'));assert(peaks[0]<2000&&peaks[2]<3500);
console.log(JSON.stringify({water,spacing,ferry,lights,peaks,phases},(_,x)=>x instanceof Set?[...x]:x));
life.dispose();world.dispose();
