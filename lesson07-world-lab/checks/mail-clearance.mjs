import * as T from '../dist/phase1/vendor/three.module.js';
import {coords,sphereNormal} from '../dist/zones.js';
import {createWorld} from '../dist/world-lab.js';
import {createMailOrbit,mod} from '../dist/mail-orbit.js';
import {writeFileSync} from 'node:fs';
import {clearanceProfile} from '../dist/mail-clearance-profile.js';
import {measureVessels} from './mail-vessels.mjs';
const root=new T.Group();
const world=createWorld(root,{journey:true,interactive:true,harborUpgrade:true,lifeUpgrade:true,socialCount:6,mode:'merged'});
root.updateMatrixWorld(true);
const C=1, bins=new Map(), tri=[], a=new T.Vector3(),b=a.clone(),c=a.clone(), hit=a.clone(),zero=a.clone(),rad=a.clone();
function bin(x,y){return 360*Math.floor(y/C)+mod(Math.floor(x/C),360);}
const ray=new T.Ray(zero,rad);
function add(a,b,c,name){
 if(Math.max(a.lengthSq(),b.lengthSq(),c.lengthSq())<9.92**2)return;
 const [x,y]=coords(a),[x1,y1]=coords(b),[x2,y2]=coords(c);
 const d=x+mod(x1-x+180,360)-180,e=x+mod(x2-x+180,360)-180;
 const id=tri.length;
 tri.push([a.clone(),b.clone(),c.clone(),name]);
 for(let i=Math.floor(Math.min(x,d,e)/C);i<=Math.floor(Math.max(x,d,e)/C);i++)
 for(let j=Math.floor(Math.min(y,y1,y2)/C);j<=Math.floor(Math.max(y,y1,y2)/C);j++){
  const key=bin(i*C,j*C);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(id);
 }
}
root.traverse(o=>{
 if(!o.isMesh||o.isInstancedMesh||o.material?.transparent)return;
 const name=o.name||o.parent.name;
 for(let n=o;n;n=n.parent)if(n===world.sky?.root)return;
 const g=o.geometry,attr=g.getAttribute('position');if(!attr)return;
 const ix=(i)=>g.index?.getX(i)??i;
 for(let i=0;i<(g.index?.count??attr.count);i+=3){
  a.fromBufferAttribute(attr,ix(i)).applyMatrix4(o.matrixWorld);
  b.fromBufferAttribute(attr,ix(i+1)).applyMatrix4(o.matrixWorld);
  c.fromBufferAttribute(attr,ix(i+2)).applyMatrix4(o.matrixWorld);
  add(a,b,c,name);
 }
});
// Old train swept volume, including roofs. Actual corridors are in the
// scene, but a snapshot would only see each live train in one place.
for(const line of world.traffic.routes.filter(x=>x.mode==='rail')){
 const rim=(p,side,z)=>p.clone().addScaledVector(p.clone().normalize(),.31).addScaledVector(side,z);
 for(let i=1;i<line.samples.length;i++){
  const a=line.samples[i-1],b=line.samples[i],side=new T.Vector3().crossVectors(a,b).normalize();
  const q=[rim(a,side,-.14),rim(a,side,.14),rim(b,side,.14),rim(b,side,-.14)];
  add(q[0],q[1],q[2],'既有列车动态净空');add(q[0],q[2],q[3],'既有列车动态净空');
 }
}
function height(v,verbose=false){
 const [x,y]=coords(v);rad.copy(v).normalize();
 let r=9.97,name='';
 for(const j of bins.get(bin(x,y))??[]){
  const [A,B,C,N]=tri[j];
  if(ray.intersectTriangle(A,B,C,false,hit)){
   const h=hit.length();
   if(h>r){r=h;name=N;}
  }
 }
 return verbose?[r,name]:r;
}
const path=createMailOrbit(world.sampleRadius,{unbaked:process.argv.includes('--fit')||process.argv.includes('--baseline')});
const N=Math.round(path.length/.185),p=a.clone(),q=new T.Quaternion(),side=new T.Vector3();
const limit=0.004;
const maritime=process.argv.includes('--check-vessels')||process.argv.includes('--raise-for-boats');
const vessels=maritime?measureVessels(root,world):null;
if(vessels){
 const check=()=>{
  const hits=[],crossings=new Set();let lowest=Infinity;
  for(let d=0;d<path.length;d+=.035){
   path.frame(d,p,q);side.set(0,0,1).applyQuaternion(q);
   for(const o of [-.125,-.062,0,.062,.125]){
    const at=p.clone().addScaledVector(side,o),[top,name]=vessels.at(at);
    if(!top)continue;
    crossings.add(name);const gap=at.length()-.120-top;lowest=Math.min(lowest,gap);
    if(gap<.035||(o===0&&path.support(d)))hits.push({d:d.toFixed(2),at:coords(at).map(x=>+x.toFixed(2)),gap:+gap.toFixed(3),name});
   }
  }
  console.log(JSON.stringify({vesselSamples:vessels.count,crossings:[...crossings],minHeadroom:lowest,failedSamples:hits.length,examples:hits.slice(0,6)}));
  if(hits.length)process.exitCode=1;
 };
 if(process.argv.includes('--raise-for-boats')){
  // Preserve every horizontal coordinate of the accepted spline.
  // Blend only the added elevation, with a gentle approach on both sides.
  const rows=clearanceProfile.map(([x,y,z,floor])=>({p:new T.Vector3(x,y,z),floor}));
  const R=rows.length;
  const need=rows.map(({p,floor},i)=>{
   const n=p.clone().normalize();
   const side=new T.Vector3().crossVectors(rows[mod(i+1,R)].p.clone().sub(rows[mod(i-1,R)].p),n).normalize();
   let peak=0;
   for(const o of [-.21,-.14,-.07,0,.07,.14,.21])peak=Math.max(peak,vessels.at(p.clone().addScaledVector(side,o))[0]);
   return {lift:peak?Math.max(0,peak+.245-p.length()):0,pier:!peak?floor:0};
  });
  const graded=need.map(({lift},i)=>{
   for(let j=-180;j<=180;j++)lift=Math.max(lift,need[mod(i+j,R)].lift-.0075*Math.abs(j));
   return lift;
  });
  const out=rows.map(({p},i)=>{
   let sum=0,w=0;for(let j=-9;j<=9;j++){const k=10-Math.abs(j);w+=k;sum+=k*graded[mod(i+j,R)];}
   p.setLength(p.length()+Math.max(sum/w,need[i].lift));
   return [...p.toArray().map(c=>+c.toFixed(5)),need[i].pier];
  });
  saveProfile(JSON.stringify(out));
  console.log(JSON.stringify({lifted:graded.filter(x=>x>0).length,pierExclusions:need.filter((x,i)=>x.pier!==rows[i].floor).length,peakAddedHeight:Math.max(...graded)}));
 }else check();
}
function saveProfile(output){
 writeFileSync(new URL('../dist/mail-clearance-profile.js',import.meta.url),'// Baked from Nine Horizons meshes and vessel paths; see checks/mail-clearance.mjs.\nexport const clearanceProfile='+output+';\n');
}
function sweep(path){
 const hits=[];
 const frames=Math.ceil(path.length/.06);
 for(let i=0;i<frames;i++){
  const d=i*path.length/frames;
  path.frame(d,p,q);
  side.set(0,0,1).applyQuaternion(q);
  let worst=null;
  for(const o of [-.124,-.062,0,.062,.124]){
   const at=p.clone().addScaledVector(side,o);
   const [r,name]=height(at,true);
   const depth=r-at.length()+.124;
   if(depth>limit&&(!worst||depth>worst.depth))worst={d,point:coords(at).map(x=>+x.toFixed(2)),depth:+depth.toFixed(3),name};
  }
  if(worst)hits.push(worst);
 }
 const groups=[];for(const h of hits){
  if(!groups.length||h.d-groups.at(-1).last>.19)groups.push({first:h.d,last:h.d,strongest:h});
  else {const g=groups.at(-1);g.last=h.d;if(h.depth>g.strongest.depth)g.strongest=h;}
 }
 console.log(JSON.stringify({triangles:tri.length,frames,hits:hits.length,groups},null,1));
 return hits;
}
if(!process.argv.includes('--fit')){
 const bad=sweep(path);if(bad.length&&!process.argv.includes('--baseline'))process.exitCode=1;
}else{
 const rows=[],K=49,CENTER=(K-1)/2,step=.115;
 for(let i=0;i<N;i++){
  path.frame(i*path.length/N,p,q);side.set(0,0,1).applyQuaternion(q);
  rows.push(Array.from({length:K},(_,j)=>{
   const z=(j-CENTER)*step, center=p.clone().addScaledVector(side,z).normalize();
   const floor=Math.max(10.23,world.sampleRadius(...coords(center))+.15);
   let top=0;
   for(const o of [-.172,-.086,0,.086,.172])top=Math.max(top,height(center.clone().multiplyScalar(floor).addScaledVector(side,o)));
   const rise=Math.max(0,top+.105-floor);
   // Prefer a lateral bypass, never levitate the railway over a tower if a
   // slightly longer sweep around its block is available.
   return {center,floor,cost:1.05*z*z+rise*55+rise*rise*95};
  }));
 }
 let best=null;
 for(let first=CENTER-2;first<=CENTER+2;first++){
  let dist=Array(K).fill(Infinity);dist[first]=rows[0][first].cost;
  const parents=[];
  for(let i=1;i<N;i++){
   const parent=[],next=Array(K).fill(Infinity);
   for(let j=0;j<K;j++)for(let k=Math.max(0,j-2);k<=Math.min(K-1,j+2);k++){
    const cost=dist[k]+rows[i][j].cost+2.5*(k-j)**2;
    if(cost<next[j]){next[j]=cost;parent[j]=k;}
   }
   parents.push(parent);dist=next;
  }
  for(let last=first-1;last<=first+1;last++)if(!best||dist[last]<best.cost){
   const arr=[last];for(let i=parents.length-1;i>=0;i--)arr.push(parents[i][arr.at(-1)]);
   best={cost:dist[last],arr:arr.reverse()};
  }
 }
 const dirs=best.arr.map((j,i)=>{
  const avg=new T.Vector3();let weight=0;
  for(let k=-25;k<=25;k++){const w=Math.exp(-.5*(k/10)**2),j=mod(i+k,N);avg.addScaledVector(rows[j][best.arr[j]].center,w);weight+=w;}
  return avg.divideScalar(weight).normalize();
 });
 const R=N*3, smooth=new T.CatmullRomCurve3(dirs,true,'centripetal'), points=[];
 const needed=[];
 for(let i=0;i<R;i++){
  const v=smooth.getPoint(i/R).normalize(),forward=smooth.getPoint(mod(i/R+.001,1)).sub(smooth.getPoint(mod(i/R-.001,1)));
  const lateral=new T.Vector3().crossVectors(forward,v).normalize();
  const floor=Math.max(10.23,world.sampleRadius(...coords(v))+.12);
  let max=floor;
  for(const o of [-.20,-.15,-.10,-.05,0,.05,.10,.15,.20])max=Math.max(max,height(v.clone().multiplyScalar(floor).addScaledVector(lateral,o))+.151);
  points.push(v);needed.push(max);
 }
 let high=0;
 const envelope=needed.map((radius,i)=>{
  for(let j=-155;j<=155;j++)radius=Math.max(radius,needed[mod(i+j,R)]-.0075*Math.abs(j));
  return radius;
 });
 for(let i=0;i<R;i++){
  let sum=0,w=0;
  for(let j=-7;j<=7;j++){const k=8-Math.abs(j);w+=k;sum+=k*envelope[mod(i+j,R)];}
  const radius=sum/w+.049;high=Math.max(radius,high);points[i].multiplyScalar(radius);
 }
 const output=JSON.stringify(points.map(v=>{
  const natural=Math.max(9.97,world.sampleRadius(...coords(v)));
  const column=height(v);
  return [...v.toArray().map(c=>+c.toFixed(5)),+(column<natural+.122?natural:0).toFixed(3)];
 }));

 saveProfile(output);
 console.log(JSON.stringify({vertices:R,highest:high,geometry:tri.length}));
}
