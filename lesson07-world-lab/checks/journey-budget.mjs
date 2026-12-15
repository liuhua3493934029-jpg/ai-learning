import * as T from '../dist/phase1/vendor/three.module.js';
import {createControls} from '../dist/phase1/controls.js';
import {createJourney} from '../dist/journey.js';
import {createWorld} from '../dist/world-lab.js';
const width=390,height=844,clock=1/60;
const $=v=>Math.round(v*100)/100;
const ps=[];const modes=[['merged',60],['zoned',45],['zoned',60]];
for(const load of [1,3])for(const [mode,tileDegrees] of modes){
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const world=createWorld(group,{load,mode,tileDegrees});
 const canvas={style:{},addEventListener(){},removeEventListener(){},getAttribute(){return null},setAttribute(){},removeAttribute(){},getBoundingClientRect:()=>({width,height,left:0,top:0})};
 const camera=new T.PerspectiveCamera(Math.max(39,2*Math.atan(Math.tan(.35)*height/width)*180/Math.PI),width/height,.12,160);
 const controls=createControls(camera,canvas,{maxRadius:world.maxRadius});controls.update(clock);
 const j=createJourney({camera,canvas,input:controls,renderer:{setClearColor(){}},scene});
 const matrix=new T.Matrix4(),frustum=new T.Frustum(),resident=new Set(),phase={};
 let t=0;
 function step(){
  t+=clock;const p=j.step(clock);world.update(clock,t,camera,height,p);scene.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 }
 function measure(key,n){
  let draws=0,tris=0,peakDraws=0,peakTris=0;
  for(let k=0;k<n;k++){
   step();let a=0,b=0;
   group.traverseVisible(o=>{
    if(!o.isMesh || o.isInstancedMesh&&!o.count||o.frustumCulled&&!frustum.intersectsObject(o))return;
    const ix=o.geometry.index?.count??o.geometry.attributes.position?.count??0;
    const range=Math.min(ix-o.geometry.drawRange.start,o.geometry.drawRange.count);
    if(range>0){a++;b+=range/3*(o.isInstancedMesh?o.count:1);}
   });
   draws+=a;tris+=b;peakDraws=Math.max(peakDraws,a);peakTris=Math.max(peakTris,b);
  }
  phase[key]={calls:$(draws/n),tris:Math.round(tris/n),peakDraws,peakTris};
 }
 group.traverse(o=>{if(o.geometry)for(const x of [...Object.values(o.geometry.attributes),o.geometry.index,o.instanceMatrix,o.instanceColor]){if(x?.array)resident.add(x.array.buffer);}});
 const resources=[...resident].reduce((n,b)=>n+b.byteLength,0);
 j.goTo(0);for(let i=0;i<130;i++)step();measure('port',90);
 j.goTo(1);measure('crossing',145);measure('city',90);
 j.goTo(2);for(let i=0;i<130;i++)step();measure('reef',90);
 j.enter(.98);measure('waterline',68);measure('deep',100);
 j.leave();measure('return',90);
 world.dispose();j.dispose();controls.dispose();
 ps.push({mode,tileDegrees,load,resources,phase});
}
console.log(JSON.stringify({scope:'390×844 deterministic node geometry estimate; resident fields do not include all browser/GPU memory; no FPS',ps},null,2));
