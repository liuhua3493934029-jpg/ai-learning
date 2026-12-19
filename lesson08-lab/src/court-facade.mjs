// The cliff face carries a pair of feather fans and a clock rosette. The
// twelve panes light in sequence with the actual elevation of the flight.
import * as T from '../preflight/package/build/three.module.js';
import {batch,tau} from './station-art.mjs';
import {END,TOP} from './flight.mjs';

export function facade(root,art,lights){
 const {box,beam,disc,round}=art;
 const slate=0x364775,pale=0x7585af,dark=0x19203b,gilt=0xe8a75d,white=0xffe5a7,glass=0x75d4fa;
 const x=END-.075,y=TOP-1.22;
 for(const [offset,h,c] of [[-.07,.14,gilt],[-.22,.15,pale],[-.44,.08,gilt],[-2.12,.27,slate],[-2.27,.074,gilt]])
  box(c,x,TOP+offset,0,.18,h,7.6);
 for(let j=-5;j<=5;j++){
  const z=.63*j;
  box(slate,x,y,z,.1,1.62,.59);
  box(dark,x-.066,y,z,.04,1.33,.53);
  box(pale,x-.074,y,z-.289,.072,1.67,.06);
  box(gilt,x-.075,y+.88,z,.082,.17,.19,Math.PI/4);
 }
 // Cracked arch springing outward from the supporting piers.
 for(const s of [-1,1]){
  for(let j=0;j<9;j++){
   const a=(j+.5)*Math.PI/18;
   const p=r=>[x-.02,TOP-5.35+Math.cos(r)*3.09,s*Math.sin(r)*3.26];
   beam(j%2?slate:pale,p(a-.084),p(a+.084),.3,.38);
   const A=p(a-.087),B=p(a+.087);
   beam(gilt,[A[0]-.18,A[1],A[2]],[B[0]-.18,B[1],B[2]],.064);
  }
  for(let j=0;j<7;j++){
   const a=.43+j*.348,h=.2+.47*Math.sin(j*.41);
   beam(j%2?white:gilt,[x-.17,y-.26,a*s],[x-.17,y+h,(a+.47)*s],.094,.076);
   box(white,x-.17,y+h,(a+.47)*s,.11,.14,.1,.78);
  }
  for(const z of [2.92,3.5]){
   round(slate,x,TOP-4,z*s,.24,7.94);
   round(gilt,x,TOP-.29,z*s,.31,.18);
   round(white,x,y,z*s,.26,.84);lights.push([x-.2,y,z*s,1.3]);
  }
 }
 disc(dark,x-.19,y,0,.88);
 for(const r of [.38,.72,.88])disc(gilt,x-.21,y,0,r,true);
 const iris=batch(root);
 for(let j=0;j<12;j++){
  const a=tau*j/12;
  iris.box(glass,x-.24,y+.53*Math.cos(a),.53*Math.sin(a),.093,.27,.088,a);
 }
 const dial=iris.finish();
 box(white,x-.26,y,0,.07,.32,.32,Math.PI/4);
 // Far-off roofs extend below the rim, behind the last walkable balcony.
 for(const s of [-1,1]){
  for(let j=0;j<19;j++){
   const X=86+Math.cos(j*3.2)*7,Z=s*(12+j*1.36),h=3.1*Math.sin(j*4+s)-3.1;
   round(slate,X,h-9,Z,1.86,18);
   round(dark,X,h+1.97,Z,2,4,true);
   round(gilt,X,h,Z,1.98,.09);
   for(let k=0;k<3;k++)box(gilt,X-1.86,h-.9-1.95*k,Z,.15,.91,.43);
  }
 }
 return elevation=>{
  const n=Math.round(T.MathUtils.clamp((elevation+1.16)/2.75,0,1)*12);
  dial.geometry.setDrawRange(0,n*36);
 };
}
