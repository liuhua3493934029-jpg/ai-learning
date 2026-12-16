// Life on the northern railway and the Salt Road. These are shared-runtime
// cells, not independent loops. All poses derive from world time, so skipped
// updates and changes of LOD cannot restart a crossing or move the train.
import {boatPath} from '../canal.js';
import {timetable} from '../ride-fleet.js';
const {sin,cos,PI,sqrt,abs,atan2,hypot}=Math;
const R=10.18, cream=0xffebbb, red=0xec3d25, ink=0x30314d, teal=0x078989, amber=0xffb638;
const gate=(x,a,b)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
const basis=(x,z,h=0)=>(R+h)/sqrt(R*R+x*x+z*z);

// A pedestrian steps onto the south stone bridge, stops and tips a paper
// parasol to greet the actual awning boat. The boat has two passes per orbit.
function canal(g,t,L){
 const p=boatPath(t),u=(.144*t)%(2*PI);
 const over=1-gate(abs(p.z-.92),.18,.88);
 // Walk up one half of the arch, pause at the crest, then finish the
 // crossing. Reverse only on the bank, never in response to the passing boat.
 const pass=.5*(gate(u,.13,.75)+gate(u,1.12,1.91)-gate(u,4.08,5.15)-gate(u,5.55,6.09));
 const direction=gate(u,2.67,3.30)-gate(u,6.09,6.28);
 const d=-.602+pass*1.204;
 // The bridge is raised along local up at (.345,.92), not a level plank.
 const foot=.034+.448*1.12*sqrt(Math.max(0,1-(d/.674)**2))+.058;
 const f=basis(.345,.92,foot), X=.345*f+d,Y=R*(f-1)-.003*d,Z=.92*f+d*.004;
 const yaw=-direction*PI+over*((u<PI?-PI/2:-3*PI/2)+direction*PI);
 const gait=sin(8*t)*abs(sin(pass*2*PI));
 g.person(X,Y,Z,yaw,0x087e78,ink,{size:.83,walk:gait,wave:over*(.82+.18*sin(10*t))});
 const tilt=.085+.23*over;
 g.frame(X,Y,Z,yaw,0,0,.87);
 g.box(0x743328,-.03,.241,-.06,.018,.28,.019,0,0,tilt);
 const tip=.87*(.03+.14*sin(tilt));
 g.frame(X-tip*cos(yaw)-.052*sin(yaw),Y+.87*(.241+.14*cos(tilt)),Z+tip*sin(yaw)-.052*cos(yaw),yaw,0,tilt);
 // Eight-sided lobes retain their vermilion silhouette at orbit scale.
 for(let i=0;i<4;i++)g.box(i%2?0xff7445:red,0,i*.001,0,.37,.036,.154,0,i*PI/4);
 g.box(0xffce5d,0,.031,0,.086,.041,.086);
 if(L===2)for(let i=0;i<8;i++)g.box(cream,0,.022,0,.34,.006,.007,0,i*PI/8);
 // Dyed silk dries at the open south bend, between path and pavilion.
 // South tree and the last two shop canopies remain clear of the line.
 const q=basis(-.072,2.396);g.frame(-.072*q,R*(q-1),2.396*q,0,.231,.007,.854);
 for(let s of [-1,1])g.box(0x783329,s*.294,.176,0,.027,.375,.024);
 g.box(0xe4c78f,0,.337,0,.635,.014,.016);
 for(let i=0;i<3;i++){
   const a=.19+.23*sin(t*1.94+i*.88)+.066*sin(4*t+i),long=.18+.029*i;
   g.box([0xf7483c,0xffc44a,0x16a29a][i],(i-1)*.172,.337-long*.5*cos(a),-long*.5*sin(a),.144,long,.026,a);
   if(L===2)g.box(cream,(i-1)*.172,.337-long*.81*cos(a),-long*.81*sin(a),.147,.021,.031,a);
 }
 return over>.6?'greeting':abs(d)<.60?'crossing':'bank';
}

