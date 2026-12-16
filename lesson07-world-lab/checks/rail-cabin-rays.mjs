// Sample the complete vehicle cabins from both window seats. A miss
// is only allowed when a ray travels through a deliberate side aperture.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {railCabin,vesselCabin} from '../dist/ride-window.js';
const q=new T.Quaternion(),ray=new T.Raycaster(),e=new T.Euler();
const eye=new T.Vector3(),d=new T.Vector3();
const railPanes=[[-2.64,-1.14],[-.70,.70],[1.14,2.64]];
for(const [kind,cabin,half,halfW,low,high] of [
 ['rail',railCabin(),3.07,1.49,-.64,.77],['boat',vesselCabin('boat'),2.48,1.37,-.65,.83],['air',vesselCabin('air'),2.32,1.25,-.95,.83],
]){
const openings=kind==='rail'?railPanes:[[-half+.21,-.94],[-.81,.81],[.94,half-.21]];
let rays=0,open=0,closed=0,nearest=Infinity;
for(const side of [-1,1])for(let y=-.626;y<=.297;y+=.068)for(let az=0;az<2*Math.PI;az+=Math.PI/180){
 eye.set(0,0,.024/.064*side);
 q.setFromEuler(e.set(y,az,0,'YXZ'));d.set(0,0,-1).applyQuaternion(q);
 ray.set(eye,d);const hit=ray.intersectObject(cabin,false)[0];rays++;
 if(hit){closed++;nearest=Math.min(nearest,hit.distance*.064);continue;}
 const z=Math.sign(d.z)*halfW,t=(z-eye.z)/d.z,x=d.x*t,h=d.y*t;
 assert(t>0&&h>=low-.011&&h<=high+.011&&openings.some(([a,b])=>x>=a-.066&&x<=b+.066),
  `Unexpected hole at ${kind} side ${side} yaw ${az} pitch ${y} crossing ${x},${h}`);
 open++;
}
assert(nearest>.018,'the front clipping plane must stay inside the carriage');
assert(open>0&&closed>0);
console.log({kind,rays,open,closed,nearest});
}
