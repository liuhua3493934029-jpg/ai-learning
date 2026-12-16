// Pearl Sound: same radial frame, original wreck, arch, fish and dive path.
import * as T from './phase1/vendor/three.module.js';
import {createReef} from './vertical/reef.js';
import {coastTrial,surfaceOnly} from './vertical/shoal.js';
import {build} from './vertical/model.js';
const {sin,cos,PI,sqrt}=Math,TAU=2*PI,V=T.Vector3;
const sky=0x83e8df,white=0xfff3d4,ink=0x1b3c58,jade=0x1d9592,
 gold=0xffb747,coral=0xef503d,oak=0xa6603b,darkWood=0x64393a;
const SEA=9.96,surface=(x,z)=>sqrt(SEA*SEA-x*x-z*z)-SEA;

// Faceted beaches, leaves and fins share one opaque batch with kit parts.
// One optional batch for close-up fittings. Light baked once per batch.
function batch(){
 const b=build(),faces=[];
 function face(col,A,B,C,both=false){
  faces.push([col,A,B,C]);if(both)faces.push([col,A,C,B]);
 }
 function quad(col,A,B,C,D,both=false){face(col,A,B,C,both);face(col,A,C,D,both)}
 function finish(name,curved=false,under=false){
  const base=b.flush(),p=Array.from(base.attributes.position.array),c=Array.from(base.attributes.color.array),i=Array.from(base.index.array),rgb=new T.Color();
  base.dispose();
  for(const [col,...points] of faces){
   rgb.set(col);i.push(p.length/3,p.length/3+1,p.length/3+2);
   for(const point of points){p.push(...point);c.push(rgb.r,rgb.g,rgb.b)}
  }
  // Exact bend at sea level; extrusions stay plumb with local gravity.
  if(curved)for(let k=0;k<p.length;k+=3){
   // The western pier must stay outside the full circle swept by the
   // dive camera, including the maximum upward tilt just at the waterline.
   const x=p[k]-(p[k]<0?.326:0),z=p[k+2],s=1+p[k+1]/SEA;
   p[k]=x*s;p[k+1]=(SEA+surface(x,z))*s-SEA;p[k+2]=z*s;
  }
  const g=new T.BufferGeometry();g.setIndex(i);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  const n=g.attributes.normal,light=new V(-.59,1,.53).normalize(),normal=new V();
  for(let k=0;k<c.length;k+=3){
   normal.fromBufferAttribute(n,k/3);
   const d=Math.max(0,normal.dot(light)),up=Math.max(normal.y,0);
   const glow=under?.49+.59*d+.25*up:.54+.65*d+.13*up;
   c[k]*=glow;c[k+1]*=glow*(under?1.08:1);c[k+2]*=glow*(under?1.18:1.04);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.deleteAttribute('normal');g.computeBoundingSphere();
  const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));o.name=name;return o;
 }
 return {...b,finish,face,quad};
}
function pearlShoals(){
 const b=batch(),q=batch();
 // Distinct sandbars, strips of foam and deeper green water. Solid ribbon
 // geometry avoids another transparent surface over the dive aperture.
 function spit(x,z,w,h,curve,angle){
  const count=42;
  const point=(a,k,y)=>{
   const r=k*(1+.057*sin(4*a+.3)+.027*cos(9*a));
   const u=cos(a)*r*w+curve*sin(a)**2*r*r,v=sin(a)*r*h;
   return [x+u*cos(angle)-v*sin(angle),y,z+v*cos(angle)+u*sin(angle)];
  };
  const bands=[[1.04,-.05],[1,.009,0x2099a7],[.927,.011,0x43c9bc],[.867,.013,0x91e7cb],[.748,.027,0xffde9b],[.64,.075,0xffebc0],[.56,.087,0x8fb761],[.48,.119,0xa7d873]];
  for(let j=0;j<count;j++){
   const a=TAU*j/count,d=TAU*(j+1)/count;
   for(let k=1;k<bands.length;k++){
    const [r,y,col]=bands[k],[R,Y]=bands[k-1];
    b.quad(k===3&&j%8<5?0xe5ffe7:col,point(a,R,Y),point(a,r,y),point(d,r,y),point(d,R,Y));
   }
   b.face(0xa7d873,point(a,.48,.119),[x,.147,z],point(d,.48,.119));
   if(j%5===1){
    const [u,,v]=point(a,.585,0);
    b.rock(j%2?0x429b7a:0x5bbe76,u,.091,v,w*.29,w*.22,w*.245);
   }
   if(j%4===0)q.line(0xbdffea,point(a,1.068,.01),point(d,1.069,.01),.009);
  }
 }
 spit(-1.81,-.16,.73,1.21,.48,.092);
 spit(1.1,1.535,.42,.543,.075,.52);
 function palm(x,z,h,lean){
  const y=.103+h;
  b.line(oak,[x,.072,z],[x+lean*.32,y*.56,z],.032);
  b.line(0xb17840,[x+lean*.32,y*.56,z],[x+lean,y,z],.024);
  for(let j=0;j<8;j++){
   const a=j*2.4+h*7,L=(.42+.13*sin(2*j))*h,step=(u,height,w=0)=>[x+lean+L*u*cos(a)+w*sin(a),y+h*height,z+L*u*sin(a)-w*cos(a)];
   const start=step(0,0),left=step(.42,.086,-L*.194),right=step(.42,.086,L*.194),mid=step(.46,.15),end=step(1,-.23+.121*cos(a));
   for(const [side,col] of [[left,j%3?0x259168:0x3ab05e],[right,j%3?0x56bd58:0x9ad658]]){
    b.face(col,start,side,mid,true);b.face(col,mid,side,end,true);
   }
  }
  q.rock(0xffad4e,x+lean-.02,y-.051,z+.02,.079,.09,.08);
  q.rock(oak,x+lean+.021,y-.069,z-.02,.062,.081,.072);
 }
 palm(-1.87,-.717,.53,-.116);palm(-1.517,-.83,.46,.085);palm(-1.677,.572,.48,.14);
 palm(1.14,1.6,.338,.122);palm(.97,1.62,.254,-.043);
 for(const [x,z,h] of [[-2.14,.325,.27],[-2.177,-.54,.169],[-1.344,.84,.15],[1.19,1.31,.199],[1.324,1.304,.11],[.81,1.525,.116]]){
  b.rock(0x588684,x,.02,z,.255,h*1.8,.218);b.rock(0x85b67c,x,h*.64,z,.205,h*.64,.158);
 }
 // Enamel dome and scalloped portholes echo the diving bell below.
 const x=-1.842,z=-.142;
 b.drum(ink,x,.165,z,.305,.313,.108,12);
 b.drum(white,x,.291,z,.246,.25,.215,12);
 b.drum(coral,x,.393,z,.294,.308,.041,16);
 b.ball(coral,x,.399,z,.543,.408,.543);
 b.drum(gold,x,.582,z,.078,.096,.057,10);
 b.drum(ink,x,.656,z,.046,.053,.114,8);
 b.drum(gold,x,.728,z,0,.081,.078,8);
 b.line(darkWood,[x,.737,z],[x,.834,z],.009);
 b.face(coral,[x,.841,z],[x,.753,z],[x+.183,.786,z+.03],true);
 q.drum(gold,x,.215,z,.254,.26,.019,12);
 for(let j=0;j<12;j++){
  const a=j*PI/6,P=(r,y)=>[x+r*cos(a),y,z+r*sin(a)];
  q.box(ink,...P(.244,.299),.026,.134,.08,[0,-a,0]);
  q.box(sky,...P(.26,.314),.01,.064,.055,[0,-a,0]);
  q.line(0xf9913c,P(.279,.42),P(.194,.54),.01);q.line(0xf9913c,P(.194,.54),P(.065,.598),.009);
 }
 b.box(darkWood,-1.247,.082,-.145,.715,.07,.231);
 for(let j=0;j<11;j++)q.box(j%3===0?0xe7a45c:0xf0c184,-1.555+j*.065,.127,-.145,.061,.025,.235);
 for(let j=0;j<3;j++)for(const s of [-1,1]){
  const u=-1.455+.273*j,v=-.145+s*.104;
  b.drum(oak,u,.095,v,.019,.025,.228,6);
  q.drum(white,u,.193,v,.025,.026,.032,6);
  if(j>0)q.line(white,[u,.168,v],[u-.273,.168,v],.006);
 }
 b.box(ink,-1.155,.235,-.278,.042,.315,.045);
 b.box(white,-1.155,.355,-.278,.25,.158,.042);
 for(const s of [-1,1])q.line(coral,[-1.155+s*.112,.412,-.254],[-1.155,.33,-.254],.011);
 return [b.finish('浮珠岛 · 邮务潜水站',true),q.finish('浮珠岛 · 廊柱与栈桥',true)];
}

