import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../preflight/package/rapier.mjs';
import {HIGH,CZ} from '../src/gravity.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {makeFlight,TOP} from '../src/flight.mjs';
await R.init();

function run(t,x=67){
 const world=new R.World({x:0,y:17.5,z:0});world.timestep=FIXED_DT;
 const field=createTimeField(),flight=makeFlight(R,world,field);
 const w=makeWalker(R,world,{spawn:{x,y:HIGH-.93,z:CZ}});
 w.setUp(-1);w.checkpoint(w.pose());world.step();
 t.after(()=>{w.dispose();world.free()});
 function go(n,k={}){
  for(let i=0;i<n;i++){
   const p=w.pose();
   field.step(FIXED_DT,p,k);
   w.move({...k,jump:k.jump&&i===0},-Math.PI/2,FIXED_DT,flight.carry);flight.sync();
   world.step();w.finish();flight.checkpoint(w);
  }
  return {...w.pose(),...flight.state(w.pose())};
 }
 go(15);
 return go;
}
const flow={flow:true},runKey={z:1,run:true};
test('flight clock is local and stops exactly, both wings support a physical ascent',t=>{
 const go=run(t);
 const parked=go(160,flow);
 assert.ok(Math.abs(parked.heights[0]-.18)<.001);
 assert.equal(go(90).time,parked.time);
 go(14,runKey);
 go(33,{...runKey,jump:true});
 const first=go(20);
 assert.equal(first.support,0,JSON.stringify(first));
 for(let i=0;i<185;i++){
  const ride=go(1,flow);
  assert.equal(ride.support,0,JSON.stringify(ride));
 }
 const high=go(12);
 assert.ok(high.y<first.y-1.35);
 assert.equal(go(40).time,high.time);
 go(18,runKey);go(36,{...runKey,jump:true});
 const second=go(20);
 assert.equal(second.support,1,JSON.stringify(second));
 go(19,runKey);go(36,{...runKey,jump:true});
 const top=go(25);
 assert.ok(top.grounded&&top.saved===2&&top.resets===0&&Math.abs(top.y-HIGH+TOP+.905)<.02,JSON.stringify(top));
});
test('release while riding and repeated rise/descent never detach the grounded capsule',t=>{
 const go=run(t,70.8);go(55);
 for(let n=0;n<15;n++){
  for(let i=0;i<102;i++){
   const p=go(1,flow);
   assert.equal(p.support,0,JSON.stringify(p));
  }
  const a=go(1),b=go(12);
  assert.ok(a.time===b.time&&Math.abs(a.y-b.y)<.015);
 }
});
test('falling beside a wing returns to this cliff and preserves the frozen time',t=>{
 const go=run(t);
 const a=go(170,flow);
 go(45,{x:1,run:true});go(30,runKey);
 const b=go(110);
 assert.ok(b.resets===1&&b.saved===1&&b.grounded&&b.up===-1&&b.time===a.time,JSON.stringify(b));
});
test('the flower and previous bell cannot wake a distant flock',t=>{
 const go=run(t,62.25);assert.equal(go(60,flow).time,0);
});
test('oncoming wing catches a jump before the first glide, and does not carry a jumping player',t=>{
 const go=run(t);
 go(54,flow);
 go(14,{...flow,...runKey});
 go(33,{...flow,...runKey,jump:true});
 const p=go(13,flow);
 assert.ok(p.direction===1&&p.time<2.4&&p.support===0&&p.resets===0,JSON.stringify(p));
 const air=go(7,{...flow,jump:true});
 assert.ok(!air.grounded&&air.support===-1&&air.y<p.y-.36,JSON.stringify(air));
 assert.equal(go(40,flow).support,0);
});
test('no invisible bridge and no automatic access to the lookout',t=>{
 const go=run(t);
 const p=go(140,runKey);
 assert.ok(p.x<77.45&&p.saved===1&&p.time===0,JSON.stringify(p));
});
test('the lookout becomes the next recovery point after the second landing',t=>{
 const go=run(t);
 go(160,flow);go(14,runKey);go(33,{...runKey,jump:true});go(20);
 go(185,flow);go(18,runKey);go(36,{...runKey,jump:true});go(20);
 go(19,runKey);go(36,{...runKey,jump:true});go(25);
 const high=go(135,flow);
 assert.ok(high.saved===2&&high.heights[1]<1);
 go(32,{z:-1,run:true});
 const back=go(40);
 assert.equal(back.support,1);
 go(36,{x:1,run:true});
 const drop=go(140);
 assert.ok(drop.saved===2&&drop.resets===1&&drop.grounded&&Math.abs(drop.x-79.45)<.05,JSON.stringify({back,drop}));
});
