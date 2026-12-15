import * as T from '../dist/phase1/vendor/three.module.js';
import {createControls} from '../dist/phase1/controls.js';
import {createJourney,STOPS,diveLocal,isReefInterior} from '../dist/journey.js';
import {basis} from '../dist/vertical/model.js';
import {createWorld} from '../dist/world-lab.js';
import assert from 'node:assert/strict';
const F=basis([2,-38,9.96]);
const v=new T.Vector3();
let min=Infinity,crossings=0;
for(const yaw of [-2,-.36,0,.36,2])for(const pitch of [-.18,0,.35]){
 let was=false,entered=0;
 for(let i=0;i<=1000;i++){
  diveLocal(i/1000,yaw,pitch,v);assert(v.y>-.45,'eye above fish paths and floor');
  v.applyMatrix4(F);min=Math.min(min,v.length());
  const inside=isReefInterior(v);if(!was&&inside){entered++;crossings++;}was=inside;
 }
 assert.equal(entered,1);assert(was);
}
const all=[];
for(const [width,height] of [[390,844],[844,390],[1360,768]]){
 for(const load of [1,3]){
  const dom={style:{},addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({width,height,left:0,top:0}),getAttribute:()=>null,setAttribute(){},removeAttribute(){}};
  const scene=new T.Scene(),group=new T.Group();scene.add(group);
  const w=createWorld(group,{load});
  const camera=new T.PerspectiveCamera(Math.max(39,2*Math.atan(Math.tan(.35)*height/width)*180/Math.PI),width/height,.12,160);
  const renderer={setClearColor(){}};
  const input=createControls(camera,dom,{maxRadius:w.maxRadius});input.update(1/60);
  const j=createJourney({camera,canvas:dom,input,renderer,scene});
  let prev=camera.position.clone(),jump=0,angleMax=0,dives=0,time=0,jumpWhere=null;
  const prevQ=camera.quaternion.clone();
  const take=frames=>{
   let last=null;
   for(let i=0;i<frames;i++){
    time+=1/60;
    const d=j.step(1/60);w.update(1/60,time,camera,height,d);
    const dv=prev.distanceTo(camera.position);
    if(dv>jump){jump=dv;jumpWhere={time,...j.data(),from:prev.toArray(),to:camera.position.toArray()};}
    prev.copy(camera.position);angleMax=Math.max(angleMax,prevQ.angleTo(camera.quaternion));prevQ.copy(camera.quaternion);
    assert([...camera.position.toArray(),...camera.quaternion.toArray()].every(Number.isFinite));
    if(d?.inside)dives++;
    last=d;
   }
   return last;
  };
  for(const [k,stop] of STOPS.entries()){
   j.goTo(k);take(135);
   assert.equal(j.data().selected,k);assert(j.data().reached,stop.id);
   assert(camera.position.length()>12,'surface orbit must stay outside max skyline and ground');
  }
 j.goTo(2);take(135);
  const entryPos=camera.position.clone(),entryQ=camera.quaternion.clone();
  j.enter();take(45);j.setDepth(1);take(95);assert(j.data().inside);assert(dives>=10);assert(camera.position.length()>=9.55);
  assert(w.data().active===0,'no space or land chunks submitted inside');
  j.leave();take(100);assert(!j.data().diving&&!j.data().inside);
  assert(camera.position.distanceTo(entryPos)<.01,'float returns to exact orbit pose');
  assert(entryQ.angleTo(camera.quaternion)<.007);
  assert(jump<4&&angleMax<.29,'no instantaneous camera teleport at 60Hz: '+JSON.stringify({jump,angleMax,width,height,load,jumpWhere}));
  const stats=w.data();j.dispose();input.dispose();w.dispose();assert.equal(group.children.length,0);
  all.push({width,height,load,maxFrameDelta:+jump.toFixed(3),dives,maxFrameTurnDeg:+(angleMax*180/Math.PI).toFixed(1),tiles:stats.activeZones,restored:true});
 }
}
console.log(JSON.stringify({analyticCrossings:crossings,minEyeRadius:min,tests:all,scope:'Node deterministic camera/lifecycle, no FPS'}));
