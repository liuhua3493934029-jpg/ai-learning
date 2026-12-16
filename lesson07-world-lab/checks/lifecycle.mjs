// Renderer-free lifecycle check; Node, not a WebGL context loss or mobile endurance test.
// From lesson07-world-lab: node checks/lifecycle.mjs > lifecycle.json
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const from=file=>import(pathToFileURL(path.resolve(process.env.DIST||'dist',file)));
const T=await from('phase1/vendor/three.module.js'),{createControls}=await from('phase1/controls.js'),{createWorld,REGIONS}=await from('world-lab.js'),{sphereNormal}=await from('zones.js');
const root=new T.Group(),iterations=12,steps=1500;
const rows=[];
for(let run=0;run<iterations;run++){
 const listeners=new Map(),dom={style:{},addEventListener:(key,cb)=>listeners.set(key,cb),removeEventListener(k,f){if(listeners.get(k)===f)listeners.delete(k)},getAttribute:()=>null,setAttribute(){},removeAttribute(){},getBoundingClientRect:()=>({width:390,height:844,left:0,top:0})};
 const camera=new T.PerspectiveCamera(76.6,390/844,.12,160),world=createWorld(root,{load:3,scenario:'mixed',mode:'zoned'});
 const controls=createControls(camera,dom,{radius:world.radius,maxRadius:world.maxRadius}),objects=new Set(),disposed=new Set();
 root.traverse(o=>{if(!o.isMesh)return;objects.add(o.geometry);objects.add(o.material);if(o.isInstancedMesh)objects.add(o)});
 for(const g of objects)g.addEventListener('dispose',()=>disposed.add(g));
 let min=Infinity,max=0,finiteMatrixChecks=0;
 for(let f=0;f<steps;f++){
  const advance=f===750;
  if(f%150===0){const r=REGIONS[(run+f/150)%REGIONS.length];controls.focus(sphereNormal(r.lon,r.lat),f%300?3.55:1.62)}
  if(f%150===100)controls.home();
  controls.update(1/60);world.update(1/60,f/60+(f>=750?3600:0),camera,844);
  const n=world.data().dynamic;assert(n<=world.data().totalDynamic&&n>=48);min=Math.min(min,n);max=Math.max(max,n);
  if(advance||f%15===0||f===749||f===1499){
   root.updateMatrixWorld(true);
   root.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));finiteMatrixChecks++;
    if(o.instanceMatrix){
     assert(o.count>=0&&o.count<=o.instanceMatrix.count);
     assert(o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite));finiteMatrixChecks+=o.count;
    }
   });
  }
 }
 controls.dispose();world.dispose();
 assert.equal(root.children.length,0);
 assert.equal(listeners.size,0);
 assert.equal(objects.size,disposed.size);
 rows.push({targets:objects.size,disposed:disposed.size,finiteMatrixChecks,dynamicMin:min,dynamicMax:max});
}
console.log(JSON.stringify({scope:'Node logical test only; 12 fresh worlds, 25 logical seconds each at 60Hz, 3600 s phase offset after 12.5 s each. Checks disposal notifications and sampled matrix finiteness, not GC reclamation, visual continuity or hardware/GPU behavior.',iterations,steps,rows},null,2));

