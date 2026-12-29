// Phase four: two authored junctions, not random furnishings. Geometry is
// baked in two LOD buckets per district and never changes camera or input.
import * as T from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
import {coords,createVisibility,sphereNormal} from '../zones.js';

const R=10.18, PI=Math.PI;
const canalZ=1.35, stream=z=>.345*Math.sin(z*1.47+.23);
export const quarterPlots=Object.freeze({
  canal:Object.freeze({lon:72,lat:37,x:stream(canalZ)-.678,z:canalZ,yaw:Math.atan(.50715*Math.cos(canalZ*1.47+.23))}),
  station:Object.freeze({lon:73,lat:-31,x:.038*Math.cos(.287)-1.799*Math.sin(.287),z:.038*Math.sin(.287)+1.799*Math.cos(.287),yaw:-.287}),
  relay:Object.freeze([[-1.128,.716,.136],[.766,.854,.752]].map(Object.freeze))
});
function plot(surface,{lon,lat,x,z,yaw}) {
  const u=sphereNormal(lon,lat),e=sphereNormal(lon+90,0),s=new T.Vector3().crossVectors(e,u),n=u.multiplyScalar(R).addScaledVector(e,x).addScaledVector(s,z).normalize();
  s.crossVectors(e,n).normalize();e.crossVectors(n,s);
  return new T.Matrix4().makeBasis(e,n,s).multiply(new T.Matrix4().makeRotationY(yaw)).setPosition(n.multiplyScalar(surface.sampleRadius(...coords(n))));
}
const make=()=>({p:[],n:[],c:[],i:[]});
function createBuilder() {
  const p=new T.Vector3(),n=new T.Vector3(),scale=new T.Vector3(),color=new T.Color(),a=new T.Euler(),q=new T.Quaternion(),nt=new T.Matrix3();
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,8),rock=new T.IcosahedronGeometry(.5,0);
  const t=new T.Matrix4(),world=new T.Matrix4(),frame=new T.Matrix4();
  let output;
  function mesh(g,hex,mat){
    const {position,normal}=g.attributes,k=output.p.length/3;
    nt.getNormalMatrix(mat);color.setHex(hex);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(mat);n.fromBufferAttribute(normal,i).applyNormalMatrix(nt);
      output.p.push(p.x,p.y,p.z);output.n.push(n.x,n.y,n.z);output.c.push(color.r,color.g,color.b);
    }
    if(g.index)for(const i of g.index.array)output.i.push(i+k);
    else for(let i=0;i<position.count;i++)output.i.push(i+k);
  }
  function shape(g,hex,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    t.compose(p.set(x,y,z),q.setFromEuler(a.set(rx,ry,rz,'YXZ')),scale.set(w,h,d));
    mesh(g,hex,world.multiplyMatrices(frame,t));
  }
  function beam(c,A,B,w,d=w){
    const start=new T.Vector3(...A),end=new T.Vector3(...B);
    const direction=end.clone().sub(start);
    t.compose(start.lerp(end,.5),q.setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize()),scale.set(w,direction.length(),d));
    mesh(cube,c,world.multiplyMatrices(frame,t));
  }
  // Hand-authored strips and flared surfaces. Append one flat-shaded quad.
  function quad(c,A,B,C,D){
    const k=output.p.length/3;
    const v=[A,B,C,D].map(x=>new T.Vector3(...x).applyMatrix4(frame));
    n.subVectors(v[1],v[0]).cross(p.subVectors(v[2],v[0])).normalize();color.setHex(c);
    for(const x of v){output.p.push(x.x,x.y,x.z);output.n.push(n.x,n.y,n.z);output.c.push(color.r,color.g,color.b);}
    output.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  return {set(out,m){output=out;frame.copy(m);},box:(...v)=>shape(cube,...v),round:(...v)=>shape(round,...v),
    rock:(...v)=>shape(rock,...v),beam,quad,dispose(){cube.dispose();round.dispose();rock.dispose();}};
}
function bake(store,name,material){
  const g=new T.BufferGeometry();
  for(const [key,input] of [['position',store.p],['normal',store.n],['color',store.c]])g.setAttribute(key,new T.Float32BufferAttribute(input,3));
  g.setIndex(store.i);g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name=name;return m;
}

