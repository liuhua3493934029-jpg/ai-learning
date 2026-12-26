import test from 'node:test';
import assert from 'node:assert/strict';
import R from '../preflight/package/rapier.mjs';
import * as T from '../preflight/package/build/three.module.js';
import {makeInput} from '../src/input.mjs';
import {makeWalker,FIXED_DT} from '../src/walker.mjs';
import {createTimeField} from '../src/time-field.mjs';
import {clockHands} from '../src/plaza-signs.mjs';
import {buildDistrict} from '../src/district.mjs';
import {buildQuarter} from '../src/quarter.mjs';
import {buildGorge} from '../src/viaduct.mjs';
await R.init();

function controls(t){
 globalThis.window=Object.assign(new EventTarget(),{performance});
 globalThis.document=new EventTarget();
 class Pad extends EventTarget{
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
  setPointerCapture(){throw new DOMException('Pointer already up','NotFoundError');}
 }
 const pad=Object.fromEntries(['viewport','stick','jump','flow','rewind'].map(key=>[key,new Pad()]));
 const input=makeInput(pad);
 t.after(()=>{input.dispose();delete globalThis.window;delete globalThis.document;});
 function send(key,type,id,x=50,y=50){
  const event=new Event(type,{cancelable:true});
  Object.assign(event,{clientX:x,clientY:y,pointerType:'touch',pointerId:id,button:0});
  (pad[key]??window).dispatchEvent(event);
 }
 return {input,send};
}
test('a cancelled second tap cannot erase a completed jump between frames',t=>{
 const {input,send}=controls(t);
 send('jump','pointerdown',1);send('jump','pointerup',1);
 send('jump','pointerdown',2);send('jump','pointercancel',2);
 assert.equal(input.sample().jump,true);
 assert.equal(input.sample().jump,false);
});
test('without capture, each outside release reaches just its own control',t=>{
 const {input,send}=controls(t);
 send('stick','pointerdown',1);send('flow','pointerdown',2);
 send('outside','pointermove',1,50,-10);
 send('jump','pointerdown',3);send('outside','pointerup',3);
 const keys=input.sample();
 assert.ok(keys.run&&keys.jump&&keys.flow&&keys.z===1);
 send('outside','pointercancel',2);
 assert.equal(input.sample().flow,false);
 assert.equal(input.sample().z,1);
 send('outside','pointerup',1);
 assert.equal(input.sample().z,0);
 send('jump','pointerdown',4);window.dispatchEvent(new Event('pagehide'));
 assert.equal(input.sample().jump,false);
});
for(const up of [1,-1])test('short tap after a slow frame at the edge launches once, up '+up,t=>{
 const {input,send}=controls(t);
 const world=new R.World({x:0,y:-17.5*up,z:0});
 world.timestep=FIXED_DT;
 world.createCollider(R.ColliderDesc.cuboid(2,.4,2).setTranslation(0,-.4*up,0));
 const w=makeWalker(R,world,{spawn:{x:0,y:.93*up,z:0}});
 w.setUp(up);world.step();
 t.after(()=>{w.dispose();world.free();});
 function tick(){w.move(input.sample(),0);world.step();w.finish();return w.pose();}
 for(let i=0;i<12;i++)tick();
 assert.ok(w.pose().grounded);
 send('stick','pointerdown',1,50,0);
 for(let i=0;i<60&&w.pose().grounded;i++)tick();
 assert.equal(w.pose().grounded,false);
 for(let i=0;i<5;i++)tick();
 send('jump','pointerdown',2);send('jump','pointerup',2);
 const jump=tick();
 assert.ok(jump.launched&&jump.verticalSpeed>5);
 for(let i=0;i<16;i++)assert.equal(tick().launched,false);
 assert.ok((w.pose().y-jump.y)*up>.55);
});
function place(t){
 const field=createTimeField(),scene=new T.Scene(),world=new R.World({x:0,y:-17.5,z:0});
 t.after(()=>world.free());
 function run(p,n,flow=true){for(let i=0;i<n;i++)field.step(FIXED_DT,p,{flow});}
 return {field,scene,world,run};
}
test('local clock blades cross midnight, freeze, and stay independent of the viaduct',t=>{
 const {scene,field,run}=place(t);
 buildGorge(scene,field);
 const gear=scene.getObjectByName('gorgeGear');
 const plaza={x:-8,y:1,z:0};
 const hands=clockHands(scene,26.8,13.6,-.85,-Math.PI/2,3.86,field,'plazaClock',{x:6,y:1,z:0});
 const matrix=new T.Matrix4();
 function blade(i){hands.getMatrixAt(i,matrix);return Math.atan2(matrix.elements[4],matrix.elements[5]);}
 assert.ok(Math.abs(blade(0)+Math.PI/30)<1e-6);
 run(plaza,60);
 assert.ok(Math.abs(blade(0))<1e-6);
 assert.equal(gear.rotation.x,0);
 run(plaza,180);
 assert.ok(blade(0)>blade(1)&&blade(1)>blade(2)&&blade(2)>0);
 const snapshot=hands.instanceMatrix.array.slice();
 run(plaza,45,false);run({x:-22,y:1,z:0},60);
 assert.deepEqual(hands.instanceMatrix.array,snapshot);
 assert.ok(gear.rotation.x>0);
 run(plaza,24);
 assert.notDeepEqual(hands.instanceMatrix.array,snapshot);
});
test('completed bell and iris respond without cycling either lock or its collider',t=>{
 const {scene,field,world,run}=place(t);
 buildDistrict(scene,R,world,field,true,true,true);
 const street=buildQuarter(scene,R,world,field,true);
 const poses=()=>{
  const positions=[];
  world.forEachCollider(c=>positions.push(c.translation()));
  return positions;
 };
 const bell={x:36,y:2,z:6},star={x:59,y:12.2,z:6};
 run(bell,60);run(star,60);
 assert.equal(field.get('bellEcho').time,0);
 assert.equal(field.get('astrolabeEcho').time,0);
 run(bell,100);run(star,65);assert.equal(street.sync(),true);
 const locked=poses();
 for(const [key,node,place,stop] of [['bell','streetBell',bell,2.4],['astrolabe','starOrbits',star,1.8]]){
  const obj=scene.getObjectByName(node),angle=obj.rotation.x;
  run(place,37);
  assert.notEqual(obj.rotation.x,angle);
  const moving=obj.rotation.x;
  run(place,80,false);
  assert.equal(obj.rotation.x,moving);
  assert.equal(field.get(key).time,stop);
  assert.equal(street.sync(),true);
  assert.deepEqual(poses(),locked);
 }
 const dial=scene.getObjectByName('vistaClock');
 run({x:45,y:2,z:6},60);
 assert.ok(dial.rotation.x>0);
});
