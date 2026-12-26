// The platform looks straight down the square towards the tower.
// Gameplay hulls stay low/simple. Decorative stone/glass/metal are batched.
import * as T from '../preflight/package/build/three.module.js';

import {makeSigns,clockHands} from './plaza-signs.mjs';
import {wetStone,addHalos} from './plaza-lights.mjs';

export function buildPlaza(scene,R,world,{arrival=false,city=false,field}={}){
 const signs=arrival?makeSigns(scene,field):null;
 const palette={
  wet:new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.59}),
  stone:new T.MeshStandardMaterial({vertexColors:true,metalness:.025,roughness:.87}),
  slate:new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.12}),
  bronze:new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.34}),
  luminous:new T.MeshBasicMaterial({vertexColors:true}),
  beacon:new T.MeshBasicMaterial({vertexColors:true,fog:false}),
 };
 // Bake the shared, periodic puddle/grain field once. On screen it's one fetch.
 const wetSize=128,wetPixels=new Uint8Array(wetSize*wetSize*4);
 const fract=v=>v-Math.floor(v);
 const hash=(x,z)=>fract(Math.sin(x*127.1+z*311.7)*43758.5453);
 function noise(x,z,period){
  const i=Math.floor(x),j=Math.floor(z),u=fract(x),v=fract(z);
  const t=u*u*(3-2*u), f=v*v*(3-2*v);
  const x0=i%period,z0=j%period,x1=(i+1)%period,z1=(j+1)%period;
  return (hash(x0,z0)*(1-t)+hash(x1,z0)*t)*(1-f)+(hash(x0,z1)*(1-t)+hash(x1,z1)*t)*f;
 }
 for(let z=0;z<wetSize;z++)for(let x=0;x<wetSize;x++){
  const i=4*(z*wetSize+x);
  wetPixels[i]=255*noise(8*x/wetSize,8*z/wetSize,8);
  wetPixels[i+1]=255*noise(44*x/wetSize,44*z/wetSize,44);wetPixels[i+3]=255;
 }
 const wetField=new T.DataTexture(wetPixels,wetSize,wetSize);
 wetField.wrapS=wetField.wrapT=T.RepeatWrapping;wetField.magFilter=T.LinearFilter;
 wetField.minFilter=T.LinearMipmapLinearFilter;wetField.generateMipmaps=true;wetField.needsUpdate=true;
 palette.wet.addEventListener('dispose',()=>wetField.dispose());
 palette.wet.onBeforeCompile=shader=>{
  shader.uniforms.wetField={value:wetField};
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vStreet;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvStreet=position;');
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 vStreet;\nuniform sampler2D wetField;')
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 wetSample=texture2D(wetField,vStreet.xz*vec2(.221,.325)).rg;
    float streetTop=step(-.022,vStreet.y);
    float wetPatch=smoothstep(.46,.64,wetSample.r);
    roughnessFactor=mix(roughnessFactor,.26,wetPatch*streetTop*.76);
    diffuseColor.rgb*=1.+streetTop*((wetSample.g-.5)*.10-wetPatch*.23);
    diffuseColor.rgb+=vec3(.028,.037,.073)*streetTop*wetPatch;
   `);
 };
 palette.wet.customProgramCacheKey=()=>'wet-street-baked-v7';
 const lanterns=[[-10.8,-2.9],[-8.1,3.8],[-4.7,-3.2],[-1.35,2.72],[-.75,-2.75],[6.55,2.35],[6.55,-2.35],[12.05,3.4]];
 if(arrival){wetStone(palette.wet,lanterns);addHalos(scene,lanterns);}
 const copper=new T.Color(0xcf804e), wash=new T.Color(0x665a9c);
 const parts=new Map(Object.keys(palette).map(k=>[k,[]]));
 const bounds=new T.Matrix4(), quat=new T.Quaternion();
 const loc=new T.Vector3(),sc=new T.Vector3(1,1,1);
 let seed=211;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sharedBox=new T.BoxGeometry(1,1,1);
 const sharedRound=new T.CylinderGeometry(1,1,1,12);
 function add(geo,kind,color,position,rotation=[0,0,0],scale=[1,1,1]){
  quat.setFromEuler(new T.Euler(...rotation));loc.fromArray(position);sc.fromArray(scale);bounds.compose(loc,quat,sc);
  const copy=geo.index?geo.toNonIndexed():geo.clone();
  copy.applyMatrix4(bounds);
  parts.get(kind).push([copy,new T.Color(color)]);
 }
 function box(kind,col,x,y,z,sx,sy,sz,ay=0){add(sharedBox,kind,col,[x,y,z],[0,ay,0],[sx,sy,sz]);}
 function pillar(kind,col,x,y,z,r,h){add(sharedRound,kind,col,[x,y,z],[0,0,0],[r,h,r]);}
 function collision(x,y,z,xw,yh,zd){world.createCollider(R.ColliderDesc.cuboid(xw/2,yh/2,zd/2).setTranslation(x,y,z));}
 function pool(cols){return cols[Math.floor(random()*cols.length)];}
 const masonry=[0x454b5f,0x4a5264,0x535563,0x404b62,0x40495a,0x555367];
 // Staggered pavers; patches and metal drains give the stone believable scale.
 function pavement(a,b,depth){
  const count=Math.ceil(depth/.58);
  for(let iz=0;iz<count;iz++){
   const z=(iz-(count-1)*.5)*.56;
   for(let x=a+.43-(iz%2)*.29;x<b+.33;x+=.86){
    const l=Math.max(a,x-.42),r=Math.min(b,x+.42);if(r-l<.09)continue;
    box('wet',pool(masonry),(l+r)*.5,-.049+random()*.009,z,r-l,.086,.54);
   }
  }
  box('stone',0x303646,(a+b)/2,-.53,0,b-a,.92,depth);
  box('stone',0x4b4d5d,(a+b)/2,-.36,depth/2-.10,b-a,.18,.23);
  box('stone',0x4b4d5d,(a+b)/2,-.36,-depth/2+.10,b-a,.18,.23);
  collision((a+b)/2,-.4,0,b-a,.8,depth);
 }
 pavement(-12,0,9.9);pavement(6,14,8);
 function shapeFor(w,h,rise){
  const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-rise);
  s.quadraticCurveTo(w*.53,h-rise*.35,0,h);
  s.quadraticCurveTo(-w*.53,h-rise*.35,-w/2,h-rise);s.lineTo(-w/2,0);return s;
 }
 const local=(cx,cz,a,x,z)=>[cx+x*Math.cos(a)+z*Math.sin(a),cz-x*Math.sin(a)+z*Math.cos(a)];
 function facadeBox(kind,col,cx,cz,a,x,y,z,w,h,d){
  const [X,Z]=local(cx,cz,a,x,z);box(kind,col,X,y,Z,w,h,d,a);
 }
 function lancet(cx,y,cz,a,w,h,bright=true,glass=0xcea172){
  const s=shapeFor(w,h,w*.54);
  let g=new T.ShapeGeometry(s,8);
  add(g,'stone',0x9a9392,[cx,y,cz],[0,a,0]);g.dispose();
  const q=shapeFor(w*.81,h*.925,w*.44);g=new T.ShapeGeometry(q,8);
  const [ax,az]=local(cx,cz,a,0,.014);
  add(g,'luminous',bright?glass:(arrival?0x283b55:0x456077),[ax,y+.055,az],[0,a,0]);g.dispose();
  facadeBox('bronze',0x5a4144,cx,cz,a,0,y+h*.4,.03,w*.055,h*.775,.02);
  facadeBox('bronze',0x5a4144,cx,cz,a,0,y+h*.49,.03,w*.81,.032,.02);
  facadeBox('stone',0x8a7e80,cx,cz,a,0,y-.037,.051,w*1.12,.074,.14);
 }
 function storefront(x,z,a,w,d,type){
  const front=d*.5;
  const paint=[0x366665,0x8b3e48,0x34516a][type];
  const frame=(kind,col,u,y,f,W,H,D)=>facadeBox(kind,col,x,z,a,u,y,front+f,W,H,D);
  const [X,Z]=local(x,z,a,0,front+.14);
  signs.stamp(X,1.21,Z,a,w-.30,2.34,type);
  for(const side of [-1,1]){
   frame('bronze',paint,side*(w/2-.19),1.18,.15,.13,2.36,.16);
   for(const y of [.18,2.25])frame('bronze',0xcca575,side*(w/2-.19),y,.15,.18,.07,.21);
   frame('bronze',paint,side*w*.137,1.01,.14,.078,1.92,.094);
   frame('bronze',paint,side*w*.29,.48,.185,w*.265,.073,.24);
  }
  frame('slate',paint,0,2.41,.14,w,.12,.32);
  frame('bronze',0xd9ae70,0,2.36,.31,w,.036,.045);
  // Keep the arcaded stair unobstructed. Striped awnings face the south side.
  if(x<-9){
   // Darker side streets at the threshold. The upper lights remain visible.
   frame('bronze',paint,0,2.15,.168,w-.40,.25,.04);
   for(let k=-3;k<=3;k++){
    const [u,v]=local(x,z,a,k*.38,front+.194);
    add(sharedBox,'bronze',0xdbb77d,[u,2.15,v],[0,a,.785],[.083,.083,.023]);
   }
   for(const side of [-1,1])for(let k=0;k<5;k++){
    const u=side*w*.29;
    frame('slate',paint,u,.58+.135*k,.161,w*.235,.126,.043);
   }
  }
  if(z>0&&type!==2){
   for(let k=-5;k<=5;k++){
    const [u,v]=local(x,z,a,k*w*.085,front+.51);
    const col=k%2?paint:0xc3a07f;
    add(sharedBox,'slate',col,[u,2.045,v],[.15,a,0,'YXZ'],[w*.086,.043,.77]);
    frame('slate',col,k*w*.085,1.939,.88,w*.086,.106,.04);
   }
   frame('bronze',0xc2966c,0,1.885,.88,w*.94,.024,.05);
  }
  if(type===2&&z>0){
   frame('bronze',0xb59061,-.95,2.91,.68,.058,.07,1.18);
   frame('bronze',0xb59061,-.95,2.764,1.02,.055,.33,.06);
   const [u,v]=local(x,z,a,-.95,front+1.02);
   signs.stamp(u,2.36,v,-Math.PI/2,.70,.70,3);
   const hoop=new T.TorusGeometry(.35,.026,5,28);
   add(hoop,'bronze',0xc09661,[u,2.36,v],[0,-Math.PI/2,0]);hoop.dispose();
  }
 }
 function building(x,z,a,w,h,d,i){
  const near=arrival && (x<0 || (city && x>14 && x<19));
  facadeBox('stone',pool(masonry),x,z,a,0,h*.5,0,w,h,d);
  // Base plinth, vertical corner quoins and a bay setback produce layered street silhouettes.
  const belt=near?(h+2.68)*.5-.21:arrival?h*.64:h*.46;
  for(const f of [.12,.65,belt,h-.23,h-.12]){
   facadeBox('stone',f<1?0x697282:0x798295,x,z,a,0,f,d*.5+.02,w+.115,.10,.16);
  }
  for(const s of [-1,1]){
   for(let y=.22;y<h-.2;y+=.37){
    facadeBox('stone',pool(masonry),x,z,a,s*(w/2-.09+(y%.74)*.055),y,d*.5+.02,.27,.24,.15);
   }
  }
  const type=i%3;
  const glass=type===1?0xd6a16e:type===2?0xaa835b:0xe5b88b;
  for(let floor=near?1:0;floor<3;floor++){
   for(const k of (type===1&&floor===2?[-.58,.58]:[-1,0,1])){
    if(floor===0&&k===0)continue;
    const [X,Z]=local(x,z,a,k*w*.285,d*.5+.027);
    const bottom=near?2.68+(floor-1)*(h-2.67)*.5:.75+floor*(h-.8)/3;
    lancet(X,bottom,Z,a,w*.18,Math.min(1.02,h*.23),floor===0?(i+k)%3!==0:(i+k+floor)%4===0,glass);
   }
  }
  if(near)storefront(x,z,a,w,d,(i+(z>0?0:1))%3);
  else{
   const [doorX,doorZ]=local(x,z,a,0,d*.5+.12);
   lancet(doorX,.08,doorZ,a,type===1?1.55:1.21,1.92,type===1,0xd3a26e);
   for(const sign of [-1,1]) {
    facadeBox('stone',0x77717d,x,z,a,sign*.73,.93,d*.5+.095,.13,1.84,.27);
    facadeBox('bronze',0x594754,x,z,a,sign*.23,.09,d*.5+.27,.52,.16,.35);
   }
   if(type===1){
    for(let k=0;k<9;k++){
     const [X,Z]=local(x,z,a,(k-4)*w*.094,d*.5+.46);
     add(sharedBox,'slate',[0x403449,0x534253][k%2],[X,2.16,Z],[.20,a,0],[w*.096,.057,.68]);
     facadeBox('slate',k%2?0x584658:0x48394e,x,z,a,(k-4)*w*.094,2.078,d*.5+.76,w*.096,.12,.025);
    }
   }else if(type===2){
    for(const k of [-1,1])facadeBox('bronze',0x626070,x,z,a,k*.48,h*.68,d*.5+.17,.62,.19,.28);
    facadeBox('bronze',0x9b805d,x,z,a,.71,2.69,d*.5+.22,.046,.044,.37);
    facadeBox('bronze',0x6f5355,x,z,a,.71,2.49,d*.5+.38,.32,.29,.065);
    facadeBox('luminous',0xdcb678,x,z,a,.71,2.49,d*.5+.415,.16,.034,.008);
   }
  }
  // The paired angled roof planes fold over a stepped masonry shell.
  for(const side of [-1,1]){
   const tilt=side*.63;
   const ly=h+.38, lz=side*d*.28;
   const [X,Z]=local(x,z,a,0,lz);
   const roofRot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt));
   const e=new T.Euler().setFromQuaternion(roofRot);
   add(sharedBox,'slate',pool([0x29324c,0x392d44,0x313b55]),[X,ly,Z],[e.x,e.y,e.z],[w+.24,.127,d*.73]);
  }
  if(arrival){
   // Side gables close the triangular voids under each pair of pitched planes.
   const wedge=new T.Shape();
   wedge.moveTo(-d*.5,0);wedge.lineTo(d*.5,0);wedge.lineTo(0,d*.35);wedge.closePath();
   for(const side of [-1,1]){
    const [u,v]=local(x,z,a,side*w*.5,0);
    const sideWall=new T.ShapeGeometry(wedge);
    add(sideWall,'stone',0x3c485f,[u,h-.12,v],[0,a+side*Math.PI/2,0]);sideWall.dispose();
   }
   facadeBox('bronze',0xbaa885,x,z,a,0,h+.93,0,w+.18,.061,.105);
   facadeBox('stone',0x414960,x,z,a,0,-7.8,0,w,15.6,d);
   // Visible gable ends on arrival and when turning back from the bridge.
   if(near&&i!==1){
    const side=i===0?-1:1;
    const X=x+side*(w*.5+.009),orient=side*Math.PI/2;
    for(const u of [-.5,.5]){
     for(const y of [.58,2.73,4.11]){
      if(y>h-1)continue;
      lancet(X,y,z+u,orient,.62,y===.58?1.47:.97,(u>0)===(y===2.73),0xe3af77);
     }
    }
    for(const y of [.18,2.17,2.32,h-.17])box('stone',0x8a8381,X,y,z,.16,.089,d+.04);
    for(const u of [-1,1])box('stone',0x60687a,X,h*.5,z+u*1.24,.134,h,.16);
    const rosette=new T.RingGeometry(.224,.257,16);
    add(rosette,'luminous',0xbb935d,[X,h+.192,z],[0,orient,0]);rosette.dispose();
   }
   if(near&&i===1){
    for(const f of [4.02,4.44])facadeBox('bronze',0x996e50,x,z,a,0,f,d*.5+.28,w*.9,.046,.054);
    for(let k=-7;k<=7;k++)facadeBox('bronze',0x565066,x,z,a,k*w*.063,4.23,d*.5+.28,.038,.42,.038);
    facadeBox('stone',0x5d6175,x,z,a,0,3.99,d*.5+.146,w*.94,.096,.363);
   }
  }else{
   const roofTip=shapeFor(w*.98,h*.36,w*.46);
   const roofMesh=new T.ShapeGeometry(roofTip,5);const [px,pz]=local(x,z,a,0,d*.5+.03);
   add(roofMesh,'slate',0x34394d,[px,h-.09,pz],[0,a,0]);roofMesh.dispose();
  }
  facadeBox('stone',0x524d5d,x,z,a,-w*.31,h+.62,-d*.05,.36,1.02,.42);
  facadeBox('stone',0x746d76,x,z,a,-w*.31,h+1.09,-d*.05,.46,.13,.52);
  if(Math.abs(z)<8&&x<15)collision(x,h*.5,z,Math.abs(Math.sin(a))>.7?d:w,h,Math.abs(Math.sin(a))>.7?w:d);
 }
 for(const [side,a] of [[-1,0],[1,Math.PI]]){
  const depths=[[4.0,5.8],[3.35,7.3],[3.68,5.15]];
  for(let i=0;i<3;i++)building(-10.7+i*3.9,side*(6.4+(i%2)*.16),a,...depths[i],2.8,i);
 }
 for(const [x,z,w,h] of [[12,-5.4,4.1,7.2],[14,5.8,4.4,7.9],[18,-5.8,5.4,9.4],[20,5,4.2,7.1],[23,-9,5.7,11.0],[26,9,6.2,10.1],[31,-12,5.1,14.3],[35,9,6.9,14.1],[38,-6,4.5,10.6]]){
  if(city&&x>14)continue;
  building(city&&x===14?12:x,z,-Math.PI/2,w,h,3.8,Math.round(x));
 }
 if(city){
  // Porters’ court below and the gabled row beyond the turn at the tower.
  building(16.5,-8.65,0,5.15,7.9,2.9,2);
  building(16.5,5.33,Math.PI,5.15,6.9,2.9,1);
  building(21.2,-4.33,0,4.3,8.5,3.3,1);
  building(21.2,4.33,Math.PI,4.3,7.3,3.3,2);
  // Keep the upper row's thresholds flush with the new landing.
  const raised=[...parts.values()].map(group=>[group,group.length]);
  for(const [x,h] of [[24.65,8.3],[28.72,6.6],[32.8,8.1]])building(x,10.92,Math.PI,4.04,h,3.4,Math.round(x));
  building(25,-5.05,0,3.6,7.65,4.55,2);
  building(33.44,-.18,Math.PI/2,4.68,7.8,3.9,1);
  for(const [group,start] of raised)for(let i=start;i<group.length;i++)group[i][0].translate(0,1.12,0);
 }
 function post(x,z,h=2.8){
  if(arrival){
   const iron=0x344458,gold=0xa58152;
   for(const [y,r,height,col] of [[.08,.166,.16,iron],[.29,.115,.28,iron],[.44,.13,.048,gold],[.53,.09,.14,iron],[1.51,.055,2.04,iron],[2.38,.099,.07,gold],[2.56,.07,.26,iron],[2.68,.147,.058,iron],[3.1,.227,.041,gold],[3.33,.041,.17,gold]]){
    pillar('bronze',col,x,y,z,r,height);
   }
   for(const [top,bottom,height,y,col,kind] of [[.18,.129,.39,2.894,0xffd28b,'luminous'],[.08,.255,.15,3.19,iron,'bronze'],[.21,.064,.116,2.61,iron,'bronze']]){
    const piece=new T.CylinderGeometry(top,bottom,height,6);
    add(piece,kind,col,[x,y,z]);piece.dispose();
   }
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3;
    add(sharedBox,'bronze',iron,[x+.157*Math.sin(a),2.89,z+.157*Math.cos(a)],[.13,a,0,'YXZ'],[.018,.414,.022]);
   }
   return;
  }
  pillar('bronze',0x34283a,x,h*.5,z,.043,h);
  pillar('stone',0x686576,x,.15,z,.137,.3);
  pillar('bronze',0x766052,x,h-.14,z,.16,.10);
  box('luminous',0xf2bf84,x,h+.075,z,.20,.32,.20);
  const roof=new T.ConeGeometry(.26,.24,4);
  add(roof,'bronze',0xa07553,[x,h+.34,z],[0,Math.PI/4,0]);roof.dispose();
  for(const sx of [-1,1])for(const sz of [-1,1]){
   box('bronze',0x5c493c,x+sx*.106,h+.075,z+sz*.106,.024,.365,.024);
  }
 }
 for(const [x,z] of lanterns)post(x,z);
 // One shallow stair and arcade form a real playable side alcove.
 for(const [x,y,z,w,h,d] of [[-6.45,.072,-4.1,2.01,.144,.62],[-6.45,.146,-4.59,2.01,.292,.52]]){
  box('stone',0x626677,x,y,z,w,h,d);
  box('wet',0x55596e,x,y+h*.5,z,w+.04,.029,d+.04);
  collision(x,y,z,w,h,d);
 }
 for(const off of [-.83,.83]){
  pillar('stone',0x686678,-6.45+off,1.37,-4.71,.116,2.16);
  box('bronze',0x5a4855,-6.45+off,2.48,-4.71,.27,.16,.25);
  box('stone',0x847d84,-6.45+off,.355,-4.71,.28,.13,.30);
 }
 let trim= new T.Shape();
 trim.moveTo(-1.04,0);trim.lineTo(-.85,0);trim.quadraticCurveTo(-.781,.46,0,.82);
 trim.quadraticCurveTo(.781,.46,.85,0);trim.lineTo(1.04,0);
 trim.quadraticCurveTo(.93,.60,0,1.045);trim.quadraticCurveTo(-.93,.60,-1.04,0);
 const arcade=new T.ExtrudeGeometry(trim,{depth:.19,steps:1,bevelEnabled:false,curveSegments:9});
 add(arcade,'stone',0x9b8a83,[-6.45,2.53,-4.79]);arcade.dispose();
 if(!arrival){
  for(let k=0;k<6;k++){
   const x=-6.45+(k-2.5)*.195,y=2.58+.41*Math.sin((k+1)*Math.PI/7);
   box('bronze',0x5b4b54,x,y,-4.60,.046,1.29,.048);
  }
  const smallDial=new T.CircleGeometry(.235,24);
  add(smallDial,'luminous',0xd7a56a,[-6.45,2.01,-4.535]);smallDial.dispose();
  for(const l of [[-.042,.13,.018,.22],[.037,.032,.112,.022]])box('bronze',0x4e3d45,-6.45+l[0],2.01+l[1],-4.523,l[2],l[3],.015);
 }else{
  signs.stamp(-6.45,2.83,-4.546,0,.68,.68,3);
  for(const side of [-1,1])box('bronze',0xb58960,-6.45+side*.46,2.74,-4.61,.036,.49,.046);
 }
 // Cut masonry and bolted channels frame the actual opening. Nothing extends across it.
 for(const [x,dir] of [[-.085,-1],[6.085,1]]){
  for(const side of [-1,1]){
   const z=side*1.65;
   pillar('stone',0x5b6175,x+dir*.25,0,z,.25,.89);
   box('bronze',0x968278,x+dir*.25,.465,z,.37,.072,.37);
   box('luminous',0xcfaa82,x+dir*.25,.54,z,.16,.103,.16);
   box('stone',0x424d65,x+dir*.64,.086,z,.46,.2,.38);
  }
  for(let k=-4;k<=4;k++){
   const z=k*.377;
   box('stone',pool(masonry),x+(k%2)*.035,-.155,z,.22,.305,.337);
   box('stone',0x9a909c,x-dir*.08,-.117,z,.033,.012,.277);
  }
 }
 for(const [x,z,a] of [[-9.7,4.57,.12],[-3.7,-4.49,0],[-2.2,4.47,-.08],[10.4,3.58,0]]){
  for(const side of [-1,1])facadeBox('bronze',0x514452,x,z,a,side*.50,.18,0,.065,.36,.30);
  for(const slat of [-1,0,1])facadeBox('bronze',0x71605c,x,z,a,0,.385,slat*.084,1.21,.047,.072);
 }
 // Feature lamps use textured ground pools without realtime shadows.
 const gCan=document.createElement('canvas');gCan.width=gCan.height=64;
 const ctx=gCan.getContext('2d');const grad=ctx.createRadialGradient(32,32,1,32,32,31);
 [[0,'rgba(255,193,127,.47)'],[.26,'rgba(216,148,87,.30)'],[.65,'rgba(214,166,97,.1)'],[1,'rgba(255,163,84,0)']].forEach(([v,c])=>grad.addColorStop(v,c));
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const pools=new T.InstancedMesh(new T.PlaneGeometry(2.1,4.0),new T.MeshBasicMaterial({map:new T.CanvasTexture(gCan),transparent:true,opacity:.67,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,blending:T.AdditiveBlending}),8);
 const o=new T.Object3D();o.rotation.x=-Math.PI/2;
 lanterns.forEach(([x,z],i)=>{o.position.set(x,.003,z);o.updateMatrix();pools.setMatrixAt(i,o.matrix);});
 if(arrival)pools.material.opacity=.32;
 scene.add(pools);
 // Clock tower has a legible silhouette and hands even without postprocessing.
 const tx=29.2,tz=-.85,face=-Math.PI/2,fc=[tx-2.17,13.6,tz];
 box('stone',0x4b5368,tx,7.75,tz,4.15,15.5,4.82);
 box('stone',0x5c6275,tx,11.0,tz,4.46,.28,5.12);
 box('stone',0x6c7082,tx,15.55,tz,4.64,.43,5.2);
 for(const [x,z] of [[tx-2.0,tz-2.2],[tx-2.0,tz+2.2],[tx+2.0,tz-2.2],[tx+2.0,tz+2.2]]){
  box('stone',0x575870,x,9,z,.59,17,.63);
  const roof=new T.ConeGeometry(.57,2.8,4);add(roof,'slate',0x343b55,[x,18.0,z],[0,Math.PI/4,0]);roof.dispose();
 }
 const crown=new T.ConeGeometry(3.7,6.0,4);
 add(crown,'slate',0x41405b,[tx,18.45,tz],[0,Math.PI/4,0]);crown.dispose();
 if(arrival){
  box('stone',0x36415d,tx,-9,tz,4.15,18,4.82);
  box('stone',0x4d596d,tx,.057,tz,4.75,.36,5.31);
  for(const side of [-1,1]){
   box('stone',0x475067,tx-1.97,-7.02,tz+side*2.33,.72,14.06,.62);
   // Piers run down into the fog. Keep the physical chasm entirely open.
   box('stone',0x3c485e,6.75,-8,side*2.66,1.17,15.4,1.39);
   box('stone',0x566076,6.75,-.82,side*2.66,1.38,.35,1.6);
  }
  box('stone',0x36445d,10.4,-8,0,8.1,15.23,7.83);
  bossDisk(2.05,.17,'bronze',0xdeaa64);
  signs.stamp(fc[0]-.227,fc[1],fc[2],face,3.86,3.86,3,true);
  signs.finish();
  for(const k of [-2,-1,0,1,2]){
   lancet(fc[0]-.17,5.43,tz+k*.755,face,.52,4.49,true,k%2?0xe0a261:0x916e57);
   lancet(fc[0]-.17,.45,tz+k*.755,face,.51,4.43,true,k%2?0x956558:0xd79c58);
  }
  for(const side of [-1,1]){
   const x=tx-2.04,z=tz+side*2.2;
   box('beacon',0xaa8860,x-.34,9.28,z,.042,12.15,.056);
   for(const y of [3,8.4,11.14,15.64,16.88])box('bronze',0xd7b372,x,y,z,.86,.217,.86);
  }
 }else{
  bossDisk(1.68,.17,'bronze',0x9f715b);
  bossDisk(1.5,.207,'beacon',0xb97751);
  bossDisk(1.37,.232,'stone',0x3c3545);
  for(let k=0;k<12;k++){
   const angle=k*Math.PI/6;
   facePiece(Math.sin(angle)*1.18,Math.cos(angle)*1.18,.253,.062,.20,angle,'beacon',0xdab085);
  }
  bossDisk(.10,.28,'beacon',0xffd69c);
 }
 // The plaza and the bank facing the tower share one visible skyline.
 // Use the sightline at street level, not the unreachable 13 m pin.
 clockHands(scene,fc[0]-(arrival?.227:.28),fc[1],fc[2],face,arrival?3.86:2.7,
  field,'plazaClock',{x:6,y:1,z:0});
 function bossDisk(radius,raised,mat,col){
  const c=new T.CircleGeometry(radius,48);add(c,mat,col,[fc[0]-raised,fc[1],fc[2]],[0,face,0]);c.dispose();
 }
 function facePiece(u,v,f,w,h,angle,mat,col){
  add(sharedBox,mat,col,[fc[0]-f,fc[1]+v,fc[2]+u],[angle,face,0],[w,h,.017]);
 }

 // The roof and crown read as a clockmaker's landmark, even in silhouette.
 const needle=new T.ConeGeometry(.74,4.25,8);
 add(needle,'slate',0x526079,[tx,22.7,tz],[0,0,0]);needle.dispose();
 pillar('bronze',0xcfa979,tx,24.85,tz,.053,.86);
 const sphere=new T.SphereGeometry(.14,8,6);
 add(sphere,'beacon',0xe4bb89,[tx,25.22,tz]);sphere.dispose();
 const outer=new T.TorusGeometry(2.05,.072,5,52);
 add(outer,'bronze',0xa58577,[fc[0]-.11,fc[1],fc[2]],[0,face,0]);outer.dispose();
 for(const sign of [-1,1]){
  for(let k=0;k<3;k++){
   box('stone',0x8c827f,tx-2.22,12.0+k*.24,tz+sign*1.78,.23,.13,.34);
   box('stone',0x535d75,tx-2.20,14.95-k*.31,tz+sign*1.87,.19,.14,.30);
  }
 }
 // Suspended clockwork breaks the skyline, separate from the physical bridge path.
 const gear=new T.TorusGeometry(1.02,.073,5,22);
 const axle=new T.Group();axle.position.set(21.2,11.2,4.1);
 axle.rotation.set(.19,-.96,-.32);scene.add(axle);
 // The teeth and rim have a common local axis and one bronze draw.
 parts.set('plazaGear',[]);
 add(gear,'plazaGear',0x7a665b,[0,0,0]);
 for(let k=0;k<14;k++){
  const phi=k*Math.PI/7;
  add(sharedBox,'plazaGear',k%3?0x84716a:0xb09b7d,
   [1.04*Math.sin(phi),1.04*Math.cos(phi),0],[0,0,-phi],[.17,.22,.16]);
 }
 gear.dispose();

 // Brass linkage and two buttress pairs visually separate the clock from the residential facades.
 for(const k of [-1,1]){
  const pillarX=tx-1.98,pillarZ=tz+k*2.34;
  box('stone',0x62677d,pillarX,5.25,pillarZ,.8,10.5,.43);
  box('stone',0x7a798a,pillarX-.08,8.5,pillarZ,.95,.26,.61);
  const lancetX=fc[0]-.1;
  lancet(lancetX,10.11,tz+k*1.34,face,.48,1.21,false);
 }
 for(const cy of [5.2,8.0,10.4,15.2])box('stone',0x626781,tx-2.03,cy,tz,.42,.23,4.84);
 const depths=[[-19,5.3,17],[-16.5,-8.9,12],[38,18,14],[43,-17,18],[48,8,12],[51,-20,11]];
 for(const [x,z,height] of depths){
  if(city||arrival && x<0)continue;
  box('slate',0x333c58,x,height*.46-2,z,5.4,height*.92,5.1);
  const mesh=new T.ConeGeometry(4.1,height*.34,4);
  add(mesh,'slate',0x3d4361,[x,height-1.3,z],[0,Math.PI/4,0]);mesh.dispose();
 }
 let triangles=0;
 for(const [key,all] of parts){
  if(!all.length)continue;
  let size=0;for(const [g] of all)size+=g.getAttribute('position').array.length;
  const p=new Float32Array(size),n=new Float32Array(size),c=new Float32Array(size);
  let offset=0;
  const baked=new T.Color();
  for(const [g,col] of all){
   const a=g.getAttribute('position').array,b=g.getAttribute('normal').array;
   p.set(a,offset);n.set(b,offset);
   for(let i=0;i<a.length;i+=3){
    baked.copy(col);
    if(key==='wet'&&b[i+1]>.5){
     let warmth=0;
     for(const [x,z] of lanterns){
      const dx=(a[i]-x)*.55,dz=(a[i+2]-z)*.57;
      const w=Math.max(0,1-dx*dx-dz*dz);warmth=Math.max(warmth,w*w);
     }
     baked.lerp(wash,.09+Math.max(0,.07*Math.sin(a[i]*1.1+a[i+2])));
     baked.lerp(copper,warmth*.46);
     baked.multiplyScalar(.94+.06*Math.sin(a[i]*19.3+a[i+2]*18.7)**2);
    }
    c[offset+i]=baked.r;c[offset+i+1]=baked.g;c[offset+i+2]=baked.b;
   }
   offset+=a.length;g.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(n,3));
  geo.setAttribute('color',new T.BufferAttribute(c,3));geo.computeBoundingSphere();triangles+=size/9;
  if(key==='plazaGear'){
   const rotor=new T.Mesh(geo,palette.bronze);rotor.name=key;axle.add(rotor);
   field?.register({id:key,position:{x:7.5,y:1,z:1},range:17,
    sample(t){rotor.rotation.z=t*Math.PI/6;}});
  }else scene.add(new T.Mesh(geo,palette[key]));
 }
 sharedBox.dispose();sharedRound.dispose();
 return {triangles};
}