function buildCanal(b,base,near,surface){
  const stone=0xc9ac8e,warm=0xad917d,edge=0xecd1ac,wet=0x907d68;
  const timber=0x854533,dark=0x51423a,teal=0x355a69,slate=0x55848e,roofRidge=0x2a4658;
  const bronze=0xd69854,silk=0xc63626,plaster=0xffe1b0;
  const {box,round,rock,beam,quad}=b;
  const anchor=plot(surface,quarterPlots.canal);b.set(base,anchor);
  // On the OUTSIDE of the south bend: a narrow stone landing branches from
  // the tan embankment. Its last riser sits above the water, out of the hull.
  for(let i=0;i<4;i++){
    const x=-.096+.077*i, y=.122-.016*i;
    box(i===3?wet:stone,x,y-.055,0,.090,.110,.302);
    box(i===3?stone:edge,x+.008,y+.003,0,.087,.012,.31);
  }
  for(const k of [-1,1]){
    box(warm,-.006,.083,k*.172,.344,.133,.066);
    box(edge,-.024,.148,k*.172,.293,.032,.073);
    box(warm,-.185,.043,k*.177,.162,.088,.095);
  }
  // One timber porch shelters the top of the stairs; in plan the landward
  // opening reads as an extension of the quay. No geometry over the water.
  for(const x of [-.269,.008])for(const z of [-.216,.213]){
    box(timber,x,.206,z,.031,.226,.030);
    box(wet,x,.116,z,.052,.037,.053);
  }
  for(const z of [-.216,.214])beam(dark,[-.282,.304,z],[.021,.304,z],.032);
  for(const x of [-.274,.012])beam(timber,[x,.304,-.248],[x,.304,.245],.042);
  const Z=[-.285,-.247,0,.247,.285];
  const X=[-.317,-.288,-.204,-.131,-.051,.037,.067];
  function y(x,z){const s=Math.abs(x+.131);return .326+.099*(1-(s/.203)**.69)+.031*Math.max(0,(Math.abs(z)-.215)/.07)*(s/.205)**1.6;}
  for(let j=1;j<Z.length;j++)for(let i=1;i<X.length;i++){
    const x=X[i],w=X[i-1],z=Z[j],v=Z[j-1];
    quad(j%3?teal:slate,[w,y(w,v),v],[w,y(w,z),z],[x,y(x,z),z],[x,y(x,v),v]);
  }
  beam(roofRidge,[-.131,y(-.131,-.274),-.274],[-.131,y(-.131,.274),.274],.031,.029);
  for(const z of [-.273,.273])for(const x of [-.305,.051]){
    const s=Math.sign(x+.131);beam(teal,[x,y(x,z),z],[x+s*.025,y(x,z)+.027,z+Math.sign(z)*.031],.026);
  }
  const ringpost=(x,z)=>{
    box(wet,x,.104,z,.039,.135,.042);beam(timber,[x-.029,.161,z],[x+.029,.161,z],.031);
  };
  ringpost(.151,-.170);ringpost(.151,.170);
  b.set(near,anchor);
  for(let i=-4;i<=4;i++){
    const z=i*.055;
    for(let j=1;j<X.length;j++){
      const x=X[j-1],w=X[j];beam(i%3?roofRidge:slate,[x,y(x,z)+.009,z],[w,y(w,z)+.009,z],.009);
    }
  }
  for(let s of [-1,1]){
    const z=s*.193;
    for(const x of [-.253,-.006])beam(timber,[x,.181,z],[x*.80-.024,.293,z*.66],.019);
  }
  // Low handrail and hanging marker announce a real place to board, not
  // another interactable. These do not replace or occlude the parasol bridge.
  for(const s of [-1,1])beam(timber,[.052,.207,s*.178],[.145,.17,s*.178],.018);
  beam(dark,[-.284,.305,.247],[-.285,.226,.247],.009);
  round(silk,-.285,.215,.248,.032,.060,.032);round(bronze,-.285,.250,.248,.021,.011,.021);
  round(bronze,-.285,.181,.248,.021,.010,.021);beam(silk,[-.285,.177,.248],[-.285,.153,.248],.012);
  // Tied crate and a folded swatch connect to the cloth line farther uphill.
  box(dark,-.202,.164,-.122,.079,.081,.099);
  box(bronze,-.202,.199,-.122,.088,.022,.11);
  box(plaster,-.197,.216,-.122,.072,.019,.064);
  box(0x48787a,-.196,.227,-.123,.067,.013,.059);
  for(const s of [-1,1]){
    rock(0x7d9f77,.201,.039,s*.237,.079,.04,.064);
    rock(0x648c62,.220,.054,s*.259,.037,.065,.034);
  }
  return anchor;
}

