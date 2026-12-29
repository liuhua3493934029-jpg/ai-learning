// Each cabin is a single opaque mesh with true window openings.
import * as T from './phase1/vendor/three.module.js';
import {build,mesh} from './vertical/model.js';
import {lesson07Course} from './lesson07-course.js';
// A complete coach, with the eye between the walls and no geometry bound
// to head rotation. Local X is the carriage length, Y up, Z across it.
export function railCabin(mail=false){
 const g=build(),{box,drum,line,rock}=g;
 const ink=0x1c303b,wall=0x42615b,floor=0x73513e,teal=0x236c67;
 const wood=0x8d523b,trim=0xb67f4a,brass=0xe3ae62,cream=0xffe3a9,mat=0x875144;
 const half=3.07,halfW=1.49,lo=-1.13,hi=1.39,sill=-.64,top=.77;
 const columns=[[-half,-2.64],[-1.14,-.70],[.70,1.14],[2.64,half]];
 const panes=[[-2.64,-1.14],[-.70,.70],[1.14,2.64]];
 const band=(c,x0,x1,y0,y1,z,d)=>box(c,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,d);
 for(const side of [-1,1]){
   const z=side*halfW,inside=z-side*.094;
   band(wall,-half,half,lo,sill+.01,z,.13);
   band(wall,-half,half,top-.01,hi,z,.13);
   for(const [a,b] of columns)band(wall,a,b,sill,top,z,.13);
   for(const [a,b] of panes){
     // Honest through-apertures with thick inset sills, and drapes tucked
     // to their sides, matching the pre-existing teak and teal palette.
     band(ink,a-.08,b+.08,sill-.10,sill+.025,inside,.10);
     band(trim,a-.07,b+.07,sill+.015,sill+.057,inside-side*.026,.135);
     band(ink,a-.07,b+.07,top-.029,top+.074,inside,.085);
     for(const end of [-1,1]){
       const x=end<0?a:b;
       band(wood,x-.037,x+.037,sill,top,inside,.103);
       band(brass,x-.014,x+.014,sill+.05,top-.056,inside-side*.051,.023);
       for(let k=0;k<3;k++){
         const rx=x+end*(.043+k*.049);
         line(k%2?teal:wall,[rx,.756,inside-side*.10],[rx-end*.077,.075,inside-side*.148],.07);
         line(k%2?wall:teal,[rx-end*.077,.075,inside-side*.148],[rx,-.56,inside-side*.10],.063);
       }
       box(brass,x+end*.082,.075,inside-side*.175,.15,.046,.040);
     }
   }
   box(wood,0,lo+.15,inside,half*2,.113,.106);
   box(ink,0,hi-.18,inside,half*2,.042,.072);
   // Seat clusters flank the aisle, clear of the fixed eye at x=0.
   for(const [x,dir] of [[-.92,1],[.94,1],[-2.24,1],[2.24,-1]]){
     const c=side*.98,seatY=-.73;
     box(wood,x,lo+.225,c,.58,.40,.72);
     box(ink,x,seatY,c,.67,.145,.81);
     box(teal,x,seatY+.08,c,.63,.14,.78);
     box(ink,x-dir*.31,-.30,c,.164,.84,.80);
     box(teal,x-dir*.238,-.28,c,.116,.79,.75);
     box(trim,x-dir*.279,.125,c,.16,.062,.84);
     for(const cs of [-1,1]){
       box(wood,x,-.448,c+cs*.38,.52,.078,.067);
       box(wood,x+dir*.20,-.569,c+cs*.38,.070,.257,.066);
     }
   }
   const x=.62,zBell=side*1.25;
   line(ink,[x,.89,zBell],[x,.59,zBell],.012);
   drum(brass,x,.55,zBell,.032,.06,.076,10);
   rock(cream,x,.501,zBell,.031,.027,.03);
   box(0xb95142,x,.41,zBell,.055,.094,.016,[0,0,.12]);
 }
 box(floor,0,lo-.07,0,(half+.07)*2,.16,(halfW+.08)*2);
 box(wall,0,hi+.06,0,(half+.07)*2,.16,(halfW+.08)*2);
 box(mat,0,lo+.014,0,(half-.07)*2,.023,.69);
 for(const side of [-1,1]){
   box(trim,0,lo+.028,side*.31,half*2,.014,.024);
   // Closed compartment ends with a recessed joining door.
   const x=side*half;
   box(wall,x,(lo+hi)/2,0,.18,hi-lo+.15,(halfW+.08)*2);
   box(wood,x-side*.108,.073,0,.077,2.18,1.08);
   box(trim,x-side*.154,.073,0,.043,2.04,.936);
   box(ink,x-side*.186,.466,0,.035,.615,.713);
   box(0x668889,x-side*.206,.466,0,.022,.538,.627);
   box(brass,x-side*.205,-.227,.332,.074,.038,.151);
   box(wood,x-side*.183,-.69,0,.03,.475,.725);
   box(cream,x-side*.182,1.016,0,.03,.118,.359);
 }
 for(const x of [-1.93,0,1.93]){
   box(wood,x,hi-.037,0,.65,.129,.38);
   box(brass,x,hi-.115,0,.53,.057,.28);
   box(cream,x,hi-.146,0,.43,.027,.208);
 }
 // The mail coach has a real seat-back pocket on the forward-facing pair.
 if(mail){
   for(const side of [-1,1]){
    const c=side*.98;
    box(ink,.518,-.228,c,.062,.314,.62);
    box(0x78503f,.478,-.222,c,.022,.273,.557);
    box(wood,.473,-.081,c,.038,.036,.599);
    for(const edge of [-1,1]){
     box(trim,.464,-.22,c+edge*.268,.014,.247,.015);
     for(let i=0;i<6;i++)box(cream,.454,-.127-i*.035,c+edge*.267,.006,.011,.007);
    }
    box(0xab8058,.463,-.316,c,.013,.016,.13);
   }
 }
 const m=mesh(g.flush());m.name='铁路中间车厢 · 双侧车窗、座椅与车门';
 m.material.emissive.setRGB(.016,.020,.022);
 if(mail)m.add(seatPocketPaper());
 return m;
}

