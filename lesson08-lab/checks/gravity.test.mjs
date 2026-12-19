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
