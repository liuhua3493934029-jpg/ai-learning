// The train moves for the shot, while all physical hulls stay at the berth.
// Walking begins only after the two transforms agree.
import * as T from '../preflight/package/build/three.module.js';
import {batch,velvet,halos,tau} from './station-art.mjs';
import {buildGorge} from './viaduct.mjs';
export const STATION=Object.freeze({
 cabinX:-34.25,floorY:0,doorX:-31.68,doorHalfWidth:.81,
 platformNear:-31.65,plazaEdge:-12,spawn:Object.freeze({x:-33.24,y:.93,z:0}),
});
const brass=0xc99555,bright=0xffda98,iron=0x273142,plum=0x722e43,wood=0x603735;
const sides=[-1,1];

function train(cabin,hull){
 const {box,round,disc,beam,finish}=batch(cabin);
 const x=STATION.cabinX, wall=STATION.doorX;
 const lights=[];
 function panel(c,...args){box(c,...args);hull(...args);}
 panel(wood,x,-.14,0,5.25,.28,7.6);
 panel(0x493039,x,3.04,0,5.25,.18,7.6);
 panel(0x1a343b,x-2.56,1.5,0,.14,3,7.6);
 for(const sign of sides){
  panel(0x203640,x,1.5,sign*3.75,5.15,3,.14);
  panel(0x1d3640,wall,1.5,sign*3.53,.14,3,.36);
  // Solid waist, lintel and glazed pane share a continuous collision hull.
  hull(wall,1.5,sign*2.08,.14,3,2.54);
  box(wood,wall,.40,sign*2.08,.14,.8,2.54);
  box(wood,wall,2.68,sign*2.08,.14,.64,2.54);
  if(sign<0)box(0x23424b,wall,1.57,-2.08,.14,1.59,2.54);
  for(const [y,w,c] of [[.20,.11,brass],[.71,.05,brass],[.79,.12,0x7b4b39],[2.39,.05,brass],[2.51,.12,wood],[2.59,.036,brass],[2.89,.12,0x9b5838]]){
   box(c,-31.78,y,sign*2.10,.16,w,2.55);
  }
  for(const z of [.87,3.33]){
   box(wood,-31.79,1.46,sign*z,.15,2.91,.13);
   box(brass,-31.875,1.46,sign*z,.028,2.91,.033);
  }
  for(let i=0;i<5;i++){
   const z=sign*(1.18+i*.46);
   box(0x452837,-31.756,.441,z,.02,.379,.407);
   box(0x87503c,-31.77,.445,z,.015,.318,.35);
   if(sign<0){
    box(0x152531,-31.76,1.57,z,.05,1.32,.4);
    disc(brass,-31.8,1.53,z,.11,true);
   }
  }
  panel(plum,-34.71,.29,sign*2.96,3.35,.58,.85);
  panel(0x4d2938,-34.71,.84,sign*3.28,3.35,.79,.23);
  for(let k=0;k<10;k++){
   box(0x873847,-36.18+.327*k,.91,sign*3.121,.299,.65,.13);
   box(brass,-36.18+.327*k,.94,sign*3.05,.027,.026,.025);
  }
  box(brass,-34.71,1.25,sign*3.21,3.45,.05,.39);
  box(brass,-34.71,.49,sign*2.526,3.35,.027,.03);
  for(const z of [1.13,3.39]){
   const Z=z*sign;
   box(0x503541,-32.03,2.69,Z,.23,.48,.22);
   round(bright,-32.12,2.68,Z,.108,.32);
   for(const y of [2.51,2.85])round(brass,-32.12,y,Z,.145,.055);
   lights.push([-32.24,2.68,Z,.64]);
  }
  for(const z of [.56,.61,.73])box(brass,x,.011,z*sign,5.08,.006,z===.61?.042:.014);
  for(let i=0;i<13;i++)box(0x995a42,-36.52+i*.38,.011,sign*.67,.069,.009,.069,0,.785);
  box(brass,x,2.91,1.16*sign,5.17,.08,.062);
 }
 for(const a of [0,1,2])box(0x884d3a,-36.4+a*1.88,2.91,0,.11,.095,7.48);
 box(0x5b2237,x,.005,0,5.12,.01,1.53);
 box(wood,wall,2.68,0,.155,.64,1.62);
 for(const y of [2.4,2.88])box(brass,-31.775,y,0,.066,.045,1.65);
 for(const r of [.213,.16,.095])disc(brass,-31.79,2.637,0,r,true);
 for(let k=0;k<12;k++){
  const a=k*tau/12;
  box(bright,-31.8,2.64+.129*Math.cos(a),.129*Math.sin(a),.025,.045,.013,a);
 }
 beam(bright,[-31.8,2.64,0],[-31.8,2.77,0],.018);
 for(const z of [-2.03,0,2.03]){
  round(brass,x,2.898,z,.26,.094);round(bright,x,2.834,z,.2,.06);
  lights.push([x,2.75,z,.8]);
 }
 finish();halos(cabin,lights);
 const draw=sides.map(s=>velvet(cabin,s));
 const doors=sides.map(s=>{
  const leaf=new T.Group();cabin.add(leaf);
  const {box,disc,finish}=batch(leaf);
  box(0x285052,-31.56,1.18,0,.072,2.36,.81);
  for(const v of [-.36,.36])box(brass,-31.606,1.18,v,.028,2.35,.025);
  for(const y of [.13,.84,2.24])box(brass,-31.606,y,0,.03,.024,.74);
  box(0x182737,-31.605,1.51,0,.025,1.09,.55);
  for(const v of [-.28,.28])box(brass,-31.626,1.51,v,.02,1.16,.025);
  for(const y of [.94,2.08])box(brass,-31.627,y,0,.02,.027,.58);
  for(const r of [.20,.176,.072])disc(brass,-31.63,1.54,0,r,true);
  box(bright,-31.64,1.54,0,.021,.89,.009);
  box(brass,-31.65,1.10,-s*.302,.053,.37,.033);
  finish();return leaf;
 });
 return {doors,setCurtain(t){draw.forEach(fn=>fn(t));}};
}

