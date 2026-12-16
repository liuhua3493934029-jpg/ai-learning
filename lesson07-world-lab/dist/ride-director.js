import * as T from './phase1/vendor/three.module.js';
import {wayfinder} from './wayfinder.js';
import {boarding} from './boarding.js';
import {createFleet} from './ride-fleet.js';
import {cabin} from './ride-window.js';
import {createInteractions} from './interactions.js';
const {sin,cos,PI,exp,min,max}=Math,{lerp,clamp,smoothstep:s}=T.MathUtils;
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4;
const el=id=>document.getElementById(id);
const seats={rail:['追车','车头','车窗'],boat:['船尾','船首','舷窗'],air:['随行','俯瞰','吊舱']};
const snapshot=c=>({p:c.position.clone(),q:c.quaternion.clone(),fov:c.fov,near:c.near,zoom:c.zoom});
function apply(c,d){c.position.copy(d.p);c.quaternion.copy(d.q);c.zoom=d.zoom;c.near=d.near;c.fov=d.fov;c.updateProjectionMatrix();c.updateMatrixWorld();}
export function createDirector({scene,world,camera,canvas,input,journey,resume}){
 const fleet=createFleet(scene,world),fx=createInteractions({THREE:T,scene,world,camera,canvas});
 const f=new V(),z=new V(),n=new V(),a=new V(),d=new V(),m=new M();
 const desired=new T.PerspectiveCamera(),lookAt=new V(),edge=new V(),source=new V(),lean=new V();
 const entry=new Q(),unit=new Q(),point=new V(),q=new Q(),delta=new Q(),base=new Q(),euler=new T.Euler();
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const buttons=[...document.querySelectorAll('[data-seat]')],sheet=el('ride'),veil=el('seat-cut'),exit=el('ride-exit');
 let orbit=null,origin=null,departure=null,view=0,dest=0,side=1,phase='free',elapsed=0;
 let firstPose=true,queued=-1,yaw=0,pitch=0,wantYaw=0,wantPitch=0,cab=null,cabKey='';
 function disposeCab(){if(cab){cab.removeFromParent();cab.geometry.dispose();cab.material.dispose();cab=null;}}
 function board(id){
   const line=fleet.lines.find(l=>l.id===id);if(!line||fleet.current||journey.data().diving)return;
   finder.clear();journey.cancel();orbit=origin=snapshot(camera);fx.clear();fleet.current=line;
   phase='boarding';firstPose=true;queued=-1;elapsed=0;dest=view=yaw=pitch=wantYaw=wantPitch=0;side=1;
   document.body.dataset.riding=line.mode;el('districts').open=false;sheet.hidden=false;
   el('service-name').textContent=line.name;
   buttons.forEach((b,i)=>{b.textContent=seats[line.mode][i];b.setAttribute('aria-pressed',String(i===view))});
   exit.querySelector('span').textContent=({rail:'下车',boat:'下船',air:'离艇'})[line.mode];
   resume('board');canvas.focus({preventScroll:true});
 }
 function leave(){
   if(!fleet.current||phase==='leaving')return;
   departure=snapshot(camera);
   // Rejoin orbit at the place reached, not the opposite side of the globe.
   if(!journey.data().sky&&phase!=='boarding'){
     apply(camera,orbit);
     journey.focus(fleet.current.p.clone().normalize(),min(input.maxZoom,2.86));
     for(let i=0;i<28;i++)input.update(.08);
     orbit=snapshot(camera);apply(camera,departure);
   }
   phase='leaving';elapsed=0;veil.style.opacity=0;
 }
 function change(i){
   if(!fleet.current||phase==='leaving')return;
   if(phase==='boarding'){queued=i;return;}
   if(i===view&&i!==2){wantYaw=wantPitch=0;return;}
   dest=i;elapsed=0;phase='switching';
 }
 function look(dx,dy){
   if(!fleet.current)return;
   const railWindow=view===2&&fleet.current.mode==='rail';
   const limit=railWindow?.67:view===2?min(.49,camera.aspect*.404):view===1?1.38:1.22;
   wantYaw=clamp(wantYaw-dx*.005,-limit,limit);
   // Screen Y increases downwards; lifting the finger raises the view.
   wantPitch=clamp(wantPitch-dy*.0045,railWindow?-.46:view===2?-.25:-.41,railWindow?.46:view===2?.24:.51);
 }
 const picker=boarding({camera,scene,canvas,rides:fleet,journey,interactions:fx,board,look,change,leave,resume});
 const finder=wayfinder({fleet,journey,input,picker,resume});
 buttons.forEach((b,i)=>b.onclick=()=>change(i));exit.onclick=leave;
 function windowPose(line,aspect){
   const id=line.mode+'-'+aspect;
   if(!cab||id!==cabKey){disposeCab();cab=cabin(line.mode,aspect);scene.add(cab);cabKey=id;}
   cab.visible=true;
   const rail=line.mode==='rail';
   if(rail){
     // Keep the same physical seat even when the driver changes ends.
     base.copy(line.cars[1].quaternion);
     f.set(1,0,0).applyQuaternion(base);z.set(0,0,1).applyQuaternion(base);
     desired.position.copy(line.p).addScaledVector(n,.163).addScaledVector(z,side*.006);
   }else if(line.mode==='boat') desired.position.copy(line.p).addScaledVector(n,.104).addScaledVector(z,side*.097);
   else desired.position.copy(line.p).addScaledVector(n,-.216).addScaledVector(z,side*.138);
   d.copy(z).multiplyScalar(side).addScaledVector(n,line.mode==='air'?-.93:line.mode==='boat'?-.23:-.17).addScaledVector(f,.24).normalize();
   cab.position.copy(desired.position);
   cab.quaternion.setFromRotationMatrix(m.lookAt(desired.position,a.copy(desired.position).add(d),n));
   const cabinScale=.064;
   cab.scale.setScalar(cabinScale);desired.quaternion.copy(cab.quaternion);
   desired.fov=67;
   if(rail){
     // Lean gradually towards the aperture as the passenger looks around.
     // Move only the eye: the seat, sill and wall stay bolted to the vehicle.
     const reach=s(Math.hypot(yaw,pitch),.025,.52);
     lean.set(sin(yaw)*.16,-sin(pitch)*.14,-reach*.70).multiplyScalar(cabinScale).applyQuaternion(cab.quaternion);
     desired.position.add(lean);
     desired.near=.008;
   }
 }
 function pose(line,aspect,t){
   const rail=line.mode==='rail',air=line.mode==='air';
   f.set(1,0,0).applyQuaternion(line.q);z.set(0,0,1).applyQuaternion(line.q);n.set(0,1,0).applyQuaternion(line.q);
   if(cab)cab.visible=false;
   desired.aspect=aspect;desired.near=.018;desired.zoom=1;
   if(view===2){windowPose(line,aspect);}
   else{
     const eye=desired.position;
     if(!view){
       const range=clamp((1-aspect)*.87,0,.61);
       let back=rail?1.45+range:air?2.04+range:1.46+range;
       let height=rail?1.17+.26*range:air?1.03:.596+.23*range;
       if(line.mode==='boat')back=1.02+.57*range;
       if(line.id==='aero'){back=3.61+range;height=2.72+range;}
       let offset=rail?.39:air?.68:.43;
       if(rail&&line.id==='south'){
         // Ascend over the station canopy before walking round the cab.
         const near=1-s(line.distance,2.4,4.1);
         height+=1.18*near;back*=1-.24*near;
       }
       if(rail&&line.id==='north'){
         // Stay over the glacier arch as it crosses between camera and train.
         const tunnel=1-s(Math.abs(line.distance-12.20),1.2,2.8);
         height+=tunnel*.82;offset*=1-.83*tunnel;
       }
       eye.copy(line.p).addScaledVector(f,-back).addScaledVector(z,offset).addScaledVector(n,height);
       lookAt.copy(line.p).addScaledVector(f,rail?.41:air?.18:.46).addScaledVector(n,rail?.11:air?(line.id==='aero'?-1.46:-.38):.07);
       desired.fov=(air?61:52)+range*38;
     }else if(rail){
       const exchanging=sin(line.turn)**2;
       eye.copy(line.p).addScaledVector(n,.299+exchanging*.615).addScaledVector(f,.559-.515*(1-(1-exchanging)**4));
       lookAt.copy(eye).addScaledVector(f,1).addScaledVector(n,-.173-.48*exchanging);
       desired.fov=69+max(0,1-aspect)*25;
     }else if(air){
       eye.copy(line.p).addScaledVector(f,.271).addScaledVector(n,-.256);
       lookAt.copy(eye).addScaledVector(f,.67).addScaledVector(n,-1.03);
       desired.fov=77+max(0,1-aspect)*12;
     }else{
       eye.copy(line.p).addScaledVector(n,.18+.006*sin(t*2.11)).addScaledVector(f,.139);
       lookAt.copy(eye).addScaledVector(f,1).addScaledVector(n,-.205+.011*sin(t*1.67));
       desired.fov=66+max(0,1-aspect)*21;
     }
     desired.quaternion.setFromRotationMatrix(m.lookAt(eye,lookAt,n));
   }
   desired.quaternion.multiply(q.setFromEuler(euler.set(pitch,yaw,0,'YXZ')));
 }
 function blend(a,b,k,aim){
  // A spherical arc (not a chord). Its radial lift leaves room for roofs,
  // towers and chimneys even when the destination is near the horizon.
  source.copy(a.p).normalize();edge.copy(b.p).normalize();
  delta.setFromUnitVectors(source,edge);
  point.copy(source).applyQuaternion(q.identity().slerp(delta,k))
    .multiplyScalar(lerp(a.p.length(),b.p.length(),k)+sin(k*PI)*1.32);
  camera.position.copy(point);
  // Freeze the entry arc once: on a moving target a fresh shortest-arc
  // interpolation may jump across the antipodal sign boundary at 180°.
  if(phase==='boarding'){
   if(firstPose){entry.copy(b.q).invert().multiply(a.q);firstPose=false;}
   camera.quaternion.copy(b.q).multiply(q.copy(entry).slerp(unit,k));
  }else camera.quaternion.copy(a.q).slerp(b.q,k);
  const weight=s(k,0,.35)*(1-s(k,.72,1));
  if(aim&&weight>0){
   f.set(0,0,-1).applyQuaternion(camera.quaternion);d.copy(aim).sub(point).normalize();
   camera.quaternion.premultiply(q.identity().slerp(delta.setFromUnitVectors(f,d),weight));
  }
  camera.fov=lerp(a.fov,b.fov,k);camera.zoom=lerp(a.zoom,b.zoom,k);camera.near=lerp(a.near,b.near,k);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function step(t,dt){
   const line=fleet.current;
   fleet.update(t,line?.id);
   if(!line){finder.step(dt);return journey.step(dt);}
   elapsed+=dt;
   const speed=1-exp(-14*dt);yaw=lerp(yaw,wantYaw,speed);pitch=lerp(pitch,wantPitch,speed);
   if(phase==='switching'){
    const k=reduced?1:min(elapsed/.33,1);
    veil.style.opacity=String(.96*sin(PI*k)**3);
    if(k>=.5&&dest!==-1){
     if(dest===view&&view===2)side*=-1;
     view=dest;dest=-1;yaw=pitch=wantYaw=wantPitch=0;
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===view)));
     el('seat-hint').textContent=view===2?'拖动环看 · 再点一次换边':'拖动环看';
    }
    if(k>=1)phase='seated';
   }
   pose(line,camera.aspect,t);
   if(phase==='boarding'){
    const k=reduced?1:s(elapsed,0,1.56);blend(origin,snapshot(desired),k,line.p);
    if(k===1){phase='seated';if(queued>=0)change(queued);}
   }else if(phase==='leaving'){
    const k=reduced?1:s(elapsed,0,1.25);
    blend(departure,orbit,k,line.p);
    if(cab)cab.visible=false;
    if(k===1){
     apply(camera,orbit);fleet.current=null;phase='free';
     delete document.body.dataset.riding;sheet.hidden=true;
     el('seat-hint').textContent='拖动环看';picker.cancel();disposeCab();
     canvas.focus({preventScroll:true});return journey.data().sky?{sky:true}:null;
    }
   }else apply(camera,snapshot(desired));
   return null;
 }
 return {step,cancel:picker.cancel,
  after(t,dt,passage){
   const inside=!!passage?.inside;fleet.root.visible=!inside;
   fleet.lod(camera,fleet.current?.id,phase==='leaving'?0:view);
   fx.update(t,dt,passage);finder.after(dt);
  },
  viewport(fov){if(orbit)orbit.fov=fov;},
  data:(check=false)=>({id:fleet.current?.id??null,mode:fleet.current?.mode??null,view,phase,side,yaw,pitch,active:fx.active(),
    subjects:picker.collect(check),camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray()}}),
  dispose(){finder.dispose();picker.dispose();disposeCab();fx.dispose();fleet.dispose();},
 };
}
