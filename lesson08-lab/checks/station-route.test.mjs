import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {makeStation, STATION} from '../src/station.mjs';
import {makeWalker, FIXED_DT} from '../src/walker.mjs';
import {makeOrbit} from '../src/orbit.mjs';
await R.init();

function fixture(t){
 const world=new R.World({x:0,y:-17.5,z:0});
 world.timestep=FIXED_DT;
 const station=makeStation(new T.Scene(),R,world);
 station.setDoor(1);
 const player=makeWalker(R,world,{spawn:STATION.spawn,spawnFacing:-Math.PI/2});
 world.step();
 t.after(()=>{player.dispose();world.free();});
 function walk(x,z,n){
  for(let i=0;i<n;i++){
   player.move({x,z},-Math.PI/2);
   world.step();
   assert.equal(player.finish(),false);
  }
  return player.pose();
 }
 return {player,walk,station};
}

test('the window is solid and the rail blocks a sideways exit',t=>{
 const {walk}=fixture(t);
 const atGlass=walk(1,0,42);
 assert.ok(atGlass.z>1.5&&atGlass.z<2);
 const hit=walk(0,1,60);
 assert.ok(hit.x<-32 && hit.x>-32.3 && hit.grounded);
 walk(-1,0,42);
 const through=walk(0,1,140);
 assert.ok(through.x>-27&&through.x<-25);
 const rail=walk(-1,0,90);
 assert.ok(rail.z>-1.85&&rail.z<-1.66&&rail.grounded);
});

test('ordinary walking allows returning through the same door and the camera follows',t=>{
 const {player,walk,station}=fixture(t);
 const orbit=makeOrbit({yaw:-Math.PI/2,pitch:.12,distance:5.2});
 const camera=new T.PerspectiveCamera(61,390/844,.075,110);
 let distance=0;
 for(const z of [1,-1]){
  for(let i=0;i<320;i++){
   const p=walk(0,z,1),anchor={x:p.x,y:p.y+.67,z:p.z};
   const view=orbit.frame(anchor,FIXED_DT,player.sweep);
   assert.ok(view.distance>2.7&&view.distance<=5.2);
   camera.position.copy(view.position);camera.lookAt(anchor.x,anchor.y,anchor.z);
   station.cull(camera);
   if(p.x<-32)assert.equal(station.cabin.visible,true);
   distance=view.distance;
  }
  const pose=player.pose();
  if(z===1){
   assert.ok(pose.x>-20&&pose.grounded&&distance>5.1);
   assert.equal(station.cabin.visible,false);
  }else{
   assert.ok(pose.x<-32&&pose.grounded&&distance<4);
  }
 }
});

test('folds, glass and station ornament have finite coordinates throughout the reveal',t=>{
 const {station}=fixture(t);
 for(const q of [0,.43,1]){
  station.setCurtain(q);
  station.group.traverse(o=>{
   for(const attr of Object.values(o.geometry?.attributes??{}))assert.ok(attr.array.every(Number.isFinite));
  });
 }
});