function buildFuture(b,base,near,surface){
  const ivory=0xffeaca,light=0xafe7e9,blue=0x2f6c87,navy=0x23465b,steel=0x577d8c,glass=0x39aaa9,orange=0xf79940,pearl=0xd0ebd5,ink=0x27445c;
  const {box,round,beam,quad}=b;
  const station=plot(surface,quarterPlots.station),pad=basis([73,-31,R]);b.set(base,station);
  // Ground-level covered entry on the south side; the cantilever roof,
  // plate and face continue the existing roof rhythm. Behind is the train
  // path; all of this extension is outside the viaduct, never over track.
  box(steel,0,.03,.279,.53,.061,.359);
  box(ivory,0,.071,.291,.536,.025,.352);
  box(navy,0,.075,.36,.355,.021,.226);
  for(let i=0;i<3;i++)box(i%2?glass:light,0,.059-.015*i,.469+.043*i,.487,.044,.047);
  for(const s of [-1,1]){
    beam(ivory,[s*.242,.070,.422],[s*.232,.405,.282],.043,.060);
    beam(steel,[s*.21,.069,.410],[s*.184,.372,.185],.021,.036);
    beam(blue,[s*.249,.390,.128],[s*.257,.416,.424],.029,.049);
  }
  // A continuous thin curved wing, not a line of decorative cubes.
  const shell=[[-.293,.405],[-.13,.461],[.094,.460],[.304,.404]];
  for(let i=1;i<shell.length;i++){
    const [x,y]=shell[i-1],[u,v]=shell[i];
    quad(i===2?light:pearl,[x,y,.136],[x,y,.452],[u,v,.452],[u,v,.136]);
    const drop=.026;
    quad(blue,[x,y-drop,.136],[u,v-drop,.136],[u,v-drop,.452],[x,y-drop,.452]);
    quad(steel,[x,y,.452],[x,y-drop,.452],[u,v-drop,.452],[u,v,.452]);
    beam(orange,[x,y-.018,.449],[u,v-.018,.449],.019,.015);
  }
  b.set(near,station);
  for(const x of [-.232,-.112,.014,.143,.230]){
    const y=.433+.024*Math.cos(x*7);
    beam(steel,[x,y,.149],[x,y,.442],.012,.011);
  }
  for(const s of [-1,1]){
    box(orange,s*.228,.113,.406,.057,.013,.097);
    box(ink,s*.182,.110,.351,.046,.057,.088);
    box(light,s*.182,.14,.351,.041,.018,.077);
  }
  beam(light,[0,.093,.151],[0,.093,.439],.018,.011);
  for(const [i,P] of quarterPlots.relay.entries()){
    const [x,y,z]=P,far=i?1:-1;
    const relayFrame=pad.clone().multiply(new T.Matrix4().makeTranslation(x,y,z));
    b.set(base,relayFrame);
    // A chassis supports the outer pad from BELOW rather than adding a
    // second landing surface. The open approach and its animated hatch
    // stay clear at both endpoints of the courier relay.
    const ring=[[-.242,-.087,-.071],[-.205,-.087,-.195],[0,-.090,-.232],[.205,-.087,-.195],[.242,-.087,-.071]];
    for(let k=1;k<ring.length;k++)beam(blue,ring[k-1],ring[k],.049,.061);
    for(const s of [-1,1]){
      beam(ivory,[s*.226,-.061,-.115],[s*.111,-.272,-.128],.045,.035);
      beam(steel,[s*.199,-.105,.143],[s*.101,-.27,-.015],.031);
      round(blue,s*.228,-.072,.142,.044,.046,.044);
    }
    beam(orange,[far*.221,-.059,-.103],[far*.221,-.059,.15],.026,.022);
    b.set(near,relayFrame);
    for(let k=0;k<3;k++)box(orange,far*.217,-.020,k*.049-.062,.032,.014,.024);
    for(const s of [-1,1])box(light,s*.066,-.083,-.213,.066,.014,.025);
  }
  return station;
}
export function createQuarterDetail(group,surface) {
  const local=createVisibility(), material=new T.MeshLambertMaterial({vertexColors:true});
  const design=createBuilder();
  const quarters=[
    ['east','青瓦水巷 · 石阶茶渡',buildCanal],
    ['future','未来都市 · 轨道入口与接驳台',buildFuture],
  ].map(([id,name,build])=>{
    const base=make(),near=make(),root=new T.Group();root.name=name;
    const anchor=build(design,base,near,surface);
    const outline=bake(base,name+' · 轮廓',material),detail=bake(near,name+' · 近景',material);
    root.add(outline,detail);group.add(root);
    const sphere=outline.geometry.boundingSphere.clone().union(detail.geometry.boundingSphere);
    const axis=sphere.center.clone().normalize(), cap=Math.asin(sphere.radius/sphere.center.length()), outer=sphere.center.length()+sphere.radius;
    root.visible=detail.visible=false;
    return {id,root,outline,detail,anchor,sphere,axis,cap,outer,mid:false,close:false,size:0};
  });
  design.dispose();
  function update(_t,camera,height,visibility) {
    if(!visibility){visibility=local;visibility.start(camera,height);}
    const px=height*camera.projectionMatrix.elements[5]*.5;
    for(const q of quarters){
      // Doorways are ~.5 world units. Judge the doorway's pixel size,
      // not the Future district's much larger bounding sphere.
      const meters=px/Math.max(.25,q.sphere.center.distanceTo(camera.position));q.size=meters;
      q.mid=meters>(q.mid?13:16);q.close=meters>(q.close?45:58);
      q.root.visible=q.mid&&visibility.intersects(q.sphere)&&!visibility.beyond(q.axis,q.cap,q.outer);
      q.detail.visible=q.close;
    }
  }
  const data=()=>Object.fromEntries(quarters.map(q=>[q.id,{size:q.size,draws:q.root.visible?1+Number(q.detail.visible):0,
    tris:q.root.visible?(q.outline.geometry.index.count+(q.detail.visible?q.detail.geometry.index.count:0))/3:0}]));
  return {update,data,anchors:Object.fromEntries(quarters.map(q=>[q.id,q.anchor.clone()])),
    dispose(){for(const q of quarters){q.root.removeFromParent();q.outline.geometry.dispose();q.detail.geometry.dispose();}material.dispose();}};
}
