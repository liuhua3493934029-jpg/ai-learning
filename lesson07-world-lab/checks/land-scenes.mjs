// node checks/land-scenes.mjs. Deterministic checks, not user testing.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {timetable} from '../dist/ride-fleet.js';
import {boatPath} from '../dist/canal.js';
import {landScenes} from '../dist/life/land-scenes.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {basis} from '../dist/vertical/model.js';
const root=new T.Group(), world=createWorld(root,{interactive:true,harborUpgrade:true});
const rails=world.traffic.routes.filter(r=>r.mode==='rail');
const visible={intersects:()=>true,beyond:()=>false};
const q=new T.Vector3(),rot=new T.Matrix4(),tmp=new T.Vector3();
root.updateMatrixWorld(true);
const cam=new T.PerspectiveCamera(45,390/844,.1,150);
for(const scene of landScenes) {
 const group=new T.Group(),u=createWorldLife(group,world,[scene],{rails}),mesh=group.children[0];
 const frame=basis(scene.anchor);
 const center=new T.Vector3().setFromMatrixPosition(frame);
 const stateList=new Set(), maxBoxes=[0,0,0], id=scene.id;
 let travel=0, stride=0, last=null, maxHeight=0;
 const r=new T.Raycaster();
 for(let L=0;L<3;L++){
  cam.position.copy(center).setLength([72,41,19][L]);
  cam.lookAt(center);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  for(let i=0;i<=3600;i++){
   const t=i/30;
   u.update(t,cam,844,visible);
   const data=u.data().cells[0];
   assert.equal(data.lod,L);stateList.add(data.action);
   assert.equal(u.data().draws,1);
   maxBoxes[L]=Math.max(maxBoxes[L],data.boxes);
   assert(data.boxes<=scene.capacity&&data.boxes>0);
   if(i%15===0)for(let k=0;k<mesh.count;k++){
     mesh.getMatrixAt(k,rot);
     assert(rot.elements.every(Number.isFinite));
     q.setFromMatrixPosition(rot);assert(q.distanceTo(center)<scene.radius,id+' bound');
   }
   if(L!==2)continue;
   if(id==='canal-salute'&&Math.abs(boatPath(t).z-.92)<.15)assert.equal(data.action,'greeting');
   if(id==='polar-platform'){
     const d=timetable(t+12.1,rails[0].len+rails[1].len-1.3).distance+.65-rails[0].len;
     if(Math.abs(d)<.7)assert.equal(data.action,'salute');
   }
   if(id==='desert-post'){
    mesh.getMatrixAt(0,rot);q.setFromMatrixPosition(rot);
    if(last){const step=last.distanceTo(q);travel+=step;stride=Math.max(stride,step)}
    if(!last)last=new T.Vector3();last.copy(q);
    if(i%24===0){
      tmp.set(0,-.202*.99,0).transformDirection(rot).multiplyScalar(.202*.99).add(q);
      r.ray.origin.copy(tmp).setLength(13);r.ray.direction.copy(tmp).normalize().negate();
      const hit=r.intersectObject(world.bounds.find(s=>s.id==='desert').root,true)[0];
      assert(hit);const height=tmp.length()-(13-hit.distance);
      maxHeight=Math.max(Math.abs(height),maxHeight);
    }
   }
  }
 }
 assert(stateList.size===3);
 if(id==='desert-post'){assert(travel>10);assert(stride<.026);assert(maxHeight<.033);}
 u.sleep();assert.equal(u.data().draws,0);
 u.update(900,cam,844,visible);assert.equal(u.data().draws,1);
 u.dispose();assert.equal(group.children.length,0);
 console.log({id,maxBoxes,states:[...stateList],travel,stride,maxHeight});
}
world.dispose();
