import {coastTrial,surfaceOnly} from './vertical/shoal.js';
import {desertLook} from './desert.js';
import {volcanoLook} from './volcano.js';
import {polarLook} from './polar.js';
import {canalLook} from './canal.js';
import {approach} from './post-road.js';
import * as T from './phase1/vendor/three.module.js';
import {basis} from './vertical/model.js';
import {sphereNormal} from './zones.js';

import {createSkyCamera} from './sky-camera.js';

export const STOPS = Object.freeze([
 {id:'port',name:'红桥邮港',lon:-1.4,lat:4.3,zoom:2.72,action:'沿山路去王国',caption:'潮水刚退，红桥下还有一班邮船。'},
 {id:'future',name:'未来城',lon:73,lat:-30,zoom:4.20,action:'转向礁湾',caption:'沿高架环线转一圈，看看临海的站台和街道。'},
 {id:'reef',name:'浅礁湾',lon:2,lat:-38,zoom:2.95,action:surfaceOnly?'转向天空港':'继续下潜',caption:coastTrial?'在水镜下寻找拱廊和海龟。':'在采珠艇旁放大，下潜看斑点鳐。'},
 {id:'sky',name:'风帆天空港',lon:101,lat:-9,zoom:1.95,action:'升到天空港',caption:'飞过云层，近看悬岛上的风帆码头。'},
 {id:'kingdom',name:'风铃王国',lon:-69,lat:26.54,zoom:4.20,action:'沿山路回红桥',caption:'沿石阶看向钟楼，磨坊的风帆还在转。'},
 {id:'east',name:'青瓦水巷',lon:72,lat:37,zoom:3.96,action:'沿水巷看古镇',caption:'石桥下，乌篷船穿过两岸的早市。'},
 {id:'polar',name:'雪线邮站',lon:169,lat:68,zoom:3.79,action:'沿铁轨看冰峡',caption:'红钟楼下，邮车穿过蓝冰拱门。'},
 {id:'desert',name:'星盘驿',lon:128,lat:-47,zoom:3.77,action:'沿驿道看沙海',caption:'沿着南线铁路，在绿洲旁找找星盘。'},
 {id:'volcano',name:'烬海岬',lon:-168,lat:-32,zoom:3.76,action:'沿熔河看火山',caption:'熔河顺着玄武岩入海，空邮站还亮着灯。'}
]);
const itineraries={5:canalLook,6:polarLook,7:desertLook,8:volcanoLook};
const REEF_RADIUS=9.96;
const frame=basis([2,-38,REEF_RADIUS]),inverse=frame.clone().invert();
const reefN=sphereNormal(2,-38);
const {clamp,lerp,smoothstep:s}=T.MathUtils;
const cameraLocal=new T.Vector3(),target=new T.Vector3(),up=new T.Vector3();
const probe=new T.PerspectiveCamera();
const lowQ=new T.Quaternion();
const lowPos=new T.Vector3();
const bufferedPivot=new T.Vector3();

