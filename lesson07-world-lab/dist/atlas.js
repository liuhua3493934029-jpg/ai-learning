import {coastTrial,surfaceOnly} from './vertical/shoal.js';
import {createAmbient} from './life/ambient.js';
import {createLightCycle,lightCycleMode} from './life/light-cycle.js';
import {createDirector} from './ride-director.js';
import {desertLens} from './desert.js';
import {volcanoLens} from './volcano.js';
import {polarLens} from './polar.js';
import {canalLens} from './canal.js';
import * as T from './phase1/vendor/three.module.js';
import {createJourney,STOPS} from './journey.js';
import {lesson07Course} from './lesson07-course.js';
import {createLesson07Reader} from './lesson07-reader.js';
const $=id=>document.getElementById(id);
const host=$('view'), status=$('status'), perf=$('perf');
const params=new URLSearchParams(location.search);
// Social tier is a per-region target, not a count of people currently on screen.
// Reject malformed URL values rather than treating a missing parameter as zero.
const socialTier=params.get('social');
const socialCount=['0','2','4','6'].includes(socialTier)?Number(socialTier):6;
const socialWave=params.get('wave')==='1'?1:2;
const opts={socialCount,socialWave,lifeUpgrade:params.get('life')!=='base'&&params.get('harbor')!=='base',harborUpgrade:params.get('harbor')!=='base',interactive:!params.has("noJourney"),load:Math.max(1,Math.min(3,+params.get('load')||1)),mode:['full','merged'].includes(params.get('mode'))?params.get('mode'):'zoned',scenario:params.get('scenario')??'mixed',tileDegrees:params.get('tiles')==='45'?45:60,journey:!params.has('noJourney')};
// Delay creating a context until the classroom has left the screen.
const handoff=location.hash==='#from-dusk' && parent!==window;
const plate=handoff || params.has('plate');
let released=!handoff;
function notify(event){
 if(parent!==window)parent.postMessage({channel:'nine-horizons',event},location.origin);
}
const plateCapture=params.has('plate');
const usingTouch=matchMedia('(pointer:coarse)').matches;
$('hint').textContent=usingTouch?'拖动旋转 · 点车搭乘':'拖动旋转 · 点击车辆搭乘';
let director, ambient, lights, renderer, scene, camera, input, world, journey, createControls, createWorld, regions=[], currentRegion=null;
let w=0,h=0, dpr=1, quality=0, slow=0, stable=0;
let live=true, raf=0, previous=0,start=0, t=0, paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
let tick=0, frames=[], sample=null, lost=false, firstFrame=null;
let courseReader,onward,travelCurtain,readerActive=false,travelActive=false;
const onwardHost=$('course-onward');
// Transfer one fully rendered frame at closure. The shell owns the next
// document, never the old renderer or an active second set of controls.
if(parent!==window)window.addEventListener('nine-horizons:onward',event=>{
 if(!event.cancelable||event.detail?.slot!=='07'||!travelActive)return;
 const accepted=parent.rail?.closed(window,renderer.domElement,event.detail.payload.reason==='skip');
 if(accepted)event.preventDefault();
});
function reconcileOverlay(){
 const blocked=readerActive||travelActive;
 ambient?.setModal?.(blocked);
 if(blocked)suspend();else begin();
}
async function startOnward(from){
 if(travelActive||!live||!director)return;
 travelActive=true;
 courseReader?.close();reconcileOverlay();
 onwardHost.hidden=false;document.body.dataset.onward='';
 $('atlas').inert=true;
 const exit=()=>{
  if(!travelActive)return;
  onward?.dispose?.();onward=null;travelActive=false;
  travelCurtain?.dispose();travelCurtain=null;
  onwardHost.replaceChildren();onwardHost.hidden=true;delete document.body.dataset.onward;$('atlas').inert=false;
  reconcileOverlay();
  const prev=from instanceof HTMLElement&&from.isConnected&&!from.closest('dialog:not([open])')?from:renderer.domElement;
  prev.focus({preventScroll:true});
 };
 try{
  // The reader has put the original sheet back; show that real seat first.
  if(!lost&&!document.hidden)renderer.render(scene,camera);
  const [{playOnward},{createCoachCurtain}]=await Promise.all([import('./onward/transition.js'),import('./onward/curtain.js')]);
  if(!travelActive||!live)return;
  if(!director.requestOnward()){exit();return;}
  const tripCamera=camera.clone();
  const render=(turn,amount,ms)=>{
   if(lost||document.hidden)return false;
   const dt=ms/1000,where=journey.data();
   if(!document.body.dataset.riding&&!where.diving&&!where.sky)director.requestOnward();
   if(!paused)t+=dt;
   const passage=director.step(t,dt);
   const cab=director.coachWindow(tripCamera,turn,amount);
   if(cab&&!travelCurtain)travelCurtain=createCoachCurtain(cab);
   if(cab)travelCurtain.set(amount);
   const view=cab?tripCamera:camera;
   world.update(dt,t,view,h,passage);director.after(t,dt,passage);
   lights?.update(t,view,h,passage);renderer.render(scene,view);
   return !!cab;
  };
  const controller=playOnward({host:onwardHost,onBack:exit,render,onHandoff:(payload,host)=>{
   // The eighth lesson can accept while the curtains are completely shut.
   // Inject into this dedicated layer; no new destination is built here.
   return !window.dispatchEvent(new CustomEvent('nine-horizons:onward',{cancelable:true,detail:{slot:'07',host,payload}}));
  }});
  if(travelActive&&live)onward=controller;else controller?.dispose?.();
 }catch(error){
  console.error('Unable to stage coach curtain',error);exit();
 }
}
const caps=[1.48,1.25,1,.85];
const chooseDpr=()=>Math.min(devicePixelRatio||1,caps[quality],Math.sqrt(1_200_000/(w*h)));
function resize(){
 const nw=host.clientWidth,nh=host.clientHeight;if(!nw||!nh||!renderer)return;
 const changed=nw!==w||nh!==h; w=nw;h=nh;
 const ratio=chooseDpr();
 if(changed||Math.abs(dpr-ratio)>.025){
   dpr=ratio;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
   camera.aspect=w/h;
   const nextFov=plate?2*Math.atan(Math.tan(.35)/Math.min(1,camera.aspect))*180/Math.PI:Math.max(39,2*Math.atan(Math.tan(.35)/camera.aspect)*180/Math.PI);
   const riding=director?.viewport(nextFov);
   if(journey?.data().diving)journey.viewport(nextFov);else if(!riding)camera.fov=nextFov;
   camera.updateProjectionMatrix();
   if(!released&&firstFrame!==null)begin();
 }
}
function updatePause(){
 $('motion').setAttribute('aria-pressed',String(paused));
 $('motion').setAttribute('aria-label',paused?'继续场景动画':'暂停场景动画');
 $('motion').firstElementChild.textContent=paused?'▷':'Ⅱ';
}
function diagnostics(now,ms){
 if(now-start>850&&document.visibilityState==='visible') frames.push(ms);
 if(now-tick<1750)return;
 const a=frames.slice().sort((a,b)=>a-b), n=a.length;
 if(n<9&&now-tick<6500){
  if(params.has('perf')){perf.hidden=false;perf.textContent='采样中 · '+n+' 帧\n'+renderer.info.render.calls+' Draw Calls · '+renderer.info.render.triangles.toLocaleString()+' 三角面';}
  return;
 }
 if(n>=2){
  const p=(f)=>a[Math.min(n-1,Math.max(0,Math.ceil(n*f)-1))],mean=a.reduce((s,v)=>s+v,0)/n;
  sample={n,fps:1000/mean,p50:p(.5),p95:p(.95),p99:p(.99),long:a.filter(x=>x>50).length,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,dpr,initial:firstFrame,...world.data()};
  if(params.has('perf')){
    perf.hidden=false;
    perf.textContent=sample.fps.toFixed(1)+' fps · P50 '+sample.p50.toFixed(1)+' / P95 '+sample.p95.toFixed(1)+' / P99 '+sample.p99.toFixed(1)+' ms\n'+sample.long+' 长帧 (>50 ms) · '+sample.draws+' Draw Calls · '+sample.triangles.toLocaleString()+' 三角面\n地块 '+sample.active+'/'+sample.activeZones+' · 动态实例 '+sample.dynamic+'/'+sample.totalDynamic+'\nDPR '+sample.dpr.toFixed(2)+' · 首帧 '+Math.round(firstFrame)+' ms（导航起计）';
  }
  if(p(.95)>28){slow++;stable=0}else if(p(.95)<19){stable++;slow=0}else{slow=0;stable=0}
  if(n>=9&&!params.has('fixed')&&slow>=3&&quality<caps.length-1){quality++;slow=0;resize()}
  if(n>=9&&!params.has('fixed')&&stable>=12&&quality>0){quality--;stable=0;resize()}
 }
 tick=now;frames=[];
}
function frame(now){
 if(!live||lost||document.hidden||readerActive||travelActive){raf=0;return}
 const ms=previous?now-previous:16.7; previous=now;
 const dt=Math.min(.05,ms/1000);

 if(!paused&&released&&!plateCapture)t+=ms/1000;
 const passage=director?director.step(t,dt):journey?journey.step(dt):(input.update(dt),null);
 world.update(paused?0:dt,t,camera,h,passage);director?.after(t,dt,passage);
 lights?.update(t,camera,h,passage);
 renderer.render(scene,camera);
 ambient?.update(camera,{sky:!!passage?.sky,inside:!!passage?.inside,ride:document.body.dataset.riding||null});
 if(firstFrame===null){firstFrame=performance.now();status.hidden=true;document.body.dataset.ready='true';notify('painted');}
 if(!released||plateCapture){raf=0;return;}
 const close=(input.zoom??1)>1.65;
 const place=passage?.sky?'风帆天空港':passage?.inside?'潮下遗址':passage?'下潜航道':close?'地标近景':'轨道全景'; if($('place').textContent!==place)$('place').textContent=place;
 if(passage?.dive){
  const r=$('dive-depth');if(document.activeElement!==r)r.value=Math.round(passage.progress*1000);
 }
 diagnostics(now,ms);raf=requestAnimationFrame(frame);
}
function begin(){if(!raf&&!document.hidden&&live&&!lost&&!readerActive&&!travelActive){previous=0;frames=[];tick=performance.now();raf=requestAnimationFrame(frame)}}
function suspend(){director?.cancel();journey?journey.cancel():input?.cancel?.();cancelAnimationFrame(raf);raf=0;previous=0;frames=[];}
function unavailable(){
 notify('failed');
 status.hidden=false;status.textContent='当前浏览器无法启动 3D，请使用支持 WebGL 2 的设备打开。';
 document.querySelectorAll('button').forEach(b=>b.disabled=true);
}
function setup(){
 const wantAudio=opts.journey&&!params.has('fixed')&&params.get('life')!=='base';
 if(!wantAudio)document.body.dataset.ambientUi='off';
 if(wantAudio)ambient=createAmbient({button:$('ambient-sound')});
 renderer=new T.WebGLRenderer({alpha:true,antialias:!usingTouch,powerPreference:'default'});
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.domElement.setAttribute('aria-label','潮汐邮港星球，可拖动和缩放');renderer.domElement.tabIndex=0;host.append(renderer.domElement);
 scene=new T.Scene();camera=new T.PerspectiveCamera(42,1,.12,160);
 camera.position.set(0,9.4,33.6);camera.lookAt(0,0,0);
 const hemi=new T.HemisphereLight(0xfff1dc,0x577b9d,2.18);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffddae,2.55);sun.position.set(-11,17,12);scene.add(sun);
 const rim=new T.DirectionalLight(0x9dd8ee,0.48);rim.position.set(7,1,-11);scene.add(rim);
 const group=new T.Group();scene.add(group);
 world=createWorld(group,opts);
 const lightMode=lightCycleMode(params);
 if(lightMode&&opts.journey)lights=createLightCycle({parent:group,sun,hemi,rim,mode:lightMode,sampleRadius:world.sampleRadius,harbor:opts.harborUpgrade&&opts.interactive,harborVisible:()=>world.harbor()?.detail?.visible});
 input=createControls(camera,renderer.domElement,{radius:world.radius,maxRadius:world.maxRadius,lens:opts.journey?((n,p,a)=>Math.max(canalLens(n,p,a),polarLens(n,p,a),desertLens(n,p,a),volcanoLens(n,p,a))):null});
 resize();const bounds=new ResizeObserver(resize);bounds.observe(host);
 $('out').onclick=()=>input.zoomBy(1/1.28);
 $('in').onclick=()=>input.zoomBy(1.28);
 $('home').onclick=()=>input.home();
 $('motion').onclick=()=>{paused=!paused;updatePause();};
 updatePause();
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;suspend();status.hidden=false;status.textContent='图形已暂停，正在等待恢复…';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false;status.hidden=true;begin();});
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():begin());
 addEventListener('pagehide',event=>{suspend();if(!event.persisted){live=false;bounds.disconnect();onward?.dispose?.();travelCurtain?.dispose();courseReader?.dispose();director?.dispose();journey?.dispose();input.dispose();world.dispose();lights?.dispose();renderer.dispose();ambient?.dispose();renderer.forceContextLoss();}});
 addEventListener('pageshow',()=>begin());
 window.tidalPlanet=Object.freeze({sample:()=>sample?{...sample}:null,mode:'standalone',home:()=>journey?journey.home():input.home()});
 const normal=(lon,lat)=>{const a=lon*Math.PI/180,b=lat*Math.PI/180;return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];};
 const note=$('fieldnote'), list=$('district-list');
 document.body.dataset.bench=String(params.has('fixed'));
 const route=$('route-next'),routeText=$('route-status'),buttons=[...$('route-steps').children];
 const toggle=$('route-toggle');
 const tag=toggle.firstElementChild;
 const fold=closed=>{
  toggle.setAttribute('aria-expanded',String(!closed));
  toggle.setAttribute('aria-label',tag.textContent+(closed?'，展开路线':'，收起路线'));
 };
 toggle.onclick=()=>fold(toggle.getAttribute('aria-expanded')==='true');
 fold(true);
 buttons.forEach((b,i)=>b.title=STOPS[i].name);
 const hints=['试试红桥的两座桥塔。','留意橙色高塔的尖顶。','潜到海底，轻触旧邮局旁的潜水钟。','升到浮岛，轻触码头上的钟楼。','转动麦田边的风车。','点一点水巷里弯弯的拱桥。','红色钟楼正等着发一封急件。','沙丘之间，星盘正对着天空。','火山口还在冒热气。'];
 if(coastTrial)hints[2]='海龟游过旧邮局。轻触金色钟顶，看看谁来了。';
 const statusUI=({selected,reached,diving,inside,returning,sky,flying,skyReturning,excursion,polar,canal,road,roadReverse})=>{
  document.body.dataset.submerged=String(inside);
  tag.textContent=selected<0?'九境环游 · 自由探索':'九境环游 · '+STOPS[selected].name;
  fold(toggle.getAttribute('aria-expanded')==='false');
  for(let i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-current',String(selected===i));
  $('dive-label').hidden=!diving;
  route.disabled=returning||skyReturning;
  if(sky){
   route.textContent=skyReturning?'正在降回轨道…':'回到星球';
   routeText.textContent=skyReturning?'从码头的来路返回。':flying?'轻触钟楼，看看谁会飞回来。':'越过云层，靠近浮岛。';
  } else if(diving){
   route.textContent=returning?'正在浮回海面…':'返回海面';
   routeText.textContent=inside?'轻触潜水钟，缩小浮回海面。':'正在穿过水线。可以继续放大，也可以拉回。';
  } else if(excursion==='desert'||excursion==='volcano'){
   route.textContent='回到'+STOPS[selected].name+'全景';
   routeText.textContent=excursion==='desert'?'越过沙丘与绿洲，拖动可随时停下。':'沿熔河飞过黑岩海岸，拖动可随时停下。';
  } else if(polar){
   route.textContent='回到邮站全景';routeText.textContent='穿过钟楼和松林，拖动可随时停下。';
  } else if(canal){
   route.textContent='回到古镇全景';routeText.textContent='沿河往北，拖动可随时停下。';
  } else if(road){
   route.textContent=roadReverse?'直接到红桥':'直接到王国';routeText.textContent='沿山路飞行中，拖动画面可接手镜头。';
  } else if(selected<0){
   route.textContent=STOPS[7].action;routeText.textContent=STOPS[7].caption;
  } else {
   route.textContent=STOPS[selected].action;routeText.textContent=reached?(hints[selected]||STOPS[selected].caption):'镜头正在转向'+STOPS[selected].name+'…';
  }
 };
 if(opts.journey)journey=createJourney({camera,canvas:renderer.domElement,input,renderer,scene,onStatus:statusUI,onFocus:()=>{note.hidden=true;}});
 else document.body.dataset.bench='true';
 $('dive-depth').oninput=e=>journey?.setDepth(+e.currentTarget.value/1000);
 route.onclick=()=>journey?.data().selected===-1?journey.cruise(7):journey?.next();buttons.forEach((b,i)=>b.onclick=()=>journey?.goTo(i));
 $('out').onclick=()=>journey?journey.zoom(-.29):input.zoomBy(1/1.28);
 $('in').onclick=()=>journey?journey.zoom(.29):input.zoomBy(1.28);
 for(const [i,r] of regions.entries()){
  const b=document.createElement('button');
  b.innerHTML='<i aria-hidden="true"></i><small></small><span></span>';
  b.firstElementChild.style.background=r.color;b.children[1].textContent=String(i+1).padStart(2,'0');b.lastElementChild.textContent=r.name;
  b.onclick=()=>{
   const focus=()=>input.focus(normal(r.lon,r.lat),r.id==='sky'?2.15:r.id==='reef'?2.45:3.65);
   if(journey&&STOPS.some(x=>x.id===r.id))journey.goTo(STOPS.findIndex(x=>x.id===r.id));else if(journey)journey.focus(normal(r.lon,r.lat),3.65);else focus();
   $('districts').open=false;fold(false);
   currentRegion=r.id;note.hidden=false;note.firstElementChild.textContent=r.name;note.children[1].textContent=r.description;
   const link=note.lastElementChild;if(journey&&STOPS.some(x=>x.id===r.id)){note.hidden=true;return;}link.hidden=!['sky','reef'].includes(r.id)||(surfaceOnly&&r.id==='reef');link.href='./vertical/#'+r.id;link.textContent=r.id==='sky'?'试飞到云岛 ↗':'试潜入礁湾 ↗';
  };
  list.append(b);
 }
 $('home').onclick=()=>{if(journey)journey.home();else input.home();note.hidden=true;currentRegion=null;};
 if(['sky','sea','close'].includes(opts.scenario)){const r=regions.find(r=>r.id===({sky:'sky',sea:'reef',close:'future'})[opts.scenario]);if(r)input.focus(normal(r.lon,r.lat),2);}
 // Normal entry shows the post office without locking the camera; query-based benchmark views are unchanged.
 if(!plate&&journey&&(params.get('view')==='port'||!location.search))journey.goTo(0);
 else if(journey&&params.get('view')==='quay')journey.focus(normal(-15,-.5),4.2);
 if(journey){
  const canOpen=()=>!travelActive&&(!document.body.dataset.riding||(director?.data()?.id==='course-mail'&&director.data().phase==='seated'))&&!$('sky-letter').open;
  let boardCourse;
  if(!params.has('fixed')&&opts.scenario!=='static'){
   courseReader=createLesson07Reader({course:lesson07Course,onContinue:startOnward,canOpen,
    onModalChange:(open,fromPocket)=>{readerActive=open;reconcileOverlay();if(open&&fromPocket)renderer.render(scene,camera);}});
   const openCourse=(from,options)=>canOpen()?courseReader.open(from instanceof HTMLElement?from:renderer.domElement,options):false;
   boardCourse=openCourse;
   const backup=$('district-course-open');
   backup.textContent='第七课 · MCP';backup.onclick=()=>openCourse(backup);
   $('district-course').hidden=false;
   $('atlas-replay').onclick=()=>notify('replay');
  }
  director=createDirector({scene,world,camera,canvas:renderer.domElement,input,journey,
   resume:()=>{paused=false;updatePause();},openCourse:boardCourse});
 }
 let backend='WebGL 2';try{const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');backend=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}catch{}
 window.__tinyPlanetBench=Object.freeze({life:()=>world.life(),ambient:()=>ambient?.stats(),light:()=>lights?.data(),harbor:()=>world.harbor(),ride:(check=false)=>director?.data(check),pose:(lon,lat,zoom)=>journey?journey.focus(normal(lon,lat),zoom):input.focus(normal(lon,lat),zoom),reset:()=>journey?journey.home():input.home(),journey:()=>journey?.data(),stats:()=>({...sample,...world.data(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,backingPixels:renderer.domElement.width*renderer.domElement.height,dpr,backend,firstFrame,region:currentRegion,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures})});
 start=performance.now();begin();
}
try{
 [{createControls},{createWorld,REGIONS:regions}]=await Promise.all([import('./phase1/controls.js'),import('./world-lab.js')]);
 if(handoff){
  document.documentElement.dataset.handoff='armed';
  let launched=false;
  addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==parent||e.data?.channel!=='nine-horizons')return;
   if(!launched&&e.data.event==='launch'){
    launched=true;try{setup()}catch(error){console.error(error);unavailable()}
   }else if(e.data.event==='release'&&!released&&firstFrame!==null){
    released=true;document.documentElement.dataset.handoff='open';begin();
   }
  });
  notify('armed');
 }else setup();
}catch(e){console.error(e);unavailable();}
