// Non-playable skyline, visible through the moving window and from the platform.
// Its broken astrolabe is separate from the actual clock tower beyond the plaza.
import {batch,halos,tau} from './station-art.mjs';
import * as T from '../preflight/package/build/three.module.js';
export function buildGorge(parent,field){
 const {box,round,beam,finish}=batch(parent);
 const metal=0x23334f, gold=0xe1a15b, amber=0xffdb8e;
 const lights=[];
 const c=-34.25;
 let seed=4837;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 box(metal,c,-.91,-43,5.41,.79,98);
 for(const s of [-1,1])box(0x837885,c+s*1.43,-.376,-43,.13,.21,98);
 for(let i=0;i<13;i++){
  const z=-87+i*7.28;
  box(metal,c,-12,z,4.57,22,2.7);
  box(0x253350,c,-2,z,5.48,1.61,3.93);
  // Two lower lines of arches recede into the mist on the near side.
  round(0x233046,-30.47,-10.81,z,.37,20);
  if(i<12&&i%2===0){
   round(0x28314a,-30.47,-.11,z,.07,2.3);
   round(gold,-30.47,1.02,z,.192,.081);
   round(amber,-30.47,1.25,z,.137,.396);
   round(0x292a3f,-30.47,1.587,z,.223,.287,true);
   lights.push([-30.64,1.23,z,.91]);
  }
  box(metal,-30.47,-1.49,z,.54,.8,.72);
  round(gold,-30.47,-.94,z,.21,.09);
  round(amber,-30.47,-.73,z,.126,.38);
  round(0x40324a,-30.47,-.412,z,.242,.32,true);
  lights.push([-30.59,-.73,z,.95]);
  if(i===12)break;
  for(const [x,y] of [[-30.47,-1.55],[-21.08,-1.04]]){
   box(0x475675,x,y,z+3.64,.62,.44,7.31);
   if(x>-25){
    box(0x1c2842,x,y+.58,z+3.64,.13,.092,7.32);
    for(let j=0;j<10;j++)box(0x1d2e46,x,y+.42,z+.728*j,.084,.58,.07);
    round(0x475675,x,y+1,z,.121,1.64);
    round(amber,x,y+2.03,z,.16,.43);
    round(0x273248,x,y+2.36,z,.25,.27,true);
    lights.push([x-.17,y+2.04,z,.92]);
   }
   box(0x867063,x,y+.22,z+3.64,.66,.067,7.31);
   for(let j=0;j<8;j++){
    const at=k=>[x,y-4.65+4.37*Math.sin(k*tau/16),z+3.64-3.64*Math.cos(k*tau/16)];
    beam(metal,at(j),at(j+1),.45);
   }
   if(x>-25)box(metal,x,-14,z,1.36,24,1.03);
  }
 }
 // View from the open train door across the far edge of the landing.
 for(const z of [7.9,10.8,15.2])spire(-16-z*.38,z,z*.58,1.46);
 // Cathedral silhouettes: warm louvres punctuate the blue-black stone masses.

 function spire(x,z,h,r,inverted=false){
  const foot=inverted?21:-24,dir=inverted?-1:1;
  const stone=rand()>.5?0x243256:0x2c4165;
  box(stone,x,(h+foot)/2,z,r*1.64,Math.abs(h-foot),r*1.64);
  for(const y of [h,h-dir*.46,h-dir*2.44])box(0x586685,x,y,z,r*1.85,.18,r*1.85);
  if(inverted)box(0x1a2748,x,h-r*1.65,z,1.28*r,3.3*r,1.28*r);
  else round(0x182844,x,h+r*1.74,z,r*1.33,r*3.55,true);
  round(gold,x,h+dir*3.46*r,z,.039,1.25);
  for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
   if(i&&rand()<.46)continue;
   box(rand()>.33?0xf9b268:0x96d1ec,x-r*.83,h-dir*(1.37+i*2.07),z+j*r*.435,.06,i?.58:1.07,r*.14);
  }
 }
 for(let i=0;i<24;i++)spire(2+rand()*10,-65+i*2.35,rand()*12-3,.85+rand());
 for(let i=0;i<11;i++){
  const z=-54+i*4.3;
  if(Math.abs(z+23)>4.8)spire(-9-rand()*6,z,rand()*11-3,.68+rand()*.81);
 }
 for(let i=0;i<6;i++)spire(-5.3,-40+i*2.28,11+rand()*5,.55+rand()*.48,true);
 for(const side of [-1,1]){
  spire(-6.15,-23+side*4.82,6.18,1.22);
  spire(-7.5,-23+side*3.24,1.19,.91);
 }
 box(metal,-6.6,-1.7,-23,1.6,1,38);
 for(let i=0;i<8;i++)box(gold,-7.5,-1.4,-39+i*4.7,.15,.21,.16);
 // Suspended gear with an open centre and a detached segment.
 finish();halos(parent,lights);
 const rotor=batch(parent);
 const x=0,y=0,z=0;
 const ring=rotor.disc;
 ring(0xffba65,x,y,z,3.32,true);ring(0xf3be68,x-.03,y,z,2.94,true);
 ring(0x674955,x-.04,y,z,2.60,true);ring(amber,x-.05,y,z,.41,true);
 for(let i=0;i<48;i++){
  const a=i*tau/48,r=i>=15&&i<=19?3.88:3.43;
  const mark=(c,r,w,h)=>rotor.box(c,x-.09,y+r*Math.cos(a),z+r*Math.sin(a),.16,h,w,a);
  mark(0xb18464,r,.215,.36);
  mark(amber,2.73,i%4?.046:.128,i%4?.15:.48);
  if(i%8===0)mark(0xc78752,1.57,.074,2.21);
 }
 rotor.box(amber,x-.11,y+1.05,z,.14,2.62,.104);
 rotor.box(amber,x-.11,y+.49,z-.87,.13,2.17,.094,-1.05);
 const gear=rotor.finish();
 gear.name='gorgeGear';gear.position.set(-9.1,4.28,-23);
 field?.register({id:gear.name,position:{x:-22,y:1,z:-1.5},range:10,
  sample(t){gear.rotation.x=t*tau/28;}});
}

