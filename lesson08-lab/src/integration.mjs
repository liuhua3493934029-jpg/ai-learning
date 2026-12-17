// An internal room to prove the complete input/render/physics chain. Not the Phase 1 art deliverable.
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {makeInput} from './input.mjs';
import {makeOrbit} from './orbit.mjs';
import {makeWalker,FIXED_DT,FEET_OFFSET} from './walker.mjs';
import {createTimeField} from './time-field.mjs';
import {attachBridge} from './bridge.mjs';
const by=id=>document.getElementById(id);
const status=by('status');
try{await start();}catch(error){status.textContent='未能启动 WebGL 测试';console.error(error);}
async function start(){
 await R.init();
 const viewport=by('world'),scene=new T.Scene(),world=new R.World({x:0,y:-17.5,z:0});
 scene.background=new T.Color(0x141b31);scene.fog=new T.FogExp2(0x18233a,.032);
 world.timestep=FIXED_DT;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setClearColor(scene.background);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 viewport.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(53,1,.075,110);
 const resize=()=>{const w=viewport.clientWidth,h=Math.max(viewport.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
 resize();const ob=new ResizeObserver(resize);ob.observe(viewport);
 scene.add(new T.HemisphereLight(0xbac8fc,0x544273,2.05));
 const moon=new T.DirectionalLight(0xffe2b1,2.5);moon.position.set(-9,18,1);scene.add(moon);
 function block(x,y,z,hx,hy,hz,color,solid=true){
  const mesh=new T.Mesh(new T.BoxGeometry(2*hx,2*hy,2*hz),new T.MeshStandardMaterial({color,roughness:.86}));
  mesh.position.set(x,y,z);scene.add(mesh);
  if(solid)world.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z));
  return mesh;
 }
 block(-6,-.4,0,6,.4,5,0x515975);
 block(10,-.4,0,4,.4,4,0x485773);
 block(-7,1.75,5,4,1.75,.36,0x343f56);
 block(-7,1.75,-5,4,1.75,.36,0x343f56);
 block(-12,1.75,0,.35,1.75,5,0x41475e);
 block(-6,.12,-2.0,.9,.12,.9,0x646d88);
 const field=createTimeField();
 const bridge=attachBridge(R,world,field,{stone:(_,size)=>block(0,0,0,size.x,size.y,size.z,0xa68a6b,false)});
 const points=[],group=new T.Group();scene.add(group);
 const rainMat=new T.MeshBasicMaterial({color:0xacc9ec});
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(.022,0),rainMat,220);drops.frustumCulled=false;group.add(drops);
 const temp=new T.Object3D();let seed=86;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let i=0;i<drops.count;i++)points.push({x:-11+rand()*10,y:rand()*4.7,z:-4.3+rand()*8.6,v:.85+rand()*.8});
 for(let j=0;j<5;j++){
  const x0=-11+j*2;
  field.register({id:'rain'+j,position:{x:x0+1,y:1.1,z:0},sample(t){
    points.forEach((p,i)=>{if(p.x<x0||p.x>=x0+2)return;
     temp.position.set(p.x,((p.y-(t*p.v)%4.7)+4.7)%4.7+.2,p.z);
     temp.scale.set(.45,1.8,.45);temp.updateMatrix();drops.setMatrixAt(i,temp.matrix);
    });drops.instanceMatrix.needsUpdate=true;
  }});
 }
 const spawn={x:-8,y:.93,z:.5},walker=makeWalker(R,world,{spawn});
 world.step();
 const orbit=makeOrbit({yaw:-Math.PI/2,pitch:.3,distance:4.15});
 const player=new T.Group();scene.add(player);
 // Temporary engineering silhouette, intentionally not a production character.
 const torso=new T.Mesh(new T.CylinderGeometry(.24,.32,.70,8),new T.MeshStandardMaterial({color:0x613046}));torso.position.y=1;player.add(torso);
 const head=new T.Mesh(new T.SphereGeometry(.16,10,8),new T.MeshStandardMaterial({color:0xc4a489}));head.position.y=1.51;player.add(head);
 const bootMat=new T.MeshStandardMaterial({color:0x30283a});
 const legs=[-.125,.125].map(x=>{const joint=new T.Group();joint.position.set(x,.73,0);player.add(joint);
  const shoe=new T.Mesh(new T.CapsuleGeometry(.085,.51,4,6),bootMat);shoe.position.y=-.34;joint.add(shoe);return joint;
 });
 const input=makeInput({viewport,stick:by('stick'),jump:by('jump'),flow:by('flow'),rewind:by('reverse')},{
  stick(x,y){by('nub').style.transform='translate('+38*x+'px,'+38*y+'px)';}
 });
 let prev=0,acc=0,queuedJump=false,foot=0,selected=null,nextHint=0,raf=0,power={flowing:0,rewinding:false},reset=false;
 const clear=()=>{prev=0;acc=0;queuedJump=false;};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const anchor=f=>({x:f.x,y:f.y+.56,z:f.z});
 const debug=new URLSearchParams(location.search).has('qa');
 if(debug)window.chimeQA={read:()=>({pose:walker.pose(),orbit:orbit.yaw,bridge:field.get('bridge'),power,calls:renderer.info.render.calls}),reset:()=>{walker.reset();reset=true;}};
 function frame(ms){
  raf=requestAnimationFrame(frame);
  const delta=prev?Math.min(.083,(ms-prev)/1000):0;prev=ms;acc+=delta;
  const keys=input.sample();queuedJump||=keys.jump;
  orbit.aim(keys);let p=walker.pose();
  while(acc>=FIXED_DT){
   p=walker.pose();
   const near=p.x>-2.55&&p.x<8.55&&Math.abs(p.z)<3.35;
   if(near!==selected){selected=near;field.select(near?'bridge':null);by('reverse').setAttribute('aria-disabled',String(!near));nextHint=0;}
   power=field.step(FIXED_DT,p,keys);
   walker.move({...keys,jump:queuedJump},orbit.yaw);queuedJump=false;
   world.step();if(walker.finish())reset=true;
   acc-=FIXED_DT;
  }
  p=walker.pose(acc/FIXED_DT);
  if(reset){orbit.snap(anchor(p));reset=false;}
  player.position.set(p.x,p.y-FEET_OFFSET,p.z); player.rotation.y=p.facing;
  foot+=delta*p.speed*4.0;const stride=p.grounded?Math.min(.7,p.speed*.145)*Math.sin(foot):-.27;
  legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
  bridge.render();
  const view=orbit.frame(anchor(p),delta,walker.sweep);
  camera.position.copy(view.position);
  if(view.distance>.001)camera.lookAt(view.pivot.x,view.pivot.y,view.pivot.z);
  else camera.lookAt(view.pivot.x-view.direction.x,view.pivot.y-view.direction.y,view.pivot.z-view.direction.z);
  if(ms>nextHint){status.textContent=selected?'按住 R 或「倒流」复原石桥':'WASD / 摇杆 · 拖动转镜头 · 空格跳 · E 流动';nextHint=ms+250;}
  renderer.render(scene,camera);
 }
 raf=requestAnimationFrame(frame);
 window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  cancelAnimationFrame(raf);ob.disconnect();input.dispose();bridge.dispose();walker.dispose();world.free();
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();
 },{once:true});
}
