import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../preflight/package/rapier.mjs';
import {CZ} from '../src/gravity.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {makeFlight} from '../src/flight.mjs';
import {BASE,makeWorks,RISE} from '../src/works.mjs';
await R.init();

function start(t,x=83,tower=true){
 const world=new R.World({x:0,y:17.5,z:0});
 world.timestep=FIXED_DT;
 const field=createTimeField(), birds=makeFlight(R,world,field,tower);
 const gear=tower?makeWorks(R,world,field):null;
 const walker=makeWalker(R,world,{spawn:{x,y:BASE-.93,z:CZ}});
 walker.setUp(-1);walker.checkpoint(walker.pose());world.step();
 t.after(()=>{walker.dispose();world.free()});
 function go(n,k={}){
  for(let i=0;i<n;i++){
   field.step(FIXED_DT,walker.pose(),k);
   walker.move({...k,jump:i===0&&k.jump},-Math.PI/2,FIXED_DT,c=>gear?.carry(c)||birds.carry(c));
   birds.sync();gear?.sync();world.step();walker.finish();
   birds.checkpoint(walker);gear?.checkpoint(walker);
  }
  const p=walker.pose();
  return {...p,...gear?.state(p),birds:birds.state(p)};
 }
 go(10);
 return go;
}
const walk={z:1},back={z:-1},flow={flow:true},side={x:1,run:true};
function check(p,expr){assert.ok(expr,JSON.stringify(p));}
test('from the belvedere to the upper landing and back on foot, no jump or reset',t=>{
 const go=start(t);
 go(77,walk);const first=go(15);
 check(first,first.saved===1&&first.phase===0);
 const ready=go(175,flow);
 check(ready,ready.phase===1);
 go(101,walk);const rack=go(20);
 check(rack,rack.support===0&&rack.time===ready.time);
 go(114,walk);const hub=go(10);
 check(hub,hub.saved===2);
 go(105,walk);const lift=go(20);
 check(lift,lift.support===1);
 for(let i=0;i<254;i++){
  const s=go(1,flow);check(s,s.support===1&&s.grounded);
 }
 const high=go(10);
 check(high,Math.abs(lift.y-high.y-RISE)<.01);
 go(141,walk);const end=go(18);
 check(end,end.saved===3&&end.grounded&&end.resets===0&&end.birds.time===0);
 go(141,back);const ride=go(10);
 check(ride,ride.support===1);
 go(280,flow);const low=go(30);
 check(low,low.phase===1&&low.support===1);
 go(393,back);const home=go(10);
 check(home,home.grounded&&home.x<85&&home.birds.saved===2&&home.resets===0);
});
test('walking straight ahead drops to the recessed rack and cannot reach the hub',t=>{
 const go=start(t);
 const p=go(420,walk);
 check(p,p.support===0&&p.y>BASE+2&&p.x<94.5&&p.saved===1);
 const q=go(180,flow);
 check(q,q.support===0&&q.phase===1&&q.resets===0);
});
test('a stopped low lift cannot cross the tall step even with a running jump',t=>{
 const go=start(t,96);
 go(180,flow);go(140,walk);
 const blocked=go(90,{...walk,run:true,jump:true});
 check(blocked,blocked.support===1&&blocked.saved===2&&blocked.x<104&&blocked.resets===0);
});
test('repeated cycles, mid-stroke freezes, jumping detaches and falling restores the hub',t=>{
 const go=start(t,96);
 go(180,flow);go(113,walk);go(10);
 for(let i=0;i<11;i++){
  const p=go(114,flow),q=go(12);
  check(q,p.support===1&&q.support===1&&p.time===q.time&&Math.abs(p.y-q.y)<.01);
 }
 const air=go(6,{jump:true,flow:true});
 check(air,!air.grounded&&air.support===-1);
 const p=go(60);
 go(41,side);const q=go(120);
 check(q,q.saved===2&&q.resets===1&&q.grounded&&Math.abs(q.x-96.75)<.01&&q.time===p.time);
});
test('upper checkpoint survives stepping off a returning lift',t=>{
 const go=start(t,96);
 go(180,flow);go(114,walk);go(15);go(251,flow);go(130,walk);go(10);
 go(130,back);const p=go(20);
 check(p,p.support===1&&p.saved===3);
 go(42,side);const q=go(120);
 check(q,q.saved===3&&q.grounded&&q.resets===1&&Math.abs(q.x-106.5)<.01);
});
test('the old balustrade still blocks the legacy route and the flock cannot move the works',t=>{
 const old=start(t,83,false)(180,walk);
 check(old,old.x<85.5&&old.x>84&&old.grounded);
 const far=start(t,80)(90,flow);
 check(far,far.birds.time>1&&far.time===1.15&&!far.near);
});
test('stepping back across the seam re-arms the approach checkpoint',t=>{
 const go=start(t);
 go(82,walk);go(10);go(60,back);const bird=go(10);
 check(bird,bird.birds.saved===2&&bird.saved===0);
 go(61,walk);go(10);go(177,flow);go(112,walk);go(11);
 go(45,side);const s=go(115);
 check(s,s.resets===1&&s.saved===1&&s.grounded&&Math.abs(s.x-86.6)<.01);
});