function tender(){
 const b=batch();
 b.rock(ink,0,.036,0,.502,.122,.195);b.rock(white,0,.062,0,.493,.112,.19);
 b.box(gold,-.013,.102,0,.292,.035,.141);
 b.box(ink,-.056,.141,0,.144,.067,.127);
 b.box(white,-.059,.184,0,.173,.026,.146);
 b.box(coral,-.059,.203,0,.16,.024,.133);
 b.box(white,.042,.129,0,.041,.026,.134);
 b.line(ink,[.059,.129,0],[.059,.262,0],.007);
 b.face(coral,[.059,.264,0],[.059,.221,0],[-.022,.247,0],true);
 for(const s of [-1,1]){
  b.line(0xa9faea,[-.106,.011,s*.068],[-.409,.003,s*.112],.013);
  b.line(0x77e8dc,[-.296,.006,s*.058],[-.487,.001,s*.066],.009);
 }
 const o=b.finish('浮珠岛 · 采珠艇'),u=new V(),f=new V(),w=new V(),m=new T.Matrix4();
 return {o,move(t){
  const a=t*.455,x=.572*sin(a),z=.656*cos(a);
  u.set(x,SEA+surface(x,z),z).normalize();f.set(.572*cos(a),0,-.656*sin(a));
  w.crossVectors(f,u).normalize();f.crossVectors(u,w);
  o.quaternion.setFromRotationMatrix(m.makeBasis(f,u,w));
  o.position.copy(u).multiplyScalar(SEA+.003*sin(t*2.6));o.position.y-=SEA;
 }};
}

