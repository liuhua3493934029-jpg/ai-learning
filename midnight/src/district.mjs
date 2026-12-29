// Each rectangle is [west,east,north,south,top]. The very same list builds
// visible paving, Rapier support and the traveller's contact-shadow height.
import * as T from '../preflight/package/build/three.module.js';
import {districtRain,wetPaving} from './district-weather.mjs';
import {orrery,towerTrim} from './district-court.mjs';
import {buildInvertedVista} from './inverted-vista.mjs';
import {batch,halos,tau} from './station-art.mjs';

const H=1.12,GATE=19.2,PERIOD=6;
const floors=[
 [14,20,-3.75,3.75,0],[14,18.8,-7.16,-3.75,0],
 ...Array.from({length:8},(_,k)=>[20+k*.36,20+(k+1)*.36,-2.6,2.6,.14*(k+1)]),
 [22.88,26.6,-2.6,9,H],[26.6,38.5,2.72,9,H],
];
export function heightAt({x,z}){
 return floors.find(([a,b,c,d])=>x>=a&&x<b&&z>=c&&z<=d)?.[4]??0;
}
export function gateHeight(t){
 // The high part of the cycle leaves time to release and freeze the gate.
 const p=T.MathUtils.clamp(Math.min(t,PERIOD-t)/2.2,0,1);
 return 3.12*p*p*(3-2*p);
}

