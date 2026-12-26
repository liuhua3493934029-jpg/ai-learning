import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {makeWaking} from '../src/waking.mjs';
import {makeWorks} from '../src/works.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {belfry,DECK,DIAL,inHall} from '../src/belfry.mjs';
import {CZ} from '../src/gravity.mjs';
await R.init();

test('city release is staged and cannot solve or displace any interactive collision track',()=>{
 const field=createTimeField(),remote={x:100,y:0,z:0};
 const names=['rain2','mist1','streetRain7','fountain','watch0','plazaClock','plazaGear',
  'bridge','grille','bell','astrolabe','dive','flock','works'];
 for(const id of names)field.register({id,position:{x:0,y:0,z:0},sample(){}});
 for(let bells=1;bells<=13;bells++){
  assert.equal(field.step(.05,remote,{bells}).flowing,0);
  for(const [i,name] of names.entries()){
   const enabled=i<3||i===3&&bells>=2||i>3&&i<7&&bells>=5;
   assert.equal(field.get(name).direction,Number(enabled),name);
  }
 }
});

test('physical floor meets the high rack, leads to a solid dial and allows the reverse walk',t=>{
 // Stub the drawing context only. Physics, meshes and the player are real.
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{
  get:(obj,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}
 })})};
 const world=new R.World({x:0,y:17.5,z:0});
 t.after(()=>{delete globalThis.document;world.free();});
 world.timestep=FIXED_DT;
 const field=createTimeField();
 makeWorks(R,world,field,true,true);
 belfry(new T.Scene(),R,world,field);
 const walker=makeWalker(R,world,{spawn:{x:106.5,y:DECK-.93,z:CZ}});
 walker.setUp(-1);world.step();
 let steps=0;
 function run(z,n){
  for(let i=0;i<n;i++){
   walker.move({z,run:true},-Math.PI/2);world.step();assert.equal(walker.finish(),false);
   if(++steps>15)assert.ok(walker.pose().grounded);
  }
  return walker.pose();
 }
 const at=run(1,260);
 assert.ok(inHall(at)&&at.x>DIAL-.57&&at.x<DIAL-.43,JSON.stringify(at));
 const back=run(-1,180);
 assert.ok(back.x>105&&back.x<110&&back.resets===0);
 walker.dispose();
});

test('the distant plaza, local flow, pigeons, windows and the last gaze survive skip and replay',()=>{
 const scene=new T.Scene(),field=createTimeField();
 const waking=makeWaking(scene,field),camera={position:new T.Vector3(-3,1.5,2)};
 const poses=()=>scene.children[0].children.map(m=>m.instanceMatrix.array.slice());
 const tick=(count,look=0)=>waking.update({camera,count,dt:.05,look});
 const initial=poses(),local={x:-4.9,y:.85,z:-1.95};
 for(let i=0;i<20;i++)field.step(.05,local,{flow:true});
 tick(0);
 const paused=poses(),people=waking.state().residents;
 assert.notDeepEqual(initial,paused);
 field.step(.05,local,{});tick(0);assert.deepEqual(poses(),paused);
 for(let count=1;count<=12;count++){
  for(let j=0;j<30;j++)tick(count);
  const s=waking.state();
  if(count<=3)assert.deepEqual(s.residents,people);
  if(count<=2)assert.equal(s.flight,0);
  if(count===3)assert.ok(s.flight>1.49);
  if(count===4)assert.notDeepEqual(s.residents,people);
  if(count<6)assert.equal(s.coachX,-10.8);
  if(count===7)assert.ok(s.coachX>-7);
  if(count===12)assert.equal(s.windows,28);
 }
 for(let j=0;j<=80;j++)tick(13,j/80);
 const fixed=waking.state();
 for(let j=0;j<40;j++)tick(13,1);
 assert.deepEqual(waking.state().residents,fixed.residents);
 assert.ok(poses().every(m=>m.every(Number.isFinite)));
 tick(0);assert.deepEqual(poses(),paused);
 camera.position.x=111;tick(12);assert.equal(scene.children[0].visible,false);
 camera.position.x=-2;tick(12);assert.equal(waking.state().windows,28);
 tick(0);tick(13,1);assert.equal(waking.state().windows,28);
});

test('restoring a checkpoint resamples its saved time and clears transient clock input',()=>{
 const field=createTimeField(),position={x:0,y:0,z:0};
 let sampled;
 field.register({id:'works',position,length:2.2,initial:.7,sample(t){sampled=t;}});
 field.step(.02,position,{flow:true});
 field.restore('works',1.26);
 assert.equal(sampled,1.26);
 assert.deepEqual(field.get('works'),{time:1.26,direction:0,near:false});
 field.restore('works',NaN);assert.equal(sampled,1.26);
 field.restore('works',6);assert.equal(sampled,2.2);
});
