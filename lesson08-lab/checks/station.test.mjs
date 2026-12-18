import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {makeStation,STATION} from '../src/station.mjs';
import assert from 'node:assert/strict';
await R.init();
const world=new R.World({x:0,y:-17.5,z:0});
world.timestep=FIXED_DT;
world.createCollider(R.ColliderDesc.cuboid(6,.4,4.95).setTranslation(-6,-.4,0));
const station=makeStation(new T.Scene(),R,world);
const w=makeWalker(R,world,{spawn:STATION.spawn,spawnFacing:-Math.PI/2});
function run(n){for(let i=0;i<n;i++){w.move({x:0,z:1,run:false},-Math.PI/2);world.step();if(w.finish())throw Error('unexpected respawn');}return w.pose()}
const closed=run(125);
assert(closed.x<STATION.doorX-.20,JSON.stringify(closed));
assert(closed.x>-32.25,JSON.stringify(closed)); // Walked up to the closed door.
station.setDoor(1);
const open=run(500);
assert(open.x>-11.1&&open.grounded,JSON.stringify(open));
console.log(JSON.stringify({closed,open}));