// Visible exposed part of the folded sheet; the bottom tucks behind the welt.
function seatPocketPaper(){
 const plate=document.createElement('canvas');plate.width=480;plate.height=256;
 const c=plate.getContext('2d');
 c.fillStyle='#e3b783';c.fillRect(0,0,480,256);
 c.fillStyle='#fff0cc';c.fillRect(7,6,466,246);
 c.strokeStyle='#af6949';c.lineWidth=3;c.strokeRect(21,19,438,219);
 c.fillStyle='#933d32';c.fillRect(37,40,109,103);
 c.textAlign='center';c.fillStyle='#fff8df';c.font='bold 60px Georgia';c.fillText(lesson07Course.slot,91,114);
 c.textAlign='left';c.fillStyle='#5c3d32';c.font='bold 44px serif';c.fillText('课程讲义',175,79,237);
 c.fillStyle='#933d32';c.font='bold 46px Georgia';c.fillText(lesson07Course.title.split(':')[0],175,140,231);
 c.strokeStyle='#bf9873';c.lineWidth=2;
 for(const h of [178,193,208,222]){c.beginPath();c.moveTo(37,h);c.lineTo(h%3?404:355,h);c.stroke();}
 c.fillStyle='#f2d5a4';c.beginPath();c.moveTo(426,7);c.lineTo(472,7);c.lineTo(472,47);c.closePath();c.fill();
 const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;
 const p=new T.Mesh(new T.PlaneGeometry(.393,.209),new T.MeshBasicMaterial({map,toneMapped:false}));
 p.name='前座后袋 · 第七课讲义';p.position.set(.492,.040,-1.019);p.rotation.y=-Math.PI/2;return p;
}

