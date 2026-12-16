// Passenger geometry is mounted on the vehicle, independently of the view.
// The ship and airship bays retain the limited front-facing aperture.
import {build,mesh} from './vertical/model.js';
export function cabin(kind,aspect){
 const g=build(),{box,line,drum,rock}=g;
 const marine=kind==='boat',air=kind==='air';
 const ink=0x182737,brass=0xe3a454,light=0xffe59e,wall=marine?0x2b696d:air?0x733e2b:0x385459;
 const fabric=marine?0x18959c:air?0x903e31:0x116765,trim=marine?0xe3dbbf:0xb4713e;
 const windowH=.568,windowW=windowH*aspect;
 const bound=2.4+windowW;
 // Broad outer panels surround a brass recess with cut corners, a
 // shadow bead, varnished inner wood and a heavy sill.
 for(const sign of [-1,1]){
   box(wall,sign*(windowW+1.33),0,-1.02,2.66,6,.13);
   box(wall,0,sign*(windowH+1.34),-1.02,2*windowW,2.68,.13);
   for(const [offset,thickness,z,c] of [[.065,.12,-.904,trim],[.022,.024,-.919,brass],[.002,.023,-.957,ink]]){
     box(c,sign*(windowW+offset),0,z,thickness,windowH*2+.084,.04);
     box(c,0,sign*(windowH+offset),z,windowW*2,thickness,.04);
     for(const hi of [-1,1]){
       box(c,sign*(windowW+offset-.043),hi*(windowH+offset-.043),z,.138,thickness,.043,[0,0,-sign*hi*Math.PI/4]);
     }
   }
   for(const y of [-.39,.39])drum(brass,sign*(windowW+.05),y,-.88,.016,.016,.014,8,[Math.PI/2,0,0]);
   // The textile pleats alternate between cool face and shadow.
   for(let k=0;k<5;k++){
     const x=sign*(windowW+.026+k*.059),scale=1-k*.07;
     line(k%2?fabric:wall,[x-.088*sign,.755,-.876],[x+.046*sign,-.115,-.822],.054*scale);
     line(k%2?wall:fabric,[x+.046*sign,-.115,-.822],[x-.022*sign,-.581,-.89],.054*scale);
   }
   box(brass,sign*(windowW+.14),-.12,-.786,.24,.047,.049);
   box(light,sign*(windowW+.14),-.109,-.76,.23,.011,.018);
   if(!air){
    box(ink,sign*(windowW+.122),-.53,-.68,.32,.39,.16,[0,0,sign*.07]);
    box(fabric,sign*(windowW+.113),-.51,-.687,.31,.39,.157,[0,0,sign*.07]);
    box(trim,sign*(windowW+.11),-.355,-.609,.27,.014,.014,[0,0,sign*.07]);
   }
 }
 box(ink,0,-.575,-.879,bound*2,.096,.175);
 box(trim,0,-.531,-.873,bound*2,.031,.192);
 box(brass,0,-.515,-.798,bound*2,.015,.032);
 box(ink,0,.602,-.876,bound*2,.098,.166);
 box(wall,0,.626,-.869,bound*2,.116,.178);
 // A tiny hanging charm, like the postmark on the front of the locomotive.
 const x=windowW*.72;
 line(ink,[x,.78,-.85],[x,.42,-.85],.005);
 drum(brass,x,.391,-.85,.027,.043,.057,9);
 rock(light,x,.356,-.85,.027,.034,.034);
 line(brass,[x,.36,-.85],[x,.30,-.85],.004);
 box(marine?0x6abfd6:0xde5436,x,.283,-.85,.038,.077,.008,[0,0,.12]);
 box(light,x,.30,-.845,.029,.007,.003);
 const o=mesh(g.flush());o.name='实景观景舱 · 窗框、帘布、铃铛与座椅';
 o.material.emissive.setRGB(.012,.013,.017);
 return o;
}

// A complete coach, with the eye between the walls and no geometry bound
// to head rotation. Local X is the carriage length, Y up, Z across it.
export function railCabin(){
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
   for(const [x,dir] of [[-.92,1],[.94,-1],[-2.24,1],[2.24,-1]]){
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
 const m=mesh(g.flush());m.name='铁路中间车厢 · 双侧车窗、座椅与车门';
 m.material.emissive.setRGB(.016,.020,.022);
 return m;
}
