// A distant, stopped district. Model it upright on a local street at y = 0,
// then turn the entire batch over at the end, including the clock hands.
import {batch, tau} from './station-art.mjs';

export function buildInvertedVista(parent,field) {
 const {box, round, disc, beam, finish} = batch(parent);
 const slate=0x111930, stone=0x33415e, edge=0x62779a, copper=0xab7746;
 const gold=0xffcf7e, ember=0xe4944c;
 const sides=[-1,1];

 function roof(x,y,z,r,h){
  round(slate,x,y+h/2,z,r,h,true);
  round(copper,x,y,z,r,.09);
  round(copper,x,y+h*.71,z,r*.32,.07);
  round(gold,x,y+h,z,.055*r,.21);
  // Metal ribs along the front facets of the slate roof.
  for(const i of [-1,0,1]){
   const a=i*tau/8;
   beam(i===0?edge:copper,[x-r*Math.cos(a),y,z+r*Math.sin(a)],[x,y+h,z],.035);
  }
 }

 // The lower cupola and four pinnacles frame the inverted dial.
 box(stone,51,4,0,3.8,8,3.8);
 for(const y of [1,3.5,7.7,8.05])box(edge,51,y,0,4.18,.18,4.18);
 for(const side of sides){
  const z=side*2.02;
  for(const x of [49.2,52.8]){
   round(stone,x,4,z,.42,8);
   round(edge,x,7.86,z,.52,.28);
   roof(x,8,z,.64,1.96);
   box(ember,x-.4,6.55,z,.04,1.4,.12);
  }
  for(const k of [.33,.9,1.47]){
   box(slate,49.08,2.27,k*side,.12,1.94,.45);
   box(k===.9?gold:ember,49,2.24,k*side,.05,1.54,.17);
  }
 }
 roof(51,8.19,0,2.51,3.43);
 round(slate,51,11.62,0,.22,.59);
 round(copper,51,11.94,0,.28,.08);
 round(copper,51,11.58,0,.057,1);
 round(gold,51,12.05,0,.125,.23);

 const cy=5.74;
 disc(slate,49,cy,0,1.87);
 disc(copper,48.98,cy,0,1.84,true);
 disc(gold,48.97,cy,0,1.64,true);
 disc(ember,48.97,cy,0,1.09,true);
 disc(copper,48.97,cy,0,.45,true);
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  beam(copper,[48.96,cy+.45*Math.cos(a),.45*Math.sin(a)],[48.96,cy+1.06*Math.cos(a),1.06*Math.sin(a)],.031);
 }
 for(let i=0;i<60;i++){
  const a=i*tau/60, hour=i%5===0;
  box(hour?gold:edge,48.94,cy+1.36*Math.cos(a),1.36*Math.sin(a),.045,hour?.38:.11,hour?.1:.045,a);
 }

 beam(gold,[48.87,cy,0],[48.87,cy+.93,-.01],.142);
 disc(gold,48.74,cy,0,.19);

 // A bridge spans the void, with twin iron ribs between masonry piers.
 box(stone,52,-2.64,0,4.85,5,4.14);
 round(slate,52,-4.96,0,2.12,4.74,true);
 for(const k of [-2.6,-4.86])box(edge,52,k,0,5.1,.24,4.42);
 box(stone,52,-.44,0,5,.9,37);
 box(edge,49.5,-.24,0,.3,.23,37);

 for(const side of sides){
  for(const start of [2,10]){
   let last;
   for(let i=0;i<=12;i++){
    const a=i*Math.PI/12;
    const next=[49.88,-4.4+3.54*Math.sin(a),side*(start+4-4*Math.cos(a))];
    if(i)beam(edge,last,next,.35);
    if(i%2===0)beam(stone,next,[49.88,-.25,next[2]],.43);
    last=next;
   }
   const z=side*(start+8);
   box(stone,52,-2.85,z,4.85,5,1.54);
   round(slate,52,-4.96,z,1.44,3.63,true);
   box(edge,52,-4.86,z,5.1,.24,1.87);
  }
  for(const k of [3,5.8,8.6,11.4,14.2,17]){
   const z=side*k;
   box(slate,49.63,1.76,z,.12,3.55,.12);
   round(copper,49.63,3.39,z,.34,.14);
   round(gold,49.63,3.8,z,.23,.68);
   round(slate,49.63,4.41,z,.43,.62,true);
   box(edge,49.63,.76,z,.09,.09,2.8);
  }
 }

 function belfry(x,z,h,r){
  round(stone,x,h/2,z,r,h);
  round(edge,x,h-.26,z,r*1.13,.38);
  roof(x,h,z,r*1.27,(2.14+Math.sin(z*3)*.71)*r);
  round(slate,x,h*.53,z,r*1.06,.29);
  for(const i of [-1,0,1]){
   const a=i*tau/8;
   for(const level of [.4,.77]){
    const light=Math.cos(z*4+i*2+level*3)>.28?slate:ember;
    box(light,x-r*Math.cos(a),h*level,z+r*Math.sin(a),.09,h*.22,.29,0,a);
   }
  }
 }
 for(const side of sides){
  for(const [k,h,r] of [[8,4,1.2],[10.6,8,1.88],[14,5,1.4],[17,7,1.75]]){
   belfry(52,side*k,h+side,r);
  }
 }
 // More distant silhouettes reach down through the gap beneath the arcade.
 for(const side of sides)box(slate,66,-1.15,side*22,10,2.4,24);
 for(const i of [-7,-6,-5,-4,-3,3,4,5,6,7]){
  const h=8+4*Math.cos(i*2.1);
  belfry(64+Math.sin(i)*2,i*4.46,h,1.46+.42*Math.sin(i*7));
 }

 const city=finish();
 const needle=batch(city);
 needle.beam(gold,[0,-.28,0],[0,1.48,-.14],.077);
 const hand=needle.finish();hand.position.set(48.9,cy,0);hand.name='vistaClock';
 function gear(x,y,z,r,n){
  const teeth=batch(city);
  teeth.disc(copper,0,0,0,r,true);
  teeth.disc(copper,0,0,0,r*.86,true);
  teeth.disc(gold,0,0,0,r*.23,true);
  for(let i=0;i<n;i++){
   const a=i*tau/n;
   const point=d=>[0,r*d*Math.cos(a),r*d*Math.sin(a)];
   teeth.box(copper,...point(.973),.17,r*.27,r*.14,a);
   if(i%3===0)teeth.beam(copper,point(.2),point(.9),r*.065);
  }
  const mesh=teeth.finish();mesh.position.set(x,y,z);
  return mesh;
 }
 const a=gear(47.8,10.71,3.39,.91,18);
 const b=gear(49,10.1,-5.07,1.36,24);
 const c=gear(46.8,11.86,-3.53,.55,12);
 field?.register({id:hand.name,position:{x:44,y:7,z:6},range:11,sample(t){
  hand.rotation.x=t*tau/60;
  a.rotation.x=t*tau/18;b.rotation.x=-t*tau/24;c.rotation.x=t*tau/12;
 }});
 city.position.set(0,14.5,6);
 city.rotation.x=Math.PI;
 return city;
}
