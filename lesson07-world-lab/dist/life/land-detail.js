// Two working edges of the world: the railway mail shelter and the well at
// the head of the Salt Road. Fixed, vertex-painted relief; no larger shadows,
// interactive colliders, duplicated clocks or new simulation.
import * as T from '../phase1/vendor/three.module.js';
import {coords,createVisibility,sphereNormal} from '../zones.js';
const R=10.18;
export const landPlots=Object.freeze({
  polar:Object.freeze({lon:169,lat:68,x:-.18,z:-.564,yaw:.329}),
  desert:Object.freeze({lon:128,lat:-47,x:-1.04,z:.77,yaw:-.28}),
});
function anchor(surface,{lon,lat,x,z,yaw}) {
  const up=sphereNormal(lon,lat),east=sphereNormal(lon+90,0),south=new T.Vector3().crossVectors(east,up);
  up.multiplyScalar(R).addScaledVector(east,x).addScaledVector(south,z).normalize();
  south.crossVectors(east,up).normalize();east.crossVectors(up,south);
  return new T.Matrix4().makeBasis(east,up,south).multiply(new T.Matrix4().makeRotationY(yaw))
    .setPosition(up.multiplyScalar(surface.sampleRadius(...coords(up))));
}
function builder(frame,material){
  const p=[],n=[],c=[],ix=[],v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),g=new T.Euler(),
        a=new T.Vector3(),d=new T.Vector3(),up=new T.Vector3(0,1,0),paint=new T.Color(),normal=new T.Matrix3(),
        matrix=new T.Matrix4(),m=new T.Matrix4();
  const cube=new T.BoxGeometry(),pot=new T.CylinderGeometry(1,.79,1,8),rock=new T.IcosahedronGeometry(.5,0);
  function include(geo,color){
    m.multiplyMatrices(frame,matrix);normal.getNormalMatrix(m);paint.setHex(color);
    const {position,normal:norm}=geo.attributes,k=p.length/3;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(m);p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(norm,i).applyNormalMatrix(normal); n.push(v.x,v.y,v.z);
      c.push(paint.r,paint.g,paint.b);
    }
    if(geo.index){for(const i of geo.index.array)ix.push(i+k)}
    else{for(let i=0;i<position.count;i++)ix.push(i+k)}
  }
  function item(geo,color,x,y,z,w,h,l,rx=0,ry=0,rz=0){
    matrix.compose(v.set(x,y,z),q.setFromEuler(g.set(rx,ry,rz,'YXZ')),s.set(w,h,l));include(geo,color);
  }
  function beam(color,A,B,width,depth=width){
    const x=a.fromArray(A),dir=d.fromArray(B).sub(x),length=dir.length();
    matrix.compose(x.addScaledVector(dir,.5),q.setFromUnitVectors(up,dir.normalize()),s.set(width,length,depth));
    include(cube,color);
  }
  return {box:(...x)=>item(cube,...x),pot:(...x)=>item(pot,...x),rock:(...x)=>item(rock,...x),beam,
    bake(name){
      const g=new T.BufferGeometry();
      for(const [key,val] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(val,3));
      g.setIndex(ix);g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);mesh.name=name;
      cube.dispose();pot.dispose();rock.dispose();return mesh;
    }
  };
}
function shelter({box,beam,rock},near){
  const nut=0x873c26, beamEnd=0xaa6b41, edge=0xd59e62, roof=0x3d5663, amber=0xffc155, cushion=0xbb4d32,
        snow=0xf8fbff, shade=0xd0e8f4, soul=0x534333;
  // This is the gap between the big station and west lodge, wholly behind
  // the platform frontage (z=.245–.31). Outer posts stand on the platform
  // at y=.12, not on the snow surface or a rail tangent.
  const X=-.739;
  const y=z=>.493-.30*z;
  if(!near){
    for(const x of [X-.101,X+.101])for(const z of [-.148,.088]){
      box(nut,x,(.116+y(z))/2,z,.036,y(z)-.116,.038);
      box(soul,x,.139,z,.052,.041,.054);
    }
    beam(beamEnd,[X-.127,y(.088),.088],[X+.128,y(.088),.088],.043,.053);
    beam(beamEnd,[X-.127,y(-.148),-.148],[X+.128,y(-.148),-.148],.043,.051);
    for(const x of [X-.11,X+.11])beam(nut,[x,y(-.18),-.182],[x,y(.121),.121],.036);
    box(roof,X,y(-.025)+.010,-.025,.307,.047,.364,.292);
    // Three feathered overlapping roof facets and an exposed lower eave.
    box(snow,X-.052,y(-.057)+.051,-.057,.197,.050,.284,.292);
    box(shade,X+.091,y(-.063)+.041,-.063,.128,.041,.243,.292);
    box(snow,X+.058,y(.018)+.051,.018,.073,.044,.231,.29);
    beam(roof,[X-.163,y(.151),.151],[X+.159,y(.151),.151],.023,.035);
    box(nut,X,.194,-.094,.225,.143,.061);
    box(edge,X,.232,-.051,.22,.026,.128);
    box(soul,X,.155,-.055,.188,.022,.113);
    box(amber,X+.106,.368,.098,.039,.065,.039);
    box(roof,X+.106,.405,.098,.046,.018,.046);
    return;
  }
  for(const side of [-1,1]){
    const x=X+.103*side;
    beam(beamEnd,[x,.383,.089],[x-.065*side,.453,.088],.018);
    for(let j=0;j<4;j++){
      box(j===0?nut:beamEnd,x,.316+j*.028,-.059,.018,.021,.163);
      box(roof,x,.344,.106-.009*j,.020,.020,.020);
    }
  }
  for(let j=0;j<4;j++)box(j===0?nut:edge,X,.32+j*.035,-.149,.213,.024,.021);
  // folded blanket, luggage tag and two ice tails under the outer drip edge
  box(cushion,X-.061,.252,-.047,.075,.017,.081);
  box(amber,X-.061,.261,-.042,.012,.009,.077);
  rock(shade,X+.128,y(.141)-.031,.141,.016,.065,.018);
  rock(snow,X-.121,y(.149)-.026,.149,.015,.048,.019);
}
function watering(rig,near){
  // Shift the dry-bank fittings west of the animals' turning envelope;
  // the actual caravan turns its head further east than its centreline.
  const X=-.340,k=.76,Z=.31;
  const coord=([x,y,z])=>[X+k*x,y,Z+k*z];
  const place=(name)=>(color,x,y,z,w,h,d,...rot)=>rig[name](color,...coord([x,y,z]),w*k,h,d*k,...rot);
  const box=place('box'),pot=place('pot'),rock=place('rock');
  const beam=(color,a,b,width)=>rig.beam(color,coord(a),coord(b),width);
  const sage=0x827e48,glaze=0x007d85,water=0x209b9d,weathered=0xba7a49,sill=0xf3b873,
        palest=0xffd493,red=0xb64529,bright=0xdd6941,clay=0xae572e,brass=0xd8a44d;
  // South/sunward bank of the existing wadi. Nothing overlays the source
  // pond (local rim z≈.55): the canal lip points inland to the caravan.
  // The camel's watering halt is on the western side of this landing.
  if(!near){
    for(const [x,z,y,angle,w] of [[.116,.631,.007,-.09,.23],[.159,.723,.002,.09,.162]]){
      box(weathered,x,y-.009,z,w+.036,.042,.081,0,angle);
      box(palest,x,y+.015,z,w+.029,.023,.073,0,angle);
    }
    const x=.165,z=.672;
    box(weathered,x,.019,z,.320,.107,.123);
    for(let s of [-1,1]){
      box(sill,x,.079,z+.058*s,.332,.045,.022);
      box(palest,x,.112,z+.058*s,.344,.024,.028);
      box(sill,x+.157*s,.081,z,.021,.052,.12);
      box(palest,x+.157*s,.112,z,.028,.025,.123);
    }
    box(glaze,x,.069,z,.295,.011,.088);
    box(water,x,.078,z,.285,.004,.087);
    // Water jar and shaded storage at the dry east end, not another house.
    pot(red,.297,.067,.756,.045,.114,.048);
    pot(bright,.297,.127,.756,.028,.030,.029);
    box(weathered,.305,.024,.807,.105,.031,.086);
    box(sill,.305,.045,.811,.104,.014,.086);
    // Scattered small stones step down into the sand without a hard square.
    rock(weathered,-.012,.021,.744,.085,.053,.072,0,-.3);
    rock(palest,-.039,.005,.796,.046,.054,.072,0,.88);
    rock(sage,.316,.020,.656,.061,.036,.042);
    return;
  }
  pot(clay,.297,.145,.756,.030,.010,.031);
  pot(brass,.297,.151,.756,.017,.004,.018);
  pot(weathered,.251,.068,.818,.030,.065,.029);
  pot(brass,.251,.103,.818,.020,.010,.021);
  // Carved tile stripe, ripple on the trough and a shallow cup left to dry.
  for(let i=0;i<6;i++){
    box(i%2?palest:glaze,.051+i*.046,.092,.742,.027,.011,.006,0,0,i%2?.23:-.19);
  }
  box(0x91f1d9,.133,.081,.679,.069,.003,.012,0,.25);
  pot(brass,.322,.061,.816,.020,.019,.021);
  beam(red,[.26,.066,.816],[.276,.061,.831],.007);
}
export function createLandDetail(group,surface){
  const local=createVisibility(),material=new T.MeshLambertMaterial({vertexColors:true});
  const entries=[
    ['polar','雪线邮站 · 风雪候邮棚',shelter],['desert','星盘驿 · 南岸饮水石槽',watering]
  ].map(([id,name,make])=>{
    const matrix=anchor(surface,landPlots[id]),root=new T.Group();root.name=name;
    const layers=[false,true].map(near=>{
      const b=builder(matrix,material);make(b,near);return b.bake(name+(near?' · 纹饰':' · 轮廓'));
    });
    root.add(...layers);group.add(root);
    const sphere=layers[0].geometry.boundingSphere.clone().union(layers[1].geometry.boundingSphere);
    const radius=sphere.center.length(),axis=sphere.center.clone().normalize(),cap=Math.asin(Math.min(1,sphere.radius/radius));
    root.visible=layers[1].visible=false;
    return {id,root,matrix,layers,sphere,radius,axis,cap,mid:false,close:false,size:0};
  });
  function update(_t,camera,height,visibility){
    if(!visibility){visibility=local;visibility.start(camera,height);}
    const scale=height*camera.projectionMatrix.elements[5]*.5;
    for(const e of entries){
      const pixels=scale/Math.max(.25,e.sphere.center.distanceTo(camera.position));e.size=pixels;
      e.mid=pixels>(e.mid?15:19);e.close=pixels>(e.close?52:64);
      e.root.visible=e.mid&&visibility.intersects(e.sphere)&&!visibility.beyond(e.axis,e.cap,e.radius+e.sphere.radius);
      e.layers[1].visible=e.close;
    }
  }
  function data(){
    return Object.fromEntries(entries.map(e=>{
      const visible=e.root.visible,near=e.layers[1].visible;
      return [e.id,{size:e.size,draws:visible?1+Number(near):0,
        tris:visible?(e.layers[0].geometry.index.count+(near?e.layers[1].geometry.index.count:0))/3:0}];
    }));
  }
  return {update,data,anchors:Object.fromEntries(entries.map(e=>[e.id,e.matrix.clone()])),
    dispose(){
      for(const e of entries){e.root.removeFromParent();for(const mesh of e.layers)mesh.geometry.dispose();}
      material.dispose();
    }};
}