// Thin streaks lie in world space. The traveller can turn to see them from
// either side of the arcade. Local clocks move only nearby sections.
export function suspendedRain(scene,field){
 let seed=1255;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const positions=[],colors=[],sections=[];
 for(let j=0;j<12;j++){
  const x=-35+j*3.5;
  const drops=[];
  for(let i=0;i<110;i++){
   const X=x+3.5*rand(),z=(rand()-.5)*16;
   if((X<-21.5&&Math.abs(z)<(X<-31.5?4:2.36))||(X<-31.5&&z<0))continue;
   const y=rand()*7,h=.042+.15*rand()**2;
   drops.push({offset:positions.length,y,h,v:3.5+rand()*2.5});
   positions.push(X,y,z,X+.024*h,y+h,z+.19*h);
   const a=.21+rand()*.48;
   colors.push(.39*a,.77*a,a,.014,.043,.092);
  }
  sections.push({x,drops});
 }
 const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(positions,3);
 g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const rain=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.52,depthWrite:false}));
 scene.add(rain);
 for(const {x,drops} of sections){
  field.register({id:'mist'+x,position:{x:x+1.75,y:1,z:0},sample(t){
   for(const d of drops){
    const y=((d.y-t*d.v)%7+7)%7;
    p.array[d.offset+1]=y;p.array[d.offset+4]=y+d.h;
   }
   p.needsUpdate=true;
  }});
 }
 // Distant fixed rain rushing past the pane through parallax.
 const streaks=[];
 for(let i=0;i<1600;i++){
  const x=-30+rand()*16,y=rand()*16-7,z=-64+rand()*61;
  streaks.push(x,y,z,x,y+.05+rand()*.22,z+.032);
 }
 const far=new T.BufferGeometry();
 far.setAttribute('position',new T.Float32BufferAttribute(streaks,3));
 scene.add(new T.LineSegments(far,new T.LineBasicMaterial({color:0x93bce0,opacity:.43,transparent:true,depthWrite:false})));
}
