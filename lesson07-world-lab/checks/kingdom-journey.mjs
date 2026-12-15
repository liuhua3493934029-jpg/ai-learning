import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import assert from 'node:assert/strict';
const src=f=>import(pathToFileURL(resolve(process.argv[2]||"dist",f)));
const T=await src('phase1/vendor/three.module.js'),{createControls}=await src('phase1/controls.js'),{createWorld}=await src('world-lab.js'),{createJourney,STOPS}=await src('journey.js'),{sphereNormal}=await src('zones.js');
const rows=[];
for(const [width,height]of [[390,844],[320,568],[844,390],[1100,740]]){
 let handlers={},t=0,count=0,minR=Infinity,maxAngle=0,roadCount=0,roadMaxAngle=0,peakCenter=0,minVisible=Infinity,peakRoll=0;
 const dom={style:{},focus(){},getAttribute(){},setAttribute(){},removeAttribute(){},hasPointerCapture(){return false},setPointerCapture(){},getBoundingClientRect(){return{width,height,top:0,left:0}},addEventListener(k,v,opt){(handlers[k]??=[])[opt===true||opt?.capture?'unshift':'push'](v)},removeEventListener(k,v){handlers[k]=handlers[k].filter(f=>f!==v)}};
 const dispatch=(type,x=width/2)=>{let stop=false;for(const fn of handlers[type]??[]){fn({button:0,pointerId:1,clientX:x,clientY:height/2,timeStamp:t*1000,type,preventDefault(){},stopImmediatePropagation(){stop=true}});if(stop)break}};
 const scene=new T.Scene(),g=new T.Group();scene.add(g);const world=createWorld(g);
 const camera=new T.PerspectiveCamera(Math.max(39,Math.atan(Math.tan(.35)*height/width)*360/Math.PI),width/height,.12,160);
 const input=createControls(camera,dom,{radius:world.radius,maxRadius:world.maxRadius});
 const j=createJourney({camera,input,canvas:dom,scene,renderer:{setClearColor(){}}});
 const home=camera.position.clone(),q=camera.quaternion.clone(),proj=new T.Matrix4(),fr=new T.Frustum();
 const step=(n,measure=false,dt=1/60)=>{
  for(let i=0;i<n;i++){
   q.copy(camera.quaternion);t+=dt;const transit=j.step(dt);
   if(!measure)continue;
   const data=j.data();
   world.update(dt,t,camera,height,transit);scene.updateMatrixWorld();
   minR=Math.min(minR,camera.position.length());
   const angle=q.angleTo(camera.quaternion)*180/Math.PI;maxAngle=Math.max(angle,maxAngle);count++;
   if(data.road&&data.roadProgress>.025){roadCount++;roadMaxAngle=Math.max(roadMaxAngle,angle)}
   fr.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   let nObj=0;g.traverseVisible(o=>{if(o.isMesh&&(!o.frustumCulled||fr.intersectsObject(o))&&(o.count??1)>0)nObj++});minVisible=Math.min(minVisible,nObj)
  }
 };
 const end=i=>{const s=j.data(),a=STOPS[i];assert(s.selected===i&&s.reached&&!s.road&&!s.flying&&!s.inside,JSON.stringify(s));const v=sphereNormal(a.lon,a.lat).multiplyScalar(world.radius).project(camera);peakCenter=Math.max(peakCenter,Math.abs(v.x),Math.abs(v.y));assert(v.z>-1&&v.z<1)};
 j.next();step(540,true);end(4);const arrived=camera.quaternion.clone();
 j.next();step(540,true);end(0);
 assert(minR>world.maxRadius&&minVisible>0&&Number.isFinite(maxAngle));
 for(const d of [6,39,123,244,401]){
  j.home();step(190);j.next();step(d);j.home();step(200);assert(camera.position.distanceTo(home)<.002&&!j.data().road&&j.data().selected===-1);
  j.next();step(d);j.goTo(3);step(250);end(3);j.next();step(180);assert(j.data().flying);
  j.goTo(2);step(300);end(2);j.next();step(170);assert(j.data().inside);j.goTo(4);step(305);end(4);
  j.home();step(180);j.next();step(d);const radius=camera.position.length();dispatch('pointerdown');dispatch('pointermove',width*.67);dispatch('pointercancel');step(240);assert(!j.data().road&&!input.dragging);
  assert(Math.abs(camera.position.length()-radius)<.0001,'Takeover must preserve the camera radius');
 }
 for(let deg=-180;deg<180;deg+=15){
  j.home();step(180);const dst=camera.position.distanceTo(input.normal.clone().multiplyScalar(world.radius));
  const dx=deg*Math.PI/180*world.radius*height/(2*Math.tan(camera.fov*Math.PI/360)*dst);
  dispatch('pointerdown');dispatch('pointermove',width/2+dx);dispatch('pointercancel');step(22);j.next();step(575);end(4);
  peakRoll=Math.max(peakRoll,camera.quaternion.angleTo(arrived)*180/Math.PI);
 }
 j.home();step(180);j.next();step(300,false,1/30);end(4);j.next();step(230,false,.05);end(0);
 assert(peakRoll<.01,"guided view must face the gate independent of departure heading");
 rows.push({width,height,envelope:world.maxRadius,minR,count,maxAngle,roadCount,roadMaxAngle,minVisible,peakCenter,peakRoll});
 j.dispose();input.dispose();world.dispose();assert(g.children.length===0&&Object.values(handlers).flat().length===0);
}
console.log(JSON.stringify(rows,null,2));
