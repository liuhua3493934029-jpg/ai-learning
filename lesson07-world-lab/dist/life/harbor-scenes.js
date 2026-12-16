// The regatta and the gulls are silhouettes you can follow from orbit.
// Only the close camera pays for rigging, individual pennants and people.
import {MathUtils} from '../phase1/vendor/three.module.js';
const {sin,cos,atan2,PI,sqrt}=Math,TAU=2*PI;
const {smoothstep:s,lerp}=MathUtils;
const ink=0x183a54,milk=0xfff5d5,teal=0x068887,papaya=0xffb31b,verm=0xe94729,
      wood=0xad5336,white=0xf9fffc,foam=0xb0f5e5,sea=9.96;
const surface=(x,z,r=sea)=>sqrt(r*r-x*x-z*z)-r;
const colours=[verm,papaya,0x166288];
const sizes=[1,.81,.9];
const delays=[0,1.83,4.15];
const wake=(r,x,z,h,length,dir,width)=>r.box(foam,x,h,z,length,.012,width,0,dir);
function rod(r,c,x,y,z,u,v,w,d){
 const dx=u-x,dy=v-y,dz=w-z;
 // Local long axis +X. Rotate in Y then Z so both endpoints stay pinned.
 r.box(c,(x+u)/2,(y+v)/2,(z+w)/2,Math.hypot(dx,dy,dz),d,d,0,-atan2(dz,dx),atan2(dy,Math.hypot(dx,dz)));
}
// Keep the central ferry fairway entirely clear. Three different spinnakers
// round the same pair of headlands at staggered intervals, never overtaking.
export function regattaPose(t,i,out){
 const a=(t*TAU/25.4)-delays[i]+.36;
 const x=.634*sin(a),z=-1.573*cos(a);
 out.x=x;out.y=surface(x,z)+.011+.008*sin(2.85*t+i*1.2);out.z=z;
 out.yaw=-atan2(1.573*sin(a),.634*cos(a));out.size=sizes[i];return out;
}
const pose={};
function regatta(r,t,lod){
 const {box,wedge}=r;
 for(let i=0;i<3;i++){
   const {x,y,z,yaw,size}=regattaPose(t,i,pose);
   // Solve pitch/roll in boat space from the radial normal. The hull sits
   // on the water through turns; only a small heel remains in the breeze.
   const ex=cos(yaw)*x-sin(yaw)*z,ez=sin(yaw)*x+cos(yaw)*z;
   r.frame(x,y,z,yaw,Math.asin(ez/sea)+.046*sin(t*1.61+i),-Math.asin(ex/sea),size);
   const c=colours[i],wind=.55+.19*sin(yaw+t*.53);
   box(ink,-.055,.036,0,.754,.119,.313);
   box(c,-.044,.097,0,.814,.084,.342);
   box(milk,-.04,.148,0,.825,.032,.349);
   box(wood,-.063,.172,0,.643,.024,.277);
   for(const f of [-1,1]){
     box(c,.365,.087,.077*f,.257,.117,.091,0,f*.61);
     if(lod)box(milk,.368,.148,.081*f,.255,.024,.084,0,f*.61);
     wake(r,-.676,.232*f,-.003,.554,f*.24,.042);
     if(lod){
       wake(r,-.923,.3*f,-.03,.261,f*.26,.019);
       wake(r,-.445,.161*f,.005,.237,f*.16,.036);
     }
   }
   box(ink,.052,.657,0,.036,.992,.036);
   // Main sail runs from the mast aft; the cream triangular jib faces it.
   const sail=(col,len,h,base,turn,offset,thick)=>
     wedge(col,.052+len*.5*cos(turn)+offset*sin(turn),base+h/2,-len*.5*sin(turn)+offset*cos(turn),len,h,thick,0,turn);
   const a=PI+wind;
   sail(c,.59,.833,.245,a,0,.032);
   sail(milk,.37,.598,.259,-.42,0,.029);
   for(const f of [-1,1]){
     sail(milk,.521,.192,.322,a,.019*f,.009);
   }
   box(c,-.073,1.101,0,.244,.113,.023,0,.16*sin(t*4+i));
   if(lod){
     box(milk,.054,1.16,0,.054,.056,.056);
     box(ink,-.21,.215,.054,.2,.076,.134);
     box(papaya,-.21,.27,.054,.17,.056,.119);
     box(milk,-.21,.304,.054,.04,.021,.128);
     for(const f of [-1,1]){
       box(ink,-.349,.186,.168*f,.045,.062,.024);
       box(wood,-.19,.26,.163*f,.359,.02,.02);
       box(wood,-.053,.208,.163*f,.023,.107,.023);
     }
     if(lod===2){
       rod(r,ink,-.406,.19,0,.052,1.064,0,.012);
       rod(r,ink,.433,.174,0,.052,.945,0,.012);
       rod(r,wood,.052,.24,0,.052+.6*cos(a),.24,-.6*sin(a),.022);
       box(teal,-.363,.24,-.071,.09,.123,.082);
       box(milk,-.363,.334,-.071,.081,.079,.08);
       box(ink,-.347,.382,-.071,.125,.032,.097);
     }
   }
 }
 return 'regatta';
}


