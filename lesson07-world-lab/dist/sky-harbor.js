// The Cloud Post / 云上授时港. One tangent frame, +X east / +Y up / +Z south.
// All geometry generated here. No maps, offscreen passes or new runtime dependencies.
import * as T from './phase1/vendor/three.module.js';
import {basis,build,mesh,dispose as disposeGroup} from './vertical/model.js';

export const SKY_HARBOR=Object.freeze({lon:101,lat:-9,radius:12.7,localRadius:2.5,animatedCount:2});
const {sin,cos,PI}=Math, tau=2*PI;
const blue=0x214061, ink=0x18344a, teal=0x098896, mint=0x40cabc, brass=0xfca637,
 gold=0xffcf5a,melon=0xff6944, verm=0xc33331, milk=0xfff4d9, ochre=0xcc7643, sand=0xffcc90,
 fir=0x155967, leaf=0x369d76, lawn=0x83c977, lime=0xb3dc6d, stone=0x5b7a94;
const front=[PI/2,0,0], axial=[0,0,-PI/2];

export function createSkyHarbor(){
 const root=new T.Group(),{lon,lat,radius}=SKY_HARBOR;
 root.applyMatrix4(basis([lon,lat,radius]));root.name='云上授时港';
 const town=build(), lace=build(), ring=build(), ship=build();
 const {box,rock,drum,line}=town;
 const batch=(builder,label)=>{
   const m=mesh(builder.flush());m.name=label;root.add(m);
   // The clock face and brass rails should read against even the shaded limb.
   m.material.emissive.setRGB(.012,.012,.014);return m;
 };
 // Irregular slate shelves. Small warm copper piers pierce the moss cap.
 function islet(x,y,z,r,seed){
   drum(0x364766,x,y-.47*r,z,.8*r,.19*r,.86*r,9);
   drum(0x4e7385,x,y-.23*r,z,.98*r,.78*r,.29*r,10);
   drum(leaf,x,y-.09*r,z,1.00*r,.92*r,.105*r,12);
   drum(lawn,x,y-.031*r,z,.96*r,1.01*r,.067*r,12);
   for(let j=0;j<13;j++){
     const a=(j+seed)*tau/13,h=.54+.24*cos(a*5),dx=sin(a)*r,dz=cos(a)*r;
     const color=[stone,0x38637b,0x477f88,0x345471,0x46808c][j%5];
     rock(color,x+dx*.78,y-r*.3,z+dz*.78,.53*r,r*h,.53*r,[0,a,.12*sin(a*4)]);
     rock(j%3===0?fir:leaf,x+dx*.88,y-r*.1,z+dz*.88,.33*r,.26*r,.38*r,[0,a,0]);
     if(j%4===2){
       const length=(.28+.14*cos(3*a))*r;
       lace.drum(brass,x+dx*.79,y-(.42*r+length/2),z+dz*.79,.007,.007,length,4);
       lace.rock(gold,x+dx*.79,y-(.41*r+length),z+dz*.79,.048,.122,.048);
     }
   }
   drum(ink,x,y-r*.83,z,.33*r,.27*r,.082*r,10);
   drum(brass,x,y-r*.9,z,.26*r,.255*r,.07*r,10);
   drum(mint,x,y-r*.95,z,.21*r,.092*r,.051*r,10);
 }
 islet(0,0,0,.94,0);islet(-1.54,.19,-.18,.39,.21);islet(1.48,-.06,.33,.386,.42);
 function cedar(x,y,z,h){
   drum(fir,x,y+.006,z,.28*h,.28*h,.008,7);
   box(ochre,x,y+.2*h,z,.1*h,.43*h,.10*h);
   rock(leaf,x,y+.52*h,z,h*.59,.95*h,h*.59);
   rock(lime,x-.045*h,y+.8*h,z,h*.438,.64*h,h*.438);
 }
 for(const p of [[-.62,0,-.4,.44],[-.46,0,-.64,.31],[.35,0,-.65,.58],
  [.56,0,-.55,.35],[.57,0,-.35,.39],[-.65,0,.36,.32],[-.54,0,.5,.21],
  [1.66,-.06,.23,.28],[-1.66,.19,-.37,.36],[-1.74,.19,-.29,.21]])cedar(...p);
 // Pedestrian suspension bridges have constant-width treads, a shallow catenary
 // handrail and intermediate pickets; the landings follow the real deck heights.
 function bridge(x,y,z,X,Y,Z,drop){
   const dx=X-x,dz=Z-z,yaw=-Math.atan2(dz,dx),n=11,len=Math.hypot(dx,dz);
   const pos=(t,s,h)=>[x+dx*t-dz/len*s,y+(Y-y)*t-4*drop*t*(1-t)+h,z+dz*t+dx/len*s];
   for(let j=0;j<n;j++){
     const t=(j+.5)/n;
     box(j%3?sand:ochre,...pos(t,0,0),len/n*.94,.03,.152,[0,yaw,Math.atan((Y-y-4*drop*(1-2*t))/len),'YXZ']);
   }
   for(const s of [-.068,.068]){
     for(let j=0;j<=4;j++){
       const t=j/4,top=.1+.07*Math.abs(2*t-1);
       lace.line(blue,pos(t,s,-.022),pos(t,s,top),.009);
       if(j!==4)lace.line(milk,pos(t,s,top),pos(t+.25,s,.1+.07*Math.abs(2*(t+.25)-1)),.008);
       if(!j||j===4)lace.rock(gold,...pos(t,s,top),.043,.052,.043);
     }
   }
 }
 bridge(-.79,.025,-.06,-1.29,.205,-.12,.044);
 bridge(.80,.024,.22,1.29,-.038,.34,.06);
 // Octagonal weather station, warm glazed departure hall and stepped copper dome.
 const cx=-.12,cz=-.09;
 const base=(color,y,top,bottom,h,sides=16)=>drum(color,cx,y,cz,top,bottom,h,sides);
 base(0x488568,.012,.623,.626,.021);
 base(blue,.05,.56,.58,.085);
 base(milk,.105,.535,.56,.056);
 base(ochre,.14,.485,.49,.058);
 base(blue,.33,.43,.445,.34);
 for(let k=0;k<16;k++){
   const a=tau*k/16,f=sin(a),g=cos(a);
   box(k%2?gold:sand,cx+.432*f,.326,cz+.432*g,.106,.237,.03,[0,a,0]);
   const b=a+PI/16;
   drum(milk,cx+.46*sin(b),.335,cz+.46*cos(b),.025,.034,.347,6);
   lace.box(ochre,cx+.454*f,.315,cz+.454*g,.118,.017,.009,[0,a,0]);
 }
 base(verm,.496,.532,.536,.045);base(melon,.555,.42,.54,.08);
 base(milk,.605,.385,.435,.036);base(ink,.675,.36,.36,.12);
 base(gold,.745,.411,.414,.037);
 for(let k=0;k<14;k++){
   const a=tau*k/14;
   lace.box(mint,cx+.357*sin(a),.671,cz+.357*cos(a),.11,.07,.02,[0,a,0]);
 }
 const dome=(a,b)=>[cx+.399*sin(a)*cos(b),.752+.34*sin(b),cz+.399*cos(a)*cos(b)];
 for(let j=0;j<5;j++){
   const b=j*PI/10,B=(j+1)*PI/10;
   base([teal,0x119ca3,0x1db5b0,mint,0x7fdbbd][j],.752+.17*(sin(b)+sin(B)),.395*cos(B),.395*cos(b),.34*(sin(B)-sin(b)),16);
   for(let k=0;k<8;k++)lace.line(milk,dome(k*PI/4,b),dome(k*PI/4,B),.011);
 }
 base(blue,1.091,.069,.115,.056);base(gold,1.136,.05,.074,.06);
 // Gilt navigation gyroscope revolving around a fixed beacon. Two opaque rings.
 const halo=(r,tilt,c)=>{
   const point=a=>[r*cos(a),r*sin(a)*cos(tilt),r*sin(a)*sin(tilt)];
   for(let j=0;j<20;j++)ring.line(c,point(tau*j/20),point(tau*(j+1)/20),.013);
 };
 halo(.19,.17,gold);halo(.16,1.13,brass);
 ring.rock(gold,0,0,0,.124,.215,.124);ring.rock(milk,0,0,0,.227,.091,.091);
 ring.rock(melon,.19,0,0,.073,.084,.073);
 // Projecting clock above main pier.
 const clock=(color,z,r,h)=>drum(color,cx,.601,z,r,r,h,16,front);
 clock(ink,.38,.172,.106);clock(brass,.439,.164,.025);clock(milk,.456,.139,.015);
 for(let j=0;j<12;j++){
   const a=j*tau/12;
   lace.box(blue,cx+.115*sin(a),.601+.115*cos(a),.465,.011,j%3?.019:.033,.009,[0,0,-a]);
 }
 line(blue,[cx,.601,.473],[cx-.067,.647,.473],.012);
 line(blue,[cx,.601,.475],[cx+.064,.683,.475],.01);
 lace.rock(verm,cx,.601,.49,.045,.045,.03);
 box(ink,cx,.275,.371,.184,.28,.08);
 for(let j=0;j<4;j++)box(j%2?ochre:sand,cx,.035+j*.031,.586-j*.052,.30,.036,.062);
 box(sand,cx,.033,.89,.335,.06,.585);
 for(let j=0;j<7;j++)lace.box(ochre,cx,.065,.674+j*.078,.342,.012,.01);
 for(const s of [-1,1]){
    box(blue,cx+.15*s,-.06,.85,.032,.16,.642);
    for(const z of [.738,1.09]){
      drum(verm,cx+.156*s,.08,z,.018,.022,.215,7);
      lace.rock(gold,cx+.156*s,.2,z,.066,.066,.066);
    }
    line(blue,[cx+.148*s,-.33,.73],[cx+.148*s,-.1,1.12],.018);
 }
 // Northern semaphore spire and southern parcel kiosk are intentionally unlike.
 const tx=-1.485,tz=-.157;
 drum(milk,tx,.46,tz,.132,.187,.54,10);
 drum(melon,tx,.464,tz,.162,.17,.10,10);
 drum(ink,tx,.731,tz,.206,.21,.066,12);
 drum(gold,tx,.835,tz,.13,.13,.162,10);
 for(let j=0;j<6;j++)lace.box(blue,tx+.132*sin(j*PI/3),.837,tz+.132*cos(j*PI/3),.014,.166,.014);
 drum(melon,tx,.982,tz,.014,.19,.155,12);
 drum(blue,tx,1.145,tz,.009,.012,.21,6);
 box(verm,tx+.095,1.191,tz,.178,.078,.013,[0,0,-.07]);
 box(milk,1.457,.061,.295,.28,.238,.275);
 box(blue,1.457,.063,.438,.152,.146,.016);
 for(const s of [-1,1])box(melon,1.457+s*.084,.24,.295,.217,.041,.361,[0,0,-s*.647]);
 box(ochre,1.549,.258,.247,.049,.155,.051);
 // A postbox, benches, parcels and two little couriers in opposite colours.
 box(verm,.413,.102,.451,.11,.179,.094);box(melon,.413,.2,.451,.132,.037,.108);
 lace.box(ink,.413,.15,.5,.078,.021,.008);
 for(const [x,y,z,s] of [[.22,.013,.531,.12],[.31,.013,.616,.086],[1.30,-.04,.54,.091]]){
   lace.box(ochre,x,y+s*.46,z,s,s*.92,s);lace.box(milk,x,y+s*.46,z,s*.25,s*.935,s*1.02);
 }
 for(const [x,y,z,c] of [[-.332,.02,.652,blue],[1.536,-.04,.535,teal]]){
   lace.drum(c,x,y+.064,z,.034,.048,.096,7);lace.rock(sand,x,y+.132,z,.073,.07,.07);
   lace.drum(melon,x,y+.166,z,.04,.043,.031,8);lace.box(verm,x,y+.152,z+.035,.056,.009,.042);
 }
 // A ramie airship with a striped envelope, suspended gondola and tailplanes.
 // Wingspan and heading are defined together, so the craft never slides sideways.
 ship.ball(milk,0,.053,0,.815,.338,.343);
 for(const s of [-1,1]){
   ship.drum(verm,s*.19,.053,0,.153,.153,.045,14,axial);
   ship.box(teal,-.326,.053,.103*s,.179,.028,.181,[0,-s*.31,0]);
   ship.line(blue,[.146*s,.01,0],[.1*s,-.145,0],.009);
   ship.box(brass,.171*s,-.151,0,.062,.06,.099);
 }
 ship.box(verm,-.335,.174,0,.141,.164,.033,[0,0,.37]);ship.box(teal,-.333,-.054,0,.146,.123,.028,[0,0,-.31]);
 ship.box(ink,0,-.155,0,.31,.102,.134);ship.box(melon,0,-.202,0,.28,.045,.131);
 for(let k=-1;k<=1;k++)ship.box(gold,k*.079,-.14,0,.049,.04,.141);
 ship.drum(brass,.399,.053,0,.036,.036,.033,10,axial);
 batch(town,'授时钟楼 · 双桥 · 航标塔');
 const details=batch(lace,'拱窗 · 细索 · 递信人'),orrery=batch(ring,'黄铜经纬环'),airship=batch(ship,'陆空邮船');
 orrery.position.set(cx,1.338,cz);
 function update(t){
   orrery.rotation.y=t*.43;
   // High on the northbound passage, low past the pier, clear of both satellites.
   const a=.23*t+.55;
   airship.position.set(2.04*sin(a),.74-.48*cos(a)+.045*sin(3*a),1.74*cos(a));
   airship.rotation.set(.058*sin(a),Math.atan2(1.74*sin(a),2.04*cos(a)),.09*sin(a),'YXZ');
 }
 update(0);
 return {root,details,airship,update,dispose(){disposeGroup(root)}};
}
