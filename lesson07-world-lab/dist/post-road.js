import * as T from './phase1/vendor/three.module.js';
import {sphereNormal,coords} from './zones.js';
// Shared by grading, ground markings, carriage animation and the camera.
// First point lies on the ring road, last point on the village plaza.
const path=[[-24,4.205],[-26,5.03],[-29,7.46],[-34,7.96],[-37,10.3],[-42,10.84],[-46,10.4],
  [-50,13.46],[-53.5,13.63],[-56.5,12.31],[-60.6,13.96],[-64,12.55],[-67.9,11.92],[-69,13.22],[-69,17.93]];
const curve=new T.CatmullRomCurve3(path.map(p=>sphereNormal(...p)));
const flyCurve=new T.CatmullRomCurve3([[-1.4,4.3],[-12,6.6],[-22,4.73],[-32,7.55],[-44,10.37],[-52,13.31],[-63,12.98],[-68.6,15.32],[-69,26.54]].map(p=>sphereNormal(...p)));
export const approach=(p,out)=>flyCurve.getPointAt(p,out).normalize();
const postal=(p,out)=>curve.getPointAt(p,out).normalize();
export const corridor=()=>Array.from({length:28},(_,i)=>[...coords(postal(i/27)),i<18?3.5:4]).concat(ridge.map(([l,a])=>[l,a,5.4]));
const ridge=[[-48,16.7,1.002],[-52,19.8,1.493],[-55,18.1,.906],[-57,21.2,.695],[-53.5,7.84,.732],[-56,5.6,.562]];
const sample=(p)=>{
  const n=postal(p),t=curve.getTangentAt(p),side=new T.Vector3().crossVectors(t,n).normalize();
  const viaduct=Math.sin(Math.PI*T.MathUtils.smoothstep(p,.48,.834));
  return {n,t,side,r:10.219+.163*viaduct};
};
export function buildRoad({place,ribbon,box,drum,peb}){
  let A=sample(0);
  for(let i=1;i<=96;i++){
    const B=sample(i/96), raised=B.r>10.26;
    ribbon(A,B,0,.381,-.004,0xb07749);
    ribbon(A,B,0,.326,.003,i%3===0?0xe8c589:0xeebf81);
    if(i%3===1)ribbon(A,B,0,.03,.007,0xfff8d7);
    place(B.n,B.r,B.t);
    if(raised)box(0x8a5945,0,-.046,0,.132,.075,.393);
    if(i>45&&i<81&&i%4===0){
      box(0x997463,0,-.157,0,.146,.29,.358);
      for(const s of [-1,1]){
        box(0xefd299,0,.043,s*.192,.064,.149,.065);
        box(0xd75532,0,.112,s*.192,.084,.045,.085);
      }
    }
    if([9,24,39,45].includes(i)){
      const z=(i%2?1:-1)*.271;
      box(0x663f2b,0,.144,z,.038,.32,.038);
      box(0xbb3e23,0,.243,z,.192,.094,.047);
      peb(0xffd45b,0,.327,z,.08,.08,.08);
    }
    A=B;
  }
  for(const [l,a,h] of ridge){
    const n=sphereNormal(l,a);
    place(n,10.13);
    drum(0x568f5b,0,.137,0,.576,.834,.442,8);
    drum(0x638787,0,h*.495,0,.152,.731,h,8);
    drum(0xfff6e3,0,h*1.009,0,0,.318,h*.486,8);
    for(const [x,z] of [[.373,-.594],[-.625,.29],[.616,.316]]){
      peb(0x608761,x,.181,z,.451,.415,.46);
      drum(0x23614a,x,.419,z,.141,.185,.261,6);
      drum(0x429665,x,.583,z,0,.165,.334,6);
    }
  }
}
// Return loops are two semicircular turnarounds, not instantaneous reversal.
const pivot=new T.Vector3(),tangent=new T.Vector3(),side=new T.Vector3();
export function carriagePose(t,place){
  const u=(t*.028)%1,end=u<.5, p=T.MathUtils.clamp((end?u:u-.5)/.47,0,1);
  const sampleP=end?p:1-p;
  const a=sample(sampleP),θ=(end?0:Math.PI)+Math.PI*Math.max(0,((end?u:u-.5)-.47)/.03);
  const c=Math.cos(θ),s=Math.sin(θ);
  side.copy(a.side);
  tangent.copy(a.t).multiplyScalar(c).addScaledVector(side,-s);
  pivot.copy(a.n).multiplyScalar(a.r).addScaledVector(side,.092*c).addScaledVector(a.t,.092*s).normalize();
  place(pivot,a.r+.012,tangent);
}
