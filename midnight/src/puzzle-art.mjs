// Shared visual vocabulary: the bridge's violet dial follows a reversible
// object. A pair of amber pans marks the physical load on the transmission.
import {batch,tau} from './station-art.mjs';
import {plates,padHalf} from './works.mjs';
import {CENTRES} from './flight.mjs';
const gold=0xffc161,white=0xfff0c1,ink=0x182343,ice=0x78ebff,violet=0xd7a1ff;

export function diveGauge(root,farBird){
 const x=CENTRES[1]-.5,z=1.48;
 const face=batch(root),hand=batch(root),marker=batch(root),rest=batch(root);
 face.disc(ink,0,0,0,.43);
 for(const r of [.34,.44])face.disc(violet,-.02,0,0,r,true);
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  face.box(violet,-.04,.39*Math.cos(a),.39*Math.sin(a),.038,.135,.04,a);
 }
 hand.box(white,-.055,.14,0,.041,.31,.046);
 hand.box(white,-.055,0,0,.043,.09,.09,.785);
 const ring=face.finish(),needle=hand.finish();
 // Miniature of the diving wing. Keep the entire gauge above the lip:
 // the real wing disappears behind the nearer one at the bottom of the dive.
 const gauge=h=>3.12+.35*h;
 for(let j=0;j<21;j++){
  const y=gauge(-1.56+j*.25);
  rest.box(j===14?white:violet,x,y,z,.039,.049,j===14?.6:.075);
 }
 const feathers=batch(farBird);
 for(const s of [-1,1]){
  rest.box(gold,x,gauge(1.98),z+s*.37,.085,.22,.073);
  for(let j=0;j<3;j++){
   marker.beam(j?white:violet,[0,.012*j,.084*s*j],[0,.135+j*.035,s*(.26+.058*j)],.05);
   feathers.beam(j?violet:white,[-.85+.16*j,.043,s*.24],[-1.09+.15*j,.043,s*.93],.066);
  }
 }
 feathers.finish();
 rest.finish();
 const level=marker.finish();
 let prior=false;
 return (p,s,audio)=>{
  const d=s.dive,h=s.heights[1],aligned=Math.abs(h-1.98)<.075;
  ring.position.set(x,5.04,z);needle.position.copy(ring.position);
  needle.rotation.x=d.time*tau/3.6;
  level.position.set(x-.065,gauge(h),z);
  ring.material.color.set(aligned?0xffffff:0xe2cbff);
  if(d.near){
   document.body.classList.add('unwind');
   document.body.style.setProperty('--dive',100*(1-d.time/7.2)+'%');
   if(aligned&&!prior)audio.chime(659);
   if(prior&&!aligned)audio.chime(247);
  }
  prior=aligned;
 };
}

export function balanceTiles(root,art){
 const tiles=plates.map(([x,z],i)=>{
  const strips=batch(root),scale=batch(root);
  const X=i?98.65:88.07,Z=2.06;
  // An inset contact plate, outlined to its actual collision footprint.
  art.box(ink,x,.026,z,2*padHalf,.026,2*padHalf);
  for(const s of [-1,1]){
   strips.box(white,x,.049,z+s*(padHalf-.05),2*padHalf,.028,.08);
   strips.box(white,x+s*(padHalf-.05),.049,z,.08,.028,2*padHalf);
   // Boot soles and heels cast into the tile.
   strips.box(white,x+.095,.061,z+s*.206,.45,.031,.2,0,-s*.1);
   strips.box(white,x-.244,.061,z+s*.172,.15,.031,.18);
   strips.box(white,x+.344,.062,z+s*.237,.106,.025,.146);
   strips.box(gold,x+s*.084,.04,(z-padHalf+.22)/2,.051,.03,z-padHalf-.22);
   strips.box(gold,(x+X)/2,.047,z+s*.091,X-x,.042,.055);
  }
  for(let j=0;j<24;j++){
   const a=j*tau/24;
   strips.box(white,x+.78*Math.cos(a),.047,z+.78*Math.sin(a),.18,.04,.074,0,-a);
  }
  // The balance itself sits on the rail, outside the walkable opening.
  art.round(ink,X,1.3,Z,.121,2.6);
  art.round(gold,X,2.65,Z,.16,.25,true);
  scale.box(gold,0,0,0,.115,.083,1.48);
  scale.disc(white,-.092,0,0,.145);
  for(const s of [-1,1]){
   for(const u of [-1,1])scale.beam(white,[0,0,s*.64],[0,-.4,s*.64+u*.19],.029);
   scale.box(s>0?gold:ice,0,-.41,s*.64,.28,.11,.44);
  }
  const bar=scale.finish();bar.position.set(X,2.42,Z);
  return {bar,path:strips.finish()};
 });
 let previous=-1;
 return (s,audio)=>{
  tiles.forEach(({path,bar},i)=>{
   const on=s.plate===i;
   path.material.color.set(on?0x84ffff:0xffbf68);
   bar.rotation.x=on?.38:-.38;
  });
  if(s.plate!==previous){
   audio.ratchet();
   audio.chime(s.plate<0?247:523);
   previous=s.plate;
  }
 };
}

export function rackFace(deck,a,b){
 const x=(a+b)/2;
 deck.box(ink,x,-2.24,0,b-a-.04,3.68,3.54);
 for(const s of [-1,1]){
  const X=x+s*((b-a)/2-.02);
  for(let i=-3;i<=3;i++){
   deck.box(i%2?0x43557b:0x29395b,X,-2.18,i*.485,.025,3.66,.45);
  }
  for(const z of [-1.52,1.52]){
   deck.box(gold,X,-2.18,z,.05,3.75,.068);
   for(let j=0;j<12;j++)deck.box(white,X,-.55-j*.29,z*.89,.052,.06,.21);
  }
  // Same motif as the weight tile, visible even if the player passes it.
  for(const side of [-1,1]){
   deck.box(white,X+.052*s,-1.46,side*.148,.052,.31,.127,-side*.12);
   deck.box(gold,X+.052*s,-1.73,side*.134,.052,.11,.119);
  }
  for(const r of [.45,.78])deck.disc(gold,X+.07*s,-1.52,0,r,true);
  for(let j=0;j<12;j++){
   const a=j*tau/12;
   deck.box(j%3?gold:white,X+.05*s,-1.52+.77*Math.cos(a),.77*Math.sin(a),.093,.24,.094,a);
  }
 }
}
