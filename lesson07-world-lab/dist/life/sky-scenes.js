// Wind-sorting office • one cycle per real harbour airship lap. Nothing in
// this cell takes input, changes the route or starts a second animation loop.
import {SKY_HARBOR} from '../sky-harbor.js';
import {Vector3} from '../phase1/vendor/three.module.js';
const {PI, sin, cos, asin} = Math;
const tau=2*PI, navy=0x153651, copper=0xd7762b, yellow=0xffbe32,
 sky=0x18babb, orange=0xff5727, linen=0xfff2cc;
const ease=(v,a,b)=>{const f=Math.min(1,Math.max(0,(v-a)/(b-a)));return f*f*(3-2*f)};
const mix=(a,b,u)=>a+(b-a)*u;
// The arm and parcel use the actual gondola's local quaternion, including
// its small roll. Telemetry is not sampled from a selected/ridden vehicle.
const arm=new Vector3();
const quay=-.12;
const crossing=asin(quay/2.04);

// A segmented cloth windsock on the old western semaphore, blown towards
// the east. The tail follows the gust about half a beat after the mouth.
function kite(g,t,L,signal) {
 let x=-1.485,y=1.11,z=-.157;
 g.frame(x,y,z);
 g.box(navy,0,0,.061,.016,.015,.137);
 z+=.13;
 for(let j=0;j<6;j++){
  const phase=2.3*t-j*.52, yaw=1.53+.245*sin(phase*.53)+.051*sin(phase);
  const pitch=.22+.17*sin(phase)-.34*signal;
  const dx=.119*sin(yaw)*cos(pitch),dy=-.119*sin(pitch),dz=.119*cos(yaw)*cos(pitch);
  const r=.147-.015*j;
  g.frame(x+.5*dx,y+.5*dy,z+.5*dz,yaw,pitch);
  g.box(j===0?yellow:j%2?sky:linen,0,0,0,r*.66,r,.13);
  if(!j&&L) {
   for(const side of [-1,1]){
    g.box(linen,side*.33*r,.019,-.01,.013,.067,.061);
    g.box(navy,side*.36*r,.022,-.018,.013,.039,.038);
   }
  }
  if(j===5) for(const s of [-1,1])g.box(orange,0,s*.054,.112,.047,.054,.157,-s*.45);
  x+=dx;y+=dy;z+=dz;
 }
}

// Western bridge endpoints, handrail separation and catenary from sky-harbor.js.
function signalman(g,t,u,signal){
 const go=ease(u,-6.2,-2.3),back=ease(u,5.95,10.35);
 const p=go-back, blink=ease(u,-1.8,-.86)-ease(u,.8,1.93);
 const yaw=PI-.12+PI*(ease(u,4.18,5.73)-ease(u,11.3,12.91));
 g.person(-.79-.5*p,.04+.18*p-.176*p*(1-p),-.06-.06*p,yaw,sky,orange,
   {size:.53,walk:sin(t*10)*4*p*(1-p),wave:blink*(.83+.17*sin(t*9))});
 // The port light changes just before the flight, not every frame.
 if(signal>0){
   g.frame(-1.485,.836,-.157);
   for(let j=0;j<6;j++)g.box(0x71ffdb,.129*sin(j*PI/3+.52),0,.129*cos(j*PI/3+.52),
      .105,.126*signal,.019,0,j*PI/3+.52);
 }
}

