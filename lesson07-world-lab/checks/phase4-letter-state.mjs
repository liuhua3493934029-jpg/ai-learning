// Exercise the momentary sky-mail target against a real Three.js camera,
// the route's world model and an opaque foreground block. No display required.
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {createInteractions} from '../dist/interactions.js';
import {boarding} from '../dist/boarding.js';
import {skyEye,skyCenter} from '../dist/sky-camera.js';
import {basis,sites} from '../dist/vertical/model.js';
import assert from 'node:assert/strict';
const scene=new T.Scene(),g=new T.Group(),camera=new T.PerspectiveCamera(76.6,390/844,.12,160);
scene.add(g);
const world=createWorld(g,{interactive:true,harborUpgrade:true});
const canvas=Object.assign(new EventTarget(),{focus(){},getBoundingClientRect(){return {top:0,left:0,width:390,height:844}}});
const sheet={querySelector:()=>({}),showModal(){this.open=true},close(){this.open=false},dataset:{}};
globalThis.document={getElementById:()=>sheet};globalThis.matchMedia=()=>({matches:false});globalThis.window=new EventTarget();
const fx=createInteractions({THREE:T,scene,world,camera,canvas});
const picker=boarding({camera,scene,canvas,rides:{lines:[]},journey:{data:()=>({})},interactions:fx,resume(){}});
camera.up.set(0,1,0).transformDirection(basis(sites.sky));
skyEye(.46,.31,8.92,camera.position);camera.lookAt(skyCenter);camera.updateMatrixWorld();
const tick=(t,riding=false)=>{
  world.update(.016,t,camera,844,{sky:true});fx.update(t,.016,{sky:true},riding);scene.updateMatrixWorld();
};
const target=()=>fx.targets().find(o=>o.airmail);
tick(0);tick(3);const o=target();assert(o&&picker.locate(o,true).visible);
const wall=new T.Mesh(new T.BoxGeometry(1,1,.04),new T.MeshBasicMaterial());
wall.position.lerpVectors(camera.position,o.point,.97);wall.quaternion.copy(camera.quaternion);scene.add(wall);scene.updateMatrixWorld();
assert(!picker.locate(o,true).visible,'letter occluded by architecture');
wall.removeFromParent();wall.geometry.dispose();wall.material.dispose();
tick(3.1,true);assert(!target()&&!o.activate(),'a stale proxy may not trigger during travel');
tick(3.2);tick(6);assert(target());
tick(11);assert(!target(),'mail has returned to its box');
tick(15);assert(target());
camera.position.copy(skyCenter).multiplyScalar(-2);camera.lookAt(skyCenter);camera.updateMatrixWorld();
assert(!picker.locate(o,true).visible,'cannot catch mail through the planet');
tick(17);assert(!target());
picker.dispose();fx.dispose();world.dispose();
console.log('Sky letter: clear, opaque cover, ride suppression, return/repeat and far-side rejection OK');