const gold=0xc69758,lit=0xffdd91,stone=0x455371,iron=0x202a40,blue=0x92ebff;
export function buildDistrict(scene,R,world,field,quarter=false,birds=false,tower=false,finale=false){
 const root=new T.Group(),gate=new T.Group(),bell=new T.Group();
 scene.add(root);root.add(gate,bell);
 const vista=buildInvertedVista(root,field);
 if(tower){vista.position.x=finale?99:69;vista.position.y-=7.85;}
 else if(quarter)vista.position.x+=birds?53:19;
 const art=batch(root),bars=batch(gate),chime=batch(bell);
 const {box,round,beam,disc}=art;
 const lights=[],paving=batch(root);
 districtRain(root,field);
 function solid(x,y,z,w,h,d){
  return world.createCollider(R.ColliderDesc.cuboid(w*.5,h*.5,d*.5).setTranslation(x,y,z));
 }
 function block(c,x,y,z,w,h,d){box(c,x,y,z,w,h,d);solid(x,y,z,w,h,d);}
 for(const [a,b,c,d,h] of floors){
  const x=(a+b)/2,z=(c+d)/2,w=b-a,depth=d-c;
  solid(x,h-.5,z,w,1,depth);
  box(iron,x,h-3.53,z,w,7,depth);
  const nx=Math.ceil(w/.93),nz=Math.ceil(depth/.62);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const col=new T.Color(0x465370).multiplyScalar(.71+.27*Math.sin(i*52+j*33));
   paving.box(col,a+(i+.5)*w/nx,h-.05,c+(j+.5)*depth/nz,w/nx-.011,.098,depth/nz-.011);
  }
  if(w<.4)box(gold,a+.036,h,z,.05,.012,depth);
 }
 // The tower occupies the inside of the L. Nothing walkable cuts through it.
 block(0x334057,29.05,H+1.1,-.17,4.9,2.2,5.78);
 block(0x37425d,33.5,H+.56,.08,4,1.12,5.26);
 for(const [x,z,w,d] of [[13.84,-5.55,.32,3.7],[16.4,-7.3,4.9,.27],[19,-5.45,.4,3.6],
   [16.5,3.87,5,.24],[21.2,2.72,3.34,.24],[21.2,-2.72,3.34,.24],
   [24.75,-2.72,3.86,.24],[22.77,5.86,.22,6.5],[29,9.11,12.4,.22],
   [35.24,.12,.39,4.87]]){
  solid(x,3.3,z,w,8.6,d);
 }
 // An open, railed belvedere ends at the brink. The side court is optional.
 function rail(x,z,X,Z){
  const len=Math.hypot(X-x,Z-z);
  const w=Math.abs(X-x)||.17,d=Math.abs(Z-z)||.17;
  block(stone,(x+X)/2,H+.15,(z+Z)/2,w,.3,d);
  solid((x+X)/2,H+.61,(z+Z)/2,w,1.06,d);
  box(gold,(x+X)/2,H+1.13,(z+Z)/2,w,.07,d);
  const n=Math.ceil(len/.34);
  for(let i=0;i<=n;i++)box(iron,x+(X-x)*i/n,H+.68,z+(Z-z)*i/n,.056,.86,.056);
 }
 if(!quarter)rail(38.4,2.8,38.4,8.92);
 rail(35.04,8.92,38.4,8.92);rail(35.4,2.8,38.4,2.8);
 // The open arch and the moving iron grille have separate hulls.
 for(const s of [-1,1]){
  block(stone,GATE,2.72,s*2.8,.7,5.44,2.14);
  for(const y of [.18,.46,2.93,3.14,5.27])box(0x788099,GATE,y,s*2.83,1.03,.14,2.21);
  round(0x54617a,GATE-.41,1.62,s*1.99,.205,2.95);
  for(const y of [.43,2.88])round(gold,GATE-.41,y,s*1.99,.247,.118);
  round(iron,GATE,6.53,s*2.8,1.14,2.24,true);
 }
 block(iron,GATE,4.29,0,.72,2.19,3.49);
 for(let i=0;i<18;i++){
  const arch=j=>[GATE-.415,2.31+1.57*Math.sin(j*Math.PI/18),1.78*Math.cos(j*Math.PI/18)];
  beam(i%3===1?0xb89970:0x7b8090,arch(i),arch(i+1),.16);
 }
 for(let i=-6;i<=6;i++){
  bars.box(iron,0,1.6,i*.277,.107,3.18,.071);
  bars.box(gold,0,.36,i*.277,.124,.1,.095);
 }
 for(const y of [.16,1.39,2.98])bars.box(gold,0,y,0,.13,.074,3.5);
 for(const r of [.57,.49,.18])bars.disc(lit,-.095,1.48,0,r,true);
 for(let i=0;i<8;i++)bars.box(gold,-.083,1.48,0,.045,1.02,.04,i*tau/16);
 bars.finish();
 const grille=solid(GATE,1.59,0,.18,3.18,3.48);
 const dial=new T.Group();root.add(dial);dial.position.set(GATE-.49,4.44,0);
 const wheel=batch(dial);
 wheel.disc(iron,0,0,0,.78);
 for(const r of [.78,.67,.25])wheel.disc(lit,-.04,0,0,r,true);
 for(let k=0;k<16;k++){
  const a=k*tau/16;
  wheel.box(gold,-.035,.8*Math.cos(a),.8*Math.sin(a),.12,.19,.122,a);
 }
 wheel.box(blue,-.091,.18,0,.1,.91,.06);wheel.finish();
 field.register({id:'grille',position:{x:GATE,y:1,z:0},length:PERIOD,loop:true,
  canSample(next,prior,hero){
   // Never lower onto an occupant, even when jumping or entering from the rear.
   if(Math.abs(hero.x-GATE)>.51||Math.abs(hero.z)>2.1)return true;
   return gateHeight(next)>=gateHeight(prior)||gateHeight(next)>hero.y+1;
  },
  sample(t){
   gate.position.set(GATE,gateHeight(t),0);grille.setTranslation({x:GATE,y:gate.position.y+1.59,z:0});
   dial.rotation.x=-t*tau/PERIOD;
  }});
 // A hanging bell overlooking the city. Its last stroke releases the sky passage in the quarter build.
 const bx=36.58,bz=5.94;
 for(const s of [-1,1]){
  block(stone,bx,H+1.99,bz+s*1.65,.46,3.98,.46);
  for(const y of [H+.18,H+3.55,H+3.91])box(gold,bx,y,bz+s*1.65,.61,.12,.61);
  round(iron,bx,H+4.65,bz+s*1.65,.43,1.44,true);
 }
 block(iron,bx,H+3.87,bz,.52,.32,3.38);
 bell.position.set(bx,H+3.75,bz);
 solid(bx,H+3.06,bz,1.21,1.43,1.45);
 for(const [y,r,h,c] of [[-.26,.075,.55,gold],[-.58,.38,.24,gold],[-.73,.43,.106,0xffcf7d],
  [-.85,.45,.16,0xb77945],[-.971,.479,.081,0xb98048],[-1.05,.51,.09,0xbe8340],
  [-1.13,.564,.078,gold],[-1.198,.608,.072,0x885439],[-1.27,.68,.088,lit],[-1.42,.127,.25,gold]]){
  chime.round(c,0,y,0,r,h);
 }
 chime.finish();
 const halo=new T.Group();root.add(halo);halo.position.set(bx-.36,H+2.75,bz);
 const ring=batch(halo);
 ring.disc(blue,0,0,0,1.12,true);
 for(let i=0;i<12;i++){
  const a=tau*i/12;
  ring.box(lit,0,Math.cos(a),Math.sin(a),.08,.164,.053,a);
 }
 ring.finish();
 bell.name='streetBell';
 const bellPoint={x:bx,y:H+1.6,z:bz};
 field.register({id:'bell',position:bellPoint,length:2.4,sample(t){
  bell.rotation.x=.64*Math.sin(t*Math.PI*1.25)*Math.sin(t*Math.PI/2.4);
  halo.rotation.x=t*Math.PI/2.4;halo.scale.setScalar(.77+.36*t/2.4);
 }});
 // Keep the completed lock at its physical end stop. Only the free
 // bell and its halo can turn again, with no repeat of the unlock cue.
 field.register({id:'bellEcho',position:bellPoint,
  canSample:()=>field.get('bell').time>=2.4,
  sample(t){
   if(!t)return;
   bell.rotation.x=.26*Math.sin(t*tau/2.4);
   halo.rotation.x=Math.PI+t*tau/9;
  }});
 function lamp(x,y,z){
  solid(x,y+1.35,z,.14,2.7,.14);
  round(iron,x,y+1.35,z,.057,2.7);
  round(gold,x,y+2.56,z,.21,.116);
  round(lit,x,y+2.84,z,.155,.47);
  round(iron,x,y+3.23,z,.29,.34,true);
  lights.push([x-.15,y+2.85,z,.94]);
 }
 for(const [x,z] of [[15.13,-2.97],[17.86,2.99],[14.55,-6.62]])lamp(x,0,z);
 for(const [x,z] of [[23.37,-1.94],[23.47,7.94],[27.32,3.27],[31.39,8.46],[37.94,3.34],[37.94,8.44]])lamp(x,H,z);
 // Inlaid brass line turns through the dogleg and ends under the suspended bell.
 for(const sign of [-1,1]){
  const v=sign*.17;
  box(gold,16.99,.004,v,5.97,.007,.026);
  box(gold,23.76+v/2,H+.004,v,1.76+v,.007,.026);
  box(gold,24.64+v,H+.004,2.97,.026,.007,5.94-2*v);
  box(gold,30.61+v/2,H+.004,5.94-v,11.94-v,.007,.026);
 }
 towerTrim(art);
 orrery(root,art,solid,field);
 wetPaving(paving.finish().material,lights);
 art.finish();halos(root,lights);
 let saved=0,strokes=0;
 function checkpoint(walker){
  const p=walker.pose();
  if(!p.grounded||p.up<0)return;
  const which=p.x>23.4&&p.y>1.9?2:p.x>8&&p.x<18?1:0;
  if(which>saved){
   saved=which;
   walker.checkpoint(which===1?{x:9,y:.93,z:0}:{x:24.45,y:H+.93,z:.15});
  }
 }
 function hint(p,coarse){
  const key=coarse?'「流动」':'E';
  if(p.x<13.72)return '钟匠街  ·  左侧星仪，前方铁闸';
  if(p.z<-3.65&&p.x<19)return '按住'+key+' 拨动星仪  ·  松开定格';
  if(p.x<19.65){
   if(gate.position.y>=2.03)return field.get('grille').direction?'松开，让铁闸停在高处':'穿过铁闸，沿金线登阶';
   return '按住'+key+' 让铁闸升起，抬高后松开';
  }
  if(p.x<26.4&&p.z<3.35)return '沿金线登阶，在月纹墙前右转';
  if(!field.get('bell').near)return '沿露台走向悬钟';
  return field.get('bell').time>=2.4?'钟声响了  ·  抬头看倒悬的街道':'按住'+key+'，让悬钟敲响';
 }
 function update(camera,p,audio){
  // The gatehouse sits behind the train and the bridge. Only the distant
  // skyline needs a separate cutoff, since the tower masks it on approach.
  root.visible=camera.position.x>-28;
  vista.visible=camera.position.x>12;
  const count=Math.floor((field.get('bell').time+.4)/.8);
  if(count>strokes){audio.chime?.();strokes=count;}
 }
 return {heightAt,checkpoint,hint,update,state:()=>({lift:gate.position.y,gate:field.get('grille'),orrery:field.get('orrery'),bell:field.get('bell'),saved})};
}
