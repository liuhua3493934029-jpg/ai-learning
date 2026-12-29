// Windbell Kingdom: the miller's exchange, at the edge of the existing village
// on the field side of the coach road, not a new village. All authored geometry; Three.js only.
import * as T from './phase1/vendor/three.module.js';
import {sphereNormal, createVisibility} from './zones.js';

const RAD = Math.PI / 180, Y = new T.Vector3(0,1,0);
export const KINGDOM_YARD = Object.freeze({x:-1.27,z:2.72,yaw:-.50,radius:.65,lon:-69,lat:26});
export function kingdomYardFrame(world) {
  const {lon,lat,x,z,yaw}=KINGDOM_YARD;
  const up=sphereNormal(lon,lat), east=sphereNormal(lon+90,0);
  const south=new T.Vector3().crossVectors(east,up);
  const n=up.multiplyScalar(10.18).addScaledVector(east,x).addScaledVector(south,z).normalize();
  south.crossVectors(east,n).normalize();east.crossVectors(n,south).normalize();
  const h=world.sampleRadius(Math.atan2(n.x,n.z)/RAD,Math.asin(n.y)/RAD);
  return new T.Matrix4().makeBasis(east,n,south).multiply(new T.Matrix4().makeRotationY(yaw)).setPosition(n.multiplyScalar(h));
}

