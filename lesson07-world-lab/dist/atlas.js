import * as T from './phase1/vendor/three.module.js';
const $=id=>document.getElementById(id);
const host=$('view'), status=$('status'), perf=$('perf');
const params=new URLSearchParams(location.search);
const opts={load:Math.max(1,Math.min(3,+params.get('load')||1)),mode:['full','merged'].includes(params.get('mode'))?params.get('mode'):'zoned',scenario:params.get('scenario')??'mixed'};
const usingTouch=matchMedia('(pointer:coarse)').matches;
$('hint').textContent=usingTouch?'单指转动 · 双指靠近':'拖动转动 · 滚轮靠近';
let renderer, scene, camera, input, world, createControls, createWorld, regions=[], currentRegion=null;
let w=0,h=0, dpr=1, quality=0, slow=0, stable=0;
let live=true, raf=0, previous=0,start=0, t=0, paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
let tick=0, frames=[], sample=null, lost=false, firstFrame=null;
const caps=[1.48,1.25,1,.85];
const chooseDpr=()=>Math.min(devicePixelRatio||1,caps[quality],Math.sqrt(1_200_000/(w*h)));
function resize(){
 const nw=host.clientWidth,nh=host.clientHeight;if(!nw||!nh||!renderer)return;
 const changed=nw!==w||nh!==h; w=nw;h=nh;
 const ratio=chooseDpr();
 if(changed||Math.abs(dpr-ratio)>.025){
   dpr=ratio;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
   camera.aspect=w/h;
   camera.fov=Math.max(39,2*Math.atan(Math.tan(.35)/camera.aspect)*180/Math.PI);
   camera.updateProjectionMatrix();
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
 if(!live||lost||document.hidden){raf=0;return}
 const ms=previous?now-previous:16.7; previous=now;
 const dt=Math.min(.05,ms/1000);
 input.update(dt);
 if(!paused)t+=ms/1000;
 world.update(paused?0:dt,t,camera,h);
 renderer.render(scene,camera);
 if(firstFrame===null){firstFrame=performance.now();status.hidden=true;document.body.dataset.ready='true';}
 const close=(input.zoom??1)>1.65;
 const place=close?'地标近景':'轨道全景'; if($('place').textContent!==place)$('place').textContent=place;
 diagnostics(now,ms);raf=requestAnimationFrame(frame);
}
function begin(){if(!raf&&!document.hidden&&live&&!lost){previous=0;frames=[];tick=performance.now();raf=requestAnimationFrame(frame)}}
function suspend(){input?.cancel?.();cancelAnimationFrame(raf);raf=0;previous=0;frames=[];}
function unavailable(){
 status.hidden=false;status.textContent='当前浏览器未能启动 3D。仍可打开「区域分布」查看世界规划；可换支持 WebGL 2 的设备试玩。';
 document.querySelectorAll('button').forEach(b=>b.disabled=true);
}
function setup(){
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
 input=createControls(camera,renderer.domElement,{radius:world.radius,maxRadius:world.maxRadius});
 resize();new ResizeObserver(resize).observe(host);
 $('out').onclick=()=>input.zoomBy(1/1.28);
 $('in').onclick=()=>input.zoomBy(1.28);
 $('home').onclick=()=>input.home();
 $('motion').onclick=()=>{paused=!paused;updatePause();};
 updatePause();
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;suspend();status.hidden=false;status.textContent='图形已暂停，正在等待恢复…';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false;status.hidden=true;begin();});
 document.addEventListener('visibilitychange',()=>document.hidden?suspend():begin());
 addEventListener('pagehide',event=>{suspend();if(!event.persisted){live=false;input.dispose();world.dispose();renderer.dispose();}});
 addEventListener('pageshow',()=>begin());
 window.tidalPlanet=Object.freeze({sample:()=>sample?{...sample}:null,mode:'standalone',home:()=>input.home()});
 const normal=(lon,lat)=>{const a=lon*Math.PI/180,b=lat*Math.PI/180;return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];};
 const note=$('fieldnote'), list=$('district-list');
 for(const [i,r] of regions.entries()){
  const b=document.createElement('button');
  b.innerHTML='<i aria-hidden="true"></i><small></small><span></span>';
  b.firstElementChild.style.background=r.color;b.children[1].textContent=String(i+1).padStart(2,'0');b.lastElementChild.textContent=r.name;
  b.onclick=()=>{
   input.focus(normal(r.lon,r.lat),r.id==='sky'?2.15:r.id==='reef'?2.45:3.65);$('districts').open=false;
   currentRegion=r.id;note.hidden=false;note.firstElementChild.textContent=r.name;note.children[1].textContent=r.description;
   const link=note.lastElementChild;link.hidden=!['sky','reef'].includes(r.id);link.href='./vertical/#'+r.id;link.textContent=r.id==='sky'?'试飞到云岛 ↗':'试潜入礁湾 ↗';
  };
  list.append(b);
 }
 $('home').onclick=()=>{input.home();note.hidden=true;currentRegion=null;};
 if(['sky','sea','close'].includes(opts.scenario)){const r=regions.find(r=>r.id===({sky:'sky',sea:'reef',close:'future'})[opts.scenario]);if(r)input.focus(normal(r.lon,r.lat),2);}
 let backend='WebGL 2';try{const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');backend=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}catch{}
 window.__tinyPlanetBench=Object.freeze({pose:(lon,lat,zoom)=>input.focus(normal(lon,lat),zoom),reset:()=>input.home(),stats:()=>({...sample,...world.data(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,backingPixels:renderer.domElement.width*renderer.domElement.height,dpr,backend,firstFrame,region:currentRegion,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures})});
 start=performance.now();begin();
}
try{
 [{createControls},{createWorld,REGIONS:regions}]=await Promise.all([import('./phase1/controls.js'),import('./world-lab.js')]);
 setup();
}catch(e){console.error(e);unavailable();}
