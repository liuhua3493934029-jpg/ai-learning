import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import { createWorld } from '../dist/world-lab.js';
import { carriagePose } from '../dist/post-road.js';
import { createKingdomDetail, kingdomYardFrame, kingdomYardStory, makeKingdomScenes } from '../dist/living-kingdom-detail.js';

import {basis} from '../dist/vertical/model.js';
const V=T.Vector3;
const group=new T.Group(),world=createWorld(group,{interactive:true});
const art=createKingdomDetail(group,world),frame=kingdomYardFrame(world),inverse=frame.clone().invert();
group.updateMatrixWorld(true);
const issue=(coat,hat,opts)=>{assert.ok(Number.isFinite(coat)&&Number.isFinite(hat));for(const v of Object.values(opts))assert.ok(Number.isFinite(v));};
const phases=new Set(),scene=makeKingdomScenes(world)[0];let boxes=0,people=0,maxBoxes=0,maxStep=0,minSpace=Infinity,minCoach=Infinity,maxHeight=0;
const pasture=basis(scene.anchor),local=pasture.clone().invert(),coach=[],ray=new T.Raycaster();
for(let i=0;i<1800;i++)carriagePose(i/30,(n,r)=>{
 const m=n.clone().multiplyScalar(r).applyMatrix4(local);if(Math.abs(m.z)<1)coach.push(m);
});
const rig={frame(...a){assert.ok(a.every(Number.isFinite));},box(...a){assert.ok(a.every(Number.isFinite));boxes++;},
 person(x,y,z,angle,coat,hat,opts){assert.ok([x,y,z,angle].every(Number.isFinite));issue(coat,hat,opts);people++;}};
for(let i=0;i<60*75;i++){
 const t=i/60;
 const s=kingdomYardStory(t),p=kingdomYardStory(t+1/60);
 const here=[s.shepherd,...s.flock],next=[p.shepherd,...p.flock];
 for(let j=0;j<here.length;j++){
   const a=here[j],b=next[j];
   maxStep=Math.max(maxStep,Math.hypot(b.x-a.x,b.z-a.z,(b.hop||0)-(a.hop||0)));
   for(let k=0;k<j;k++)minSpace=Math.min(minSpace,Math.hypot(a.x-here[k].x,a.z-here[k].z));
   if(i%6===0)for(const pos of coach)minCoach=Math.min(minCoach,Math.hypot(a.x-pos.x,a.z-pos.z));
   if(i<26*60&&i%60===0)for(const dx of [-.132,.132])for(const dz of [-.084,.084]){
     ray.ray.origin.set(a.x+dx,0,a.z+dz).applyMatrix4(pasture).setLength(11);
     ray.ray.direction.copy(ray.ray.origin).normalize().negate();
     const hit=ray.intersectObject(group,true)[0];
     assert.ok(hit);maxHeight=Math.max(maxHeight,11-hit.distance-10.18);
   }
 }
 for(let lod=0;lod<3;lod++){boxes=people=0;phases.add(scene.step(rig,t,lod,{pixel:100}));assert.equal(people,1);maxBoxes=Math.max(maxBoxes,boxes+17*people);assert.ok(boxes+17*people<=scene.capacity);}
}
assert.equal(phases.size,5);
assert.ok(maxStep<.015&&minSpace>.335,'steady gait and flock separation');
assert.ok(minCoach>.285&&maxHeight<.01,'keep off the coach road and the orchard trees');
const waiting=kingdomYardStory(3.4),together=kingdomYardStory(7.5);
assert.ok(waiting.shepherd.call>.9&&waiting.flock[1].x-waiting.flock[2].x>.8);
assert.ok(together.flock[1].x-together.flock[2].x<.35);
const positions=[];
for(let i=0;i<1800;i++)carriagePose(i/30,(n,r)=>positions.push(n.clone().multiplyScalar(r).applyMatrix4(inverse)));
const minRoad=Math.min(...positions.map(p=>Math.hypot(p.x,p.z))),p=new V();
let minRail=Infinity;
for(const line of world.traffic.routes.filter(r=>r.mode==='rail'))for(let i=0;i<400;i++){line.point(i/400,p);p.applyMatrix4(inverse);minRail=Math.min(minRail,Math.hypot(p.x,p.z));}
assert.ok(minRoad>.82 && minRail>2,'coach and rail footprint margins');
const camera=new T.PerspectiveCamera(70,390/844,.12,160),height=844;
const aim=new V().setFromMatrixPosition(frame);
camera.position.copy(new V(1,1.52,3).applyMatrix4(frame));camera.lookAt(aim);camera.updateMatrixWorld(true);
art.update(0,camera,height);
const near=art.data();
assert.equal(near.draws,2);
assert.ok(near.tris<2500);
camera.position.copy(aim).normalize().multiplyScalar(-36);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
art.update(1,camera,height);
assert.equal(art.data().draws,0);
art.dispose();assert.equal(art.root.parent,null);world.dispose();
console.log(JSON.stringify({kind:'Node geometry & story, not browser FPS',near,minRoad,minRail,phases:[...phases],maxBoxes,maxStep,minSpace,minCoach,maxHeight},null,2));
