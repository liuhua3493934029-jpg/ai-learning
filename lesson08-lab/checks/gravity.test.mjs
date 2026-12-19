import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../preflight/package/rapier.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {makeGravity,LOW,HIGH,CX,CZ} from '../src/gravity.mjs';
import {makeOrbit} from '../src/orbit.mjs';
await R.init();
test('paired dials change Rapier up, walk, jump, miss the edge, recover and return',t=>{
 const world=new R.World({x:0,y:-17.5,z:0});
 world.timestep=FIXED_DT;
 for(const [y,dy] of [[LOW,-.5],[HIGH,.5]])
  world.createCollider(R.ColliderDesc.cuboid(6,.5,4).setTranslation(CX,y+dy,CZ));
 const w=makeWalker(R,world,{spawn:{x:CX,y:LOW+.94,z:CZ}}),g=makeGravity(w);
 t.after(()=>{w.dispose();world.free()});world.step();
 const advance=(n,k={},open=true)=>{
  for(let i=0;i<n;i++){
   w.move(g.step(FIXED_DT,k,open),-Math.PI/2);
   world.step();w.finish();
  }
  return w.pose();
 };
 advance(80,{flow:true},false);assert.equal(g.state().flips,0);
 advance(96,{flow:true});assert.ok(world.gravity.y>0&&w.pose().y>3&&w.pose().y<10);
 const top=advance(140,{flow:true});
 assert.equal(g.state().flips,1);
 assert.ok(top.grounded&&Math.abs(top.y-HIGH+.905)<.01,JSON.stringify(top));
 assert.ok(advance(17,{jump:true}).y<top.y-.55);
 assert.ok(advance(50).grounded);
 assert.ok(advance(23,{x:1}).z<CZ-.7);
 assert.ok(advance(32,{z:1}).x>CX+1);
 for(let i=0;i<240&&!w.pose().resets;i++)advance(1,{x:1});
 const saved=advance(20);
 assert.ok(saved.resets===1&&saved.up===-1&&saved.grounded&&Math.abs(saved.z-CZ)<.03);
 const low=advance(200,{flow:true});
 assert.ok(low.grounded&&low.up===1&&Math.abs(low.y-LOW-.905)<.01);
 assert.equal(g.state().flips,2);assert.ok(world.gravity.y<0);
});
test('camera retains heading and finite pitch for every roll including 90 degrees',()=>{
 const o=makeOrbit({yaw:-1.57,pitch:.32});
 for(let i=0;i<=180;i++){
  const {up,direction:d}=o.frame({x:0,y:1,z:0},1/60,null,i*Math.PI/180);
  assert.ok(Math.abs(up.x*d.x+up.y*d.y+up.z*d.z-Math.sin(.32))<1e-6);
  assert.ok(d.x<-.94);
 }
});

import * as T from '../preflight/package/build/three.module.js';
import {buildQuarter} from '../src/quarter.mjs';
import {buildDistrict} from '../src/district.mjs';
import {createTimeField} from '../src/time-field.mjs';
test('actual arch, lowering grille, narrow sky walk and return route share collision geometry',t=>{
 const world=new R.World({x:0,y:-17.5,z:0}),scene=new T.Scene(),field=createTimeField();
 world.timestep=FIXED_DT;
 const d=buildDistrict(scene,R,world,field,true),street=buildQuarter(scene,R,world,field);
 const w=makeWalker(R,world,{spawn:{x:34,y:2.05,z:CZ}}),g=makeGravity(w);
 t.after(()=>{w.dispose();world.free()});world.step();
 function advance(n,k={}){
  for(let i=0;i<n;i++){
   field.step(FIXED_DT,w.pose(),k);
   w.move(g.step(FIXED_DT,k,street.sync()),-Math.PI/2);
   world.step();w.finish();d.checkpoint(w);
  }
  return w.pose();
 }
 const forward={z:1},flow={flow:true},back={z:-1};
 const locked=advance(160,forward);
 assert.ok(locked.x>38&&locked.x<38.5,JSON.stringify(locked));
 advance(160,flow);advance(151,forward);advance(12);
 assert.ok(Math.abs(w.pose().x-CX)<.5);
 const upper=advance(210,flow);
 assert.ok(upper.up<0&&upper.grounded&&Math.abs(upper.y-12.215)<.01,JSON.stringify(upper));
 const garden=advance(336,forward);assert.ok(garden.x>59&&garden.x<60&&garden.resets===0);
 advance(75,flow);assert.ok(field.get('astrolabe').time>1);
 advance(60,flow);assert.equal(field.get('astrolabe').time,1.8);
 advance(172,back);advance(14);
 assert.ok(w.pose().x<53&&w.pose().x>50);
 for(let i=0;i<200&&!w.pose().resets;i++)advance(1,{x:1});
 const saved=advance(16);
 assert.ok(saved.up===-1&&saved.resets===1&&saved.grounded);
 const returned=advance(210,flow);
 assert.ok(returned.up===1&&returned.grounded);
 const home=advance(240,back);assert.ok(home.x<35&&home.resets===1,JSON.stringify(home));
});

test('both ends of the usable dial clear the two overhead bell frames',t=>{
 for(const [x,z] of [[47.48,6],[42.39,6],[45,8.39],[45,3.61]]){
  const world=new R.World({x:0,y:-17.5,z:0}),field=createTimeField();
  world.timestep=FIXED_DT;
  field.register({id:'bell',initial:2.4,length:2.4,position:{x:36,y:2,z:6},sample(){}});
  const street=buildQuarter(new T.Scene(),R,world,field);
  const w=makeWalker(R,world,{spawn:{x,y:2.06,z}}),g=makeGravity(w);
  t.after(()=>{w.dispose();world.free()});world.step();
  for(let i=0;i<220;i++){
   w.move(g.step(FIXED_DT,{flow:true},street.sync()),-Math.PI/2);world.step();w.finish();
  }
  const p=w.pose();
  assert.ok(p.up===-1&&p.grounded&&Math.abs(p.y-12.215)<.02,JSON.stringify(p));
 }
});
