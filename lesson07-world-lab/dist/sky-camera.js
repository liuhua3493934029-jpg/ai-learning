import * as T from './phase1/vendor/three.module.js';
import {basis} from './vertical/model.js';
const {clamp,lerp,smoothstep}=T.MathUtils;
const frame=basis([101,-9,12.7]), up=new T.Vector3(0,1,0).transformDirection(frame);
const center=new T.Vector3(0,.36,0).applyMatrix4(frame);
export const skyCenter=center.clone();
export function skyEye(yaw,elevation,r,out=new T.Vector3()){
 const c=r*Math.cos(elevation);
 return out.set(c*Math.sin(yaw),.36+r*Math.sin(elevation),c*Math.cos(yaw)).applyMatrix4(frame);
}
export function createSkyCamera(camera){
 const start=new T.Vector3(), live=new T.Vector3(), overhead=new T.Vector3(), startQ=new T.Quaternion(),endQ=new T.Quaternion();
 const forward=new T.Vector3(),aim=new T.Vector3(),correction=new T.Quaternion(),recenter=new T.Quaternion();
 const probe=new T.PerspectiveCamera();probe.up.copy(up);
 let eyeR=8,progress=0,direction=1,active=false,entered=false,yaw=.46,yawGoal=yaw,el=.31,elGoal=el,zoom=1,zoomGoal=1;
 const homeZoom=()=>Math.max(7.6,4.12/Math.min(1,camera.aspect));
 const minZoom=()=>Math.max(4.9,homeZoom()*.60);
 const maxZoom=()=>homeZoom()*1.52;
 function begin(){
  start.copy(camera.position);startQ.copy(camera.quaternion);
  // Lift before arcing toward the pier; no straight chord through the rock.
  overhead.copy(center).addScaledVector(up,Math.max(8.4,homeZoom()*.94));
  yaw=yawGoal=.46;el=elGoal=.31;zoom=zoomGoal=1;eyeR=homeZoom();
  skyEye(yaw,el,eyeR,live);
  probe.position.copy(live);probe.lookAt(center);endQ.copy(probe.quaternion);
  active=true;entered=false;direction=1;progress=0;
 }
 function step(dt){
  if(!active)return false;
  progress=clamp(progress+dt*direction/(direction>0?1.38:1.12),0,1);
  const aa=1-Math.exp(-12*dt);
  yaw=lerp(yaw,yawGoal,aa);el=lerp(el,elGoal,aa);zoom=lerp(zoom,zoomGoal,aa);
  if(progress===1&&direction>0){
   eyeR=lerp(eyeR,clamp(homeZoom()*zoom,minZoom(),maxZoom()),aa);
   skyEye(yaw,el,eyeR,live);
   probe.position.copy(live);probe.lookAt(center);endQ.copy(probe.quaternion);
  }
  const t=smoothstep(progress,0,1);
  // Quadratic arc with a radial lift control point, reversible on exit.
  camera.position.copy(start).multiplyScalar((1-t)**2).addScaledVector(overhead,2*t*(1-t)).addScaledVector(live,t*t);
  camera.quaternion.copy(startQ).slerp(endQ,t);
  // Preserve the interpolated roll, while gently steering the apparent island
  // to the center. This is continuous even when a player returns half-turned.
  forward.set(0,0,-1).applyQuaternion(camera.quaternion);
  aim.copy(center).sub(camera.position).normalize();
  correction.setFromUnitVectors(forward,aim);
  recenter.identity().slerp(correction,smoothstep(progress,0,.17));
  camera.quaternion.premultiply(recenter);
  camera.updateMatrixWorld();
  entered=progress===1;
  if(progress===0&&direction<0){active=false;return false;}
  return true;
 }
 return {begin,step,turn(dx,dy){if(!entered)return;yawGoal-=dx*.0085;elGoal=clamp(elGoal+dy*.0045,.14,1.05);},zoom(amount){if(!entered)return;zoomGoal=clamp(zoomGoal*Math.exp(-amount),minZoom()/homeZoom(),1.52);},
  leave(){direction=-1;entered=false;},get active(){return active;},get entered(){return entered;},get returning(){return active&&direction<0;},get progress(){return progress;}};
}
