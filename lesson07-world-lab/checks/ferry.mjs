import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/prototype-base.js';
import {createJourneyFerry} from '../dist/journey-ferry.js';
import {coords,sphereNormal} from '../dist/zones.js';
import assert from 'node:assert/strict';
const g=new T.Group(),base=createWorld(g),camera=new T.PerspectiveCamera(),f=createJourneyFerry(T,g,base),ship=f.boat;
camera.position.z=20;
const reef=sphereNormal(2,-38).multiplyScalar(9.96),pier=sphereNormal(44,-35.2).multiplyScalar(9.96),stats={};
const limit=(key,n,reduce=Math.min)=>stats[key]=stats[key]===undefined?n:reduce(stats[key],n);
const town=g.getObjectByName('Town, harbour bridges, forests and mountains').geometry;
const rocks=[];
for(let i=0;i<town.attributes.position.count;i++){
 const v=new T.Vector3().fromBufferAttribute(town.attributes.position,i);
 if(v.length()>9.977&&v.z>3&&v.y<1.5&&v.x>=-1.5&&v.x<7)rocks.push(v);
}
const nearScenery=[];for(let i=0;i<town.index.count;i+=3){ const tri=new T.Triangle(...[0,1,2].map(index=>new T.Vector3().fromBufferAttribute(town.attributes.position,town.index.getX(i+index)))); if([tri.a,tri.b,tri.c].some(q=>q.length()>9.974&&q.z>4&&q.y<1.5&&q.x>=-1.5&&q.x<7))nearScenery.push(tri);}
const bound=new T.Box3(new T.Vector3(-.458,-.079,-.205),new T.Vector3(.52,.56,.205));
const tmpTri=new T.Triangle();
const last=ship.position.clone(),heading=ship.quaternion.clone(),time=performance.now();
import {diveLocal} from "../dist/journey.js"; import {basis} from "../dist/vertical/model.js";
// Sweep all yaw angles by radius. Pad for tilt of boat mast relative to reef normal.
const inv=basis([2,-38,9.96]).invert(),camPos=[];for(let d=0.29;d<.75;d+=.006) for(const pitch of [-.18,0,.35]){const v=diveLocal(d,0,pitch);camPos.push(v)};
function camGap(p,kind){const v=p.clone().applyMatrix4(inv),r=Math.hypot(v.x,v.z);for(const c of camPos)limit(kind,Math.hypot(Math.max(0,Math.abs(r-c.z)-.115),Math.max(v.y-c.y,0,c.y-v.y-.55)));} for(const b of f.places)camGap(b,"markerToEye");
for(let j=0;j<=f.period*60;j++){
 const t=j/60;
 f.update(t,camera);
 assert(Number.isFinite(ship.position.length()));
 if(j){limit('maxStep',ship.position.distanceTo(last),Math.max);limit('maxTurn',ship.quaternion.angleTo(heading),Math.max);}
 last.copy(ship.position);heading.copy(ship.quaternion);
 if(j%3)continue;
 limit('centerToReef',ship.position.distanceTo(reef));
 limit('centerToDock',ship.position.distanceTo(pier));
 ship.updateMatrix();const invS=ship.matrix.clone().invert(); for(const tri of nearScenery){if(tri.a.distanceToSquared(ship.position)>2.5)continue;tmpTri.copy(tri);for(let v of [tmpTri.a,tmpTri.b,tmpTri.c])v.applyMatrix4(invS);assert(!bound.intersectsTriangle(tmpTri),"Shoreline obstacle @ "+t);}
 for(const q of f.places)limit('centerToMarker',ship.position.distanceTo(q));
 for(const q of rocks)limit('centerToTownVertex',ship.position.distanceTo(q));
 for(let i=0;i<=10;i++)for(const z of [-.18,0,.18]){
   const sample=new T.Vector3(-.44+.094*i,0,z).applyQuaternion(ship.quaternion).add(ship.position);
   limit('maxLandUnderHull',base.land(...coords(sample)),Math.max);
   limit('maxRadiusUnderHull',base.sampleRadius(...coords(sample)),Math.max);
   limit('hullToDock',sample.distanceTo(pier));
   limit('hullToReef',sample.distanceTo(reef));
   camGap(sample,"hullToEye");
   for(const q of f.places)limit('hullToBuoy',sample.distanceTo(q));
 }
}
stats.buoyMaxLand=Math.max(...f.places.map(q=>base.land(...coords(q))));
stats.triangles=f.root.children.map(x=>x.geometry.index.count/3);
f.update(0,camera,{inside:true});assert.equal(f.root.visible,false);
f.update(0,camera);assert.equal(f.root.visible,true);
console.log(stats,performance.now()-time);f.update(26,camera);console.log('eastern turn',coords(ship.position));
f.dispose();assert(!f.root.parent);base.dispose();
assert(stats.hullToBuoy>.08 && stats.hullToDock>.12 && stats.hullToReef>1.3 && stats.hullToEye>.15 && stats.markerToEye>.15);
assert(stats.maxLandUnderHull< -2&&stats.buoyMaxLand< -2);
assert(stats.maxStep<.015&&stats.maxTurn<.025);