export function vesselCabin(kind){
 const {box,line,drum,rock,flush}=build();
 const air=kind==='air';
 const ink=air?0x203947:0x164552, wall=air?0x724833:0x448383, floor=air?0x79593f:0x745c47;
 const accent=air?0xac5042:0x29888d, brass=0xe1a34c, cream=0xffe2ac, panel=air?0x8f563b:0xe0ceb1;
 const half=air?2.32:2.48,halfW=air?1.25:1.37,lo=-1.16,hi=1.21,top=.83,sill=air?-.95:-.65;
 const leaves=[[-half+.21,-.94],[-.81,.81],[.94,half-.21]];
 const bulk=[[-half,-half+.21],[-.94,-.81],[.81,.94],[half-.21,half]];
 function band(c,a,b,h0,h1,z,thick){box(c,(a+b)/2,(h0+h1)/2,z,b-a,h1-h0,thick);}
 for(const side of [-1,1]){
   const z=halfW*side,inner=z-side*.07;
   band(wall,-half,half,lo,sill+.011,z,.13);
   band(wall,-half,half,top-.011,hi,z,.13);
   for(const [a,b] of bulk)band(wall,a,b,sill,top,z,.13);
   for(const [a,b] of leaves){
     for(const [y,c] of [[sill,ink],[top,brass]])band(c,a-.04,b+.04,y-.052,y+.052,inner,.091);
     band(panel,a-.062,b+.062,sill-.074,sill-.031,inner-side*.051,.127);
     for(const x of [a,b]){
       band(ink,x-.045,x+.045,sill,top,inner,.10);
       band(brass,x-.019,x+.019,sill+.037,top-.037,inner-side*.060,.018);
       for(const y of [sill+.09,top-.09]){
         const corner=x===a?1:-1,upper=y>0?1:-1;
         line(brass,[x,y,inner-side*.068],[x+.076*corner,y+.071*upper,inner-side*.068],.028);
       }
     }
   }
   // Low aisle benches are located well outside the seat's near plane.
   for(const x of [-1.62,1.62]){
     const z0=side*(halfW-.26);
     box(panel,x,lo+.238,z0,1.08,.38,.47);
     box(ink,x,lo+.447,z0,1.13,.12,.50);
     box(accent,x,lo+.511,z0,1.07,.09,.46);
     if(!air)box(accent,x,-.44,z0+side*.21,1.045,.37,.086);
     else for(const ex of [-1,1])box(brass,x+ex*.48,-.548,z0,.053,.057,.46);
   }
 }
 box(floor,0,lo-.08,0,2*half+.13,.17,2*halfW+.13);
 box(wall,0,hi+.07,0,2*half+.13,.17,2*halfW+.13);
 box(ink,0,lo+.015,0,2*half-.11,.020,.56);
 for(const e of [-1,1]){
   const x=e*half,inner=x-e*.112;
   box(panel,x,(lo+hi)/2,0,.18,hi-lo+.14,2*halfW+.12);
   box(wall,inner,.006,0,.074,1.96,1.018);
   box(ink,inner-e*.051,-.006,0,.039,1.78,.891);
   box(accent,inner-e*.078,-.009,0,.039,1.72,.826);
   drum(brass,inner-e*.112,.415,0,.285,.285,.046,16,[0,0,Math.PI/2]);
   drum(ink,inner-e*.142,.415,0,.249,.249,.035,16,[0,0,Math.PI/2]);
   drum(air?0x657a80:0x476982,inner-e*.170,.415,0,.200,.200,.021,16,[0,0,Math.PI/2]);
   box(brass,inner-e*.095,-.239,.29,.064,.045,.132);
   if(!air){
     for(let i=0;i<16;i++){
       const a=i*Math.PI/8,y=.09+.238*Math.cos(a),z=.936+.238*Math.sin(a);
       rock(i%4===0?cream:0xcf5f43,inner-e*.069,y,z,.061,.083,.083);
     }
   }else{
     box(ink,inner-e*.055,.039,-.947,.037,.402,.326);
     for(let i=0;i<3;i++)drum(i===0?accent:brass,inner-e*.09,.146-i*.102,-.90,.032,.032,.044,10,[0,0,Math.PI/2]);
   }
 }
 for(const x of [-1.49,1.49]){
   box(brass,x,hi-.083,0,.257,.124,1.20);
   box(cream,x,hi-.155,0,.146,.035,.996);
 }
 const o=mesh(flush());o.name=air?'吊舱 · 黄铜桁架及双侧观景窗':'邮轮舷舱 · 双侧舷窗与救生圈';
 o.material.emissive.setRGB(.016,.020,.022);
 return o;
}
