import * as T from './phase1/vendor/three.module.js';
import {wayfinder} from './wayfinder.js';
import {boarding} from './boarding.js';
import {createFleet} from './ride-fleet.js';
import {vesselCabin,railCabin} from './ride-window.js';
import {createInteractions} from './interactions.js';
const {sin,cos,atan,PI,exp,min,max}=Math,{lerp,clamp,smoothstep:s}=T.MathUtils;
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,X=new V(1,0,0);
const el=id=>document.getElementById(id);
const seats={rail:['追车','车头','车窗'],boat:['船尾','船首','舷窗'],air:['随行','俯瞰','吊舱']};
const snapshot=c=>({p:c.position.clone(),q:c.quaternion.clone(),fov:c.fov,near:c.near,zoom:c.zoom});
function apply(c,d){c.position.copy(d.p);c.quaternion.copy(d.q);c.zoom=d.zoom;c.near=d.near;c.fov=d.fov;c.updateProjectionMatrix();c.updateMatrixWorld();}
export function createDirector({scene,world,camera,canvas,input,journey,resume,openCourse}){
 const fleet=createFleet(scene,world,{course:!!openCourse}),fx=createInteractions({THREE:T,scene,world,camera,canvas});
 const f=new V(),z=new V(),n=new V(),a=new V(),d=new V(),m=new M();
 const desired=new T.PerspectiveCamera(),lookAt=new V(),edge=new V(),source=new V();
 const doorEye=new V(),doorAim=new V(),doorUp=new V(),doorSide=new V(),doorAimQ=new Q();
 const entry=new Q(),unit=new Q(),point=new V(),q=new Q(),delta=new Q(),euler=new T.Euler();
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const buttons=[...document.querySelectorAll('[data-seat]')],sheet=el('ride'),veil=el('seat-cut'),exit=el('ride-exit');
 let orbit=null,origin=null,departure=null,view=0,dest=0,phase='free',elapsed=0;
 const pocketRay=new T.Raycaster(),pocketNDC=new T.Vector2(),pocketPoint=new V();
 function pocketMesh(){
   return fleet.current?.course&&view===2&&phase==='seated'&&cab?.visible?cab.children[0]:null;
 }
 function pocketRect(face,rect=canvas.getBoundingClientRect()){
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
    const {width,height}=face.geometry.parameters;
    face.localToWorld(pocketPoint.set(x*width*.5,y*height*.5,0));pocketPoint.project(camera);
    return {x:rect.left+(pocketPoint.x+1)*rect.width*.5,y:rect.top+(1-pocketPoint.y)*rect.height*.5,z:pocketPoint.z};
   });
   if(corners.some(p=>p.z< -1||p.z>1))return null;
   const left=Math.max(rect.left,Math.min(...corners.map(p=>p.x))),right=Math.min(rect.right,Math.max(...corners.map(p=>p.x)));
   const top=Math.max(rect.top,Math.min(...corners.map(p=>p.y))),bottom=Math.min(rect.bottom,Math.max(...corners.map(p=>p.y)));
   return right-left>8&&bottom-top>8?{left,top,width:right-left,height:bottom-top}:null;
 }
 function pocketHit(x,y){
   const face=pocketMesh();if(!face)return false;
   const rect=canvas.getBoundingClientRect();
   pocketNDC.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
   pocketRay.setFromCamera(pocketNDC,camera);pocketRay.near=camera.near;pocketRay.far=camera.far;
   // Real seat and paper depth, not a permanent UI button or a large radius.
   return pocketRay.intersectObject(cab,true)[0]?.object===face;
 }
 function readPocket(){
   const face=pocketMesh();if(!face)return false;
   const from=pocketRect(face);return from?openCourse?.(canvas,{from,returnTo:()=>pocketRect(face),returnArt:()=>{
     face.userData.paperArt??=face.material.map.image.toDataURL();return face.userData.paperArt;
   },showSource:(show)=>{face.visible=show;}})!==false:false;
 }
 let firstPose=true,queued=-1,yaw=0,pitch=0,wantYaw=0,wantPitch=0,cab=null,cabKey='';
 function disposeCab(){if(cab){cab.removeFromParent();cab.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});cab=null;}}
 function board(id){
   const line=fleet.lines.find(l=>l.id===id);if(!line||fleet.current||journey.data().diving)return;
   finder.clear();journey.cancel();orbit=origin=snapshot(camera);fx.clear();fleet.current=line;
   phase='boarding';firstPose=true;queued=-1;elapsed=0;dest=view=yaw=pitch=wantYaw=wantPitch=0;
   document.body.dataset.riding=line.mode;el('districts').open=false;sheet.hidden=false;
   el('service-name').textContent=line.name;
   el('seat-hint').textContent='拖动 360° 环看';
   buttons.forEach((b,i)=>{b.hidden=!!line.course&&i===1;b.textContent=line.mode==='rail'&&i===2?'乘客席':seats[line.mode][i];b.setAttribute('aria-pressed',String(i===view))});
   exit.querySelector('span').textContent=({rail:'下车',boat:'下船',air:'离艇'})[line.mode];
   if(line.course)canvas.setAttribute('aria-keyshortcuts','Enter');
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
   phase='leaving';elapsed=0;veil.classList.remove('postal-door');veil.style.opacity=0;
 }
 function change(i){
   if(!fleet.current||phase==='leaving'||(fleet.current.course&&i===1))return;
   if(phase==='boarding'){if(!fleet.current.course)queued=i===view?-1:i;return;}
   if(i===(phase==='switching'&&dest!==-1?dest:view))return;
   dest=i;elapsed=0;phase='switching';
 }
 function look(dx,dy){
   if(!fleet.current||phase!=='seated')return;
   const railWindow=view===2&&fleet.current.mode==='rail';
   // Keep every viewing position fixed and accumulate look angle before
   // easing. No wrap of the target alone, so no jump at the ±π seam.
   wantYaw-=dx*.005;
   // Screen Y increases downwards; lifting the finger raises the view.
   wantPitch=clamp(wantPitch-dy*.0045,railWindow?-.46:view===2?-.25:-.41,railWindow?.46:view===2?.24:.51);
 }
 const picker=boarding({camera,scene,canvas,rides:fleet,journey,interactions:fx,board,look,change,leave,resume,pocketHit,readPocket});
 const finder=wayfinder({fleet,journey,input,picker,resume});
 buttons.forEach((b,i)=>b.onclick=()=>change(i));exit.onclick=leave;
 function windowPose(line){
   const rail=line.mode==='rail',air=line.mode==='air',id=line.mode,key=line.course?'mail-passenger':id;
   if(!cab||key!==cabKey){disposeCab();cab=rail?railCabin(!!line.course):vesselCabin(id);scene.add(cab);cabKey=key;}
   cab.visible=true;
   cab.scale.setScalar(.064);
   desired.fov=67;
   if(rail){
     // Bind to the middle coach, not to the driver's reversing frame.
     const car=line.cars[1],base=car.quaternion;
     n.set(0,1,0).applyQuaternion(base);z.set(0,0,1).applyQuaternion(base);
     cab.position.copy(car.position).addScaledVector(n,.163);
     cab.quaternion.copy(base);
     if(line.course){
       desired.fov=72;
       desired.position.set(-.72,.11,-.82).multiplyScalar(.064).applyQuaternion(base).add(cab.position);
       // Seated eye, turned partly to the adjoining window. Same fixed
       // location through a full swivel; the seat and pocket never follow it.
       desired.quaternion.copy(base).multiply(q.setFromEuler(euler.set(pitch-.12,yaw-1.35,0,'YXZ')));
     }else{
       desired.fov=70;
       desired.position.set(-.72,.11,.82).multiplyScalar(.064).applyQuaternion(base).add(cab.position);
       desired.quaternion.copy(base).multiply(q.setFromEuler(euler.set(pitch-.115,PI+.18+yaw,0,'YXZ')));
     }
   }else{
     // Preserve the accepted porthole/gondola eye and angle. The complete
     // interior is mounted on the craft, never on the look quaternion.
     desired.position.copy(line.p).addScaledVector(n,air?-.216:.104).addScaledVector(z,air?.138:.097);
     cab.position.copy(desired.position).addScaledVector(z,-.024);
     cab.quaternion.copy(line.q);
     d.copy(z).addScaledVector(n,air?-.93:-.23).addScaledVector(f,.24).normalize();
     desired.quaternion.setFromRotationMatrix(m.lookAt(desired.position,a.copy(desired.position).add(d),n));
     lookAround();
   }
 }
 function lookAround(){
   // Turn about the vehicle's up axis, not the tilted view's local up.
   // This matters most when rotating while looking down from the airship.
   desired.quaternion.premultiply(q.setFromAxisAngle(n,yaw))
     .multiply(q.setFromAxisAngle(X,pitch));
 }
 function pose(line,aspect,t){
   const rail=line.mode==='rail',air=line.mode==='air';
   f.set(1,0,0).applyQuaternion(line.q);z.set(0,0,1).applyQuaternion(line.q);n.set(0,1,0).applyQuaternion(line.q);
   if(cab)cab.visible=false;
   desired.aspect=aspect;desired.near=.018;desired.zoom=1;
   if(view===2){windowPose(line);return;}
   else{
     const eye=desired.position;
     if(!view){
       const range=clamp((1-aspect)*.87,0,.61);
       let back=rail?1.45+range:air?2.04+range:1.46+range;
       let height=rail?1.17+.26*range:air?1.03:.596+.23*range;
       if(line.mode==='boat'){
        back=1.02+.57*range;
        // Rise over the deck in the bridge basin. The boat stays on the
        // original route; only the external chase seat gains clearance.
        const bridgeBasin=s(n.y,-.09,.085);
        height+=1.54*bridgeBasin;back-=.24*bridgeBasin;
      }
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
       // Keep the fixed bow berth just clear of the rear-facing roof lip.
       // At the former .139 mount the roof corner was inside the near plane.
       eye.copy(line.p).addScaledVector(n,.18+.006*sin(t*2.11)).addScaledVector(f,.165);
       lookAt.copy(eye).addScaledVector(f,1).addScaledVector(n,-.205+.011*sin(t*1.67));
       desired.fov=66+max(0,1-aspect)*21;
     }
     desired.quaternion.setFromRotationMatrix(m.lookAt(eye,lookAt,n));
   }
   lookAround();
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
   if(Math.abs(yaw)>4*PI){
     const turns=Math.trunc(yaw/(2*PI))*2*PI;
     yaw-=turns;wantYaw-=turns;
   }
   if(phase==='switching'){
    const k=reduced?1:min(elapsed/.33,1);
    veil.style.opacity=String(.96*sin(PI*k)**3);
    if(k>=.5&&dest!==-1){
     view=dest;dest=-1;yaw=pitch=wantYaw=wantPitch=0;
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===view)));
    }
    if(k>=1)phase='seated';
   }
   if(phase==='boarding'&&line.course){
    // Same moving coach throughout: first approach outside, then continue
    // under a short door wipe before revealing the actual 3D interior.
    const k=reduced?1:min(elapsed/3.65,1);
    const door=s(k,.67,.79)*(1-s(k,.82,.97));
    veil.style.opacity=String(door);veil.classList.add('postal-door');
    if(k<.79){
     pose(line,camera.aspect,t);
     const stepIn=s(k,.49,.78);
     if(stepIn){
      const car=line.cars[1];
      doorUp.set(0,1,0).applyQuaternion(car.quaternion);
      doorSide.set(0,0,1).applyQuaternion(car.quaternion);
      doorEye.copy(car.position).addScaledVector(doorUp,.49).addScaledVector(doorSide,-.61);
      doorAim.copy(car.position).addScaledVector(doorUp,.18);
      doorAimQ.setFromRotationMatrix(m.lookAt(doorEye,doorAim,doorUp));
      desired.position.lerp(doorEye,stepIn);desired.quaternion.slerp(doorAimQ,stepIn);
     }
     blend(origin,snapshot(desired),s(k,0,.57),line.p);
    }else{
     view=2;pose(line,camera.aspect,t);apply(camera,snapshot(desired));
    }
    if(k>=1){
     veil.style.opacity=0;veil.classList.remove('postal-door');phase='seated';
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===2)));

    }
    return null;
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
     delete document.body.dataset.riding;sheet.hidden=true;canvas.removeAttribute('aria-keyshortcuts');
     el('seat-hint').textContent='拖动环看';picker.cancel();disposeCab();
     canvas.focus({preventScroll:true});return journey.data().sky?{sky:true}:null;
    }
   }else apply(camera,snapshot(desired));
   return null;
 }
 const travelPose=new V(),travelMount=new Q(),travelTilt=new Q();
 return {step,cancel:picker.cancel,
  requestOnward(){
   if(fleet.current)return fleet.current.course;
   const loc=journey.data();
   if(loc.diving||loc.sky){journey.home();return true;}
   board('course-mail');return !!fleet.current;
  },
  coachWindow(trip,amount,curtains){
   if(!fleet.current?.course||phase!=='seated'||view!==2||!cab?.visible)return null;
   trip.copy(camera);
   // Settle at the actual centre pane; the curtain only blankets the view
   // after the eye turns to that window. The saved passenger look stays put.
   const close=s(curtains,.23,.96);
   // Keep the sill and landscape in frame when the cloth isn't hiding
   // the shot; get close only as the two folds meet.
   cab.localToWorld(travelPose.set(0,lerp(.24,.141,close),lerp(-.251,-.883,close)));
   travelMount.copy(cab.quaternion).multiply(travelTilt.setFromAxisAngle(X,-.222));
   trip.position.lerp(travelPose,amount);
   trip.quaternion.slerp(travelMount,amount);
   trip.fov=lerp(camera.fov,lerp(73,49,close),amount);trip.near=lerp(camera.near,.009,amount);
   trip.zoom=1;trip.updateProjectionMatrix();trip.updateMatrixWorld();
   return cab;
  },
  after(t,dt,passage){
   const inside=!!passage?.inside;fleet.root.visible=!inside;
   fleet.lod(camera,fleet.current?.id,phase==='leaving'?0:view);
   fx.update(t,dt,passage,!!fleet.current);finder.after(dt);
  },
  viewport(fov){if(orbit)orbit.fov=fov;return !!fleet.current;},
  data:(check=false)=>({id:fleet.current?.id??null,mode:fleet.current?.mode??null,view,phase,yaw,pitch,mailDistance:fleet.lines.find(l=>l.course)?.distance,active:fx.active(),cue:fx.cue(),
    subjects:picker.collect(check),pocket:check&&pocketMesh()?pocketRect(pocketMesh()):null,camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov}}),
  dispose(){finder.dispose();picker.dispose();disposeCab();fx.dispose();fleet.dispose();},
 };
}