function post(g,t,L,ctx) {
 const station=ctx.sky,ship=station?.airship;
 if(!ship||!station.root.visible)return 'away';
 // sky-harbor.js: angle = .23 t + .55. Time origin is over the post pier,
 // not closest approach to the centre of the floating island.
 const u=((.23*t+.55-crossing+8*.23)%tau)/.23-8;
 const signal=ease(u,-3.6,-2.4)-ease(u,1.2,2.07);
 const extent=ease(u,-3,-.53)-ease(u,.36,3.26);
 const collect=ease(u,3.2,4.04),turn=ease(u,4.2,5.21);
 const walk=ease(u,-6.1,-3.13)-ease(u,5.24,8.08);
 const z=.519+.387*walk,y=.068+.054*(1-ease(z,.52,.633));
 const yaw=-PI/2+PI*(turn-ease(u,10,11));
 const load=ease(u,-2.7,-1.6)-ease(u,8.23,8.73);
 // One tied parcel: carried on the inner skirt → low transfer sled →
 // porter's hands → weather office slot. Always west of the red mailbox.
 const deckZ=1.06+.452*extent,deckY=.086-.036*extent;
 if(load>0){
   const land=ease(u,-.21,.18);
   arm.set(0,-.139,-.078-.145*load).applyQuaternion(ship.quaternion).add(ship.position);
   const tx=quay+.096*cos(yaw), tz=z-.096*sin(yaw);
   const X=mix(arm.x,mix(quay,tx,collect),land);
   const Y=mix(arm.y,mix(deckY+.057,y+.111,collect),land);
   const Z=mix(arm.z,mix(deckZ,tz,collect)-.092*(1-load),land);
   const angle=(1-land)*ship.rotation.y-turn*PI;
   g.frame(X,Y,Z,angle,0,0,load);
   g.box(yellow,0,0,0,.134,.107,.12);
   g.box(orange,0,0,0,.032,.111,.123);
   if(L){
    g.box(linen,0,0,0,.138,.114,.019);
    g.box(orange,0,.061,0,.041,.016,.041);
   }
   // Small retractable davit. It stays on the inboard side, opposite the
   // accepted gondola camera, and retracts before the tray moves ashore.
   const boom=ease(u,-2.85,-1.63)-ease(u,.01,.27);
   if(boom>0){
     g.frame(ship.position.x,ship.position.y,ship.position.z,
        ship.rotation.y,ship.rotation.x,ship.rotation.z);
     g.box(navy,0,-.093,-.067-.078*boom,.037,.02,.156*boom);
     g.box(copper,0,-.123,-.067-.156*boom,.025,.064,.02);
   }
 }
 // Two telescoping lacquered runners; fold into the pier when the tray is in.
 g.frame(quay,0,deckZ);
 g.box(copper,0,deckY-.014,0,.191,.028,.154);
 if(extent>0)for(const side of [-1,1]){
   g.box(navy,.073*side,.022,-.21*extent,.039,.044,.42*extent);
   g.box(yellow,.073*side,.045,-.21*extent,.026,.009,.42*extent);
 }
 if(L){
   g.box(sky,0,deckY+.002,0,.165,.007,.136);
   for(const side of [-1,1])g.box(linen,.091*side,deckY+.009,0,.016,.036,.148);
 }
 const reach=ease(u,2.73,3.41)-ease(u,8.5,9.08);
 g.person(quay,y,z,yaw,navy,yellow,{size:.61,reach,walk:sin(t*10)*4*walk*(1-walk),
    lean:.52*(ease(u,2.9,3.52)-ease(u,3.59,4.16)),wave:signal*.85});
 // The sorting shutter opens only when the porter reaches the door.
 const shutter=ease(u,7.51,8.05)-ease(u,8.74,9.54);
 g.frame(quay,.237,.418);
 g.box(copper,0,.113+.045*shutter,0,.183,.023,.023);
 if(shutter>0)g.box(yellow,0,0,0,.165,.13*shutter,.014);
 if(L)signalman(g,t,u,signal);
 kite(g,t,L,signal);
 return u< -3?'approach':u<.36?'transfer':u<3.26?'retract':u<8.73?'deliver':'watch';
}
export const skyScenes=[{id:'sky-quay',anchor:[SKY_HARBOR.lon,SKY_HARBOR.lat,SKY_HARBOR.radius],
 radius:SKY_HARBOR.localRadius,capacity:68,step:post}];
