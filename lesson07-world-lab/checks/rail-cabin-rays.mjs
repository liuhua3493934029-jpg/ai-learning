// Sample the complete rail coach shell from both window seats. A miss
// is only allowed when a ray travels through a deliberate side aperture.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {railCabin} from '../dist/ride-window.js';
const cabin=railCabin(),q=new T.Quaternion(),ray=new T.Raycaster(),e=new T.Euler();
const eye=new T.Vector3(),d=new T.Vector3();
const openings=[[-2.64,-1.14],[-.70,.70],[1.14,2.64]];
let rays=0,open=0,closed=0,nearest=Infinity;
for(const side of [-1,1])for(let y=-.626;y<=.297;y+=.068)for(let az=0;az<2*Math.PI;az+=Math.PI/180){
 eye.set(0,0,.024/.064*side);
 q.setFromEuler(e.set(y,az,0,'YXZ'));d.set(0,0,-1).applyQuaternion(q);
 ray.set(eye,d);const hit=ray.intersectObject(cabin,false)[0];rays++;
 if(hit){closed++;nearest=Math.min(nearest,hit.distance*.064);continue;}
 const z=Math.sign(d.z)*1.49,t=(z-eye.z)/d.z,x=d.x*t,h=d.y*t;
 assert(t>0&&h>=-.651&&h<=.781&&openings.some(([a,b])=>x>=a-.066&&x<=b+.066),
  `Unexpected hole at side ${side} yaw ${az} pitch ${y} crossing ${x},${h}`);
 open++;
}
assert(nearest>.018,'the front clipping plane must stay inside the carriage');
assert(open>0&&closed>0);
console.log({rays,open,closed,nearest});
