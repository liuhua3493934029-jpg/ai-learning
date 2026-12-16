import {resolve} from 'node:path';const load=s=>import(resolve(process.argv[2]??new URL("../../",import.meta.url).pathname,"lesson07-world-lab/dist",s+'.js'));
const T=await load('phase1/vendor/three.module'),{createWorld}=await load('world-lab'),{createDirector}=await load('ride-director'),{createFleet}=await load('ride-fleet');
const worldRoot=new T.Group(),world=createWorld(worldRoot,{interactive:true}),V=T.Vector3,scene=new T.Scene(),camera=new T.PerspectiveCamera(75,390/844,.12,160),model=createFleet(new T.Group(),world),canvas=new EventTarget(),buttons=Array.from({length:3},()=>({setAttribute(){}})),dom=new Map();
globalThis.window=new EventTarget();globalThis.matchMedia=()=>({matches:false});
globalThis.document={body:{dataset:{}},querySelectorAll:()=>buttons,getElementById:id=>{if(!dom.has(id))dom.set(id,{querySelector(){return {}},style:{}});return dom.get(id)}};
Object.assign(canvas,{getBoundingClientRect:()=>({left:0,top:0,width:390,height:844}),setPointerCapture(){},focus(){},clientWidth:390,clientHeight:844});
let sky=false;
const d=createDirector({scene,world,camera,canvas,input:{maxZoom:4,update(){}},journey:{cancel(){},step(){},focus(){},data(){return {sky,diving:false}}},resume(){}});
const e=(t,x,y)=>canvas.dispatchEvent(Object.assign(new Event('pointer'+t),{pointerId:1,button:0,clientX:x,clientY:y}));
const rc=new T.Raycaster();const bins=[];worldRoot.updateMatrixWorld(true);worldRoot.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)bins.push(o)});
for(const target of model.lines)for(let view of [0,1,2]){
  const {id}=target;
  target.update(0,true);
  camera.position.copy(target.p).normalize().multiplyScalar(23);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  d.step(0,1/60);scene.updateMatrixWorld(true);
  let list=d.data().subjects.filter(s=>s.id===id);let z=list[1]||list[0];
  e('down',z.x,z.y);e('up',z.x,z.y);await Promise.resolve();
  if(d.data().id!==id){console.log('skip',id,d.data().id);break}
  buttons[view].onclick();
  let obs=[];let q=camera.quaternion.clone(),p=camera.position.clone(),peak=0,f=0,dd=0,r=100;
  for(let i=1;i<=5400;i++){
   d.step(i/60,1/60);
   if(i>125){
     if(i%20===0){
     rc.set(camera.position,camera.getWorldDirection(new V()));rc.near=.018;rc.far=view===0?1.15:.22;
     let hits=rc.intersectObjects(bins,false);
     if(hits.length)obs.push([+(i/60).toFixed(1),+hits[0].distance.toFixed(3),hits[0].object.name||bins.indexOf(hits[0].object)])
   }
   let a=camera.quaternion.angleTo(q)*180/Math.PI;if(a>peak){peak=a;f=i};dd=Math.max(dd,p.distanceTo(camera.position));r=Math.min(r,camera.position.length())
   }
   q.copy(camera.quaternion);p.copy(camera.position);
  }
  console.log(id,view,obs.length,JSON.stringify(obs.slice(0,4)))
  dom.get('ride-exit').onclick();for(let i=5401;i<=5483;i++)d.step(i/60,1/60);
}
