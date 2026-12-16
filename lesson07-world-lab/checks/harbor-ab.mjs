process.on('uncaughtException',e=>{console.log(e.stack?.slice(-1400));process.exit(1)});
import {drawList,render,savePair} from './harbor-projector.mjs';
import fs from 'node:fs';import {resolve} from 'node:path';import assert from 'node:assert/strict';
if(!process.argv[2]||!process.argv[3])throw new Error('Usage: node checks/harbor-ab.mjs <baseline lesson07-world-lab dir> <candidate lesson07-world-lab dir>');
const base=process.argv[2],alt=process.argv[3];
const out=process.env.OUT||'harbor-evidence';fs.mkdirSync(out,{recursive:true});
function elm(){
 const cap=new Set();
 return Object.assign(new EventTarget(),{dataset:{},style:{},getAttribute(){return null},setAttribute(){},removeAttribute(){},setPointerCapture(i){cap.add(i)},releasePointerCapture(i){cap.delete(i)},hasPointerCapture(i){return cap.has(i)},focus(){},querySelector(){return {}}});
}
async function init(path,w,h,upgrade){
 const load=id=>import(resolve(path,'dist',id+'.js'));
 const T=await load('phase1/vendor/three.module'),{createWorld}=await load('world-lab'),{createControls}=await load('phase1/controls'),{createJourney}=await load('journey'),{createDirector}=await load('ride-director'),{sphereNormal}=await load('zones');
 const {desertLens}=await load('desert'),{volcanoLens}=await load('volcano'),{polarLens}=await load('polar'),{canalLens}=await load('canal');
 const slots=[elm(),elm(),elm()],elements=new Map(),canvas=Object.assign(elm(),{clientWidth:w,clientHeight:h,getBoundingClientRect:()=>({width:w,height:h,left:0,top:0})});
 globalThis.matchMedia=q=>({matches:q.includes('coarse')&&w<h});globalThis.window=new EventTarget();
 const factory=()=>({querySelector(){return{}},style:{}});globalThis.document={body:{dataset:{}},querySelectorAll:()=>slots,getElementById(k){if(!elements.has(k))elements.set(k,factory());return elements.get(k);}};
 const camera=new T.PerspectiveCamera(42,1,.12,160),scene=new T.Scene(),group=new T.Group();scene.add(group);camera.position.set(0,9.4,33.6);camera.lookAt(0,0,0);
 const world=createWorld(group,{interactive:true,harborUpgrade:upgrade});
 const input=createControls(camera,canvas,{radius:world.radius,maxRadius:world.maxRadius,lens:(n,p,a)=>Math.max(canalLens(n,p,a),polarLens(n,p,a),desertLens(n,p,a),volcanoLens(n,p,a))});
 camera.aspect=w/h;camera.fov=Math.max(39,2*Math.atan(Math.tan(.35)/camera.aspect)*180/Math.PI);camera.updateProjectionMatrix();
 const journey=createJourney({camera,canvas,input,scene,renderer:{setClearColor(){}}}),director=createDirector({scene,world,camera,canvas,input,journey,resume(){}});
 const d=1/60;
 function step(t,full=true){
  const q=director.step(t,d);
  if(full){world.update(d,t,camera,h,q);director.after(t,d,q);scene.updateMatrixWorld();camera.updateMatrixWorld();}
 }
 function run(t,n=145){for(let i=0;i<n;i++)step(t+(i+1-n)/60,i>=n-15)}
 function view(x,y,z,t){if(x==='home')journey.home();else if(x==='port')journey.goTo(0);else input.focus(sphereNormal(x,y),z,true);run(t);}
 const send=(s,x,y,id=1)=>canvas.dispatchEvent(Object.assign(new Event('pointer'+s,{cancelable:true}),{pointerId:id,button:0,clientX:x,clientY:y,pointerType:'touch'}));
 async function board(id,t,v){
   const st=t-2.25;step(st);const s=director.data().subjects.find(q=>q.id===id);
   assert(s,'missing ride '+id);
   let v3=new T.Vector3();
   if(id==='ferry')v3.copy(world.ferry.boat.position);else{
     let closest=null;
     scene.traverse(o=>{if(o.name==='邮运车厢'&&o.parent.type==='Group'){let q=o.position.clone().project(camera);const d=Math.abs((q.x+1)*w/2-s.x)+Math.abs((1-q.y)*h/2-s.y);if(!closest||d<closest.d)closest={d,p:o.position};}});
     v3.copy(closest.p);
   }
   input.focus(v3.normalize(),2.08,true);for(let i=0;i<160;i++)step(st,i>=149);
   let z=director.data(true).subjects.find(q=>q.id===id&&q.visible);
   assert(z,'cannot tap '+id+' '+JSON.stringify(director.data(true).subjects.filter(q=>q.id===id)));
   send('down',z.x,z.y);send('up',z.x,z.y);await Promise.resolve();assert.equal(director.data().id,id);
   slots[v].onclick();run(t,135);assert.equal(director.data().phase,'seated');assert.equal(director.data().view,v);
 }
 function leave(t){elements.get('ride-exit').onclick();run(t,95);assert.equal(director.data().phase,'free');}
 const dispose=()=>{director.dispose();journey.dispose();input.dispose();world.dispose();};
 return {T,camera,scene,world,view,run,step,board,leave,dispose,send,director,journey,input,slots};
}

