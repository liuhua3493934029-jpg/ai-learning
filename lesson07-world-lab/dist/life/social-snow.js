// Snowline's two new social pockets are entirely off the railway: one place
// to warm hands, one short game behind a low snow wall. The mail express and
// the original snowman's hat still use their own baseline clocks and space.
import * as T from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {sin,cos,PI,abs,atan2}=Math,R=10.18,deg=PI/180;
const cream=0xffdfad,orange=0xe5894c,brick=0xb84a46,navy=0x254f68,cocoa=0x6b493b;
const snow=0xe8f3ff,ice=0xaac5de,sole=0x4b3a43;
const mix=(a,b,t)=>a+(b-a)*t;
function ease(t,a,b){const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const pulse=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d);
function plot(surface,x,z,raise,rotation){
 const b=basis([169,68,R]),n=new T.Vector3(x,0,z).applyMatrix4(b).normalize();
 const east=new T.Vector3().setFromMatrixColumn(b,0),south=new T.Vector3().crossVectors(east,n).normalize();
 const alt=Math.max(R+.025,surface?.sampleRadius(atan2(n.x,n.z)/deg,Math.asin(n.y)/deg)??R);
 return new T.Matrix4().makeBasis(east.crossVectors(n,south),n,south)
  .multiply(new T.Matrix4().makeRotationY(rotation)).setPosition(n.multiplyScalar(alt+raise));
}
export function warmthBeat(t) {
 const s=(t+2.4)%28,near=pulse(s,2.04,5.08,20.92,24.92);
 const warm=pulse(s,5.9,7.07,16.63,18.46);
 const sit=pulse(s,.81,1.88,19.49,20.27);
 const call=pulse(s,1.42,2.05,4.4,5.06);
 const nod=pulse(s,16.13,16.81,19.2,20.12);
 return {s,near,warm,sit,call,nod};
}
function warmth(r,t,L,N){
 const {s,near,warm,sit,call,nod}=warmthBeat(t), more=N===6;
 r.frame();
 // Charcoal basket and wood seat. The flicker is a few opaque pieces
 // animated inside the warm aperture; no lights, shadows or particles.
 r.box(ice,0,-.019,.03,.66,.038,.44);
 r.box(0xac7251,0,.058,.171,.361,.032,.105);
 for(const x of [-.145,.145])r.box(cocoa,x,.023,.175,.026,.049,.07);
 r.box(0x534143,0,.041,-.055,.13,.075,.12);
 r.box(brick,0,.087,-.055,.136,.021,.123);
 r.box(cocoa,0,.097,-.055,.105,.012,.091);
 r.box(0xffae46,-.015,.114,-.052,.065,.057,.063,0,.48,.18*sin(6*t));
 if(L) {
  r.box(cream,.01,.129+.006*sin(5*t),-.05,.031,.06,.033,0,-.37,.16*cos(9*t));
  r.box(0xbf7c46,-.121,.024,-.071,.083,.043,.055);
  r.box(0xdfab68,-.128,.047,-.074,.069,.008,.041,0,0,.12);
  r.box(0x81685a,.191,.023,.185,.090,.025,.083,0,-.17);
 }
 // The seated resident calls to the walker, who turns to the brazier.
 // After the shared pause they stand up and look toward the same street.
 const arms=.119+.020*warm;
 r.socialPerson(-.082,0,.166,PI/2-.47*call-.51*nod,navy,0xd46c3d,{
  size:.83,seat:.087,sit,lean:.26*warm,scarf:cream,turn:.49*call+.29*nod,
  left:[.081+.045*warm,.135+.043*warm,-.062],
  right:call>.08?undefined:[.077+.023*warm,arms,.061],wave:call*(.65+.18*sin(6*t)),
  pants:sole,
 });
 const x=.092+.239*(1-near),z=.052+.083*sin(near*PI);
 const yaw=PI-.69*ease(s,4.18,5.46)+PI*ease(s,20.55,21.6)-PI*ease(s,26.2,27.56);
 const walk=4*near*(1-near);
 r.socialPerson(x,0,z,yaw,brick,0xecd17d,{
  size:.87,walk:sin(8.1*t)*walk,scarf:ice,hair:cocoa,turn:.30*nod,
  lean:.26*warm,left:[.034+.062*warm,.104+.051*warm,-.071],
  right:[.03+.071*warm,.109+.052*warm,.056],pants:0x383751,
 });
 if(more){
  const point=pulse(s,16.12,17.23,19.27,20.19);
  r.socialPerson(-.253+.024*call,0,.081,-1.16+.62*point,0x548665,0xb44177,{
   size:.67,lean:.33*warm,scarf:cream,turn:.61*point,reach:.61*warm*(1-point),
   wave:.75*point,walk:sin(10*t)*4*call*(1-call)*.61,hair:cocoa});
 }
 return {visibleResidents:more?3:2,highDetailResidents:L===2?(more?3:2):0,
  phase:warm>.65?'warm-hands':nod>.5?'look-up-together':call>.25?'call-over':'residents-rest'};
}
const rounds=[3.5,8.1,13.6,19.3];
export function snowGame(t){
 const s=(t+4.7)%24;
 const motion=rounds.findIndex(start=>s>=start-1&&s<start+1.8);
 if(motion<0)return {s,actor:-1,wind:0,flight:0,duck:0,puff:0,gather:0};
 const u=s-rounds[motion],wind=pulse(u,-.83,-.18,.026,.52);
 return {s,u,actor:motion%2,wind,flight:ease(u,0,.71),duck:pulse(u,.17,.42,.90,1.4),
  puff:pulse(u,.68,.76,.87,1.07),gather:pulse(u,-.99,-.82,-.52,-.31)};
}
function snowPlay(r,t,L,N){
 const {s,u,actor,wind,flight,duck,puff,gather}=snowGame(t), more=N===6;
 const C=.231;
 r.frame();
 // Wall is low enough to show the children from above, but high enough
 // to peek over. Stepped blocks shade themselves without another material.
 for(const sign of [-1,1]){
  r.box(ice,sign*.134,.027,0,.078,.059,.215,0,sign*.18);
  r.box(snow,sign*.134,.067,-.019,.070,.037,.179,0,sign*.18);
  if(L)r.box(snow,sign*.154,.020,.113,.115,.036,.063,0,sign*.16);
 }
 for(let i=0;i<2;i++){
  const d=i?1:-1,throwing=actor===i,receiving=actor===1-i;
  const tr=throwing?wind:0,dip=receiving?duck:throwing?.26*gather:0;
  const p=throwing?.024*tr:receiving?-.049*dip:0;
  const sidestep=pulse(s,5.34+9*i,6.23+9*i,11.71+7*i,13.02+6*i);
  const x=d*(C-p),z=.012+.071*sidestep;
  r.socialPerson(x,0,z,i?PI:0,i?0x215c8f:0xce4e62,i?0xe09056:0x5e4189,{
   size:i?.68:.72,sit:.86*dip,seat:.028,lean:.47*dip,
   walk:sin(10*t+2*i)*.68*4*sidestep*(1-sidestep),turn:.2*sin(1.48*t+i)+.29*dip,
   scarf:i?cream:0xffc367,right:[.04+.071*tr,.08+.126*tr-.034*dip,.067-.021*tr],
   wave:0,hair:i?cocoa:0x3a304d
  });
 }
 if(actor>=0&&u>-.51&&flight<.999){
  const sign=actor?1:-1;
  const q=flight,release=u>=0?1:wind;
  const x=sign*mix(C-.091,-.191,q),y=mix(.061,.148,release)+.134*sin(PI*q)-.104*q;
  const z=(actor?-.041:.047)+.055*sin(PI*q);
  r.frame();r.box(snow,x,y,z,.037,.038,.037,2*t,3*t,t);
 }
 if(L&&puff>.001){
  const sign=actor?1:-1;
  r.frame();for(let i=-1;i<2;i++){
   r.box(i?snow:ice,-sign*.197+i*.023,.026+.052*puff,.044+i*.035,.025*puff,.025*puff,.025*puff,.4+i*.6,.32,0);
  }
 }
 if(more){
  const celebrate=pulse(s,9.48,10.13,11.12,11.8)+pulse(s,20.34,21.08,22.16,22.8);
  r.socialPerson(.028,0,.240,PI/2,0x784f77,0xe96e49,{
   size:.79,sit:.79,seat:.06,lean:.19,scarf:cream,hair:cocoa,
   turn:.41*cos(s*.37),wave:celebrate*.82,left:[.033,.12+.058*celebrate,-.063]});
  r.frame();r.box(0x804d42,.024,.025,.238,.114,.053,.09);
 }
 return {visibleResidents:more?3:2,highDetailResidents:L===2?(more?3:2):0,
  phase:flight>0&&flight<1?'snowball-airborne':duck>.5?'duck-behind-wall':wind>.5?'aiming':'peek'};
}
export function makeSnowSocialScenes({socialCount=6,surface}={}){
 if(![2,4,6].includes(socialCount))return [];
 const n=socialCount;
 const cells=[{id:'polar-warming-stoop',anchor:plot(surface,-1.126,2.24,.004,-.223),
   radius:.47,capacity:n===6?82:60,step:(r,t,L)=>warmth(r,t,L,n)}];
 if(n>=4)cells.push({id:'polar-snow-game',anchor:plot(surface,.275,2.532,.004,-.08),
   radius:.5,capacity:n===6?76:55,step:(r,t,L)=>snowPlay(r,t,L,n)});
 return cells;
}

