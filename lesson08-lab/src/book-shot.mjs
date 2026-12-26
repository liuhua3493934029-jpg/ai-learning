// The camera and both covers share a spine. A book unit is measured along
// the spread (+Z on the inverted deck), rather than along a screen axis.
import * as T from '../preflight/package/build/three.module.js';
import {CX,DECK,DIAL} from './belfry.mjs';
import {CZ} from './gravity.mjs';
const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
export const spread=1.144*1.26;
export function paperWidth(w,h){
 return w<h*.99?Math.min(w*.92,590):Math.min(w*.92,h*1.28,1120);
}
export function frameBook(camera,turn,fold,time,width,height){
 const tangent=Math.tan(camera.fov*Math.PI/360);
 const bookWidth=paperWidth(width,height);
 const distance=spread*height/(2*tangent*bookWidth);
 const dialDistance=6.7/Math.min(1,camera.aspect);
 const center=new T.Vector3(CX-1.05*turn,DECK-(2.28+.37*turn+.044*Math.sin(time*1.6)*(1-turn)),CZ);
 const ray=camera.position.clone().sub(center);
 const yaw=Math.atan2(ray.z,-ray.x);
 const radius=Math.max(.4,Math.hypot(ray.x,ray.z));
 // Ease the sightline onto the book before moving in, then rise above
 // the shoulder. Orbit around the spine even on a reverse approach.
 const swing=smooth(turn,0,.82),dolly=smooth(turn,.08,1);
 const a=yaw*(1-swing);
 const r=Math.exp(mix(Math.log(radius),Math.log(distance),dolly));
 const original=camera.quaternion.clone();
 const up=mix(ray.y,0,dolly)-.78*Math.sin(Math.PI*dolly);
 camera.position.set(center.x-r*Math.cos(a),center.y+up,center.z+r*Math.sin(a));
 camera.up.set(0,-1,0);
 camera.lookAt(center);
 camera.quaternion.slerp(original,1-smooth(turn,0,.42));
 if(fold){
  // Keep the horizon fixed. The rising leaf clears the case before the
  // camera settles on the same projection used by the draggable quill.
  const retreat=smooth(fold,0,.94);
  const pullback=smooth(fold,0,.38)*(1-smooth(fold,.4,.94));
  camera.position.x=mix(camera.position.x,DIAL-dialDistance,retreat)-1.68*pullback;
  camera.position.y=mix(camera.position.y,DECK-3.48,retreat);
 }
 return {width:bookWidth,center};
}