// A riveted bell on three broad feet beside the coral nursery. The
// turquoise ledge sits directly on the old sand bed at y=-1.6765.
function salvage(){
 const b=batch(),x=.59,z=.31;
 b.rock(0x5b958f,x,-1.672,z,.433,.022,.346);
 for(let j=0;j<3;j++){
  const a=j*TAU/3;
  b.line(ink,[x+.139*sin(a),-1.671,z+.139*cos(a)],[x+.109*sin(a),-1.562,z+.109*cos(a)],.014);
  b.drum(oak,x+.139*sin(a),-1.656,z+.139*cos(a),.022,.033,.047,7);
 }
 b.drum(ink,x,-1.565,z,.136,.139,.038,16);
 b.drum(0xd16f27,x,-1.464,z,.123,.135,.183,16);
 b.drum(gold,x,-1.528,z,.14,.144,.021,16);
 b.ball(0xff883b,x,-1.385,z,.247,.245,.247);
 b.drum(gold,x,-1.37,z,.131,.133,.021,16);
 b.drum(ink,x,-1.268,z,.057,.073,.021,12);
 b.drum(gold,x,-1.245,z,.042,.043,.034,10);
 b.ball(0xb8fff6,x,-1.224,z,.061,.061,.061);
 for(let j=0;j<4;j++){
  const a=j*PI/2-.42,rot=[PI/2,a,0,'YXZ'];
  const P=(r,h=0)=>[x+r*sin(a),-1.449+h,z+r*cos(a)];
  b.drum(ink,...P(.128),.068,.067,.029,12,rot);
  b.drum(gold,...P(.142),.06,.06,.018,12,rot);
  b.drum(0x165277,...P(.151),.047,.047,.013,12,rot);
  b.drum(0x47cbd3,...P(.159,-.008),.034,.034,.008,10,rot);
  b.rock(white,...P(.163,.019),.02,.017,.017);
 }
 // A trail of scallops leads from the sunken letter crest to the bell.
 for(const [x,z,h] of [[.41,-.18,.093],[.53,-.255,.056],[.286,.407,.108],[-.274,.326,.071],[-.182,.394,.055],[.56,.606,.065]]){
  for(let j=-3;j<=3;j++){
   const a=j*.32,d=h*.58;
   b.rock(j%2?0xff907d:0xffb889,x+d*sin(a),-1.648+d*cos(a),z,h*.32,h*1.27,h*.32,[.33,0,-a]);
  }
  b.rock(0xd85872,x,-1.655,z+h*.32,h*1.33,.051,h);
  b.ball(0xfff0cb,x,-1.635+h*.23,z+h*.296,h*.52,h*.54,h*.51);
 }
 return b.finish('潮下 · 采珠潜水钟与扇贝',false,true);
}

