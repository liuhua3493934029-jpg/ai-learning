// Life on the northern railway and the Salt Road. These are shared-runtime
// cells, not independent loops. All poses derive from world time, so skipped
// updates and changes of LOD cannot restart a crossing or move the train.
import {boatPath} from '../canal.js';
import {timetable} from '../ride-fleet.js';
const {sin,cos,PI,sqrt,abs,atan2,hypot}=Math;
const R=10.18, cream=0xffebbb, red=0xec3d25, ink=0x30314d, teal=0x078989, amber=0xffb638;
const gate=(x,a,b)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
const basis=(x,z,h=0)=>(R+h)/sqrt(R*R+x*x+z*z);

// A mother duck and two ducklings take the shallow inside of the bend.
// A single clock and a mirrored lane keep the hull + oars clear, even
// after time skips. Slow the long stretch and shorten the gap in a turn.
export function duckPath(t,i){
 const u=.144*t-.389*i,a=u+.30*sin(2*u)+.037*sin(4*u);
 const z=.43-1.12*cos(a),x=.345*sin(1.47*z+.23)-.307*sin(a);
 const dz=1.12*sin(a),dx=1.47*.345*cos(1.47*z+.23)*dz-.307*cos(a);
 return {x,z,yaw:atan2(-dz,dx)};
}
function duckFamily(g,t,L){
 for(let i=0;i<3;i++){
  const {x,z,yaw}=duckPath(t,i),q=basis(x,z,.031);
  const bob=sin(6*t+i),plume=i?0xffc31d:0xfff4d3;
  const dip=gate(sin(.72*t-.58*i),.77,1);
  g.frame(q*x,R*(q-1),q*z,yaw,atan2(x*sin(yaw)+z*cos(yaw),R),
    -atan2(x*cos(yaw)-z*sin(yaw),R),i?.72:1);
  g.box(plume,0,.029+.003*bob,0,.139,.071,.099,0,0,-.09*dip);
  g.box(plume,.053+.019*dip,.088+.004*bob-.045*dip,0,.067,.069,.072,0,0,-.45*dip);
  g.box(0xf06913,.097+.008*dip,.078+.004*bob-.066*dip,0,.041,.021,.046,0,0,-.53*dip);
  if(L===2){
    g.box(ink,.067+.021*dip,.099+.004*bob-.05*dip,0,.014,.014,.077);
    g.box(i?0xff922b:0xffdf9e,-.018,.039,0,.096,.044,.113,0,0,-.18);
    g.box(plume,-.066,.058,0,.044,.037,.061,0,0,-.52);
    for(let s=-1;s<=1;s+=2)g.box(0xadf6d8,-.085,.002,s*.062,.082+.02*bob,.005,.011,0,s*.44);
  }
 }
}