// The leading tern breaks formation to skim a shoal in the lee of the
// western shore. The trailing pair continue overhead instead of copying it.
const period=23.4,crew=[0,-1,1,-2,2];
function birds(r,t,lod){
 const q=(t+period-5.5)%period;
 const dt=q>period/2?q-period:q;
 const dive=1-s(Math.abs(dt),.09,2.56);
 const {box,wedge}=r;
 for(let i=0;i<5;i++){
   const lane=crew[i],a=TAU*(t-5.5-Math.abs(lane)*.93)/period-.39;
   const x=3.033*sin(a),z=(1.073+.302*lane)*cos(a);
   const snatch=i?0:dive;
   const yaw=-atan2(-(1.073+.302*lane)*sin(a),3.033*cos(a));
   const y=surface(x,z)+lerp(1.784+.13*sin(a*2+i)+.113*i,.123,snatch);
   const flap=.08+.28*sin(t*5.62+lane*3.2)*(i?1:.87);
   r.frame(x,y,z,yaw,-.13*sin(a),snatch*lerp(-.237,.221,s(dt,-.21,.23)),i?.76:.92);
   box(white,-.009,0,0,.261,.09,.096);
   for(const f of [-1,1]){
     const v=flap*f;
     box(white,.009,sin(flap)*.085,.105*cos(flap)*f,.111,.038,.21,-v,.18*f);
     // Leading edge bends back at each wrist. Black tips break up the
     // white flock at close range without outline passes or alpha sprites.
     const bend=flap*.9-.24;
     box(milk,-.033,.208*sin(flap)+.078*sin(bend),(.192*cos(flap)+.068*cos(bend))*f,.093,.031,.17,-bend*f,-.64*f);
     if(lod)box(ink,-.093,.208*sin(flap)+.147*sin(bend),(.192*cos(flap)+.14*cos(bend))*f,.066,.021,.082,-bend*f,-.64*f);
   }
   if(lod){
     box(white,.118,.021,0,.088,.08,.085);
     box(papaya,.181,.012,0,.071,.023,.033);
     wedge(white,-.14,0,0,.082,.113,.018,PI/2);
     if(lod===2)box(ink,.131,.033,0,.015,.015,.091);
   }
 }
 const active=dt> -2.7&&dt<1.32;
 if(active){
   r.frame();
   for(let i=0;i<4;i++){
     const k=(dt+2.7-i*.49)/1.55;
     if(k<0||k>1)continue;
     const x=-1.77+k*.535+.089*i,z=.82+.068*i;
     const y=surface(x,z)+.139*sin(k*PI);
     box(i%2?papaya:0x3fb9ce,x,y,z,.132,.057,.06,0,-.16,.64*cos(k*PI));
   }
   for(let i=0;i<6;i++){
     const a=i*PI/3,rad=.11+.293*s(dt,-.2,1.32);
     const x=-1.155+rad*cos(a),z=.995+rad*sin(a);
     const scale=s(dt,-1.23,-.039)-s(dt,.44,1.32);
     box(foam,x,surface(x,z)+.016,z,.128*scale,.024,.051*scale,0,PI/2-a);
   }
 }
 return dive>.5?'skim':active?'shoal':'glide';
}


