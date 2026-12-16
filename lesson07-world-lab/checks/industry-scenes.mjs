// Node, deterministic transform and animation checks. Not a phone FPS test.
// Run after sh build.sh with the shared life runtime installed.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {industryScenes} from '../dist/life/industry-scenes.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {basis} from '../dist/vertical/model.js';

const tests = [
  [20, [.297, .13, .172], ['charge','outbound','deliver','return']],
  [25, [.246, .067, .265], ['load','descend','tip','return','idle']]
];
for (const [i, scene] of industryScenes.entries()) {
  const [period, dimensions, sequence] = tests[i];
  const center = new T.Vector3().setFromMatrixPosition(basis(scene.anchor));
  const camera = new T.PerspectiveCamera(75,390/844,.12,160);
  const group = new T.Group(), life = createWorldLife(group,null,[scene]);
  const vis = {intersects:()=>true,beyond:()=>false};
  const corners = Array.from({length:8}, (_,i)=>new T.Vector3((i&1)-.5, ((i>>1)&1)-.5, ((i>>2)&1)-.5));
  const tmp = new T.Matrix4(), loc = new T.Vector3(), dims = new T.Vector3();
  for (const [lod,distance] of [36,18,8].entries()) {
    camera.position.copy(center).setLength(center.length()+distance);
    const actions = new Set();
    let peak = 0, jump = 0, bound = 0, start, previous, maxTravel = 0;
    for (let j = 0; j <= 30*period; j++) {
      life.update(j/30, camera, 844, vis);
      const {draws,cells:[cell]} = life.data();
      assert.equal(draws,1);assert.equal(cell.lod,lod);
      actions.add(cell.action);
      peak = Math.max(peak, cell.boxes);
      const batch = group.children[0];
      let vehicle;
      for (let k=0; k<batch.count; k++) {
        batch.getMatrixAt(k,tmp);
        assert(tmp.elements.every(Number.isFinite));
        loc.setFromMatrixPosition(tmp);
        dims.setFromMatrixScale(tmp);
        for (const pt of corners) bound = Math.max(bound, pt.clone().applyMatrix4(tmp).distanceTo(center));
        if (dimensions.every((val,n)=>Math.abs(val-dims.getComponent(n)) < 1e-5))
          vehicle = loc.clone();
      }
      assert(vehicle, 'no vehicle silhouette');
      start ??= vehicle;
      maxTravel = Math.max(maxTravel,vehicle.distanceTo(start));
      if (previous) jump = Math.max(jump,vehicle.distanceTo(previous));
      previous = vehicle;
    }
    assert.deepEqual([...actions].sort(),sequence.slice().sort());
    assert(previous.distanceTo(start)<1e-5,'wrap discontinuity');
    assert(maxTravel>2 && jump<.09,'vehicle static or teleported');
    assert(peak<=scene.capacity && bound<=scene.radius,'cell bounds or capacity too small');
    console.log(scene.id,{lod,peak,jump,bound,maxTravel});
  }
  vis.beyond=()=>true;
  life.update(100,camera,844,vis);
  assert.equal(life.data().draws,0);
  vis.beyond=()=>false;
  life.update(100.46,camera,844,vis);
  assert.equal(life.data().cells[0].action,scene.step({frame(){},person(){},box(){}},100.46,2));
  life.dispose();
  assert.equal(group.children.length,0);
}