// A pedestrian steps onto the south stone bridge, stops and tips a paper
// parasol to greet the actual awning boat. The boat has two passes per orbit.
function canal(g,t,L){
 const p=boatPath(t),u=(.144*t)%(2*PI);
 const over=1-gate(abs(p.z-.92),.18,.88);
 // Walk up one half of the arch, pause at the crest, then finish the
 // crossing. Reverse only on the bank, never in response to the passing boat.
 const pass=.5*(gate(u,.13,.75)+gate(u,2.29,2.97)-gate(u,4.08,4.95)-gate(u,5.55,6.09));
 const direction=gate(u,3.21,3.98)-gate(u,6.09,6.28);
 // Turn towards the ducklings arriving after the boat.
 const watch=gate(u,1.33,1.78)-gate(u,2.11,2.51);
 const d=-.602+pass*1.204;
 // The bridge is raised along local up at (.345,.92), not a level plank.
 const foot=.034+.448*1.12*sqrt(Math.max(0,1-(d/.674)**2))+.058;
 const f=basis(.345,.92,foot), X=.345*f+d,Y=R*(f-1)-.003*d,Z=.92*f+d*.004;
 const yaw=-direction*PI+over*(u<PI?-PI/2:PI/2)+watch*PI*.43;
 const gait=sin(8*t)*abs(sin(pass*2*PI));
 g.person(X,Y,Z,yaw,0x087e78,ink,{size:.83,walk:gait,lean:watch*.62,wave:over*(.82+.18*sin(10*t))});
 const tilt=.085+.23*over-.19*watch;
 g.frame(X,Y,Z,yaw,0,0,.87);
 g.box(0x743328,-.03,.241,-.06,.018,.28,.019,0,0,tilt);
 const tip=.87*(.03+.14*sin(tilt));
 g.frame(X-tip*cos(yaw)-.052*sin(yaw),Y+.87*(.241+.14*cos(tilt)),Z+tip*sin(yaw)-.052*cos(yaw),yaw,0,tilt);
 // Eight-sided lobes retain their vermilion silhouette at orbit scale.
 for(let i=0;i<4;i++)g.box(i%2?0xff7445:red,0,i*.001,0,.37,.036,.154,0,i*PI/4);
 g.box(0xffce5d,0,.031,0,.086,.041,.086);
 if(L===2)for(let i=0;i<4;i++)g.box(cream,0,.022,0,.34,.006,.007,0,i*PI/4);
 if(L)duckFamily(g,t,L);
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

// Only one brim: it blows off, lands by the existing footprints, follows
// the child's actual hands and settles back onto the snowman's head.
export function snowHatStory(t){
 const w=t%19;
 const go=gate(w,1.9,4.55),back=gate(w,11.76,15.8),step=go-back;
 const bend=gate(w,4.28,5.15)-gate(w,5.62,6.24);
 const lift=gate(w,5.60,6.38),release=gate(w,6.73,7.75);
 const walk=sin(t*9)*4*step*(1-step);
 const lean=1.4*bend,reach=.48*bend+1.68*(lift-release);
 const yaw=PI+.21*(1-step)+PI*(gate(w,10.4,11.58)-gate(w,15.8,17.3));
 const bx=.234,bz=.664,x=bx+.128*(1-step),z=bz+.118*(1-step);
 const f=basis(x,z,.024),size=.82;
 const child={x:x*f,y:R*(f-1),z:z*f,yaw,walk,lean,reach,size,
   wave:(gate(w,7.96,8.42)-gate(w,9.76,10.22))*(.89+.11*sin(11*t))};
 const k=basis(-.19,.846,.493),restX=-.19*k,restY=R*(k-1),restZ=.846*k;
 const gust=gate(w,.87,2.51),wind=sin(gust*PI);
 const pickup=gate(w,5.13,5.60);
 const tilt=.46*(1.4+(lean-1.4)*pickup),arm=1.28*(.48+(.48*bend+1.68*lift-.48)*pickup);
 const q=basis(bx,bz,.024);
 const hx=bx*q-(.071*sin(tilt)+.107*sin(arm))*size-.068;
 const hy=R*(q-1)+(.173-.071*(1-cos(tilt))-.107*cos(arm))*size-.008-.034*(1-pickup);
 const flight=gate(w,6.38,7.46),soar=sin(PI*flight),land=gust-flight;
 const wobble=.32*sin(PI*gate(w,.29,1))+.21*sin(PI*gate(w,7.46,7.89));
 const hat={x:restX+(hx-restX)*land+.051*wind,
   y:restY+(hy-restY)*land+.385*wind+.417*soar,
   z:restZ+(bz*q-restZ)*land-.04*wind,
   pitch:.083-.011*land,roll:.019+wobble+2*PI*(flight-gust)};
 return {child,hat,phase:w<.87?'tilt':w<2.51?'gust':w<5.60?'find':w<6.38?'lift':w<7.46?'toss':'home'};
}
function winterVisit(g,t,L){
 const {child:p,hat:h}=snowHatStory(t);
 g.person(p.x,p.y,p.z,p.yaw,0xe14f32,0x084b66,p);
 g.frame(h.x,h.y,h.z,.13,h.pitch,h.roll);
 // Crossed planks approximate the original octagonal hat in the same batch.
 for(let i=0;i<(L===2?4:2);i++){
   const angle=i<2?i*PI/2:(i-2)*PI/2+PI/4;
   g.box(0x24394a,0,0,0,.257,.024,.108,0,angle);
   g.box(0x24394a,0,.055,0,.171,.106,.071,0,angle);
   g.box(0xe33929,0,.030,0,.177,.032,.074,0,angle);
 }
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
 if(L)winterVisit(g,t,L);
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
 {id:'canal-salute',anchor:[72,37,R],radius:2.76,capacity:60,step:canal},
 {id:'polar-platform',anchor:[169,68,R],radius:2.72,capacity:90,step:polar},
 {id:'desert-post',anchor:[128,-47,R],radius:2.99,capacity:95,step:desert}
];