// The fishing pier already exists. Height .072 is the top plank exactly;
// do not resample terrain here or the figures would stand in the water.
function lineFishing(r,t,lod){
 const q=(t+2)%27;
 const cast=s(q,1,2.36)-s(q,13.9,16.16);
 const bite=s(q,12.6,13.21)-s(q,13.5,14);
 const hold=s(q,.55,1.8)-s(q,17,18.65);
 const heel=.072;
 r.person(-.031,heel,1.168,-PI/2,verm,papaya,{reach:.82+.15*hold,lean:.2*cast+.21*bite});
 if(lod===2){
   r.box(papaya,.013,.261,0,.186,.028,.185);
   r.box(ink,.001,.29,0,.139,.019,.142);
 }
 r.frame();
 const {box}=r;
 box(ink,.103,.122,1.018,.153,.099,.147);
 box(teal,.103,.147,1.018,.161,.092,.153);
 box(ink,.103,.196,1.018,.125,.012,.117);
 const angle=.95-1.024*cast-.165*bite+.016*sin(3*t);
 const x=-.022,y=.231+.62*sin(angle),z=1.258+.62*cos(angle);
 const approach=s(q,14.26,17.41);
 const hx=lerp(x,.103,approach),hz=lerp(z,1.018,approach);
 const near=surface(hx,hz)-.21+.012*sin(4*q);
 const drop=lerp(.175,near,cast)+.152*sin(PI*approach);
 rod(r,ink,x,.218,1.221,x,y,z,.022);
 if(lod)rod(r,milk,x,y,z,hx,drop,hz,.009);
 if(q<17.53)box(verm,hx,drop,hz,.041,.068,.038);
 if(q>=13&&q<19){
   const size=(s(q,13,13.94)-s(q,17.7,18.85));
   box(papaya,hx,Math.max(near,drop-.056*size),hz,.064,.135*size,.079,.23*sin(q*7));
 }
 // Ripple around a dipped float, not an emitter.
 if(cast>.96)for(let i=0;i<6;i++){
   const a=i*PI/3,d=.09+.062*(.5+.5*cos(q*3))+.11*bite;
   const xx=hx+d*cos(a),zz=hz+d*sin(a);
   box(foam,xx,surface(xx,zz)-.209,zz,.059,.015,.026,0,PI/2-a);
 }
 // A ginger dock cat trots up only once the fish has been landed.
 const out=s(q,13.5,17.36),back=s(q,21,25.3);
 const run=out-back,turn=s(q,20.5,21.1)-s(q,25.39,26.75);
 r.frame(.083,heel,.145+.661*run,-PI/2+PI*turn,0,0);
 box(wood,0,.081,0,.171,.082,.081);
 box(papaya,.072,.139,0,.094,.088,.092);
 box(milk,.101,.124,0,.058,.045,.072);
 box(wood,-.114,.152,0,.037,.156,.031,0,0,.32+.24*sin(q*3));
 if(lod)for(let k=-1;k<=1;k+=2){
   r.wedge(wood,.072,.198,.025*k,.032,.047,.032);
   for(let j=-1;j<=1;j+=2)box(wood,j*.061+k*j*.018*sin(28*run),.032,.024*k,.036,.065,.031);
 }
 return q<2.36?'cast':q<13?'wait':q<16.4?'lift':q<21?'catch':'rest';
}


// A family on the north promenade. A child runs, a patchwork kite catches
// the wind, a parent waves, then the line is wound back in. Different clock
// from regatta, gulls, angler and the 36-second mail crane on the west slip.
function kite(r,t,lod){
 const q=(t+4)%31.2;
 const run=s(q,1.1,6.86),returning=s(q,22.1,29.1),flight=s(q,2.08,9.51)-s(q,19.63,26.56);
 const x=-.68+1.14*(run-returning),z=.019-.076*returning*(1-s(q,29,31.15));
 const y=surface(x,z,10.18)+.003;
 const bearing=-PI/2+1.31*(1-s(q,5.96,7.35))-1.31*(s(q,21.73,22.58)-s(q,28.88,29.77))+1.31*s(q,29.8,30.97);
 const step=sin(12*PI*(run+returning));
 r.person(x,y,z,bearing,papaya,verm,{size:.79,walk:step,reach:.94});
 r.person(-1.064,-.052,-.046,-.37,teal,milk,{wave:(.84+.14*sin(7*q))*(s(q,7.92,9.45)-s(q,11.64,13.4))});
 const kx=x+.271+.467*sin(t*1.13)*flight;
 const ky=.405+flight*(1.225+.169*sin(t*1.72));
 const kz=.392+flight*.581;
 r.frame();
 if(lod)rod(r,milk,x+.08*cos(bearing),y+.112,z-.08*sin(bearing),kx,ky,kz,.008);
 const roll=.199*sin(t*2.6);
 r.frame(kx,ky,kz,-.16+.126*sin(t*1.4),-.69,roll);
 // Four cotton panels meet at the diagonal spars.
 for(let i=0;i<4;i++){
   const a=i*PI/2;
   r.wedge(i===0?milk:i===1?verm:i===2?teal:papaya,.133*(cos(a)-sin(a)),.133*(sin(a)+cos(a)),0,.266,.266,.03,0,0,a);
 }
 if(lod){
   r.box(wood,0,0,.017,.013,.559,.012);
   r.box(wood,0,0,.017,.553,.013,.012);
   for(let i=0;i<4;i++)r.box(i%2?verm:milk,-.053*sin(5*t-i*.55),-.28-.074*i,0,.037,.086,.024,0,0,-.29*cos(t*5-i*.55));
 }
 return flight>.9?'soar':q<10?'launch':'reel';
}
export const harborScenes=[
 {id:'harbor-sails',anchor:[8,-9.25,sea],radius:2.41,capacity:108,wedges:12,step:regatta},
 {id:'harbor-terns',anchor:[-3,-13,sea],radius:4.29,capacity:72,wedges:5,step:birds},
 {id:'harbor-angler',anchor:[-27,-8,10.171],radius:2.29,capacity:52,wedges:2,step:lineFishing},
 {id:'harbor-kite',anchor:[0,32.58,10.18],radius:2.79,capacity:48,wedges:4,step:kite}
];