// Project the two rows of gaslights into the wet pavers. Ripples break
// up the elongated reflections without a second camera or render target.
function wetPlatform(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 paving;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\npaving=position;');
  shader.fragmentShader='varying vec3 paving;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=paving.xz;
   vec2 ray=q-cameraPosition.xz;
   float grain=fract(sin(dot(floor(q*vec2(73.,38.)),vec2(6.39,16.37)))*287.21);
   float ripple=sin(q.x*32.+cos(q.y*27.))*.065+grain*.11-.055;
   float wet=sin(4.*q.y+.5*sin(5.*q.x))+sin(3.*q.x+q.y*2.)+ripple;
   vec2 virtualPoint=q+ray*2.52/max(.48,cameraPosition.y);
   float dx=mod(virtualPoint.x+32.12,4.24)-2.12;
   float dz=abs(virtualPoint.y+ripple*1.7)-1.73;
   float shine=1./(1.+dx*dx*1.35+dz*dz*17.);
   float glossy=smoothstep(-1.25,.87,wet);
   outgoingLight*=.78+.14*grain;
   outgoingLight+=vec3(.025,.044,.077)*glossy;
   outgoingLight+=vec3(.62,.294,.091)*shine*shine*(.42+.9*glossy)*(.59+grain*.65)
    *smoothstep(-32.,-30.,virtualPoint.x)*(1.-smoothstep(-13.,-11.,virtualPoint.x));
   #include <opaque_fragment>`);
 };
}