// Two spotted rays sweep the clear channel between the upper and lower
// shoals. The fin ripples travel down the wings, not through the head.
function rays(){
 const b=batch();
 b.ball(0x214870,.007,0,0,.177,.055,.103);
 b.rock(0xe1f7e8,.012,-.011,0,.161,.043,.101);
 b.line(0x132f53,[-.061,0,0],[-.187,.015,0],.004);
 for(const s of [-1,1]){
  b.line(0x245581,[.066,.003,s*.026],[.103,.01,s*.031],.01);
  b.rock(0x0b2543,.06,.015,s*.031,.026,.021,.023);
  b.rock(white,.063,.018,s*.039,.009,.009,.009);
  const wing=[[.021,.078,-.073,.006],[.048,.065,-.044,.004],[.091,.044,-.028,-.003],[.134,.015,-.033,-.006],[.175,-.023,-.05,.004],[.19,-.057,-.06,.01]];
  const pt=(i,f)=>{const [z,x,l,y]=wing[i];return [x+(l-x)*f,y+sin(f*PI)*.006,z*s]};
  for(let i=1;i<wing.length;i++){
   for(const [f,g,col] of [[0,.14,0x8bf1eb],[.14,.77,0x275e96],[.77,1,0x163161]]){
    const a=pt(i-1,f),d=pt(i-1,g),e=pt(i,f),k=pt(i,g);
    if(s>0)b.quad(col,a,d,k,e,true);else b.quad(col,a,e,k,d,true);
   }
   if(i<4){
    const [x,y,z]=pt(i,.44);
    b.rock(0xb9fff3,x,y+.002,z,.014,.008,.011);
   }
  }
 }
 const {geometry,material}=b.finish('ray',false,true),clock={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.reefClock=clock;
  shader.vertexShader='uniform float reefClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   `#include <begin_vertex>
    float span = abs(position.z);
    transformed.y += smoothstep(.026,.202,span)*.049*sin(reefClock*2.75 + instanceMatrix[3].x*2. - span*11.);
    transformed.z += .017*smoothstep(.065,.18,-position.x)*sin(reefClock*2.1);`);
 };
 material.customProgramCacheKey=()=>'pearl-rays-v1';
 const o=new T.InstancedMesh(geometry,material,2),m=new T.Matrix4(),v=new V();
 o.name='潮下 · 斑点鳐';o.boundingSphere=new T.Sphere(new V(0,-.947,.161),.68);
 o.instanceMatrix.setUsage(T.DynamicDrawUsage);
 return {o,move(t){
  clock.value=t;
  for(let j=0;j<2;j++){
   const a=t*.72-j*.966;
   m.makeRotationY(Math.atan2(.159*sin(a),.247*cos(a))).scale(v.setScalar(j?.582:.85));
   m.setPosition(.247*sin(a),-.94+.022*sin(t*1.42+j)+(j?-.052:0),.163+.159*cos(a));
   o.setMatrixAt(j,m);
  }
  o.instanceMatrix.needsUpdate=true;
 }};
}

// createReef owns lifecycle (including recursive disposal of added batches).
// The extra boat and rays are analytic in world time: a hidden hemisphere
// never advances local clocks or loops. No depth-only redraw is introduced.
export function createOcean(world,opts){
 const reef=createReef(world,{...opts,coastal:coastTrial,surfaceOnly}),[islands,trim]=pearlShoals(),boat=tender(),pair=surfaceOnly?null:rays();
 const land=new T.Group();land.add(islands,trim,boat.o);reef.root.add(land);
 if(pair)reef.deep.add(salvage(),pair.o);
 const center=new V().setFromMatrixPosition(reef.root.matrix);
 const updateBase=reef.update;
 reef.extraTotal=(pair?3:1)+(coastTrial?10:0);reef.extraVisible=0;
 reef.update=(time,depth,submerged,camera,height=600)=>{
  updateBase(time,depth,submerged,camera,height);
  land.visible=!submerged;
  if(land.visible){
   const ppm=camera?height*camera.zoom/(2*Math.tan(camera.fov*PI/360)*camera.position.distanceTo(center)):90;
   trim.visible=ppm>(trim.visible?36:43);
   boat.move(time);
  }
  if(reef.deep.visible)pair.move(time);
  reef.extraVisible=(land.visible?1:0)+(reef.deep.visible?2:0)+(reef.shallow?.visible?10:0);
 };
 reef.update(0,0,false);
 return reef;
}

