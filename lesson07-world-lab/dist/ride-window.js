// A real, open viewing bay. Parent is the vehicle's tangent frame, not the
// camera. Pan right or left to see a different side of the jamb and seat.
// All window dimensions use a common local scale, applied once at the mount.
import {build,mesh} from './vertical/model.js';
export function cabin(kind,aspect){
 const g=build(),{box,line,drum,rock}=g;
 const marine=kind==='boat',air=kind==='air';
 const ink=0x182737,brass=0xe3a454,light=0xffe59e,wall=marine?0x2b696d:air?0x733e2b:0x385459;
 const fabric=marine?0x18959c:air?0x903e31:0x116765,trim=marine?0xe3dbbf:0xb4713e;
 const rail=kind==='rail',windowH=rail?.64:.568,windowW=windowH*aspect;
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
 if(rail){
   // Return walls hide the edge of the aperture panel on a wide oblique
   // glance. Dark varnish keeps the eye on the scene outside.
   for(const sign of [-1,1]){
     box(wall,sign*(windowW+2.59),0,.33,.16,6,2.78);
     box(wall,0,sign*2.68,.33,(windowW+2.67)*2,.16,2.78);
   }
 }
 const rim=windowH-.568;
 box(ink,0,-.575-rim,-.879,bound*2,.096,.175);
 box(trim,0,-.531-rim,-.873,bound*2,.031,.192);
 box(brass,0,-.515-rim,-.798,bound*2,.015,.032);
 box(ink,0,.602+rim,-.876,bound*2,.098,.166);
 box(wall,0,.626+rim,-.869,bound*2,.116,.178);
 // A tiny hanging charm, like the postmark on the front of the locomotive.
 const x=rail?windowW+.014:windowW*.72, lift=rail?.108:0;
 line(ink,[x,.78+lift,-.85],[x,.42+lift,-.85],.005);
 drum(brass,x,.391+lift,-.85,.027,.043,.057,9);
 rock(light,x,.356+lift,-.85,.027,.034,.034);
 line(brass,[x,.36+lift,-.85],[x,.30+lift,-.85],.004);
 box(marine?0x6abfd6:0xde5436,x,.283+lift,-.85,.038,.077,.008,[0,0,.12]);
 box(light,x,.30+lift,-.845,.029,.007,.003);
 const o=mesh(g.flush());o.name='实景观景舱 · 窗框、帘布、铃铛与座椅';
 o.material.emissive.setRGB(.012,.013,.017);
 return o;
}