// Same physical ends and epoch as the bidirectional north mail express in
// ride-fleet.js. It passes the clock without stopping: nobody steps on track.
function polar(g,t,L,ctx){
 const [a,b]=ctx.rails;
 const train=timetable(t+12.1,a.len+b.len-1.3);
 const distance=train.distance+.65-a.len;
 const near=1-gate(abs(distance),.78,2.39),signal=1-gate(abs(distance),1.47,3.64);
 // Platform is a tangent plank (polar.js), rotated .329 rad; use its actual
 // forward edge rather than the snow surface. Keep the 0.11 rail bed clear.
 const r=basis(-.18,-.564,.138),dx=cos(.329),dz=-sin(.329);
 function platform(d,z=.269){
  const x=d*dx-z*dz,v=d*dz+z*dx;
  return [-.18*r+x,R*(r-1)+(.18*x+.564*v)/R,-.564*r+v];
 }
 const [x,y,z]=platform(-.94+.442*signal);
 g.person(x,y,z,-PI/2+.329+.38*Math.tanh(distance),0x004e75,red,{walk:sin(t*10)*4*signal*(1-signal),wave:near,size:.83});
 // Folded semaphore becomes a striped swallowtail over the platform.
 g.frame(x,y,z,.329,0,.9*(1-signal)-.16*near*sin(5*t));
 g.box(ink,.054,.243,.018,.018,.39,.02);
 g.box(red,.182,.385,.018,.255,.118,.018);
 g.box(cream,.124,.385,.018,.043,.121,.025);
 g.box(red,.314,.422,.018,.086,.043,.017,0,0,.22);
 const [px,py,pz]=platform(.372);
 if(L)g.person(px,py,pz,-1.25+.55*Math.tanh(distance),0xe98419,ink,{size:.73,wave:near*(.86+.14*sin(t*12))});
 // Smoke belongs to the two actual chimney caps, not to an independently
 // moving cloud. Stagger the pulses; taper and drift toward the ice ridge.
 for(const [lx,lz,w,h,dep,angle,offset] of lodges){
   const c=cos(angle),s=sin(angle),v=basis(lx,lz),ox=-w*.31*c-.074*s,oz=w*.31*s-.074*c;
   const chimney=.1+h+.81*(dep*.5+.078)*.95+.19;
   for(let k=0;k<4;k++){
    const p=(t*.21+k*.25+offset)%1;
    const size=.163*(.48+.6*sin(p*PI))*(1-gate(p,.66,1))*gate(p,0,.16);
    if(size<.003)continue;
    const height=chimney+.63*p;
    g.frame(lx*v+ox+height*lx/R+p*p*.54,R*(v-1)+height-(lx*ox+lz*oz)/R,lz*v+oz+height*lz/R-.20*p,.6*k,p,.5*p);
    g.box(k%2?0xffd7b1:0xfff3d9,0,0,0,size*1.25,size*.85,size);
   }
 }
 // Follow the actual bootprints in the lee of the fence; turn to admire
 // the red scarf, then walk home. Snowman is part of the original mesh.
 if(L){
  const phase=t%18, f=gate(phase,.8,6.9)-gate(phase,9,15);
  const u=.548-.487*f,v=.88-.161*f,q=basis(u,v,.025);
  g.person(u*q,R*(q-1),v*q,PI-.3+.51*f+PI*(gate(phase,7.3,8.9)-gate(phase,15,16.8)),0xe14f32,0x084b66,{size:.72,walk:sin(7*t)*4*f*(1-f),reach:gate(f,.93,1)});
 }
 return near>.5?'salute':signal>.1?'flag':'station';
}
const lodges=[[-.953,1.448,.685,.416,.436,.387,.12],[.749,1.294,.733,.394,.426,-.471,.61]];

