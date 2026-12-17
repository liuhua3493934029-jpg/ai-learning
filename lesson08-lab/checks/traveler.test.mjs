import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../preflight/package/build/three.module.js';
import {makeTraveler} from '../src/traveler.mjs';

test('one weighted rig; animation changes grounded, rising, casting and landed poses',()=>{
 const h=makeTraveler();
 assert.equal(h.figure.children.length,1);
 assert.ok(h.skin.isSkinnedMesh);
 assert.equal(h.inspect().bones,19);
 assert.ok(h.inspect().triangles<11_000);
 const {skinWeight,skinIndex}=h.skin.geometry.attributes;
 for(let i=0;i<skinWeight.count;i++){
  assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
  assert.ok(skinIndex.getX(i)<h.inspect().bones && skinIndex.getY(i)<h.inspect().bones);
 }
 const bone=name=>h.skin.skeleton.getBoneByName(name);
 const footPos=new T.Vector3();
 const idleFoot=bone('leftFoot').getWorldPosition(footPos).y;
 assert.ok(idleFoot>.06 && idleFoot<.105);
 let hi=0,lo=1;
 for(let i=0;i<132;i++){
  h.update(1/60,{grounded:true,speed:2.75,verticalSpeed:0});
  const y=bone('leftFoot').getWorldPosition(footPos).y;
  hi=Math.max(hi,y);lo=Math.min(lo,y);
 }
 assert.ok(hi>.14&&lo<.11);
 for(let i=0;i<18;i++)h.update(1/60,{grounded:false,speed:4,verticalSpeed:3},{rewind:true});
 assert.ok(h.inspect().power>.9&&h.inspect().lift>.9);
 assert.ok(bone('rightArm').rotation.x>1.0);
 assert.ok(bone('leftFoot').getWorldPosition(footPos).y>.15);
 for(let i=0;i<72;i++)h.update(1/60,{grounded:true,speed:0,verticalSpeed:0});
 assert.ok(h.inspect().power<.005&&h.inspect().lift<.005&&h.inspect().gait<.005);
});