export function createKingdomDetail(group,world) {
  const root=new T.Group(), v=new T.Vector3(), n=new T.Vector3(), tint=new T.Color();
  root.name='风铃王国 · 风车面粉交换所';
  root.matrixAutoUpdate=false;
  root.matrix.copy(kingdomYardFrame(world));
  root.matrixWorldNeedsUpdate=true;
  root.visible=false;
  group.add(root);
  const C={cream:0xf5dfb2,band:0xd5b285,sand:0xf2c992,pale:0xf9e6c1,step:0xad916b,
    moss:0x93aa5d,grass:0x76964e,oak:0x8d522f,dark:0x5c4130,window:0x3c4950,
    copper:0x9f4f37,terracotta:0xbd603b,roofA:0xca7345,roofB:0xb45b3a,grout:0x9d664c,
    blue:0x43758c,linen:0xffe9b1,grain:0xe4b449,grassGold:0xdca84b,cloth:0xd67a55};
  const box=new T.BoxGeometry(), prism=new T.CylinderGeometry(1,1,1,8), sackG=new T.IcosahedronGeometry(.5,1), pebble=new T.IcosahedronGeometry(.5,0);
  const temp=new T.Object3D(), normalM=new T.Matrix3();
  const stage=()=>({pos:[],norm:[],col:[],idx:[]});
  const body=stage(), trim=stage();
  let a=body;
  function shape(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const idx=geo.index, p=geo.attributes.position, nm=geo.attributes.normal, at=a.pos.length/3;
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
    normalM.getNormalMatrix(temp.matrix);tint.setHex(color);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(temp.matrix);
      n.fromBufferAttribute(nm,i).applyNormalMatrix(normalM);
      const k=.91+.09*T.MathUtils.clamp(p.getY(i)+.5,0,1);
      a.pos.push(v.x,v.y,v.z);a.norm.push(n.x,n.y,n.z);a.col.push(tint.r*k,tint.g*k,tint.b*k);
    }
    if(idx) for(let i=0;i<idx.count;i++)a.idx.push(at+idx.getX(i));
    else for(let i=0;i<p.count;i++)a.idx.push(at+i);
  }
  const b=(c,...p)=>shape(box,c,...p);
  const drum=(c,...p)=>shape(prism,c,...p);
  const lump=(c,...p)=>shape(a===body?sackG:pebble,c,...p);
  function beam(color,A,B,w,d=w){
    const from=new T.Vector3(...A), to=new T.Vector3(...B);
    const dir=to.clone().sub(from), mid=from.lerp(to,.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(Y,dir.clone().normalize()),'YXZ');
    b(color,...mid.toArray(),w,dir.length(),d,rot.x,rot.y,rot.z);
  }
  function pavement(){
    // Hardstanding supports the shed and the hand cart instead of spilling into the village lane.
    b(C.step,0,-.008,.051,.69,.056,.65);
    b(C.sand,0,.016,.051,.66,.012,.622);
    b(C.band,0,.024,.368,.55,.028,.049);
    b(C.cream,0,.041,.33,.36,.031,.070);
  }
  pavement();
  const y0=.035, x0=-.074,z0=-.097, w=.485,h=.263,d=.323;
  const zFront=z0+d/2, zBack=z0-d/2, roofY=y0+h+.011;
  b(C.band,x0,y0+.014,z0,w+.028,.064,d+.024);
  b(C.cream,x0,y0+h/2,z0,w,h,d);
  b(C.window,x0+.055,y0+.135,zFront+.003,.233,.16,.018);
  b(C.dark,x0-.113,y0+.124,zFront+.006,.126,.223,.024);
  b(C.oak,x0-.124,y0+.055,zFront+.024,.098,.078,.014);
  // Two roof planes in brick red; the porch is lower, set back from the mill sails.
  const e=.117,theta=.493;
  for(const side of [-1,1]){
    b(C.terracotta,x0,y0+h+.023,z0+side*e,.577,.033,.277,side*theta);
    b(C.copper,x0,y0+h-.034,z0+side*.231,.589,.031,.035,side*theta);

  }
  // Visible west and east gables under the roof form a red ridge above pale plaster.
  for(const side of [-1,1]){
    const x=x0+side*w/2;
    b(C.cream,x,y0+h+.013,z0,.022,.078,.203,Math.PI/4);
    beam(C.dark,[x,y0+h-.005,zFront],[x,y0+h+.105,z0],.035);
    beam(C.dark,[x,y0+h-.005,zBack],[x,y0+h+.105,z0],.035);
  }
  b(C.copper,x0,roofY+.084,z0,.594,.029,.045);
  const canopy=.236;
  b(C.linen,.014,y0+.235,canopy,.326,.029,.256,.162);
  for(let k=0;k<4;k++){
    b(k%2?C.linen:C.blue,-.107+k*.079,y0+.251,canopy,.078,.011,.254,.162);
    b(k%2?C.linen:C.blue,-.107+k*.079,y0+.198,canopy+.125,.078,.050,.019);
  }
  for(const x of [-.144,.171]){
    b(C.dark,x,.146,canopy+.112,.027,.231,.026);
    b(C.band,x,.046,canopy+.112,.045,.047,.042);
    beam(C.oak,[x,.201,canopy+.112],[x,.251,canopy+.052],.020);
  }
  const wagon=[.232,.219];
  b(C.copper,wagon[0],.096,wagon[1],.197,.041,.247);
  b(C.oak,wagon[0],.129,wagon[1]-.111,.206,.041,.027);
  for(const s of [-1,1]){
    b(C.oak,wagon[0]+s*.098,.134,wagon[1],.024,.051,.238);
    drum(C.dark,wagon[0]+s*.116,.078,wagon[1]-.026,.061,.029,.061,0,0,Math.PI/2);
    drum(C.grain,wagon[0]+s*.133,.078,wagon[1]-.026,.018,.006,.018,0,0,Math.PI/2);
  }
  function sack(x,y,z,s,color=C.linen){
    lump(color,x,y+s*.53,z,s*.69,s,s*.65,0,.25,0);
    drum(C.cream,x,y+s*.99,z,s*.138,s*.13,s*.122);
  }
  sack(.166,.119,.243,.084);sack(.250,.123,.257,.099);sack(.223,.126,.175,.079,C.cream);
  sack(-.243,.025,.255,.106);sack(-.257,.02,.345,.089,C.band);
  // Finish only once the footprint resolves. Ground mortar lines, shutters,
  // tile laps, bread baskets and wheel hubs are part of a single same-pass mesh.
  a=trim;
  for(let iz=0;iz<5;iz++) for(let ix=0;ix<5;ix++){
    const x=-.263+.128*ix+((iz%2)*.018), z=.128+.051*iz;
    b((ix+iz*3)%4===0?C.pale:C.band,x,.024,z,.109,.006,.043,0,(ix%3-1)*.013,0);
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const d=.035+.053*j;
    b(j%2?C.roofA:C.roofB,x0,roofY+.088-d*Math.tan(theta),z0+side*d,.563,.009,.014,side*theta);
  }
  for(const sign of [-1,1]){
    b(C.blue,x0+.055+sign*.134,y0+.137,zFront+.02,.036,.164,.033);
    b(C.cream,x0+.055+sign*.064,y0+.139,zFront+.023,.012,.148,.017);
  }
  b(C.oak,x0+.055,y0+.057,zFront+.033,.281,.024,.080);
  b(C.cream,x0+.055,y0+.147,zFront+.021,.229,.014,.012);
  // Carved three kernels over a blank enamel sign, readable through shape.
  b(C.dark,.200,y0+.217,zFront+.032,.115,.094,.019);
  b(C.blue,.200,y0+.218,zFront+.044,.098,.074,.012);
  for(let k=-1;k<=1;k++)lump(C.grain,.200+k*.023,y0+.212+(.02*(1-Math.abs(k))),zFront+.055,.024,.043,.017,0,0,-k*.40);
  for(const s of [-1,1])for(const x of [-.276,.126])b(C.band,x,y0+.133,z0+s*.167,.038,.248,.015);
  for(const s of [-1,1]){
    b(C.dark,wagon[0]+s*.041,.047,wagon[1]+.131,.022,.028,.232,0,s*.094,0);
    for(let j=1;j<=4;j++) b(C.dark,wagon[0]+s*.099,.137,wagon[1]-.094+j*.043,.026,.072,.018);
  }
  for(const [x,z,c] of [[-.264,-.215,C.grass],[-.222,-.255,C.moss],[.243,-.156,C.moss],[.285,-.235,C.grass]]) {
    lump(c,x,.025,z,.136,.063,.113,0,.523,0);
    for(const j of [-1,1]) lump(C.grassGold,x+j*.021,.062,z+j*.02,.019,.041,.019,0,.7,j*.5);
  }
  for(const g of [box,prism,sackG,pebble])g.dispose();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  function bake(s,name){
    const geometry=new T.BufferGeometry();
    for(const [label,array] of [['position',s.pos],['normal',s.norm],['color',s.col]])geometry.setAttribute(label,new T.Float32BufferAttribute(array,3));
    geometry.setIndex(s.idx);geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,material);mesh.name=name;root.add(mesh);return mesh;
  }
  const mid=bake(body,'粉房 · 屋顶、布蓬、粮车'), near=bake(trim,'粉房 · 瓦压条、谷穗招牌、石坪');
  const boundingSphere=new T.Sphere(new T.Vector3(0,.224,.072).applyMatrix4(root.matrix),KINGDOM_YARD.radius);
  const dir=boundingSphere.center.clone().normalize(), cap=Math.asin(boundingSphere.radius/boundingSphere.center.length());
  const local=createVisibility();
  let size=0,middle=false,detail=false,dead=false;
  function update(_t,camera,height,visibility){
    if(dead)return;
    if(!visibility){visibility=local;visibility.start(camera,height);}
    size=visibility.diameterPixels(boundingSphere);
    middle=size>(middle?20:25);
    detail=size>(detail?86:106);
    root.visible=middle&&!visibility.beyond(dir,cap,boundingSphere.center.length()+boundingSphere.radius)&&visibility.intersects(boundingSphere);
    near.visible=detail;
  }
  return {root,update,data:()=>({visible:root.visible,details:root.visible&&near.visible,projected:size,
    draws:root.visible?(near.visible?2:1):0,tris:root.visible?mid.geometry.index.count/3+(near.visible?near.geometry.index.count/3:0):0}),
    dispose(){dead=true;root.visible=false;root.removeFromParent();mid.geometry.dispose();near.geometry.dispose();material.dispose();}};
}

