import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../preflight/package/build/three.module.js';
import {frameBook,spread} from '../src/book-shot.mjs';
import {CX,DECK,DIAL} from '../src/belfry.mjs';
import {CZ} from '../src/gravity.mjs';

const point=(x,y,z)=>new T.Vector3(x,DECK-y,CZ-z);
function orbit(w,h,a=0){
 const camera=new T.PerspectiveCamera(61,w/h,.075,110);
 camera.position.copy(point(114.75-4.25*Math.cos(a),2.4,4.25*Math.sin(a)));
 camera.up.set(0,-1,0);camera.lookAt(point(114.75,1.65,0));
 return camera;
}
function project(camera,p,w,h){
 camera.updateMatrixWorld();
 const {x,y}=p.clone().project(camera);
 return [(1+x)*w/2,(1-y)*h/2];
}
function close(a,b){assert.ok(Math.abs(a-b)<1e-4,`${a} expected ${b}`);}
for(const [w,h] of [[1440,900],[1280,720],[390,844],[844,390]]){
 test(`the spine, cover width and end of the quill shot match the HUD at ${w}x${h}`,()=>{
  const camera=orbit(w,h);
  const {center}=frameBook(camera,1,0,6,w,h);
  const [x,y]=project(camera,center,w,h);
  const width=w<h*.99?Math.min(w*.92,590):Math.min(w*.92,h*1.28,1120);
  close(x,w/2);close(y,h/2);
  close(project(camera,center.clone().add(new T.Vector3(0,0,spread/2)),w,h)[0],x-width/2);
  assert.ok(width<w&&width*.682<h);
  const dial=orbit(w,h);
  frameBook(dial,1,1,6,w,h);
  const [ax,ay]=project(dial,point(DIAL,3.48,0),w,h);
  close(ax,w/2);close(ay,h/2);
  const [px,py]=project(dial,point(DIAL-.32,3.48-1.42,-1.63),w,h);
  const unit=h/(2*Math.tan(61*Math.PI/360)*(6.7/Math.min(1,w/h)-.32));
  close(px,ax-1.63*unit);close(py,ay+1.42*unit);
  assert.ok(px>27&&py<h-27);
 });
}
test('a side or reverse approach inherits the orbit exactly and never crosses the book spine',()=>{
 for(const a of [0,-1.4,1.4,2.9,-Math.PI]){
  const start=orbit(390,844,a);
  let prev=start;
  for(let j=0;j<=240;j++){
   const camera=start.clone(),k=j/240;
   const {center}=frameBook(camera,k,0,k*2.32,390,844);
   if(!j)close(camera.position.distanceTo(start.position),0);
   assert.ok(camera.position.distanceTo(center)>.38);
   assert.ok(camera.position.distanceTo(prev.position)<.14);
   assert.ok(camera.quaternion.angleTo(prev.quaternion)<.1);
   prev=camera;
  }
 }
});
