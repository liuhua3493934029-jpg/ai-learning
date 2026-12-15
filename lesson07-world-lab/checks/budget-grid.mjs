// Pure Node simulation, no WebGL/FPS. Run from lesson07-world-lab: node checks/budget-grid.mjs > grid.json
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const from=f=>import(pathToFileURL(path.resolve(process.env.DIST||'dist',f)));
const T=await from('phase1/vendor/three.module.js'),{createControls}=await from('phase1/controls.js'),{createWorld,REGIONS}=await from('world-lab.js'),{createWorld:baseline}=await from('phase1/world.js'),{sphereNormal}=await from('zones.js');
const width=390,height=844,step=1/60;
const round=n=>Math.round(n*100)/100;
const stats=v=>{const s=v.slice().sort((a,b)=>a-b);return {mean:round(v.reduce((sum,n)=>sum+n,0)/v.length),min:s[0],max:s.at(-1),p95:s[Math.ceil(s.length*.95)-1]}};
function measure(mode,scenario,load){
 const handlers={};
 const dom={style:{},addEventListener:(key,cb)=>handlers[key]=cb,removeEventListener() {},getAttribute:()=>null,setAttribute(){},removeAttribute(){},getBoundingClientRect:()=>({width,height,left:0,top:0})};
 const root=new T.Group(),v1=mode==='base',w=v1?baseline(root):createWorld(root,{load,scenario,mode});
 const camera=new T.PerspectiveCamera(Math.max(39,2*Math.atan(Math.tan(.35)*height/width)*180/Math.PI),width/height,.12,160);
 const c=createControls(camera,dom,{radius:w.radius,maxRadius:w.maxRadius});
 const special=REGIONS.find(e=>e.id===({sky:'sky',sea:'reef',close:'future'})[scenario]);
 if(special)c.focus(sphereNormal(special.lon,special.lat),2);
 const frustum=new T.Frustum(),pv=new T.Matrix4(),all=new Set(),visible=new Set(),tris=[],near=[],draws=[],submitted=[],landmarks={};
 function footprint(obj,set){
  for(const a of [...Object.values(obj.geometry.attributes),obj.geometry.index,obj.instanceMatrix,obj.instanceColor])if(a?.array)set.add(a.array.buffer)
 }
 const counts=o=>Math.min(o.geometry.drawRange.count,o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 root.traverse(o=>{if(!o.isMesh)return;footprint(o,all);if(/: (silhouette|ornament)$/.test(o.name))landmarks[o.name]=counts(o)});
 function send(j){
  const key=key=>handlers.keydown({key,preventDefault(){}}),wheel=deltaY=>handlers.wheel({deltaY,clientX:width/2,clientY:height/2,preventDefault(){}});
  if(j>=20&&j<62)key('ArrowRight');
  else if([62,65,68,71].includes(j))wheel(-200);
  else if(j>=80&&j<117)key('ArrowLeft');
  else if([117,120,123,126].includes(j))wheel(200);
  else if(j>=132&&j<158)key('ArrowLeft');
  else if(j===158)key('Home');
 }
 for(let i=-120;i<960;i++){
  if(i>=0&&i%6===0)send(i/6);
  c.update(step);w.update(step,(i+120)/60,camera,height);if(i<0)continue;
  root.updateMatrixWorld(true);frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let dc=0,tri=0;
  root.traverseVisible(o=>{
    if(!o.isMesh||!o.material.visible||o.frustumCulled&&!frustum.intersectsObject(o))return;
    assert(!Array.isArray(o.material),'multi-material requires separate accounting');
    const amount=counts(o);if(!amount)return;
    const passes=o.material.transparent&&o.material.side===T.DoubleSide&&!o.material.forceSinglePass?2:1;
    dc+=passes;tri+=amount*passes;footprint(o,visible);
  });
  assert(Number.isFinite(tri)&&tri>0);
  tris.push(tri);draws.push(dc);if(i>=480&&i<702)near.push(tri);submitted.push(w.data?.().dynamic??48);
 }
 const total=set=>[...set].reduce((sum,x)=>sum+x.byteLength,0);
 const r={scenario,load,mode,tri:stats(tris),nearTri:stats(near),calls:stats(draws),dyn:stats(submitted),totalDynamic:w.data?.().totalDynamic??48,allBytes:total(all),everSubmittedBytes:total(visible),landmarks:scenario==='mixed'&&mode==='zoned'?landmarks:undefined};
 c.dispose();w.dispose();assert.equal(root.children.length,0);
 return r
}
const rows=[measure('base','baseline',0)];
for(const scenario of (process.env.SCENARIOS||'mixed,static,traffic,sky,sea,close').split(',')){
 for(const load of [1,2,3]){
  for(const mode of scenario==='mixed'?['merged','full','zoned']:['full','zoned'])rows.push(measure(mode,scenario,load));
 }
}
assert.equal(rows[0].tri.mean,129193);
console.log(JSON.stringify({scope:'Node estimated WebGL submissions, not actual GPU or frame performance. 390x844, 2s warm-up plus 960 fixed logical steps at dt=1/60. Near interval 8–11.7s. Byte counts: unique resident geometry and instance-array backing buffers (incl hidden mesh source), not total memory or VRAM.',rows},null,2));