// A strip of pasture between the flour shop and the lower orchard. Its own
// tangent keeps the sleeping bound tight and the feet on the actual grass.
const {PI,sin,cos,atan2,hypot,abs}=Math,R=10.18;
const meadow=[KINGDOM_YARD.lon,KINGDOM_YARD.lat-atan2(3.014,R)/RAD,R];
function ease(x,a,b){const p=Math.min(1,Math.max(0,(x-a)/(b-a)));return p*p*(3-2*p)}
function stride(p){return 4*p*(1-p)}
export function kingdomYardStory(time){
  const t=(time+2)%26;
  // By the time the shepherd looks back the lamb is still grazing at the
  // mill. It catches the others in two bounds, then leads the way home.
  const call=ease(t,4.5,5.1)-ease(t,7.1,7.9);
  const out=ease(t,.1,3.9),back=ease(t,15.2,20.6),step=out-back;
  const shepherd={
    x:.235+.509*step,z:.012+.041*sin(step*PI),
    yaw:PI*(ease(t,3.9,4.6)-ease(t,22.8,24.2)),
    walk:stride(step)*sin(10*t),call
  };
  const flock=[];
  for(let i=0;i<3;i++){
    const small=i===2;
    const go=small?ease(t,5.67,8.2):ease(t,.52+i*.55,4.66+i*.46);
    const home=ease(t,14.73-i*.49,20.21-i*.51);
    const f=go-home,velocity=stride(f);
    const turn=ease(t,12.65-.54*i,13.95-.54*i)-ease(t,22.4+.35*i,23.55+.35*i);
    const hop=small?.103*Math.pow(sin(2*PI*go),2):0;
    const graze=small?1-ease(t,4.93,5.72)+ease(t,20.36,22):
      ease(t,6.35+i,7.42+i)-ease(t,11.4-i*.69,12.42-i*.55);
    flock.push({x:-.109-.342*i+.509*f,z:(i===1?.081:small?.017:-.029)+.015*sin(f*PI+i),
      hop,graze:graze*(.92+.08*cos(4*t+i)),yaw:turn*PI-.24*cos(turn*PI)+.11*sin(PI*f+i),
      kick:velocity*sin(t*(small?15:11)+i*2),size:small?.77:1});
  }
  const label=flock[2].hop>.005?'小羊追上':call>.1?'呼唤小羊':t>13&&t<21?'沿果园回家':step>.98?'低头吃草':'穿过磨坊草径';
  return {t,shepherd,flock,label};
}
function sheep(g,p,L){
  const {x,z,yaw,kick,hop,graze,size}=p,k=(R+.003+hop)/hypot(x,R,z);
  const h=.131+.012*abs(kick),dark=0x453344,wool=0xfff6db;
  g.frame(k*x,R*(k-1),k*z,yaw,atan2(x*sin(yaw)+z*cos(yaw),R),
    -atan2(x*cos(yaw)-z*sin(yaw),R),size);
  // The dark face projects clear of the wool even in the high atlas view.
  const hx=.144+.004*graze,hy=h+.073-.141*graze;
  g.box(wool,-.009,h,0,.193,.138,.163,0,0,-.07*graze);
  g.box(dark,hx,hy,0,.095,.103,.106,0,0,-.27-.27*graze);
  if(!L)return;
  g.box(0xfffef6,-.029,h+.032,0,.153,.119,.145,0,.62);
  g.box(0xeac899,-.117,h+.022,0,.058,.057,.046,0,0,.42);
  g.box(dark,hx-.021,hy+.028,0,.047,.032,.191);
  for(let j=-1;j<=1;j+=2){
    const swing=.43*j*kick;
    g.box(dark,.068*j+.039*sin(swing),.044,-.047,.029,.089,.027,0,0,swing);
    g.box(dark,.068*j-.039*sin(swing),.044,.047,.029,.089,.027,0,0,-swing);
    if(L===2)g.box(0xfff7e8,hx+.022,hy+.009,j*.054,.016,.015,.009);
  }
  if(L===2){
    g.box(0xfffef6,hx-.019,hy+.049,0,.075,.026,.086,0,0,-.35*graze);
    g.box(0xd74328,.095,h+.023-.062*graze,0,.05,.087,.122,0,0,-.49*graze);
  }
}
export function makeKingdomScenes(){
  return [{id:'kingdom-pasture',anchor:meadow,radius:1.21,capacity:60,step(g,t,L){
    const {shepherd:s,flock,label}=kingdomYardStory(t),k=(R+.004)/hypot(s.x,R,s.z);
    const X=s.x*k,Y=R*(k-1),Z=s.z*k;
    g.person(X,Y,Z,s.yaw,0xd82e25,0xffc446,{walk:s.walk,wave:s.call*(.88+.10*sin(9*t)),size:1.04});
    if(L){
      // Crook in the lowered hand, free arm signals the missing lamb.
      g.frame(X,Y,Z,s.yaw);
      const u=.107*sin(.42*.74*s.walk)*1.04;
      g.box(0x633529,u,.20,-.073,.021,.401,.021);
      g.box(0x633529,u+.027,.40,-.073,.075,.022,.021);
      g.box(0x633529,u+.057,.375,-.073,.02,.051,.021);
      g.box(0xea9a36,.008,.284+.012*abs(s.walk),0,.182,.014,.142,0,.23);
    }
    for(const a of flock)sheep(g,a,L);
    return label;
  }}];
}
