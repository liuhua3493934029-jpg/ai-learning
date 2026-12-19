import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {buildDistrict,gateHeight} from '../src/district.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
await R.init();

function route(t){
 const world=new R.World({x:0,y:-17.5,z:0});
 world.timestep=FIXED_DT;
 const field=createTimeField();
 const district=buildDistrict(new T.Scene(),R,world,field);
 world.createCollider(R.ColliderDesc.cuboid(4,.4,4).setTranslation(10,-.4,0));
 const w=makeWalker(R,world,{spawn:{x:7,y:.93,z:0}});
 world.step();
 t.after(()=>{w.dispose();world.free()});
 function move(n,z=0,x=0,flow=false){
  for(let i=0;i<n;i++){
   field.step(FIXED_DT,w.pose(),{flow});
   w.move({x,z},-Math.PI/2);
   world.step();
   assert.equal(w.finish(),false);
   district.checkpoint(w);
  }
  return w.pose();
 }
 return {move,w,read:district.state};
}
test('frozen portcullis, stair treads, tower turn and bell form one continuous walk',t=>{
 const {move,w,read}=route(t);
 const blocked=move(330,1);
 assert.ok(blocked.x>18.6&&blocked.x<19,JSON.stringify(blocked));
 move(132,0,0,true);
 const open=read().lift;
 assert.ok(Math.abs(open-gateHeight(2.2))<1e-6);
 move(130,1);
 const top=move(15);
 assert.ok(top.x>24&&top.x<26&&top.y>2&&top.grounded,JSON.stringify(top));
 assert.equal(read().saved,2);
 assert.equal(read().lift,open);
 move(132,0,1);
 const turn=move(12);
 assert.ok(turn.z>5&&turn.z<7,JSON.stringify(turn));
 move(206,1);
 const balcony=move(18);
 assert.ok(balcony.x>33&&balcony.grounded,JSON.stringify(balcony));
 assert.equal(read().bell.time,0);
 move(160,0,0,true);
 assert.equal(read().bell.time,2.4);
 assert.equal(w.pose().resets,0);
});
test('the gate cannot close onto a traveller, and cycles after they leave',t=>{
 const {move,read}=route(t);
 move(330,1);move(137,0,0,true);
 move(11,1);const p=move(12);
 assert.ok(Math.abs(p.x-19.2)<.4,JSON.stringify(p));
 move(240,0,0,true);
 assert.ok(read().lift>p.y+1);
 move(42,-1);move(15);
 move(80,0,0,true);
 assert.ok(read().lift<.24,JSON.stringify(read()));
});
test('a side excursion returns to the gate without leaving solid paving',t=>{
 const {move}=route(t);
 move(205,1);move(12);
 move(128,0,-1);const court=move(20);
 assert.ok(court.z<-5&&court.grounded,JSON.stringify(court));
 move(128,0,1);move(20);
 const gate=move(120,1);
 assert.ok(gate.x>18.6&&gate.x<19&&gate.grounded,JSON.stringify(gate));
});

test('the side-court instrument can turn without raising the distant gate',t=>{
 const {move,read}=route(t);
 move(200,1);move(10);
 move(133,0,-1);const view=move(14);
 assert.ok(view.z<-5.8&&view.grounded);
 move(60,0,0,true);
 const before=read();
 assert.ok(Math.abs(before.orrery.time-1)<1e-6);
 assert.equal(before.lift,0);
 move(130,0,1);
 assert.equal(before.orrery.time,read().orrery.time);
});

test('crossing earns a local recovery point without changing the suspended gate',t=>{
 const {move,w,read}=route(t);
 move(293,1);
 move(102,0,0,true);
 const lift=read().lift;
 assert.equal(read().saved,1);
 w.reset();
 const p=move(15);
 assert.equal(p.resets,1);
 assert.ok(p.grounded&&Math.abs(p.x-9)<.02);
 assert.equal(read().lift,lift);
});
