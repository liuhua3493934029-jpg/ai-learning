// From lesson07-world-lab: node checks/sea-geometry.mjs
// No device / GPU measurements. Count actual geometry and visible meshes in
// the same local subtree only. Excludes the shared sea patch in all modes.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(!process.argv[2]){
 const rows=[];
 for(const mode of ['legacy','shoal','dive']){
  const result=spawnSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  rows.push(JSON.parse(result.stdout));
 }
 const [original,a,b]=rows;
 assert(a.bytes<original.bytes&&b.bytes>original.bytes);
 assert.deepEqual(a.front,b.front);
 assert.deepEqual(a.grazing,original.grazing);
 assert.deepEqual(b.deep,original.deep);
 assert(a.front.triangles-original.front.triangles<4300);
 assert(a.front.batches-original.front.batches<=4);
 console.log(JSON.stringify(rows,null,2));process.exit(0);
}
const mode=process.argv[2];globalThis.location={search:'?ocean='+mode};
const T=await import('../dist/phase1/vendor/three.module.js');
const {createWorld}=await import('../dist/prototype-base.js');
const {createOcean}=await import('../dist/ocean-expanse.js');
const {sphereNormal}=await import('../dist/zones.js');
const group=new T.Group(),b=createWorld(group,{story:true,retireFerryLoops:true});
const reef=createOcean(group,{count:28}),cam=new T.PerspectiveCamera(66,.45,.12,160);
const axis=sphereNormal(2,-38),north=sphereNormal(2,52),center=axis.clone().setLength(9.96),d=844*cam.projectionMatrix.elements[5]/2;
const arrays=new Set();
reef.root.traverse(m=>{
 if(!m.isMesh)return;
 const g=m.geometry;
 for(const a of [...Object.values(g.attributes),g.index,m.instanceMatrix,m.instanceColor])if(a)arrays.add(a.array);
});
const bytes=Array.from(arrays).reduce((s,a)=>s+a.byteLength,0);
let t=0;
function at(ppm,facing,depth=0){
 cam.position.copy(center).addScaledVector(axis,facing*d/ppm).addScaledVector(north,Math.sqrt(1-facing*facing)*d/ppm);
 reef.update(t+=.7,depth,depth>.6,cam,844);
 let batches=0,triangles=0;
 reef.root.traverseVisible(m=>{
  if(!m.isMesh)return;batches++;
  triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
  if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite));
 });
 const film=reef.water.geometry.attributes.color.array.filter((_,i)=>i%4===3);
 return {batches,triangles,minAlpha:+Math.min(...film).toFixed(3)};
}
const front=at(48,1),grazing=at(36,.24),far=at(14,1),hidden=at(41,-1);
assert.equal(hidden.minAlpha,1);assert.equal(far.minAlpha,1);assert.equal(grazing.minAlpha,1);
assert.equal(front.minAlpha,mode==='legacy'?1:.19);
const deep=mode==='shoal'?null:at(41,1,.68);
if(mode==='shoal')assert(!reef.fish&&!reef.deep.children.length);
assert.deepEqual(at(48,1),front);
reef.dispose();assert(!reef.root.parent&&!reef.water.parent);b.dispose();
console.log(JSON.stringify({mode,bytes,front,grazing,far,hidden,deep}));