// Baked stations along the south salt road. Heights measured from the
// existing dune/basin meshes; no ray casts or navigation graph per frame.
const route=[[-1.108,1.538,.024],[-1.122,1.631,.024],[-1.049,1.764,.018],[-.904,1.833,.013],[-.75,1.879,.027],[-.593,1.917,.034],[-.436,1.95,.036],[-.278,1.981,.025],[-.12,2.011,.015],[.037,2.044,.020],[.195,2.078,.022],[.353,2.107,.024],[.513,2.123,.022],[.673,2.117,.023],[.831,2.087,.045],[.985,2.041,.102],[1.132,1.976,.126],[1.263,1.883,.120],[1.34,1.745,.068],[1.357,1.585,.023],[1.37,1.425,.024]];
function road(d,j){
 const n=Math.min(19,Math.max(0,Math.floor(d))),u=Math.min(1,Math.max(0,d-n));
 return route[n][j]+(route[n+1][j]-route[n][j])*u;
}
const blankets=[0xd52f23,0x08718f,0x04a289],hides=[0xc66121,0xdb8637,0x964120];
function desert(g,t,L){
 const u=(t+1.9)%34, f=gate(u,3.5,15)-gate(u,20.5,32);
 const reverse=1-gate(u,1.3,3.4)+gate(u,18.3,20.4);
 const speed=4*f*(1-f),dip=1-gate(u,.9,1.63)+gate(u,32.25,33.92);
 for(let k=0;k<3;k++){
   const d=12.55*f+k*3.71, x=road(d,0),z=road(d,1),h=road(d,2);
   const a=road(d+.78,0)-road(d-.78,0), b=road(d+.78,1)-road(d-.78,1);
   const yaw=-atan2(b,a)+PI*reverse, stride=sin(6.2*t+2.35*k)*speed;
   const r=basis(x,z,h), X=r*x,Y=(r-1)*R,Z=r*z;
   const slope=atan2(road(d+.78,2)-road(d-.78,2),hypot(a,b));
   const pitch=atan2(x*sin(yaw)+z*cos(yaw),R);
   const roll=slope*cos(PI*reverse)-atan2(x*cos(yaw)-z*sin(yaw),R);
   g.frame(X,Y,Z,yaw,pitch,roll,.99);
   const c=hides[k],s=blankets[k];
   g.box(c,0,.202,0,.318,.128,.128);
   g.box(c,-.026,.273,0,.144,.092,.107,0,0,.094);
   const bow=(k===0?dip:0), nod=.012*sin(t*6.2+2*k)*speed;
   const beta=.51+1.71*bow;
   const dx=.23*sin(beta),dy=.23*cos(beta);
   g.box(c,.111+dx/2,.209+dy/2,0,.067,.248,.077,0,0,-beta);
   g.box(c,.147+dx,.211+dy+nod,0,.131,.089,.074,0,0,-.57*bow);
   g.box(ink,.209+dx,.197+dy+nod-.038*bow,0,.035,.033,.073);
   g.box(s,-.023,.269,0,.188,.043,.193,0,0,.032);
   if(L){
     for(let side of [-1,1]){
      g.box(s,-.043,.199,.084*side,.149,.106,.048);
      g.box(cream,-.043,.187,.084*side,.152,.024,.055);
      g.box(amber,.13+dx,.248+dy+nod,.023*side,.021,.051,.016,0,0,.26);
      if(L===2)g.box(ink,.153+dx,.227+dy+nod,.036*side,.016,.02,.008);
     }
   }
   for(let leg of [-1,1])for(let side of (L?both:single)){
    const e=stride*leg*side*.35;
    g.box(c,.104*leg+.088*sin(e),.088,.036*side,.034,.178,.034,0,0,e);
    if(L===2)g.box(ink,.104*leg+.157*sin(e),.018,.036*side,.043,.037,.032);
   }
   if(k===1){ // Blue-robed courier riding with a saffron signal pennant.
    g.box(0x065c81,-.036,.346,0,.095,.147,.119);
    g.box(0xde9753,-.037,.451,0,.069,.087,.072);
    g.box(cream,-.053,.491,0,.122,.051,.118);
    g.box(cream,-.105,.445,0,.031,.093,.111);
    g.box(ink,-.08,.451,.094,.017,.486,.017);
    const flap=.145*sin(5.8*t);
    g.box(amber,-.224,.617,.094,.298,.141,.02,0,flap,0);
    if(L)g.box(red,-.197,.617,.094,.06,.145,.027,0,flap,0);
   }
 }
 if(L){
   const r=basis(-.49,1.488,.024),approach=1-gate(f,.04,.31);
   g.person(-.49*r,R*(r-1),1.488*r,2.94,0x146886,cream,{size:.84,wave:approach,reach:dip});
 }
 return dip>.5?'watering':speed<.02?'halt':'caravan';
}
const both=[-1,1],single=[1];
export const landScenes=[
 {id:'canal-salute',anchor:[72,37,R],radius:2.76,capacity:54,step:canal},
 {id:'polar-platform',anchor:[169,68,R],radius:2.72,capacity:90,step:polar},
 {id:'desert-post',anchor:[128,-47,R],radius:2.99,capacity:95,step:desert}
];
