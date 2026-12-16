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

// The two attendants share the world scheduler. Their flour parcel follows one
// deterministic route from the counter to the cart and onto the path out.
const unit=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=unit(x);return x*x*(3-2*x)};
const blend=(a,b,x)=>a+(b-a)*x;
export function kingdomYardStory(time) {
  const t=((time+3)%25+25)%25;
  const arrive=smooth((t-1.5)/2.7),carry=smooth((t-6.2)/3.25),back=smooth((t-11.6)/2.9);
  const buyer=smooth((t-13.4)/2.4),exit=smooth((t-19)/3.4);
  const fore=[blend(blend(-.196,-.075,arrive),.115,carry)-.27*back,.035,blend(.397,.246,arrive)+.047*carry+.083*back];
  const guest=[blend(.331,.183,buyer)-.50*exit,.035*(1-exit),.399+exit*.189];
  let sack;
  const reach=smooth((t-4.15)/1.6), tuck=smooth((t-9.38)/1.48), lift=smooth((t-16.8)/1.5);
  if(t<6.2)sack=[blend(-.017,fore[0]+.048,reach),blend(.146,.124,reach),blend(.099,fore[2]-.058,reach)];
  else if(t<11.1)sack=[blend(fore[0]+.045,.235,tuck),blend(.124,.182,tuck),blend(fore[2]-.056,.277,tuck)];
  else if(t<19)sack=[blend(.235,guest[0]-.028,lift),blend(.182,.120,lift),blend(.277,guest[2]-.045,lift)];
  else sack=[guest[0]-.028,guest[1]+.087,guest[2]-.045];
  const label=t<4.15?'进铺称面粉':t<9.38?'面粉离开柜台':t<16.8?'面粉已装车':t<22.5?'领走面粉':'粉铺歇手';
  return {t,parcel:sack,fore,guest,label,reach,tuck,lift,arrive,carry,back,buyer,exit};
}
export function makeKingdomScenes(world) {
  return [{id:'kingdom-flour-exchange',anchor:kingdomYardFrame(world),radius:.80,capacity:47,step(rig,clock,lod,ctx){
    const s=kingdomYardStory(clock),{t,fore,guest}=s;
    if(lod===0 && ctx.pixel<12)return s.label;
    function walk(a,b){return t>a&&t<b?Math.sin((t-a)*15)*Math.sin(Math.PI*(t-a)/(b-a)):0}
    if(t<14.5){
      rig.person(...fore,t<6.2?-1.37:t<11.6?-.12:2.86,0xce743a,0x9a5430,
        {size:.57,walk:walk(1.5,4.2)+walk(6.2,9.45)+walk(11.6,14.5),reach:t>4.15&&t<11?s.reach*(1-s.tuck):0});
    }
    if(t>13.4&&t<22.4){
      rig.person(...guest,t<19?1.86:-2.53,0x315f76,0xc5a868,
        {size:.59,walk:walk(13.4,15.8)+walk(19,22.4),reach:t>16.8?Math.max(.35,s.lift):0});
    }
    if(t<22.4){
      rig.frame(...s.parcel,.21,0,t>=6.2&&t<10?Math.sin(t*8)*.05:0);
      rig.box(0xfce3a3,0,0,0,.088,.067,.070);
      rig.box(0xab673c,0,.005,.036,.027,.031,.005);
      if(lod===2)rig.box(0xc7ac72,0,.035,0,.031,.022,.032);
    }
    return s.label;
  }}];
}
