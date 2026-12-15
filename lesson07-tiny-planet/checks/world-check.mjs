import {strict as assert} from 'node:assert';
import * as T from '../dist/vendor/three.module.js';
import {createWorld} from '../dist/world.js';
const group=new T.Group(),world=createWorld(group),camera=new T.PerspectiveCamera(39,1.4,.12,160);
let calls=0,tris=0,bytes=0,staticMax=0;
for(const mesh of group.children){
 if(!mesh.isMesh)continue;
 calls++;
 const g=mesh.geometry,A=g.getAttribute('position');
 tris+=(g.index?.count??A.count)/3*(mesh.isInstancedMesh?mesh.count:1);
 for(const a of Object.values(g.attributes)){assert.ok(a.array.every(Number.isFinite),'finite '+mesh.name);bytes+=a.array.byteLength}
 if(g.index)bytes+=g.index.array.byteLength;
 if(!mesh.isInstancedMesh)for(let i=0;i<A.count;i++)staticMax=Math.max(staticMax,Math.hypot(A.getX(i),A.getY(i),A.getZ(i)));
}
assert.ok(calls<=12&&tris<=160000&&staticMax<=12.2);
let elapsed=[];
for(let i=0;i<2400;i++){const a=i/47;camera.position.set(18*Math.cos(a),10*Math.sin(a*2),18*Math.sin(a));const now=performance.now();world.update(1/60,i/13,camera);elapsed.push(performance.now()-now);for(const mesh of group.children) if(mesh.isInstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite),'finite animation');}
elapsed.sort((a,b)=>a-b);
console.log(JSON.stringify({meshDraws:calls,geometryTriangles:tris,bufferBytes:bytes,maxStaticRadius:staticMax,updates:2400,medianUpdateMs:elapsed[1199],p95UpdateMs:elapsed[2279]}));
world.dispose();assert.equal(group.children.length,0);