function platform(parent,hull){
 const {box,beam,round,finish}=batch(parent);
 const lights=[];
 const paving=batch(parent);
 const width=STATION.plazaEdge-STATION.platformNear,mid=STATION.plazaEdge-width/2;
 hull(mid,-.37,0,width,.74,4.6);
 box(iron,mid,-.394,0,width,.74,4.6);
 for(let i=0;i<25;i++)for(let j=-3;j<=3;j++){
  const x=STATION.platformNear+width*(i+.5)/25,z=j*.646;
  const col=new T.Color([0x343e51,0x384255,0x364053,0x323e51][(i*i+3*j+21)%4]);
  const glow=Math.max(0,Math.cos((x+30)*tau/4.24));
  col.lerp(new T.Color(0xba7852),glow**2*(.06+.42*Math.abs(j/3)**2));
  paving.box(col,x,-.033,z,width/25-.014,.066,.63);
 }
 wetPlatform(paving.finish().material);
 for(const sign of sides){
  const z=2.18*sign;
  for(const k of [1.54,1.61])box(0xb19772,mid,.004,k*sign,width,.008,.021);
  hull(mid,.49,z,width,.98,.18);
  box(iron,mid,.12,z,width,.25,.28);
  box(brass,mid,.98,z,width,.064,.129);
  box(iron,mid,.91,z,width,.11,.1);
  for(let i=0;i<50;i++)box(iron,-31.44+i*.39,.564,z,.047,.738,.05);
  for(let i=0;i<24;i++){
   const x=-31.16+i*.807;
   box(0x82604d,x,.56,z,.376,.376,.04,0,0,.785);
   box(iron,x,.56,z-sign*.028,.294,.294,.033,0,0,.785);
  }
  for(let i=0;i<5;i++){
   const x=-30+i*4.24, y=i<3?3.58:3.12;
   hull(x,y/2,z,.24,y,.28);
   round(0x34435b,x,y/2,z,.139,y);
   for(const h of [.23,.96,1.08,y-.34,y-.18,y]){
    round(h===y?0xa2744c:0x695453,x,h,z,.179,.086);
   }
   round(iron,x,y+.19,z,.16,.43,true);
   const lz=sign*1.73;
   box(brass,x,2.94,sign*1.969,.052,.056,.56);
   beam(iron,[x,2.47,z],[x,2.94,lz],.05);
   round(0x241e30,x,2.83,lz,.235,.286,true);
   round(0xffda8a,x,2.51,lz,.147,.389);
   for(const h of [2.32,2.70])round(brass,x,h,lz,.19,.05);
   for(const s of sides)box(iron,x+.093*s,2.51,lz-sign*.113,.022,.41,.023);
   lights.push([x-.13,2.52,lz-sign*.095,1.06]);
   if(i<3){
    beam(iron,[x,2.98,z],[x,3.88,sign*1.29],.081);
    for(let k=0;k<6;k++){
     const at=n=>[x,3.47+1.12*Math.sin(n*tau/24),z*Math.cos(n*tau/24)];
     beam(0x74584b,at(k),at(k+1),.108);
    }
   }
  }
  box(iron,-26.56,3.55,z,10.12,.105,.21);
  for(let i=0;i<5;i++){
   const a=(i+.5)*tau/20;
   hull(-26.56,3.5+1.16*Math.sin(a),2.24*sign*Math.cos(a),10.12,.18,.68);
   box(0x2a364a,-26.56,3.5+1.16*Math.sin(a),2.24*sign*Math.cos(a),10.12,.075,.75,sign*Math.atan(.52/Math.tan(a)));
  }
  for(const x of [-29.2,-22,-14])box(0x313f58,x,-6.22,z*.69,.95,11.8,1.08);
 }
 box(0xac8159,-31.47,.01,0,.132,.02,4.42);
 finish();halos(parent,lights);
}

export function makeStation(scene,R,world,field){
 const group=new T.Group(),cabin=new T.Group();
 group.name='Midnight terminus';scene.add(group);group.add(cabin);
 function hull(x,y,z,w,h,d){
  return world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
 }
 const landing=new T.Group(),gorge=new T.Group();
 group.add(landing,gorge);
 platform(landing,hull);
 buildGorge(gorge,field);
 const {doors,setCurtain}=train(cabin,hull);
 const gate=hull(STATION.doorX,1.18,0,.12,2.36,STATION.doorHalfWidth*2);
 hull(STATION.doorX,2.68,0,.15,.64,1.62);
 hull(-31.665,-.065,0,.24,.13,1.56);
 let enabled=true;
 function setDoor(t){
  t=T.MathUtils.clamp(t,0,1);
  doors.forEach((leaf,i)=>leaf.position.z=(i?1:-1)*(.405+.825*t));
  if(enabled!==(t<.99)){enabled=t<.99;gate.setEnabled(enabled);}
 }
 setDoor(0);setCurtain(1);
 // Long viaducts have oversized bounding spheres. Cull their actual bounds
 // after docking, including when the player walks backwards or turns around.
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 const zones=[cabin,landing,gorge].map(zone=>({zone,bounds:new T.Box3().setFromObject(zone).expandByScalar(1.2)}));
 function cull(camera){
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {zone,bounds} of zones)zone.visible=frustum.intersectsBox(bounds);
 }
 return {group,cabin,setDoor,setCurtain,cull,setOffset(offset){cabin.position.z=offset;}};
}
