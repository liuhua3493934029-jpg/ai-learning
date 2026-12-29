import * as T from '../phase1/vendor/three.module.js';
import {createWorld} from '../phase1/world.js';
import {createSky,sites,basis} from './model.js';
const $=id=>document.getElementById(id);
const {smoothstep:s,lerp,clamp}=T.MathUtils;
const stage=$('stage'),input=$('depth'),load=$('loading');
const isTouch=matchMedia('(pointer:coarse)').matches;
const V=T.Vector3;
const perf=location.search.includes('perf');
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
function init(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:!isTouch,powerPreference:'default'});
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','拖动环看；双指或滚轮缩放');
  stage.append(canvas);
  const scene=new T.Scene(),group=new T.Group(),camera=new T.PerspectiveCamera(44,1,.025,135);
  const sun=new T.DirectionalLight(0xffe7c5,2.49),rim=new T.DirectionalLight(0xb9ecfb,.72);
  scene.add(group,sun,rim,new T.HemisphereLight(0xfff8e3,0x81b7d6,2.08));
  const world=createWorld(group);
  const cloud=group.getObjectByName('Trade winds');
  const fog=new T.FogExp2(0x167897,0);scene.fog=fog;
  const cleared=new T.Matrix4().makeScale(.00001,.00001,.00001);
  const frame=new T.Matrix4(),target=new V();
  let mode,sky=null,reef=null,reefJob,dead=false,busy=false;
  let angle=0,yaw=0,zoom=.49,goal=.49,tilt=0,pitch=0,animation=0,previous=0,t=0;
  const fingers=new Map();
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!(w*h))return;
    camera.aspect=w/h;
    camera.fov=2*Math.atan(.419/Math.min(1,w/h))*180/Math.PI;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.55,devicePixelRatio,Math.sqrt(1100000/(w*h))));
    renderer.setSize(w,h,false);
  }
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  function acquire(){
    if(reef||reefJob||mode!=='reef')return;
    reefJob=import('./reef.js').then(({createReef})=>{
      if(!dead&&mode==='reef'&&!reef)reef=createReef(group);
    }).catch(()=>{load.hidden=false;load.textContent='潮下遗址暂未就绪，请刷新页面。'}).finally(()=>{reefJob=null});
  }
  function change(){
    if(reef){reef.dispose();reef=null}
    if(sky){sky.dispose();sky=null}
    mode=location.hash==='#sky'?'sky':'reef';fingers.clear();
    for(const item of ['reef','sky'])$(item).toggleAttribute('aria-current',item===mode);
    const flying=mode==='sky';
    if(flying){sky=createSky();group.add(sky.root)}else acquire();
    frame.copy(basis(sites[mode]));
    camera.up.set(0,1,0).transformDirection(frame);
    sun.position.set(-.6,1,.5).transformDirection(frame);rim.position.set(.7,.35,-.8).transformDirection(frame);
    yaw=angle=flying?.53:.13;tilt=pitch=0;zoom=goal=flying?.32:.458;input.value=goal*1000;
    $('name').textContent=flying?'云上邮局':'潮下遗址';
    $('hint').textContent='拖动环看 · '+(isTouch?'双指放大':'滚轮放大')+(flying?'靠近':'下潜');
    load.hidden=true;
  }
  function focus(d){goal=clamp(d,0,1);input.value=Math.round(goal*1000)}
  function step(now){
    if(dead||document.hidden||busy){animation=0;return}
    const dt=Math.min(.067,previous?(now-previous)*.001:.016);previous=now;
    if(!paused)t+=dt;
    const e=1-Math.exp(-12*dt);
    zoom=lerp(zoom,mode==='reef'&&!reef?Math.min(goal,.4):goal,e);
    angle=lerp(angle,yaw,e);pitch=lerp(pitch,tilt,e);
    const x=Math.sin(angle),z=Math.cos(angle);
    const flying=mode==='sky';
    let r,y,aim,under=0,submerged=false;
    if(flying){
      r=2.41+10*Math.exp(-3.69*zoom);y=1.12+8.8*Math.exp(-4.18*zoom)+pitch*(r*.57);aim=.22+zoom*.176;
      sky.update(t);
    }else{
      // Monotonic approach. At the closest stop the eye is still above
      // the schools of fish and inside the central clear radius.
      r=1.095+5.7*Math.exp(-4.78*zoom)-.274*s(zoom,.46,.69)*(1-s(zoom,.81,.99));
      y=16.9*Math.exp(-3.97*zoom)-.664+pitch*(.21+.36*(1-zoom));
      aim=-.23-1.031*s(zoom,.285,.96);
      under=s(zoom,.52,.91);
      submerged=Math.hypot(y+sites.reef[2],r)<sites.reef[2]-.105;
      reef?.update(t,zoom,submerged);
    }
    fog.density=.389*under;
    camera.position.set(x*r,y,z*r).applyMatrix4(frame);
    target.set(0,aim,0).applyMatrix4(frame);
    camera.lookAt(target);camera.updateMatrixWorld();
    // The legacy V1 world is already entirely behind the local envelope
    // at the bottom. Keep its analytic clock but skip its draw and upload.
    renderer.setClearColor(0x1c728c,s(under,.26,.72));
    for(const child of group.children){
      if(child===reef?.root||child===reef?.water||child===sky?.root)continue;
      child.visible=!submerged;
    }
    if(!submerged){
      world.update(dt,t,camera);
      // The original second packet-boat loop passes through the dive lens.
      // This lab holds that crossing lane clear; V1 itself stays untouched.
      if(!flying){const boats=group.getObjectByName('Packet boats');
        if(boats){boats.setMatrixAt(1,cleared);boats.instanceMatrix.needsUpdate=true}
      }
    }
    if(cloud)cloud.visible=!submerged;
    renderer.render(scene,camera);
    const zone=flying?(zoom<.3?'高空远眺':zoom<.73?'邮艇航路':'观星台'):(zoom<.43?'外海':zoom<.78?'浅滩':y>-.08?'水线':'珊瑚海床');
    if($('location').textContent!==zone)$('location').textContent=zone;
    if(perf){
      const m=renderer.info.render;$('perf').hidden=false;
      $('perf').textContent=m.calls+' draws · '+m.triangles+' tri · '+Math.round(zoom*100)+'%';
    }
    if(canvas.dataset.layer!==zone)canvas.dataset.layer=zone;animation=requestAnimationFrame(step);
  }
  function pair(){const [a,b]=fingers.values();return Math.max(8,Math.hypot(a[0]-b[0],a[1]-b[1]))}
  function release(e){fingers.delete(e.pointerId)}
  canvas.onpointerdown=e=>{
    if(e.button!==0||fingers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);
  };
  canvas.onpointermove=e=>{
    const p=fingers.get(e.pointerId);if(!p)return;
    const d=fingers.size===2?pair():0;
    const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
    if(d)focus(goal+.49*Math.log(pair()/d));
    else{yaw-=dx*5/Math.min(stage.clientWidth,stage.clientHeight);tilt=clamp(tilt+dy*2/stage.clientHeight,-.21,.545)}
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
  canvas.addEventListener('wheel',e=>{e.preventDefault();focus(goal-clamp(e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?300:1)*.00085,-.15,.15))},{passive:false});
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft')yaw+=.23;
    else if(e.key==='ArrowRight')yaw-=.23;
    else if(e.key==='+'||e.key==='='||e.key==='ArrowUp')focus(goal+.1);
    else if(e.key==='-'||e.key==='ArrowDown')focus(goal-.1);
    else return;
    e.preventDefault()
  };
  input.oninput=()=>focus(+input.value/1000);
  $('minus').onclick=()=>focus(goal-.14);
  $('plus').onclick=()=>focus(goal+.14);
  const refresh=()=>{$('motion').textContent=paused?'▷':'Ⅱ';$('motion').setAttribute('aria-label',paused?'继续动画':'暂停动画')};
  $('motion').onclick=()=>{paused=!paused;refresh()};refresh();
  function start(){if(!dead&&!busy&&!document.hidden&&!animation){previous=0;animation=requestAnimationFrame(step)}}
  function stop(){fingers.clear();cancelAnimationFrame(animation);animation=0}
  window.addEventListener('hashchange',change);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();busy=true;stop();load.hidden=false;load.textContent='等待恢复画面…'});
  canvas.addEventListener('webglcontextrestored',()=>{busy=false;load.hidden=true;start()});
  window.addEventListener('pagehide',e=>{
    stop();
    if(!e.persisted){dead=true;observer.disconnect();reef?.dispose();sky?.dispose();world.dispose();renderer.dispose()}
  });
  window.addEventListener('pageshow',start);
  change();start()
}
try{init()}catch(e){console.error(e);load.hidden=false;load.textContent='当前浏览器无法启动 3D。请使用启用 WebGL 2 的浏览器。'}
