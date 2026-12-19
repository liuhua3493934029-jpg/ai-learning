import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../preflight/package/rapier.mjs';
import {HIGH,CZ} from '../src/gravity.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {makeFlight} from '../src/flight.mjs';
import {makeWorks,BASE} from '../src/works.mjs';
await R.init();
const flow={flow:true},reverse={rewind:true},run={z:1,run:true},walk={z:1};
function trail(t,x,z=CZ){
 const world=new R.World({x:0,y:17.5,z:0});world.timestep=FIXED_DT;
 const w=makeWalker(R,world,{spawn:{x,y:(x<78?HIGH-(x===75?.6:0):BASE)-.93,z}});
 const field=createTimeField(),flock=makeFlight(R,world,field,true,true),works=makeWorks(R,world,field,true);
 w.setUp(-1);w.checkpoint(w.pose());world.step();
 let live=true;
 go.dispose=()=>{if(live){w.dispose();world.free();live=false;}};
 t.after(go.dispose);
 function step(k={}){
  const p=w.pose();
  field.select(field.get('dive').near?'dive':null);
  field.step(FIXED_DT,p,k);
  w.move(k,-Math.PI/2,FIXED_DT,c=>works.carry(c)||flock.carry(c));
  flock.sync();works.sync();world.step();w.finish();
  flock.checkpoint(w);works.checkpoint(w);
  return {...w.pose(),f:flock.state(w.pose()),g:works.state(w.pose())};
 }
 function go(n,k={}){
  let s;
  for(let i=0;i<n;i++)s=step(i===0?k:{...k,jump:false});
  return s;
 }
 go(12);
 return go;
}
const ok=(p,condition)=>assert.ok(condition,JSON.stringify(p));
function board(go){
 go(160,flow);go(14,run);go(33,{...run,jump:true});
 const perch=go(22);
 ok(perch,perch.f.support===0);
}
test('holding flow for two complete 12 s orbits never raises the second wing to the cliff',t=>{
 const go=trail(t,67);
 board(go);
 const before=go(1);
 let loops=0,last=before.f.time;
 for(let i=0;i<2*12/FIXED_DT;i++){
  const p=go(1,flow);
  if(p.f.time<last)loops++;
  last=p.f.time;
  ok(p,p.f.support===0&&p.f.direction===1&&p.f.dive.time===7.2&&Math.abs(p.f.heights[1]+1.56)<.001);
 }
 assert.equal(loops,2);
 assert.ok(Math.abs(last-before.f.time)<.001);
 console.log('held flow orbits',loops,'near clock',last,'dive pinned at',before.f.dive.time);
});
test('a running jump from the unrewound far bird cannot clear the visible cliff',t=>{
 const go=trail(t,75);
 go(90,flow);const low=go(12);
 ok(low,low.f.support===1);
 go(12,run);
 const stuck=go(50,{...run,flow:true,jump:true});
 ok(stuck,stuck.x<77.45&&stuck.f.saved!==2);
});
test('selective reverse holds the ridden wing at altitude and makes both jumps possible',t=>{
 const go=trail(t,67);board(go);
 const high=go(185,flow);
 const pair=go(229,reverse);
 ok(pair,pair.f.dive.direction===-1&&high.f.time===pair.f.time&&Math.abs(pair.f.heights[1]-1.98)<.001);
 const still=go(100);
 assert.deepEqual(still.f.heights,pair.f.heights);
 go(18,run);go(36,{...run,jump:true});
 const far=go(18);
 ok(far,far.f.support===1);
 go(19,run);go(36,{...run,jump:true});
 const top=go(22);
 ok(top,top.f.saved===2&&top.grounded&&top.resets===0);
});
test('rewinding too far leaves a visible height mismatch, recoverable without dying',t=>{
 const go=trail(t,67);board(go);
 const high=go(185,flow),over=go(450,reverse);
 ok(over,over.f.time===high.f.time&&over.f.dive.time===0&&over.f.heights[1]>over.f.heights[0]+1.8);
 go(720,flow);const retry=go(225,reverse);
 ok(retry,retry.f.support===0&&Math.abs(retry.f.heights[1]-1.98)<.001&&retry.resets===0);
});
test('held flow at the wall saturates, running and jumping cannot cross',t=>{
 const go=trail(t,83);
 const wall=go(170,{...run,...flow});
 ok(wall,wall.g.phase===0&&wall.x<88.5&&wall.g.saved===1);
 const jump=go(72,{...run,...flow,jump:true});
 ok(jump,jump.x<88.5&&jump.g.time===0);
});
test('continuous flow from a fully loaded tile re-raises the rack before the fastest approach',t=>{
 // Sprint along the forward edge of the plate, vary launch instant through contact.
 for(const launch of [-1,0,4,8,12,16,20,24,28,34,41]){
  const go=trail(t,82.86,CZ-1);
  const low=go(160,flow);ok(low,low.g.phase===1&&low.g.plate===0);
  let p;
  for(let i=0;i<180;i++){
   p=go(1,{...run,...flow,jump:i===launch+32&&launch>=0});
   ok(p,p.x<88.5&&p.g.support===-1&&p.resets===0);
  }
  ok(p,p.g.time===0&&p.g.levels[0]===3.8);
 }
 console.log('counterweight tested at both stops, then 11 held departures');
});
test('freeze the loaded tile, leave it, cross the deck and use the empty tile to ascend',t=>{
 const go=trail(t,83.86,CZ-1.7);
 const s=go(160,flow);ok(s,s.g.phase===1);
 go(36,{x:-1});const off=go(10);
 ok(off,off.g.plate===-1&&off.g.phase===1);
 go(167,walk);const bridge=go(10);ok(bridge,bridge.g.support===0);
 go(216,walk);const lift=go(18);ok(lift,lift.g.support===1&&lift.g.saved===2);
 const high=go(151,flow);ok(high,high.g.support===1&&Math.abs(lift.y-high.y-3)<.02);
 go(134,walk);const end=go(12);ok(end,end.g.saved===3&&end.resets===0);
});
test('midpoint tile can call an abandoned lift back, including after fall recovery',t=>{
 const go=trail(t,96.6);
 const up=go(100,flow);ok(up,up.g.phase===0);
 go(37,{x:1});const tile=go(10);
 ok(tile,tile.g.plate===1);
 const low=go(145,flow);ok(low,low.g.phase===1);
 go(37,{x:-1});go(18);go(105,walk);go(15);
 go(38,{x:1,run:true});const fall=go(150);
 ok(fall,fall.resets===1&&fall.g.saved===2&&Math.abs(fall.x-96.75)<.03&&fall.g.time===low.g.time);
});
test('jumping beside a lamp cannot use the low rail as an extra step while holding flow',t=>{
 for(const z of [1.3,1.4,1.425,1.435,1.45,1.475,1.5,1.55,1.6,1.7,1.8,1.9]){
  for(let tick=30;tick<=66;tick++){
   const go=trail(t,83.3,CZ-z);
   go(160,flow);go(tick,{...run,...flow});
   const hop={...run,...flow,jump:true};
   go(38,hop);
   const q=go(75,hop);
   ok(q,q.x<88.5&&q.g.saved<2&&q.resets===0);
   go.dispose();
  }
 }
 console.log('12 lateral positions x 37 launch ticks, 444 held sprint approaches');
});