// Export the local continuous trajectory for deterministic tests.
// The side offset plus pitch keep the eye above the reef floor and away from its walls.
export function diveLocal(progress,yaw=.13,pitch=0,out=new T.Vector3()){
 const p=lerp(.44,.995,clamp(progress,0,1));
 const r=1.095+5.7*Math.exp(-4.78*p)-.274*s(p,.46,.69)*(1-s(p,.81,.99));
 const y=16.9*Math.exp(-3.97*p)-.664+pitch*(.21+.36*(1-p));
 return out.set(Math.sin(yaw)*r,y,Math.cos(yaw)*r);
}
export function blendOrbitIntoDive(approach,local,d, out=new T.Vector3()){
 const z=s(d,0,.36);
 return out.copy(approach).lerp(local,z);
}
export function isReefInterior(p){return p.length()<9.855;}
export function createJourney({camera,canvas,input,renderer,scene,onStatus=()=>{},onFocus=()=>{}}){
 const flight=createSkyCamera(camera);
 let skyRequested=false,afterFlight=null;
 let road=null,canal=null;
 const glide=new T.Vector3();
 const outside=()=>({excursion:canal?STOPS[selected].id:null,excursionProgress:canal?.progress??0,polar:!!canal&&selected===6,polarProgress:selected===6?canal?.progress??0:0,canal:!!canal&&selected===5,canalProgress:canal?.progress??0,road:!!road,roadProgress:road?.progress??0,roadReverse:!!road?.reverse,sky:flight.active,flying:flight.entered,skyReturning:flight.returning,skyProgress:flight.progress});
 const pointers=new Map(),entry=new T.Vector3(),entryQ=new T.Quaternion();
 const background=new T.Color(0x1c728c);
 const fog=new T.FogExp2(0x167897,0);scene.fog=fog;
 let orbitFov,orbitNear,goal=0,depth=0,heading=.13,turn=heading,tilt=0,wantTilt=0;
 let selected=-1,reached=false,inside=false;
 let diving=false,settle=0,requested=0,onExit=null,returning=false;
 // Manual zoom enters at a shallower waypoint and uses a gentler descent gain.
 // Preset dives, the depth slider, and outward zoom keep their original behavior.
 const manualEntryDepth=.52, descentGain=.75;
 const eventHandlers=[];
 const listen=(element,type,handler,extra)=>{element.addEventListener(type,handler,extra);eventHandlers.push([element,type,handler,extra]);};
 const paired=()=>{const [a,b]=pointers.values();return Math.max(10,Math.hypot(a.x-b.x,a.y-b.y));};
 const clearFlightPointers=()=>{const ids=[...pointers.keys()];pointers.clear();for(const id of ids){try{if(canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);}catch{}}};
 const viewNormal=(which)=>sphereNormal(which.lon,which.lat);
 const emit=()=>onStatus({selected,reached,inside,diving,depth,returning,...outside()});
 function interruptCourse(){
   if(!canal&&!road&&(selected<0||reached||diving||flight.active))return;
   // Cancel both the current camera target and any queued auto-entry.
   road=canal=null;requested=false;skyRequested=false;
   input.focus(input.normal,input.zoom);input.zoomBy(1);selected=-1;reached=false;emit();
 }
 function followRoad(reverse){
   const destination=reverse?0:4;
   if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){goTo(destination);return;}
   goTo(reverse?4:0);
   road={reverse,progress:0,running:false};emit();
 }
 function cruise(index=5){
   if(diving||flight.active)return;
   goTo(index);
   if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
   canal={progress:0,running:false,axis:viewNormal(STOPS[index]),look:itineraries[index]};emit();
 }
 function goTo(n){
  road=canal=null;
  skyRequested=false;
  if(flight.active){exitSky(()=>goTo(n));return;}
  const i=clamp(n,0,STOPS.length-1),stop=STOPS[i];
  if(diving){leave(()=>goTo(i));return;}
  selected=i;reached=false;settle=0;requested=false;
  input.focus(viewNormal(stop),stop.zoom,i===0||i>=4);
  onFocus(stop);emit();
 }
 function enterSky(){
  if(flight.active)return;
  if(selected!==3||!reached||input.normal.dot(viewNormal(STOPS[3]))<.988||Math.abs(input.zoom-Math.min(STOPS[3].zoom,input.maxZoom))>.24){
   goTo(3);skyRequested=true;return;
  }
  input.cancel();clearFlightPointers();flight.begin();emit();
 }
 function exitSky(callback){
  if(!flight.active){callback?.();return;}
  clearFlightPointers();flight.leave();afterFlight=callback??null;emit();
 }
 function focus(normal,zoom){
  road=canal=null;
  const go=()=>{selected=-1;reached=false;requested=false;skyRequested=false;input.focus(normal,zoom);emit();};
  if(flight.active)exitSky(go);else if(diving)leave(go);else go();
 }
 function enter(targetDepth=.64){
  if(surfaceOnly)return;
  if(diving){if(!returning)goal=1;return;}
  if(input.normal.dot(reefN)<.988){
   goTo(2);requested=targetDepth;return;
  }
  orbitFov=camera.fov;orbitNear=camera.near;
  entry.copy(camera.position);entryQ.copy(camera.quaternion);
  cameraLocal.copy(entry).applyMatrix4(inverse);
  heading=turn=Math.atan2(cameraLocal.x,cameraLocal.z);tilt=wantTilt=0;
  depth=.001;goal=targetDepth;diving=true;selected=2;returning=false;requested=false;
  input.cancel();emit();
 }
 function leave(callback){
  if(!diving){if(callback)callback();return;}
  depth=Math.max(.001,depth);goal=0;returning=true;onExit=callback??null;pointers.clear();emit();
 }
 function scrollZoom(change){
  interruptCourse();
  if(flight.active){flight.zoom(change);return;}
  if(diving){
   if(returning) return;
   goal=clamp(goal+(change>0?change*descentGain:change),0,1);if(goal<.035)leave();return;
  }
  if(!coastTrial&&change>0&&input.normal.dot(reefN)>.988&&(reached&&selected===2||input.progress>.78)){enter(manualEntryDepth);return;}
  input.zoomBy(Math.exp(change*.9));
 }
 const eats=(e)=>{e.preventDefault();e.stopImmediatePropagation();};
 listen(canvas,'wheel',e=>{
  interruptCourse();
  if(!diving&&!flight.active){
   if(coastTrial||!(e.deltaY<0&&input.normal.dot(reefN)>.988&&(selected===2&&reached||input.progress>.78)))return;
  }
  eats(e);const pixels=e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?300:1);
  scrollZoom(clamp(-pixels*.00085,-.12,.12));
 },{capture:true,passive:false});
 listen(canvas,'pointerdown',e=>{
  interruptCourse();
  if(!diving&&!flight.active){
   if(!coastTrial&&e.button===0&&pointers.size<2&&input.normal.dot(reefN)>.988)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   return;
  }
  eats(e);
  if(returning||flight.returning||e.button!==0||pointers.size>=2)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{canvas.setPointerCapture(e.pointerId)}catch{}
 },true);
 listen(canvas,'pointermove',e=>{
  if(!diving&&!flight.active){
   const finger=pointers.get(e.pointerId);
   if(finger){
    const pairSize=pointers.size===2?paired():0;
    finger.x=e.clientX;finger.y=e.clientY;
    if(pairSize&&paired()>pairSize+.8&&input.normal.dot(reefN)>.988&&(selected===2&&reached||input.progress>.78)){eats(e);enter(manualEntryDepth);}
   }
   return;
  }
  eats(e);
  const p=pointers.get(e.pointerId);if(!p||returning||flight.returning)return;
  const d=pointers.size===2?paired():0,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(d)scrollZoom(Math.log(paired()/d)*.54);
  else if(flight.active)flight.turn(dx,dy);
  else{turn-=dx*.009;wantTilt=clamp(wantTilt+dy*.004,-.18,.35);}
 },true);
 const finishPointer=e=>{pointers.delete(e.pointerId);if(diving||flight.active)eats(e);};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,name,finishPointer,true);
 listen(canvas,'keydown',e=>{
  interruptCourse();
  if(flight.active){
   if(['Home','Escape'].includes(e.key)){eats(e);exitSky();return;}
   if(['=','+','ArrowUp','-','ArrowDown'].includes(e.key)){eats(e);scrollZoom(/=|\+|Up/.test(e.key)?.16:-.16);return;}
   if(['ArrowLeft','ArrowRight'].includes(e.key)){eats(e);flight.turn(e.key==='ArrowLeft'?-24:24,0);}
   return;
  }
  if(!diving)return;
  if(['Home','Escape'].includes(e.key)){eats(e);leave();return;}
  if(['=','+','ArrowUp','-','ArrowDown'].includes(e.key)){eats(e);scrollZoom(/=|\+|Up/.test(e.key)?.16:-.16);}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){eats(e);turn+=(e.key.endsWith('Left')?.21:-.21);}
 },true);
 function step(dt){
  if(flight.active){
   const before=flight.entered;
   if(flight.step(dt)){if(before!==flight.entered)emit();return {sky:true};}
   const cb=afterFlight;afterFlight=null;emit();if(cb)cb();
   return null;
  }
  if(!diving){
   if(canal?.running){
    canal.progress=Math.min(1,canal.progress+dt/(selected===5?10:12));
    const progress=canal.progress;
    const u=s(progress,.02,.22)*(1-s(progress,.77,1));
    const along=s(progress,.198,.79);
    const z=lerp(STOPS[selected].zoom,input.maxZoom,u);
    const target=canal.look(along,glide);
    target.lerp(canal.axis,1-s(progress,0,.19)+s(progress,.78,1)).normalize();
    const bearing=selected===6?-1.21*s(progress,.28,.683)*(1-s(progress,.768,1)):
      selected===8?.32*s(progress,.32,.62)*(1-s(progress,.76,1)):0;
    input.focus(target,z,true,bearing);input.update(dt);
    if(progress>=1)goTo(selected);
    return null;
   }
   if(road?.running) {
    road.progress=Math.min(1,road.progress+dt/7.2);
    const p=s(road.progress,0,1),u=road.reverse?1-p:p;
    const zoom=2.72+.66*s(u,.08,.46)+.82*s(u,.70,1);
    input.focus(approach(u,glide),zoom,true);
    input.update(dt);
    if(p>=1)goTo(road.reverse?0:4);
    return null;
   }
   const directed=selected>=0&&!reached;
   if(directed)settle+=dt;
   input.update(directed?dt*(.19+.66*s(settle,.08,.67)):dt);
   if(directed){
    const s1=STOPS[selected];
    if(input.normal.dot(viewNormal(s1))>.994&&Math.abs(input.zoom-Math.min(s1.zoom,input.maxZoom))<.14&&settle > (road ? .77 : .27)){
     if(canal){canal.running=true;emit();return null;}
     if(road){
      road.running=true;
      selected=road.reverse?0:4;
      emit();
      return null;
     }
     reached=true;emit();if(requested){const d=requested;requested=0;enter(d);}else if(skyRequested){skyRequested=false;enterSky();}
    }
   }
   return null;
  }
  const k=1-Math.exp(-9*dt);depth=lerp(depth,goal,k);
  heading=lerp(heading,turn,k);tilt=lerp(tilt,wantTilt,k);
  const localDepth=lerp(.44,.995,depth);
  const local=diveLocal(depth,heading,tilt,lowPos);
  lowPos.applyMatrix4(frame);
  blendOrbitIntoDive(entry,lowPos,depth,camera.position);
  // Keep both the old post office and the bell in the portrait composition,
  // whatever bearing was inherited from the previous destination. Tilt the
  // gaze gradually below the waterline; the eye, orbit and return stay intact.
  const bellWeight=.66*(1-s(camera.aspect,.68,1.32))*s(depth,.37,.64);
  bufferedPivot.set(.59*bellWeight,-.23-1.031*s(localDepth,.285,.96),.31*bellWeight).applyMatrix4(frame);
  up.set(0,1,0).transformDirection(frame);
  probe.position.copy(camera.position);probe.up.copy(up);probe.lookAt(bufferedPivot);
  lowQ.copy(probe.quaternion);camera.quaternion.copy(entryQ).slerp(lowQ,s(depth,0,.33));
  camera.near=lerp(orbitNear,.032,s(depth,0,.42));camera.fov=lerp(orbitFov,Math.max(47,orbitFov*.91),s(depth,.2,.78));
  camera.updateMatrixWorld();camera.updateProjectionMatrix();
  // A genuine geometric crossing, with a narrow hysteresis band to prevent waterline toggling.
  const was=inside;inside=inside?camera.position.length()<9.885:isReefInterior(camera.position);
  const tint=s(camera.position.length(),9.74,10.12),sub=1-tint;
  fog.density=.38*sub;renderer.setClearColor(background,s(sub,.07,.9));
  if(was!==inside)emit();
  if(returning&&depth<.005){
   const cb=onExit;onExit=null;returning=false;inside=false;diving=false;goal=depth=0;
   camera.fov=orbitFov;camera.near=orbitNear;camera.updateProjectionMatrix();
   renderer.setClearColor(0,0);fog.density=0;input.update(0);emit();if(cb)cb();
   return null;
  }
  return {dive:localDepth,inside,sub,progress:depth};
 }
 return {step,cruise,goTo,enter,leave,focus,
   toggle(){if(diving)leave();else enter();},
   next(){if(canal){goTo(selected);return;}if(itineraries[selected]){cruise(selected);return;}if(road){goTo(road.reverse?0:4);return;}if(flight.active){exitSky();return;}if(diving){leave();return;}if(selected===2){if(surfaceOnly)goTo(3);else enter(.96);}else if(selected===3)enterSky();else if(selected===1)goTo(2);else followRoad(selected===4);},
   home(){road=canal=null;const reset=()=>{selected=-1;reached=false;requested=false;skyRequested=false;input.home();emit();};if(flight.active)exitSky(reset);else leave(reset);},
   zoom(change){scrollZoom(change);},
   setDepth(d){if(!diving)enter();if(diving&&!returning){goal=clamp(d,0,1);if(goal<.035)leave();}},
   viewport(fov){if(diving)orbitFov=fov;},
   cancel(){if(flight.active)clearFlightPointers();else pointers.clear();input.cancel();},dispose(){for(const [e,type,f,opts] of eventHandlers)e.removeEventListener(type,f,opts);},
   data:()=>({selected,reached,inside,diving,depth,returning,...outside()}),};
}
