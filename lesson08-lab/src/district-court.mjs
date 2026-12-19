import * as T from '../preflight/package/build/three.module.js';
import {batch,tau} from './station-art.mjs';

// A small optional clockwork model in a recess off the gate approach.
export function orrery(parent,art,solid,field){
 const {box,disc,round}=art;
 const x=18.14,z=-5.39;
 const brass=0xc69866,stone=0x3e4a61,slate=0x19273e,gold=0xffd183;
 box(stone,19.11,2.59,z,.73,5.21,3.8);
 box(slate,18.72,2.26,z,.07,4.18,3.1);
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  round(0x54637d,18.63,2.36,z+s*1.38,.15,4.7);
  for(const y of [.22,.38,3.39,3.58,4.2])round(brass,18.63,y,z+s*1.38,.188,.09);
 }
 for(const y of [.3,3.86,4.07])box(brass,18.6,y,z,.16,.077,3.3);
 for(const r of [1.25,1.19,.81])disc(0x896547,18.62,1.97,z,r,true);
 for(let i=0;i<24;i++){
  const a=i*tau/24;
  box(gold,18.61,1.97+1.02*Math.cos(a),z+1.02*Math.sin(a),.065,i%6?.14:.25,.04,a);
 }
 for(const [r,y,h,c] of [[.68,.105,.21,stone],[.61,.245,.08,brass],[.48,.49,.45,slate],
   [.55,.74,.11,stone],[.42,.818,.07,brass],[.19,.96,.26,0x946c4b]]){
  round(c,x,y,z,r,h);
 }
 solid(x,1.22,z,1.1,2.44,1.2);
 const model=new T.Group();parent.add(model);model.position.set(x,1.94,z);
 const arm=batch(model);
 for(const r of [.74,.69,.33])arm.disc(gold,0,0,0,r,true);
 arm.beam(brass,[0,-.77,0],[0,.77,0],.04);
 arm.beam(brass,[0,0,-.77],[0,0,.77],.04);
 for(const [r,y,c] of [[.183,0,0x9ae4ff],[.097,.72,0xffcc83],[.072,-.34,0xf5eee3]]){
  arm.round(c,0,y+.093,0,r,.186,true);
  arm.box(c,0,y-.039,0,r*1.4,.116,r*1.4,0,.785);
 }
 arm.finish().material.side=T.DoubleSide;
 field.register({id:'orrery',position:{x,y:1.56,z},length:8,loop:true,sample(t){
  model.rotation.x=-t*tau/8;
  model.rotation.y=.63*Math.sin(t*tau/4);
 }});
}

// The mural on the plinth echoes the skyline seen around the corner.
// All the glass and filigree share the street's vertex-colour batch.
export function towerTrim({box,round,beam,disc}){
 const gold=0xc9955a,light=0xffda8b,dark=0x17233a,brass=0x99704a;
 const edge=0x67718a;
 const x=26.5,y=2.23,z=-.14;
 for(const v of [1.26,1.49,3.12,3.33]){
  box(edge,x,v,z,.21,.125,5.76);
  box(gold,x-.11,v+.049,z,.036,.028,5.76);
  box(edge,29.05,v,2.75,5.18,.125,.157);
  box(gold,29.05,v+.049,2.84,5.18,.028,.033);
 }
 for(let k=-2;k<=2;k++){
  box(dark,x+.064,y,z+k*1.1,.086,1.53,1.04);
  box(dark,29.05+k*.94,y,2.728,.9,1.52,.055);
  for(const u of [-.32,0,.32]){
   const s=(k+u*3)%2===0?1:-1;
   const h=.31+.29*Math.sin(k+u*8)**2;
   const v=y+s*(.72-h*.5);
   const f=z+k*1.1+u;
   const c=s<0?0x466481:0x755c51;
   box(c,x-.007,v,f,.032,h,.283);
   box(c,x-.009,v-s*h*.5,f,.041,.185,.185,Math.PI/4);
   box(light,x-.034,v,f,.014,.105,.052);
   box(brass,29.05+k*.94+u,y,2.768,.034,1.5,.017);
   box(k%2?0x487587:0xc68d51,29.05+k*.94+u,y,2.793,.143,.54,.023);
  }
  if(k===0)continue;
  for(const sign of [-1,1]){
   const v=z+k*1.1+sign*.5;
   box(edge,x-.04,y,v,.104,1.67,.073);
  }
 }
 disc(dark,x-.07,y,z,.93);
 for(const r of [.93,.825,.49,.28])disc(gold,x-.09,y,z,r,true);
 for(let k=0;k<16;k++){
  const a=k*tau/16;
  box(light,x-.111,y+.66*Math.cos(a),z+.66*Math.sin(a),.037,k%4?.127:.26,.046,a);
 }
 disc(0x95e6ff,x-.11,y,z,.184);
 disc(dark,x-.12,y+.061,z+.064,.152);
 // Gatehouse lancets, illuminated in alternating shades of opal.
 for(const s of [-1,1]){
  const u=s*2.92;
  for(const k of [-1,0,1]){
   const v=u+k*.368,h=k?1.39:1.76;
   box(edge,18.827,1.71,v,.082,h+.16,.343);
   box(dark,18.768,1.71,v,.04,h,.303);
   box(k?0x678ba6:0xffbf76,18.744,1.71,v,.032,h-.15,.159);
   box(gold,18.728,1.71,v,.019,.225,.225,Math.PI/4);
   box(0x274363,18.712,1.71,v,.02,.145,.145,Math.PI/4);
  }
  for(const h of [.68,2.77])box(edge,18.77,h,u,.19,.1,1.38);
  for(const v of [2.41,3.51]){
   round(edge,18.64,4.2,s*v,.135,2.03);
   for(const h of [3.28,5.06])round(gold,18.64,h,s*v,.176,.115);
  }
  for(const r of [.387,.29])disc(gold,18.78,4.18,u,r,true);
  for(let j=0;j<4;j++)box(0x9f8873,18.75,4.18,u,.07,.724,.039,j*Math.PI/4);
  // Side doors on the former blank ends of the bridge houses.
  const side=s<0?-3.28:3.53;
  for(const v of [10.49,11.85,13.2]){
   box(0x30364a,v,1.51,side,.96,3.01,.135);
   for(const j of [-1,1]){
    box(gold,v+j*.46,1.53,side-s*.084,.036,3.02,.026);
    box(0xb47a4c,v+j*.192,1.87,side-s*.073,.34,1.36,.055);
   }
   for(const h of [.21,1.21,2.21,2.67])box(brass,v,h,side-s*.122,.95,.054,.069);
  }
  box(0x3b394d,11.85,3.11,side-s*.2,4.05,.18,.61);
  box(gold,11.85,3.15,side-s*.5,4.05,.038,.048);
 }
 for(let i=0;i<9;i++){
  const x=31.59+i*.449;
  box(dark,x,1.66,2.74,.423,1,.1);
  box(gold,x,1.79,2.806,.173,.173,.033,0,0,.785);
 }
 // The bell shelter has peaked ironwork and a pendent blue crystal.
 for(const s of [-1,1]){
  for(const v of [3.32,4.65]){
   round(brass,36.58,v,5.94+1.65*s,.333,.098);
  }
  beam(gold,[36.29,5,5.94+s*1.72],[36.29,5.76,5.94],.084);
  beam(dark,[36.58,4.11,5.94+s*1.62],[36.58,4.99,5.94+s*.87],.144);
 }
 disc(light,36.23,5.34,5.94,.194,true);
 box(0xb8edff,36.22,5.34,5.94,.12,.17,.17,.785);
}
