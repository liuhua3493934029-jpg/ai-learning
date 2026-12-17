// Offline-only: keep the existing centreline and reserve sailing headroom.
// Bounds cover actual hulls, cabins and sails independently of train timing.
import * as T from '../dist/phase1/vendor/three.module.js';
import {basis} from '../dist/vertical/model.js';
import {regattaPose} from '../dist/life/harbor-scenes.js';
export function measureVessels(root, world){
 const camera=new T.PerspectiveCamera(60,1,.1,150);
 camera.position.set(1,1,26);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 const envelopes=[],v=new T.Vector3(),m=new T.Matrix4();
 const named=['Packet boats','Red letter','浮珠岛 · 采珠艇','回信驳船','east: awning boat'];
 const boats=named.map(name=>{
  const o=root.getObjectByName(name);
  if(!o)throw Error('Missing vessel: '+name);
  o.geometry.computeBoundingBox();
  return o;
 });
 function sample(o,model){
  // Expand the projection of the real model's box by the sampling margin.
  const box=o.geometry.boundingBox,c=model.elements,axis=new T.Vector3(c[12],c[13],c[14]).normalize();
  let sr=0,top=0;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
   v.set(x,y,z).applyMatrix4(model);top=Math.max(top,v.length());
   sr=Math.max(sr,v.clone().normalize().distanceToSquared(axis));
  }
  reserve(o.name,axis,Math.sqrt(sr)*10+.07,top+.018);
 }
 function reserve(name,axis,r,top){envelopes.push({name,axis,reach:(r/10)**2,top});}
 // The slowest surface fleet loop is ~64.12 s. Individual timetables are
 // sampled independently so a bridge is safe regardless of where the train is.
 for(let t=0;t<=64.2;t+=.10){
  world.update(.10,t,camera,844);
  root.updateMatrixWorld(true);
  for(const o of boats){
   if(o.isInstancedMesh){
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);sample(o,m);}
   }else sample(o,o.matrixWorld);
  }
 }
 // These three sailboats live in a shared procedural instance batch. Use
 // their exported animation and the envelope of their sails and pennants.
 const harbour=basis([8,-9.25,9.96]);
 for(let t=0;t<=25.5;t+=.10)for(let i=0;i<3;i++){
  const {x,y,z,size}=regattaPose(t,i,{});
  const center=new T.Vector3(x,y,z).applyMatrix4(harbour);
  reserve('海湾帆船',center.clone().normalize(),.67*size+.07,center.length()+1.20*size);
 }
 // Instanced inter-zone traffic (when the world defines a navigable route).
 for(const route of world.traffic.routes.filter(r=>r.mode==='boat'))
  for(const p of route.samples)reserve('区域交通船',p.clone().normalize(),.32,p.length()+.27);
 function at(point){
  const n=point.clone().normalize();let top=0,name='';
  for(const e of envelopes)if(n.distanceToSquared(e.axis)<e.reach&&e.top>top){top=e.top;name=e.name;}
  return [top,name];
 }
 return {at,count:envelopes.length};
}
