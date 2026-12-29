// Shared physics and controls for the original plaza, optional arrival and test room.
import * as T from '../preflight/package/build/three.module.js';
import R from '../preflight/package/rapier.mjs';
import {LOW,HIGH,makeGravity} from './gravity.mjs';
import {BASE,RISE} from './works.mjs';
import {clocktower} from './clocktower.mjs';
import {birdCourt} from './bird-court.mjs';
import {buildQuarter} from './quarter.mjs';
import {resonance} from './resonance.mjs';
import {buildDistrict} from './district.mjs';
import {makeInput} from './input.mjs';
import {makeOrbit} from './orbit.mjs';
import {makeWalker,FIXED_DT,FEET_OFFSET} from './walker.mjs';
import {createTimeField} from './time-field.mjs';
import {attachBridge} from './bridge.mjs';
import {makeTraveler} from './traveler.mjs';
import {suspendedRain} from './viaduct.mjs';
import {rainSky,midnightSky} from './rain-sky.mjs';
import {buildPlaza} from './plaza.mjs';
import {makeFountain} from './fountain.mjs';
import {floatingAlmanac} from './almanac.mjs';
import {worldAudio} from './world-audio.mjs';
import {makeStation,STATION} from './station.mjs';
import {arrivalAt,ARRIVAL_END} from './arrival.mjs';
const by=id=>document.getElementById(id);
const status=by('status');
const inJourney=parent!==window&&location.hash==='#rail';
function report(event){if(inJourney)parent.postMessage({channel:'midnight',event},location.origin);}
try{await start();}catch(error){report('failed');status.textContent='未能启动 WebGL';console.error(error);}
async function start(){
 await R.init();
 const viewport=by('world'),scene=new T.Scene(),world=new R.World({x:0,y:-17.5,z:0});
 scene.background=new T.Color(0x141b31);scene.fog=new T.FogExp2(0x18233a,.032);
 const params=new URLSearchParams(location.search);
 const coarse=matchMedia('(pointer:coarse)').matches;
 const birdMode=(params.get('birds')??document.body.dataset.birds)==='1';
 const city=(params.get('city')??document.body.dataset.city)==='1'||params.get('quarter')==='1'||params.get('birds')==='1';
 const quarter=city&&((params.get('quarter')??document.body.dataset.quarter)==='1'||params.get('birds')==='1');
 const birds=quarter&&birdMode;
 const tower=birds&&(params.get('tower')??document.body.dataset.tower)==='1';
 const puzzles=tower&&(params.get('puzzles')??document.body.dataset.puzzles)==='1';
 const finale=puzzles&&document.body.dataset.finale==='1'&&params.get('finale')!=='0';
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let help=params.get('help')==='1';
 const helpButton=by('help');
 if(quarter){
  document.body.classList.add('quarter');
  if(birds&&!coarse)by('keys').firstElementChild.textContent='WASD 移动 · Shift 跑';
  helpButton.hidden=false;
  helpButton.setAttribute('aria-pressed',String(help));
  helpButton.onclick=()=>{help=!help;helpButton.setAttribute('aria-pressed',String(help));helpButton.blur();};
 }
 const arrivalRequested=city||(params.get('arrival')??document.body.dataset.arrival)==='1';
 const plaza=arrivalRequested||params.get('stage')==='plaza'||document.body.dataset.plaza==='true';
 if(plaza)document.body.classList.add('raincourt');
 const minimal=plaza&&!params.has('debug-ui');
 world.timestep=FIXED_DT;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setClearColor(scene.background);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 viewport.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(plaza?61:53,1,.075,110);
 let repaint=true;
 const resize=()=>{repaint=true;const w=viewport.clientWidth,h=Math.max(viewport.clientHeight,1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
 resize();const ob=new ResizeObserver(resize);ob.observe(viewport);
 scene.add(new T.HemisphereLight(0xbac8fc,0x544273,2.05));
 const moon=new T.DirectionalLight(0xffe2b1,2.5);moon.position.set(-9,18,1);scene.add(moon);
 function block(x,y,z,hx,hy,hz,color,solid=true){
  const mesh=new T.Mesh(new T.BoxGeometry(2*hx,2*hy,2*hz),new T.MeshStandardMaterial({color,roughness:.86}));
  mesh.position.set(x,y,z);scene.add(mesh);
  if(solid)world.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z));
  return mesh;
 }
 const field=createTimeField();
 const sky=arrivalRequested?midnightSky(scene):null;
 if(plaza){
  if(!sky)rainSky(scene);
  else scene.fog=new T.FogExp2(0x283f62,.023);
  buildPlaza(scene,R,world,{arrival:arrivalRequested,city,field});
 }
 else {
 block(-6,-.4,0,6,.4,5,0x515975);
 block(10,-.4,0,4,.4,4,0x485773);
 block(-7,1.75,5,4,1.75,.36,0x343f56);
 block(-7,1.75,-5,4,1.75,.36,0x343f56);
 block(-12,1.75,0,.35,1.75,5,0x41475e);
 block(-6,.12,-2.0,.9,.12,.9,0x646d88);
 }
 const station=plaza&&(params.has('station-spike')||arrivalRequested)?makeStation(scene,R,world,field):null;
 let arrivalTime=arrivalRequested&&!reduced&&!params.has('skipArrival')?0:ARRIVAL_END;
 station?.setDoor(arrivalTime===ARRIVAL_END?1:0);

 const district=city?buildDistrict(scene,R,world,field,quarter,birds,tower,finale):null;
 const street=quarter?buildQuarter(scene,R,world,field,birds):null;
 const court=birds?birdCourt(scene,R,world,field,tower,puzzles):null;
 const works=tower?clocktower(scene,R,world,field,puzzles,finale):null;
 const carry=works?c=>works.carry(c)||court.carry(c):court?.carry;
 const floor=p=>finale&&p.x>=112?BASE-RISE:works&&p.x>=85.5?works.ground(p):court?.ground(p);
 if(arrivalRequested)suspendedRain(scene,field);
 const fountain=plaza?makeFountain(scene,R,world,field,{arrival:arrivalRequested}):null;
 const almanac=plaza?floatingAlmanac(scene,field):null;
 const bridgeClad=plaza?new T.BoxGeometry(1,1,1).toNonIndexed():null;
 const bridgeStone=plaza?new T.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:.075}):null;
 const bridge=attachBridge(R,world,field,{stone:(i,size)=>{
  if(!plaza)return block(0,0,0,size.x,size.y,size.z,0xa68a6b,false);
  // Each moving slab is a single draw while each cube contributes its own tint.
  const boxP=bridgeClad.getAttribute('position').array;
  const boxN=bridgeClad.getAttribute('normal').array;
  const p=[],n=[],c=[];
  function clad(x,y,z,sx,sy,sz,tint){
   const tone=new T.Color(tint);
   for(let j=0;j<boxP.length;j+=3){
    p.push(x+boxP[j]*sx,y+boxP[j+1]*sy,z+boxP[j+2]*sz);
    n.push(boxN[j],boxN[j+1],boxN[j+2]);
    c.push(tone.r,tone.g,tone.b);
   }
  }
  clad(0,0,0,size.x*2,size.y*2,size.z*2,0x666579);
  for(const side of [-1,1]){
   clad(0,size.y*.49,(size.z+.009)*side,size.x*1.91,.047,.020,0x969097);
   clad(i%2?.13:-.13,size.y+.001,side*.57,.016,.003,1.06,0x827d8b);
   clad(i%2?.16:-.16,-.108,side*(size.z+.012),size.x*1.05,.074,.035,0xac8d77);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const slab=new T.Mesh(g,bridgeStone);scene.add(slab);return slab;
 }});
 bridgeClad?.dispose();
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
 const spawn=station?STATION.spawn:{x:-8,y:.93,z:.5},walker=makeWalker(R,world,{spawn,spawnFacing:plaza?-Math.PI/2:0});
 world.step();
 const orbit=makeOrbit({yaw:-Math.PI/2,pitch:plaza?.12:.3,distance:plaza?5.2:4.15});
 const gravity=quarter?makeGravity(walker):null;
 let roll=0;
 const candidate=city&&!quarter?params.get('traveler')==='candidate':arrivalRequested&&params.get('traveler')!=='classic';
 const traveler=makeTraveler({candidate}),player=traveler.figure;scene.add(player);
 // Fade only the traveler, not the world, if a wall leaves no room behind the body.
 // Alpha hash avoids sorting the many overlapped parts of the skinned coat.
 traveler.skin.material.alphaHash=true;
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
 const guide=quarter?resonance(scene,field,reduced,audio):null;
 const sound=by('sound');let muted=false;
 sound.hidden=!plaza;
 let awaitingSound=arrivalTime<ARRIVAL_END;
 function syncSound(){
  sound.textContent=awaitingSound?'开启声音':muted?'静音':'声音';
  sound.setAttribute('aria-label',awaitingSound?'开启声音':muted?'恢复声音':'静音');
  sound.setAttribute('aria-pressed',String(muted));
 }
 syncSound();
 const changeSound=()=>{
  if(awaitingSound){awaitingSound=false;audio.unlock();}
  else muted=!muted;
  audio.setMuted(muted);sound.blur();syncSound();
 };
 sound.addEventListener('click',changeSound);
 const unlock=e=>{
  if(e.target===sound&&awaitingSound)return;
  if(awaitingSound){awaitingSound=false;syncSound();}
  audio.unlock();
 };
 document.addEventListener('pointerdown',unlock,{capture:true});
 document.addEventListener('keydown',unlock,{capture:true});
 function visibility(){audio.setHidden(document.hidden);}
 document.addEventListener('visibilitychange',visibility);
 const input=makeInput({viewport,stick:by('stick'),jump:by('jump'),flow:by('flow'),rewind:by('reverse')},{
  stick(x,y){by('nub').style.transform='translate('+38*x+'px,'+38*y+'px)';}
 });
 const introButton=by('intro-skip'), introCaption=by('arrival-caption');
 function skipArrival(){arrivalTime=ARRIVAL_END;input.reset();introButton.blur();}
 introButton.addEventListener('click',skipArrival);
 const introPosition=new T.Vector3(),introAim=new T.Vector3(),orbitAim=new T.Vector3();
 let wasIntro=false,playStart=0;
 let prev=0,acc=0,queuedJump=false,selected=null,nextHint=0,raf=0,power={flowing:0,rewinding:false},reset=false,hasUsedFlow=false,lastHint=null;
 const clear=()=>{prev=0;acc=0;queuedJump=false;lastFrame=0;};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const anchor=f=>({x:f.x,y:f.y+(plaza?.67:.56)*Math.cos(roll),z:f.z});
 const story=finale?(await import('./finale.mjs?v=9')).makeFinale({
  scene,R,world,field,input,audio,player,reduced,
  travel(point){
   walker.setUp(point.up);walker.checkpoint(point);walker.reset();
   court.sync();works.sync();street.sync();world.step();
   reset=true;clear();
  }
 }):null;
 const debug=params.has('qa');
 const perf=params.has('perf'), perfNode=by('perf');
 const timings=[];let firstFrame=0,lastFrame=0,perfAt=0,frameSnapshot=null,cameraDistance=0;
 if(perf)perfNode.hidden=false;
 if(debug)window.chimeQA={read:()=>({story:story?.state(),city,candidate,quarter,birds,tower,puzzles,works:works?.state(walker.pose()),flock:court?.state(walker.pose()),roll,starTime:field.get('astrolabe')?.time,gravity:gravity?.state(),gravityY:world.gravity.y,district:district?.state(),perf:frameSnapshot,cameraDistance,stationSpike:!!station,arrivalTime,travelerVisible:traveler.skin.visible,pose:walker.pose(),orbit:orbit.yaw,bridge:field.get('bridge'),power,audio:audio.state(),muted,rain:field.get('rain2')?.time,fountain:fountain?.state(),almanac:almanac?.state(),traveler:traveler.inspect(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),reset:()=>{walker.reset();reset=true;}};
 let waiting=inJourney;
 window.addEventListener('message',event=>{
  if(!waiting||event.source!==parent||event.origin!==location.origin||
     event.data?.channel!=='midnight'||event.data.event!=='release')return;
  waiting=false;clear();raf=requestAnimationFrame(frame);
 });
 function frame(ms){
  raf=requestAnimationFrame(frame);
  // Keep the last frame behind the paper. The dialog can scroll without
  // redrawing a city at full refresh rate. Resizing invalidates the frame.
  if(story?.reading&&!repaint){prev=ms;lastFrame=0;return;}
  repaint=false;
  // Cap a single stall so shader compilation cannot swallow the curtain reveal.
  const elapsed=prev&&!document.hidden?T.MathUtils.clamp((ms-prev)/1000,0,.35):0;prev=ms;
  const delta=Math.min(.083,elapsed);
  // Advance the shot on its own clock even when rendering is slower than physics.
  arrivalTime=Math.min(ARRIVAL_END,arrivalTime+elapsed);
  const intro=arrivalTime<ARRIVAL_END;
  if(wasIntro&&!intro){input.reset();acc=0;queuedJump=false;awaitingSound=false;syncSound();audio.arrivalCue(null);}
  const firstPlayable=!intro&&!playStart;
  if(firstPlayable)playStart=ms;
  if(intro!==wasIntro)document.body.classList.toggle('arriving',intro);
  introButton.hidden=!intro;wasIntro=intro;
  const arrival=arrivalRequested&&(intro||firstPlayable)?arrivalAt(arrivalTime):null;
  if(arrival){
   station.setOffset(arrival.offset);station.setCurtain(arrival.curtain);station.setDoor(arrival.door);
   if(intro)audio.arrivalCue(arrival);
   const line=intro?arrival.caption:'';
   if(introCaption.textContent!==line)introCaption.textContent=line;
   introCaption.hidden=!line;
  }
  if(!intro)acc+=delta;
  const keys=intro||story?.busy?{}:input.sample();if(story)keys.bells=story.bells;queuedJump||=keys.jump;
  let p=walker.pose();orbit.aim(p.up>0?keys:{...keys,lookX:-(keys.lookX??0)});
  while(acc>=FIXED_DT){
   p=walker.pose();
   const near=p.x>-2.55&&p.x<8.55&&Math.abs(p.z)<3.35;
   const target=near?'bridge':puzzles&&field.get('dive').near?'dive':null;
   if(target!==selected){
    selected=target;field.select(target);
    document.body.classList.toggle('dive-control',target==='dive');
    by('reverse').setAttribute('aria-disabled',String(!target));
    by('reverse').setAttribute('aria-label',target==='dive'?'倒流紫环白鸟':'倒流石桥');
    nextHint=0;
   }
   power=field.step(FIXED_DT,p,keys);if(power.flowing>0)hasUsedFlow=true;
   const action={...keys,jump:queuedJump};
   walker.move(gravity?gravity.step(FIXED_DT,action,street.sync(),audio):action,orbit.yaw,FIXED_DT,carry);queuedJump=false;
   court?.sync();works?.sync();
   world.step();if(walker.finish())reset=true;
   district?.checkpoint(walker);court?.checkpoint(walker);works?.checkpoint(walker);
   acc-=FIXED_DT;
  }
  p=walker.pose(acc/FIXED_DT);
  const phase=gravity?.fraction(p)??0;
  roll=Math.PI*(reduced?Math.round(phase):phase);
  if(quarter&&reduced)by('veil').style.opacity=String(T.MathUtils.smoothstep(1-Math.abs(phase*2-1),.35,.8));
  if(reset){orbit.snap(anchor(p));reset=false;}
  player.visible=true;
  player.rotation.set(0,p.facing,-roll,'YXZ');
  player.position.set(0,-FEET_OFFSET,0).applyQuaternion(player.quaternion);
  player.position.x+=p.x;player.position.y+=p.y;player.position.z+=p.z+(arrival?.offset??0);
  const ground=p.up<0?(floor(p)??HIGH):quarter&&p.x>=38.5?LOW:district?.heightAt(p)??0;
  if(shadow){
   shadow.visible=(!court||p.up>0||floor(p)!=null)&&(p.x<0||p.x>6||field.get('bridge').time<.055)&&p.y>-.5&&!gravity?.state().flight;
   shadow.rotation.x=-p.up*Math.PI/2;
   shadow.position.set(p.x,station&&p.x<-31.5?.018:ground+p.up*.014,player.position.z);
   shadow.material.opacity=Math.max(0,.78-Math.max(0,(p.y-ground)*p.up-.92)*.78);
  }
  traveler.update(delta,intro?{...p,grounded:true}:p,{flow:power.flowing>0||story?.cast,rewind:power.rewinding});
  const nearFountain=fountain?field.get('fountain'):null;
  const gain=nearFountain?.direction>0?Math.max(0,1-Math.hypot(p.x-fountain.anchor.x,p.z-fountain.anchor.z)/6):0;
  audio.update(delta,p,{...power,bells:story?.bells,fountainGain:story?.bells>=2&&story.busy?.46:gain,stepDistance:traveler.stepDistance,shot:intro?arrival:null});
  bridge.render();
  const view=orbit.frame(anchor(p),delta,walker.sweep,roll);
  camera.up.copy(view.up);
  camera.position.copy(view.position);cameraDistance=view.distance;
  const travelerOpacity=T.MathUtils.smoothstep(view.distance,.56,1.36);
  traveler.skin.visible=travelerOpacity>.006;
  traveler.skin.material.opacity=travelerOpacity;
  if(view.distance>.001)camera.lookAt(view.pivot.x,view.pivot.y,view.pivot.z);
  else camera.lookAt(view.pivot.x-view.direction.x,view.pivot.y-view.direction.y,view.pivot.z-view.direction.z);
  if(intro&&arrival){
   introPosition.fromArray(arrival.eye);introAim.fromArray(arrival.aim);
   const q=arrival.handover;
   camera.position.lerp(introPosition,1-q);
   orbitAim.set(view.pivot.x,view.pivot.y,view.pivot.z).lerp(introAim,1-q);
   camera.lookAt(orbitAim);
   traveler.skin.visible=true;
   traveler.skin.material.opacity=T.MathUtils.lerp(1,travelerOpacity,q);
  }
  story?.update(elapsed,p,camera,intro,help);
  if(sky){
   if(story)sky.rotation.x=camera.position.x>60?roll:0;
   sky.position.copy(camera.position);
   scene.fog.density=.022+.031*(1-T.MathUtils.smoothstep(arrivalTime,1.2,2.95));
  }
  if(!intro&&ms>nextHint){
   const mended=field.get('bridge').time<.01;
   const hint=quarter&&!help?'':story&&p.x>104?'沿金线进入透明钟芯，靠近书本':works&&p.up<0&&p.x>=77.45?works.hint(p):birds&&p.up<0&&p.x>62?
     (puzzles?court.hint(p):p.x>=77.45?'从露台眺望钟塔，可沿原路折返':'按住流动让白鸟上升，松开定格 · 向前跳上羽翼'):
    birds&&p.up<0&&field.get('astrolabe').time>=1.8?'穿过星花下的拱门，沿金线前往崖边':quarter&&p.up<0?'走过窄桥探索星盘，回到蓝光圆盘按住流动可返回':
    quarter&&p.x>31&&field.get('bell').time>=2.4?'站在两座钟之间的蓝光圆盘上，按住流动':minimal
    ? station&&p.x<-30.8?(coarse?'向上推摇杆，走下列车':'按 W 走下列车  ·  拖动环视')
      :station&&p.x<-13&&ms-playStart<9000?(coarse?'左手移动  ·  右手环视':'按住 Shift 奔跑  ·  空格跳跃')
      :selected&&!mended?(coarse?'按住倒流，让桥回到坠落之前':'按住 R，让桥回到坠落之前')
      :p.x>6.2?(district?district.hint(p,coarse):'钟楼在雾的另一边'):!hasUsedFlow&&nearFountain?.near&&ms-playStart>2200
         ?(coarse?'按住「流动」，让眼前的雨落下':'按住 E，让眼前的雨落下'):!station&&ms-playStart<7000
        ?(coarse?'左手移动 · 右手看四周':'WASD 移动 · 拖动视角 · 空格跳跃 · E 恢复时间'):''
    : selected?'按住 R 或「倒流」复原石桥':'WASD / 摇杆 · 拖动转镜头 · 空格跳 · E 流动';
   if(hint!==lastHint){status.textContent=hint;document.body.classList.toggle('has-hint',hint.length>0);lastHint=hint;}nextHint=ms+250;
  }
  if(!intro)station?.cull(camera);
  district?.update(camera,p,audio);
  if(quarter){
   const g=gravity.state();
   // During plaza cutaways the body is still at the observatory.
   // Cull remote scenery only. Local clocks and collision tracks keep ticking.
   const remote=story&&p.x>104&&camera.position.x<30;
   street.update(camera,g,roll);guide(p,delta,g);court?.render(p,audio,remote);works?.render(p,audio,remote);
  }
  renderer.render(scene,camera);
  if(inJourney&&story?.departing&&parent.rail?.mirror(window,renderer.domElement)){
   cancelAnimationFrame(raf);
   return;
  }
  if(waiting){
   cancelAnimationFrame(raf);document.body.dataset.ready='true';report('painted');return;
  }
  if(!firstFrame){firstFrame=ms;document.body.classList.add('ready');}
  if((perf||debug)&&!document.hidden){
   if(lastFrame&&ms-firstFrame>500){timings.push(ms-lastFrame);if(timings.length>240)timings.shift();}
   lastFrame=ms;
   if(ms>=perfAt&&timings.length>9){
    const sorted=timings.slice().sort((a,b)=>a-b),f=q=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(1);
    frameSnapshot={samples:sorted.length,p50:f(.50),p95:f(.95),p99:f(.99),over50:sorted.filter(v=>v>50).length,firstFrameMs:Math.round(firstFrame)};
    if(perf)perfNode.textContent=JSON.stringify(frameSnapshot)+' / '+renderer.info.render.calls+' calls / '+renderer.info.render.triangles+' tris';
    perfAt=ms+650;
   }
  }
 }
 raf=requestAnimationFrame(frame);
 window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  cancelAnimationFrame(raf);ob.disconnect();input.dispose();audio.dispose();sound.removeEventListener('click',changeSound);document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('visibilitychange',visibility);bridge.dispose();walker.dispose();world.free();
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});renderer.dispose();renderer.forceContextLoss();
 });
}
