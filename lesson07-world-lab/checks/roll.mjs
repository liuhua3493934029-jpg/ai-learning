import {resolve} from 'node:path';const load=s=>import(resolve(process.argv[2]??new URL('../../',import.meta.url).pathname,"lesson07-world-lab/dist",s+'.js'));
const T=await load('phase1/vendor/three.module'),{createWorld}=await load('world-lab'),{createDirector}=await load('ride-director'),{createFleet}=await load('ride-fleet');
const world=createWorld(new T.Group(),{interactive:true}),V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera(75,390/844,.12,160),model=createFleet(new T.Group(),world),canvas=new EventTarget(),buttons=Array.from({length:3},()=>({setAttribute(){}})),dom=new Map();
globalThis.window=new EventTarget();globalThis.matchMedia=()=>({matches:false});
globalThis.document={body:{dataset:{}},querySelectorAll:()=>buttons,getElementById:id=>{if(!dom.has(id))dom.set(id,{querySelector(){return {}},style:{}});return dom.get(id)}};
Object.assign(canvas,{getBoundingClientRect:()=>({left:0,top:0,width:390,height:844}),setPointerCapture(){},focus(){},clientWidth:390,clientHeight:844});
let sky=false;
const d=createDirector({scene,world,camera,canvas,input:{maxZoom:4,update(){}},journey:{cancel(){},step(){},focus(){},data(){return {sky,diving:false}}},resume(){}});
const e=(t,x,y)=>canvas.dispatchEvent(Object.assign(new Event('pointer'+t),{pointerId:1,button:0,clientX:x,clientY:y}));
const jumps=[];let trials=0,miss=0,worst=0;
for(let epoch of [0,3,7,11,14,17,18,19,20,21,22,23,24,25,28,32,37,40,43,48,55])for(let roll=0;roll<360;roll+=15){
  const target=model.lines.find(l=>l.id==='north');
  target.update(epoch,true);
  camera.position.copy(target.p).normalize().multiplyScalar(23);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.rotateZ(roll*Math.PI/180);camera.updateMatrixWorld();
  d.step(epoch,1/60);scene.updateMatrixWorld(true);
  let z=d.data().subjects.filter(s=>s.id==='north')[1];
  e('down',z.x,z.y);e('up',z.x,z.y);await Promise.resolve();
  if(d.data().phase!=='boarding'){miss++;continue}
  let q=camera.quaternion.clone(),peak=0,f=0;
  for(let i=1;i<=100;i++){
   d.step(epoch+i/60,1/60);const a=camera.quaternion.angleTo(q)*180/Math.PI;if(a>peak){peak=a;f=i};q.copy(camera.quaternion)
  }trials++;worst=Math.max(worst,peak);if(peak>15)jumps.push({epoch,roll,peak:+peak.toFixed(2),f});
  dom.get('ride-exit').onclick();for(let i=101;i<=183;i++)d.step(epoch+i/60,1/60);
}
console.log({trials,miss,worst,over15:jumps.length,jumps:jumps.sort((a,b)=>b.peak-a.peak).slice(0,10)});

if(miss||trials!==504||worst>6)throw Error('Boarding continuity regression');
