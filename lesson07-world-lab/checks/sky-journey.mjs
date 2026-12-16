// Deterministic Three.js camera + visibility probe. No renderer; not a device benchmark.
// From lesson07-world-lab after sh build.sh: node checks/sky-journey.mjs
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const source = f => import(pathToFileURL(resolve(process.argv[2] || 'dist', f)));
const T = await source('phase1/vendor/three.module.js');
const {createWorld} = await source('world-lab.js');
const {createControls} = await source('phase1/controls.js');
const {createJourney,STOPS} = await source('journey.js');
const {skyCenter} = await source('sky-camera.js');
const {sphereNormal} = await source('zones.js');
assert.deepEqual(STOPS.map(s=>s.id),['port','future','reef','sky','kingdom','east','polar','desert','volcano']);
const results=[];
const fmt=x=>+x.toFixed(4);
const stepSize=1/60;
for(const [width,height] of [[390,844],[320,568],[844,390],[1360,768]]) {
 for(const load of [1,3]){
  const handlers={}, captures=new Set();
  const dom={
   style:{},getBoundingClientRect:()=>({height,width,left:0,top:0}),
   getAttribute:()=>null,removeAttribute(){},setAttribute(){},focus(){},
   setPointerCapture(id){captures.add(id)},releasePointerCapture(id){captures.delete(id)},hasPointerCapture(id){return captures.has(id)},
   addEventListener(type,fn,opt){(handlers[type]??=[])[opt===true||opt?.capture?'unshift':'push'](fn)},
   removeEventListener(type,fn){handlers[type]=handlers[type].filter(x=>x!==fn)}
  };
  const world=new T.Group(),scene=new T.Scene();scene.add(world);
  const w=createWorld(world,{load});
  const camera=new T.PerspectiveCamera(Math.max(39,2*Math.atan(Math.tan(.35)*height/width)*180/Math.PI),width/height,.12,160);
  const input=createControls(camera,dom,{radius:w.radius,maxRadius:w.maxRadius});
  const j=createJourney({camera,canvas:dom,input,scene,renderer:{setClearColor(){}}});
  let t=0,skySteps=0,peakNdc=0,peakAngle=0,minSkyR=Infinity,peakVisibleMeshes=0,peakTriangles=0;
  const send=(type,extra={})=>{
   let stop=false;
   const e={type,button:0,pointerId:1,clientX:.48*width,clientY:.45*height,timeStamp:t*1e3,
    stopImmediatePropagation(){stop=true},preventDefault(){},...extra};
   for(const fn of handlers[type]||[]){fn(e);if(stop)break}
   // Browser implicitly releases pointer capture after up or cancellation.
   if(type==='pointerup'||type==='pointercancel')captures.delete(e.pointerId);
  };
  const q=new T.Quaternion(), projected=new T.Vector3(),matrix=new T.Matrix4(),frustum=new T.Frustum();
  function advance(n,mode='scene'){
   for(let i=0;i<n;i++){
    t+=stepSize;q.copy(camera.quaternion);
    const transit=j.step(stepSize);
    if(transit?.sky){
     projected.copy(skyCenter).project(camera);
     assert(projected.z>-1&&projected.z<1,'island not in camera depth range');
     peakNdc=Math.max(peakNdc,Math.abs(projected.x),Math.abs(projected.y));
     minSkyR=Math.min(minSkyR,camera.position.length());
     if(!j.data().flying)peakAngle=Math.max(peakAngle,q.angleTo(camera.quaternion)*180/Math.PI);
     skySteps++;
    }
    if(mode==='pose')continue;
    w.update(stepSize,t,camera,height,transit);scene.updateMatrixWorld();
    assert([...camera.projectionMatrix.elements,...camera.position.toArray(),...camera.quaternion.toArray()].every(Number.isFinite));
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let triangles=0,meshes=0;
    world.traverseVisible(o=>{
     if(!o.isMesh||o.frustumCulled&&!frustum.intersectsObject(o))return;
     const g=o.geometry,m=o.isInstancedMesh?o.count:1,count=g.index?.count??g.attributes.position?.count??0;
     const n=Math.min(count-g.drawRange.start,g.drawRange.count);
     if(m&&n>0){triangles+=m*n/3;meshes++}
    });
    assert(meshes>0&&triangles>0,'no geometry in frustum');
    peakVisibleMeshes=Math.max(peakVisibleMeshes,meshes);peakTriangles=Math.max(peakTriangles,Math.round(triangles));
   }
  }
  function go(i,n=165){
   j.goTo(i);advance(n);
   const s=j.data();assert(s.selected===i&&s.reached&&!s.sky&&!s.diving,'failed stop '+i);
  }
  go(0);go(1);go(2);j.next();advance(100);assert(j.data().inside&&w.data().active===0);
  go(3,210);const origin=camera.position.clone(),originQ=camera.quaternion.clone();
  j.next();advance(115);assert(j.data().flying);
  const skyQ=camera.quaternion.clone();
  send('pointerdown');send('pointermove',{clientX:width*.6,clientY:height*.53});
  advance(5);send('pointercancel');advance(65);
  assert(skyQ.angleTo(camera.quaternion)>.03,'drag ignored');
  q.copy(camera.quaternion);const afterCancel=q.clone();
  send('pointermove',{clientX:.95*width});advance(20);
  assert(afterCancel.angleTo(camera.quaternion)<.001,'orphan pointer after cancellation');
  const distance=()=>camera.position.distanceTo(skyCenter);
  const beforeWheel=distance();send('wheel',{deltaY:-360,deltaMode:0});advance(55);
  const beforePinch=distance();assert(beforePinch<beforeWheel-.1,'wheel ignored');
  send('pointerdown',{clientX:.35*width});send('pointerdown',{pointerId:2,clientX:.65*width});
  send('pointermove',{pointerId:2,clientX:.78*width});send('pointermove',{clientX:.22*width});
  send('pointercancel',{pointerId:2});send('pointerup');advance(60);
  assert(distance()<beforePinch-.1,'pinch ignored');
  j.next();advance(145);
  assert(camera.position.distanceTo(origin)<.001&&camera.quaternion.angleTo(originQ)<.001,'incorrect orbit restoration');
  j.next();advance(32);j.goTo(0);advance(5);go(1,245);
  go(3);j.next();advance(103);
  const nonStop=sphereNormal(-70,10);
  j.focus(nonStop,3.65);advance(225);
  assert(!j.data().sky&&j.data().selected===-1&&input.normal.dot(nonStop)>.999,'non-route district ignored');
  go(3);
  // Spin to the antipode before pressing the sky action. Realign before lifting, never fly through the planet.
  const d=camera.position.distanceTo(input.normal.clone().multiplyScalar(w.radius));
  const dx=Math.PI*w.radius*height/(2*Math.tan(camera.fov*Math.PI/360)*d);
  send('pointerdown');send('pointermove',{clientX:.48*width+dx});send('pointercancel');advance(65);
  assert(input.normal.dot(sphereNormal(101,-9))<-.999);
  j.next();advance(246);assert(j.data().flying);
  go(2,240);j.next();advance(105);assert(j.data().inside);
  j.home();advance(225);assert(!j.data().inside&&!j.data().sky&&j.data().selected===-1);
  go(3);
  // Sample every degree of horizontal local-camera travel. Angular gate excludes direct drag speed.
  let yawCases=0;
  if(load===1)for(let degree=-180;degree<=180;degree++){
   j.next();advance(100,'pose');assert(j.data().flying);
   send('pointerdown');send('pointermove',{clientX:.48*width+degree*Math.PI/180/.0085});
   send('pointerup');advance(75,'pose');
   j.next();advance(115,'pose');assert(!j.data().sky);
   yawCases++;
  }
  assert.equal(captures.size,0);j.dispose();input.dispose();w.dispose();
  assert.equal(Object.values(handlers).flat().length,0);assert.equal(world.children.length,0);
  const data={width,height,load,peakNdc:fmt(peakNdc),minSkyR:fmt(minSkyR),peakDegreesPerStep:fmt(peakAngle),
   skySteps,yawCases,peakVisibleMeshes,peakTriangles};
  results.push(data);
 }
}
console.table(results);
for(const data of results){
 assert(data.minSkyR>15.2,'sky camera intersected the terrain envelope');
 assert(data.peakDegreesPerStep<8,'sky quaternion branch discontinuity');
 assert(data.peakNdc<.95,'island center left the camera frame');
}

