// An internal room to prove the complete input/render/physics chain. Not the Phase 1 art deliverable.
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {makeInput} from './input.mjs';
import {makeOrbit} from './orbit.mjs';
import {makeWalker,FIXED_DT,FEET_OFFSET} from './walker.mjs';
import {createTimeField} from './time-field.mjs';
import {attachBridge} from './bridge.mjs';
import {makeTraveler} from './traveler.mjs';
import {buildPlaza} from './plaza.mjs';
import {makeFountain} from './fountain.mjs';
import {floatingAlmanac} from './almanac.mjs';
import {worldAudio} from './world-audio.mjs';
const by=id=>document.getElementById(id);
const status=by('status');
try{await start();}catch(error){status.textContent='未能启动 WebGL 测试';console.error(error);}
async function start(){
 await R.init();
 const viewport=by('world'),scene=new T.Scene(),world=new R.World({x:0,y:-17.5,z:0});
 scene.background=new T.Color(0x141b31);scene.fog=new T.FogExp2(0x18233a,.032);
 const plaza=new URLSearchParams(location.search).get('stage')==='plaza';
 world.timestep=FIXED_DT;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setClearColor(scene.background);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 viewport.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(plaza?61:53,1,.075,110);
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
 if(plaza)buildPlaza(scene,R,world);
 else {
 block(-6,-.4,0,6,.4,5,0x515975);
 block(10,-.4,0,4,.4,4,0x485773);
 block(-7,1.75,5,4,1.75,.36,0x343f56);
 block(-7,1.75,-5,4,1.75,.36,0x343f56);
 block(-12,1.75,0,.35,1.75,5,0x41475e);
 block(-6,.12,-2.0,.9,.12,.9,0x646d88);
 }
 const field=createTimeField();
 const fountain=plaza?makeFountain(scene,R,world,field):null;
 const almanac=plaza?floatingAlmanac(scene,field):null;
 const bridgeClad=plaza?new T.BoxGeometry(1,1,1):null;
 const bridgeStone=plaza?new T.MeshStandardMaterial({color:0x666579,roughness:.82}):null;
 const bridgeTrim=plaza?new T.MeshStandardMaterial({color:0x969097,roughness:.64,metalness:.14}):null;
 const bridge=attachBridge(R,world,field,{stone:(i,size)=>{
  if(!plaza)return block(0,0,0,size.x,size.y,size.z,0xa68a6b,false);
  const slab=new T.Group();scene.add(slab);
  const core=new T.Mesh(bridgeClad,bridgeStone);
  core.scale.set(size.x*2,size.y*2,size.z*2);slab.add(core);
  for(const side of [-1,1]){
   const lip=new T.Mesh(bridgeClad,bridgeTrim);
   lip.position.set(0,size.y*.49,(size.z+.009)*side);
   lip.scale.set(size.x*1.91,.047,.020);slab.add(lip);
   const paver=new T.Mesh(bridgeClad,bridgeTrim);
   paver.position.set(i%2?.13:-.13,size.y+.001,(side*.57));
   paver.scale.set(.016,.003,1.06);slab.add(paver);
  }
  return slab;
 }});
 const points=[],group=new T.Group();scene.add(group);
 const rainMat=new T.MeshBasicMaterial({color:0xacc9ec});
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(plaza?.014:.022,0),rainMat,220);drops.frustumCulled=false;group.add(drops);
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
 const spawn={x:-8,y:.93,z:.5},walker=makeWalker(R,world,{spawn,spawnFacing:plaza?-Math.PI/2:0});
 world.step();
 const orbit=makeOrbit({yaw:-Math.PI/2,pitch:plaza?.12:.3,distance:plaza?5.2:4.15});
 const traveler=makeTraveler(),player=traveler.figure;scene.add(player);
 let shadow;
 if(plaza){
  const contact=document.createElement('canvas');contact.width=contact.height=48;
  const ink=contact.getContext('2d'),gr=ink.createRadialGradient(24,24,0,24,24,23);
  [[0,'rgba(8,13,28,.66)'],[.34,'rgba(8,13,29,.54)'],[1,'rgba(8,13,29,0)']].forEach(([x,c])=>gr.addColorStop(x,c));
  ink.fillStyle=gr;ink.fillRect(0,0,48,48);
  shadow=new T.Mesh(new T.PlaneGeometry(1.28,.88),new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false,opacity:.83}));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 }
 const audio=worldAudio();
 const unlock=()=>audio.unlock();
 document.addEventListener('pointerdown',unlock,{capture:true});
 document.addEventListener('keydown',unlock,{capture:true});
 function visibility(){audio.setHidden(document.hidden);}
 document.addEventListener('visibilitychange',visibility);
 const input=makeInput({viewport,stick:by('stick'),jump:by('jump'),flow:by('flow'),rewind:by('reverse')},{
  stick(x,y){by('nub').style.transform='translate('+38*x+'px,'+38*y+'px)';}
 });
 let prev=0,acc=0,queuedJump=false,selected=null,nextHint=0,raf=0,power={flowing:0,rewinding:false},reset=false;
 const clear=()=>{prev=0;acc=0;queuedJump=false;};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const anchor=f=>({x:f.x,y:f.y+(plaza?.67:.56),z:f.z});
 const debug=new URLSearchParams(location.search).has('qa');
 if(debug)window.chimeQA={read:()=>({pose:walker.pose(),orbit:orbit.yaw,bridge:field.get('bridge'),power,audio:audio.state(),fountain:fountain?.state(),almanac:almanac?.state(),traveler:traveler.inspect(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),reset:()=>{walker.reset();reset=true;}};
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
  if(shadow){shadow.visible=(p.x<0||p.x>6||field.get('bridge').time<.055)&&p.y>-.5;shadow.position.set(p.x,.006,p.z);shadow.material.opacity=Math.max(0,.78-Math.max(0,p.y-.92)*.78);}
  traveler.update(delta,p,{flow:power.flowing>0,rewind:power.rewinding});
  const nearFountain=fountain?field.get('fountain'):null;
  const gain=nearFountain?.direction>0?Math.max(0,1-Math.hypot(p.x-fountain.anchor.x,p.z-fountain.anchor.z)/6):0;
  audio.update(delta,p,{...power,fountainGain:gain});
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
  cancelAnimationFrame(raf);ob.disconnect();input.dispose();audio.dispose();document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('visibilitychange',visibility);bridge.dispose();walker.dispose();world.free();
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();
 },{once:true});
}
