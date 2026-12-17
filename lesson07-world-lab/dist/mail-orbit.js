// Nine Horizons mail service: one continuous spline, measured in world
// distance, crossing the reef at surface level and the sea below Sky Harbor.
import {clearanceProfile} from './mail-clearance-profile.js';
import * as T from './phase1/vendor/three.module.js';
import {sphereNormal,coords} from './zones.js';
export const mailStops=Object.freeze([
 {id:'port',lon:0,lat:-10},{id:'reef',lon:12,lat:-34},{id:'future',lon:65,lat:-23},
 {id:'sky',lon:101,lat:-9},{id:'east',lon:78,lat:31},{id:'polar',lon:163,lat:65},
 {id:'desert',lon:144,lat:-43},{id:'volcano',lon:-155,lat:-38},{id:'kingdom',lon:-76,lat:21}
]);
export const mailSpeed=.76, mailEpoch=4.8;
const nodes=[[-25,-13],[0,-10],[16,-18],[12,-34],[43,-37],[65,-23],[88,-20],[101,-9],[88,6],[70,16],[64,28],[73,39],
 [94,48],[127,55],[151,59],[168,56],[176,44],[174,21],[172,10],[158,-18],[144,-43],[165,-50],[-155,-38],
 [-139,-23],[-114,0],[-93,14],[-73,17],[-55,16],[-37,1]];
export const mod=(x,m)=>((x%m)+m)%m;
export function createMailOrbit(sampleRadius,{unbaked=false}={}){
 const curve=new T.CatmullRomCurve3(nodes.map(([lon,lat])=>sphereNormal(lon,lat)),true,'centripetal');
 curve.arcLengthDivisions=1800;
 const useBaked=!unbaked&&clearanceProfile.length>0;
 const N=useBaked?clearanceProfile.length:1024, points=[], base=[], sum=[0];
 if(useBaked){for(const xyz of clearanceProfile)points.push(new T.Vector3(xyz[0],xyz[1],xyz[2]));}else{
 for(let i=0;i<N;i++){
  const p=curve.getPointAt(i/N).normalize();points.push(p);
  base.push(Math.max(10.23,sampleRadius(...coords(p))+.15));
 }
 // Low-gradient approaches to raised terrain rather than copying every bump.
 for(let i=0;i<N;i++){
  let r=base[i];for(let j=-31;j<=31;j++)r=Math.max(r,base[mod(i+j,N)]-.012*Math.abs(j));
  points[i].multiplyScalar(r);
 }
 }
 points.push(points[0].clone());
 for(let i=1;i<=N;i++)sum.push(sum[i-1]+points[i].distanceTo(points[i-1]));
 const length=sum[N];
 function point(distance,out){
  const d=mod(distance,length);let lo=0,hi=N;
  while(hi-lo>1){const c=(lo+hi)>>1;if(sum[c]<=d)lo=c;else hi=c;}
  return out.copy(points[lo]).lerp(points[hi],(d-sum[lo])/(sum[hi]-sum[lo]));
 }
 const a=new T.Vector3(),b=a.clone(),up=a.clone(),fore=a.clone(),side=a.clone(),m=new T.Matrix4();
 function frame(d,p,q,span=.124){
  point(d,p);up.copy(p).normalize();
  fore.copy(point(d+span,a)).sub(point(d-span,b));
  side.crossVectors(fore,up).normalize();fore.crossVectors(up,side).normalize();
  q.setFromRotationMatrix(m.makeBasis(fore,up,side));
 }
 // When a high crossing spans existing infrastructure, keep that bay
 // free of pillars. Else sink the footing into the measured terrain.
 function support(d){
  if(!useBaked)return 0;
  const s=mod(d,length);let lo=0,hi=N;
  while(hi-lo>1){const c=(lo+hi)>>1;if(sum[c]<=s)lo=c;else hi=c;}
  const a=clearanceProfile[lo][3],b=clearanceProfile[hi%N][3];
  return a&&b?Math.min(a,b):0;
 }
 return {length,closed:true,point,frame,support};
}