const names=['globe','port','quay','bridge','ferry','rail','back'];
const results={},runs=[],touches=[];
function stat(arr){arr.sort((a,b)=>a-b);return [0,.5,.95,.99,1].map(q=>+arr[Math.floor((arr.length-1)*q)].toFixed(4));}
async function check(path,b){
 const r=await init(path,390,844,b),{camera,journey:j,director:d,send,run,input,slots}=r;
 const rec={upgrade:b,seat:[],touch:[]};
 r.view('home',0,0,3);
 function gestures(t) {
  const initial=input.normal.clone(),z=input.zoom;
  send('down',150,310);send('move',260,390);send('up',260,390);run(t,60);
  const rot=initial.angleTo(input.normal);assert(rot>.01,"no rotation");
  send('down',120,330,1);send('down',230,350,2);send('move',60,320,1);send('move',310,360,2);
  send('up',60,320,1);send('up',310,360,2);run(t+1,60);
  assert(!input.dragging);assert(input.zoom>z+.01,'no pinch: '+z+' '+input.zoom);assert.equal(d.data().phase,'free');
  rec.touch.push({t,rot,z,pinch:input.zoom});
 }
 gestures(4);await Promise.resolve();
 for (const [id,t] of [['ferry',59.4],['north',78]]) {
  await r.board(id,t,0);
  for (let i=0;i<3;i++){
   const u=t+i*3;
   if(i){slots[i].onclick();run(u,45);}
   assert.equal(d.data().phase,'seated');assert.equal(d.data().view,i);
   for(let k=0;k<5;k++) {send('down',330,390);send('move',50,344);send('up',50,344);run(u+.25*(k+1),15);}
   run(u+2,45);
   const {view,yaw,pitch,phase}=d.data();
   assert.equal(phase,'seated');assert(Math.abs(yaw)>2*Math.PI,'yaw '+yaw);assert(pitch>.03,"pitch "+pitch);
   rec.seat.push({id,view,yaw,pitch});
  }
  r.leave(t+10.5);gestures(t+11.5);await Promise.resolve();
 }
 j.goTo(3);run(96,230);j.next();run(100,240);rec.sky=j.data().flying;assert(rec.sky,'sky '+JSON.stringify(j.data()));
 j.goTo(2);run(110,600);j.next();run(115,300);rec.dive=j.data().depth;assert(j.data().inside,'reef '+JSON.stringify(j.data()));
 j.leave();run(120,300);assert(!j.data().diving);
 j.home();run(125,300);gestures(126);r.dispose();touches.push(rec);console.log('touch seats',rec.seat.length,'sky',rec.sky,'dive',rec.dive);
}
for (const b of [false,true])await check(b?alt:base,b);
for (const b of [false,true,true,false]){
 const r=await init(b?alt:base,390,844,b),{T,scene,camera}=r;
 const run={upgrade:b,cases:{}};runs.push(run);
 for(const name of names){
  const t=name==='ferry'?55:name==='rail'?18:2.5;
  if (name==='ferry'||name==='rail')await r.board(name==='ferry'?'ferry':'north',t,0);
  else if(name==='globe')r.view('home',0,0,t);
  else if(name==='port')r.view('port',0,0,t);
  else if(name==='quay')r.view(-15,-.5,4.2,t);
  else if(name==='bridge')r.view(-1.4,4.3,4.18,t);
  else if(name==='back')r.view(160,-8,2,t);
  let set=results[name]??={};let key=b?'upgrade':'base';let data=set[key]??={cpu:[],calls:[],tri:[]};
  const cpu=[],calls=[],tri=[];
  for(let i=-120;i<900;i++) {
   const ts=performance.now();
   r.step(t+i/60,true);
   const {draws,tris}=drawList(T,scene,camera);const ms=performance.now()-ts;
   if(i>=0){cpu.push(ms);calls.push(draws);tri.push(tris);}
  }
  data.cpu.push(...cpu);data.calls.push(...calls);data.tri.push(...tri);
  run.cases[name]={cpuMs:stat(cpu),draws:stat(calls),tri:stat(tri)};
  if(name==='ferry'||name==='rail')r.leave(t+18);
 }
 console.log('completed',b);r.dispose();
}
for(const section of Object.values(results))for(const pair of Object.values(section))for(const key in pair)pair[key]=stat(pair[key]);
console.log(JSON.stringify(results));
fs.writeFileSync(out+'/node-bench.json',JSON.stringify({note:'Node '+process.version+' (Linux) internal CPU logic, matrix updates and scene traversal only. No GPU draw or pixel rendering timed. Draws & triangles estimated from frustum, visibility, instances and mesh ranges. Simulated 390x844 portrait sensor with mock canvas controls. Timing values are not frame times or FPS. 2 runs per condition ABBA, per case: 120 warmup+900 sampled steps (dt=1/60). [min,p50,p95,p99,max]',results,runs,touches},null,2));
