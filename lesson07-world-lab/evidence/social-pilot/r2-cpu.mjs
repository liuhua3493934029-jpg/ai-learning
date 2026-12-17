// Run against built dist dir(s), not a GPU benchmark.
// Node timings isolate per-cell staging, pose math, instance sync and attribute range prep.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const pct=(xs,p)=>Number(xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*p)-1].toFixed(4));
const n=3600;
async function bench(dir){
 const load=file=>import(pathToFileURL(path.resolve(dir,file)).href);
 const T=await load('phase1/vendor/three.module.js');
 const {createWorld}=await load('world-lab.js'),{createWorldLife}=await load('life/runtime.js');
 const {landScenes}=await load('life/land-scenes.js');
 const root=new T.Group(),world=createWorld(root,{interactive:true,harborUpgrade:true});
 const rails=world.traffic.routes.filter(r=>r.mode==='rail');
 const cases=[{pack:'snow',scenes:landScenes.filter(s=>s.id==='polar-platform'),tier:null}];
 for(const [file,fn] of [['tea','makeTeaScenes'],['plaza','makePlazaScenes']]){
  let pack;try{pack=await load('life/social-'+file+'.js')}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND'&&e.message.includes('/social-'+file+'.js'))continue;throw e}
  for(const tier of [2,4,6])cases.push({pack:file,scenes:pack[fn]({socialCount:tier,rails,surface:world}),tier});
 }
 for(const {pack,scenes,tier} of cases){
  const options={socialCount:tier,rails};
  const parent=new T.Group(),life=createWorldLife(parent,world,scenes,options);
  const camera=new T.PerspectiveCamera(35,390/844,.1,200);camera.position.set(0,0,0);camera.updateMatrixWorld();
  const vis={intersects:()=>true,beyond:()=>false},frames=[];
  let maxBytes=0,maxTri=0,maxDetail=0;
  for(let j=-1200;j<n;j++){
   const t=(j+1200)/60;
   const st=performance.now();
   life.update(t,camera,844,vis);
   const dur=performance.now()-st;
   let bytes=0;
   for(const mesh of parent.children)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
     for(const r of attr.updateRanges)bytes+=r.count*4;
     attr.clearUpdateRanges();
   }
   if(j>=0){
    frames.push(dur);maxBytes=Math.max(maxBytes,bytes);
    const state=life.data();maxTri=Math.max(maxTri,state.triangles);
    assert.ok(state.cells.every(c=>c.active&&c.lod===2));
    maxDetail=Math.max(maxDetail,state.cells.reduce((n,c)=>n+(c.action?.highDetailResidents||0),0));
   }
  }
  console.log(JSON.stringify({dir,pack,tier,n,maxBytes,maxTri,maxDetail,medianMs:pct(frames,.5),p95Ms:pct(frames,.95),p99Ms:pct(frames,.99)}));
  life.dispose();
 }
 world.dispose();
}
for(const dir of process.argv.slice(2))await bench(dir);

