import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createMailOrbit,mailStops,mailSpeed} from '../dist/mail-orbit.js';
import {sphereNormal} from '../dist/zones.js';
const rail=createMailOrbit(()=>10.2),p=new T.Vector3(),origin=p.clone(),a=p.clone(),b=p.clone(),q=new T.Quaternion(),qa=q.clone();
assert(rail.closed&&rail.length>75&&rail.length<135);
rail.frame(0,origin,q);rail.frame(rail.length,a,qa);
assert(a.distanceTo(origin)<1e-8&&q.angleTo(qa)<1e-6);
rail.frame(rail.length-.005,a,q);rail.frame(.005,b,qa);
assert(a.distanceTo(b)<.012&&q.angleTo(qa)<.018);
let maxTurn=0;
for(let j=0;j<rail.length;j+=.05){
 rail.frame(j,p,q);rail.frame(j+.25,b,qa);maxTurn=Math.max(maxTurn,q.angleTo(qa));
 rail.point(j,p);rail.point(j+.1,a);assert(Math.abs(p.distanceTo(a)-.1)<.014);
}
assert(maxTurn<12*Math.PI/180,`bend is too sharp: ${maxTurn*180/Math.PI} degrees`);
const calls=mailStops.map(stop=>{
 let near=Infinity;const n=sphereNormal(stop.lon,stop.lat);
 for(let d=0;d<rail.length;d+=.1){rail.point(d,p);near=Math.min(near,n.angleTo(p));}
 assert(near<(15*Math.PI/180),stop.id);
 return stop.id;
});
console.log(JSON.stringify({length:rail.length,periodSeconds:rail.length/mailSpeed,passes:calls,maxTurnDegreesOverQuarterUnit:maxTurn*180/Math.PI,seam:'continuous'}));
