import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../preflight/package/build/three.module.js';
import {makeTraveler} from '../src/traveler.mjs';

test('arrival costume shares the original rig and is opt-in',()=>{
 const classic=makeTraveler(), candidate=makeTraveler({candidate:true});
 assert.equal(classic.inspect().triangles,9824);
 assert.equal(classic.stepDistance,undefined);
 const names=h=>h.skin.skeleton.bones.map(b=>b.name);
 assert.deepEqual(names(classic),names(candidate));
 assert.equal(candidate.figure.children.length,1);
 assert.ok(candidate.skin.isSkinnedMesh && candidate.inspect().triangles<11000);
 const attrs=candidate.skin.geometry.attributes;
 for(const a of Object.values(attrs))assert.ok(a.array.every(Number.isFinite));
 for(let i=0;i<attrs.skinWeight.count;i++){
  const x=attrs.skinWeight.getX(i),y=attrs.skinWeight.getY(i);
  assert.ok(x>=0 && y>=0 && Math.abs(x+y-1)<1e-6);
  assert.ok(attrs.skinIndex.getX(i)<19 && attrs.skinIndex.getY(i)<19);
 }
 const arm=candidate.skin.skeleton.getBoneByName('rightArm');
 for(let i=0;i<40;i++)candidate.update(1/60,{speed:0,grounded:false,verticalSpeed:3},{rewind:true});
 assert.ok(arm.rotation.x>1 && candidate.inspect().lift>.95);
 for(let i=0;i<72;i++)candidate.update(1/60,{speed:0,grounded:true});
 assert.ok(candidate.inspect().power<.01 && candidate.inspect().lift<.01);
});

test('level ground at 60 Hz: planted boots track forward travel at stick, walk and run speeds',()=>{
 for(const speed of [.55,2.75,4.9]){
  const h=makeTraveler({candidate:true});
  const foot=h.skin.skeleton.getBoneByName('leftFoot'), position=new Vector3();
  let planted=false,touches=0,lastZ;
  for(let frame=0;frame<420;frame++){
   h.update(1/60,{speed,grounded:true});
   if(frame<60)continue;
   foot.getWorldPosition(position);
   const contact=h.inspect().feet[0]<=.06001;
   if(contact){
    // Ankle is 85 mm above the sole. Rapier keeps the body 25 mm above the floor.
    assert.ok(Math.abs(position.y-.085+.025)<.004);
    if(planted)assert.ok(Math.abs(position.z-lastZ-speed/60)<.001);
    else touches++;
   }
   planted=contact;
   lastZ=position.z;
  }
  assert.ok(Math.abs(touches-speed*6/(2*h.stepDistance))<=1);
 }
});
