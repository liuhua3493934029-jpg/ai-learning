import * as T from './phase1/vendor/three.module.js';
import {build,mesh,dispose} from './vertical/model.js';
import {createMailOrbit,mailSpeed,mailEpoch,mod} from './mail-orbit.js';
import {sphereNormal} from './zones.js';
const {PI}=Math,{clamp,smoothstep:s}=T.MathUtils;
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4;
const brass=0xfbb337, cream=0xfff3d2, dark=0x18354c, red=0xe53e27, glass=0x266e82, turquoise=0x13847e;
const face=[0,0,-PI/2],wheel=[PI/2,0,0],UP=new V(0,1,0);
const light=(g,name)=>{const o=mesh(g.flush());o.name=name;o.material.emissive.setRGB(.022,.022,.019);return o};

// One local track frame per coach, +X nose, +Y geodetic up, +Z starboard.
// Passages are distance-parametrised, including the join at Snowline.
export function railway(routes){
 const length=routes.reduce((a,r)=>a+r.len,0);
 function point(d,p){
   for(const r of routes){if(d<=r.len)return r.point(d/r.len,p);d-=r.len}
   return routes.at(-1).point(1,p);
 }
 const a=new V(),b=new V(),n=new V(),f=new V(),z=new V(),m=new M();
 function frame(d,p,q,span=.124){
   point(d,p);n.copy(p).normalize();
   f.copy(point(d+span,a)).sub(point(d-span,b));
   z.crossVectors(f,n).normalize();f.crossVectors(n,z).normalize();
   q.setFromRotationMatrix(m.makeBasis(f,n,z));
 }
 return {point,frame,length};
}

// A bidirectional mail service, not two trains occupying one rail. At a
// terminus the brakes ease in, both cabs stop, then the driver changes ends.
// The train never pivots on the spot; only the passenger's viewpoint turns.
export function timetable(t,span,speed=.73,dwell=4){
 const accel=1.55, leg=span/speed+accel, cycle=leg+dwell;
 const a=((t%(cycle*2))+2*cycle)%(2*cycle),back=a>=cycle,u=a%cycle;
 const braking=Math.min(u,leg-u),b=clamp(braking/accel,0,1);
 const delta=braking<accel?speed*accel*b*b*(1-.5*b):speed*(braking-.5*accel);
 const d=u<leg*.5?delta:span-delta;
 return {distance:back?span-d:d,turn:(back?PI:0)+PI*s(u,leg+.32,cycle-.32),returning:back,waiting:u>=leg,period:cycle*2};
}

function coach(color,cab,detail){
 const g=build(),{box,drum,line}=g;
 if(!detail){
   box(dark,0,.058,0,.31,.042,.132);
   box(color,0,.101,0,.384,.067,.172);
   box(cream,0,.168,0,.38,.087,.166);
   box(glass,0,.167,0,.382,.059,.169);
   for(let i=-2;i<=2;i++)box(cream,i*.09,.166,0,.014,.074,.171);
   box(dark,0,.22,0,.395,.023,.188);
   box(color,0,.236,0,.378,.018,.169);
   box(cream,0,.248,0,.291,.013,.121);
   box(brass,0,.123,0,.386,.011,.174);
   if(cab)box(color,.2*cab,.125,0,.035,.099,.158);
 }else{
   for(let k of [-1,1]){
    for(let s of [-1,1]){
     drum(dark,k*.112,.043,s*.065,.034,.034,.03,9,wheel);
     drum(brass,k*.112,.043,s*.081,.013,.013,.007,8,wheel);
    }
    line(brass,[.174*k,.085,-.088],[.174*k,.21,-.088],.004);
    line(brass,[.174*k,.085,.088],[.174*k,.21,.088],.004);
    if(k!==cab)box(dark,k*.199,.117,0,.032,.147,.112);
   }
   if(cab){
    for(const z of [-1,1]){
     drum(brass,.22*cab,.132,z*.047,.019,.019,.009,10,face);
     drum(cream,.226*cab,.132,z*.047,.012,.012,.005,9,face);
     box(cream,.191*cab,.178,z*.068,.008,.068,.01);
     box(brass,.219*cab,.094,z*.052,.006,.006,.035);
    }
    box(cream,.191*cab,.178,0,.008,.068,.009);
    box(dark,.223*cab,.065,0,.029,.027,.166);
   }
   for(let i=-3;i<=3;i++)box(0xe2c9a1,i*.024,.257,0,.012,.006,.085);
 }
 return light(g,detail?'黄铜灯罩与车轮':'邮运车厢');
}
function trackside(path,id){
 const g=build(),ties=build(),p=new V(),q=new Q(),a=new V();
 const continuous=!!path.support;
 const n=continuous?Math.ceil(path.length/.108)*2:Math.ceil(path.length/.105),delta=path.length/n;
 function box(b,c,x,y,z,w,h,d){
   a.set(x,y,z).applyQuaternion(q).add(p);
   b.box(c,a.x,a.y,a.z,w,h,d,q);
 }
 // Main rails + risers are carried by two continuous, mitred strips.
 const positions=[],colors=[],indices=[],rgb=new T.Color();
 const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,11],[11,10],[10,9],[9,8],[8,7],[7,6]];
 if(continuous)edges.push([12,13],[13,14],[14,15],[15,12]);
 const rowSize=continuous?16:12;
 const add=(col,z,y)=>{a.set(0,y,z).applyQuaternion(q).add(p);positions.push(...a.toArray());colors.push(...rgb.set(col).toArray());};
 for(let i=0;i<=n;i++){
   const distance=i*delta;
   path.frame(distance,p,q);
   for(let sign of [-1,1]){
     add(0x344756,sign*.108,-.004);add(0x475a65,sign*.072,-.004);
     add(0x92a7ae,sign*.072,.012);add(0xabc0c0,sign*.056,.012);
     add(0x344756,sign*.056,-.004);add(0x61463a,sign*.052,-.004);
   }
   // Sweep both rails AND the bridge deck with the same cross sections.
   // Adjacent chunks share exact endpoint positions and tangents.
   if(continuous){
    add(0x86614b,-.099,-.014);add(0x86614b,.099,-.014);
    add(0x5c4940,.092,-.116);add(0x5c4940,-.092,-.116);
   }
   if(i)for(const [j,k] of edges){
     const b=i*rowSize;indices.push(b+j-rowSize,b+k-rowSize,b+j,b+j,b+k-rowSize,b+k);
   }
   if(i===n)continue;
   if(path.support){
     // Put footings only at clear columns. No per-step deck boxes:
     // they overlapped at tight turns and opened gaps on a grade break.
     if(i%12===0){
      const floor=path.support(distance),h=floor?p.length()-floor:0;
      if(h>.13){
       box(g,0x967862,0,-h*.5-.048,0,.098,h-.025,.144);
       box(g,0xb39274,0,-.137,0,.115,.06,.188);
      }
     }
   }else if(i%4===0){
     box(g,0x765849,0,-.139,0,.086,.27,.155);
     box(g,0x9c8270,0,-.039,0,.145,.044,.198);
   }
   if(i%(continuous?22:11)===0){
     const sign=Math.floor(i/(continuous?22:11))%2?1:-1;
     box(g,0x354953,0,.065,sign*.122,.026,.154,.023);
     box(g,brass,0,.15,sign*.122,.036,.034,.032);
   }
   if(!continuous||i%2===0)box(ties,0x8d5038,0,.002,0,.044,.008,.21);
 }
 const rail=new T.BufferGeometry();rail.setIndex(indices);
 rail.setAttribute('position',new T.Float32BufferAttribute(positions,3));rail.setAttribute('color',new T.Float32BufferAttribute(colors,3));rail.computeVertexNormals();
 const track=mesh(rail);track.material.side=T.DoubleSide;
 const sleepers=light(ties,'枕木'),pillars=light(g,'桥墩与道灯');
 return {track,sleepers,pillars};
}

function makeTrain(root,id,name,color,path,epoch,start=.65,end=.65,course=false){
 const spans=path.closed?Math.ceil(path.length/4.6):1,n=3,p=new V(),q=new Q(),turnQ=new Q();
 const trackSections=Array.from({length:spans},(_,i)=>{
  const span=path.length/spans,from=i*span,mid=path.point(from+span*.5,new V());
  const strip=spans===1?path:{length:span,frame:(d,p,q)=>path.frame(from+d,p,q),support: d=>path.support(from+d)};
  return {mid,...trackside(strip,id)};
 });
 const cars=Array.from({length:n},(_,i)=>{
  const car=coach(color,i-1,false),trim=coach(color,i-1,true);
  car.add(trim);if(course){car.add(mailLivery(i));car.scale.set(1,1.22,1.13);}root.add(car);return car;
 });
 for(const {track,sleepers,pillars} of trackSections)root.add(track,sleepers,pillars);
 const targets=cars.map((car,i)=>({id,mode:'rail',point:new V(),radius:.192,object:car}));
 return {
   id,name,mode:'rail',cars,targets,p,q,path,epoch,course,
   update(t,riding){
    const a=path.closed?{distance:mod((t+epoch)*mailSpeed,path.length),turn:0,waiting:false}:timetable(t+epoch,path.length-start-end);
    const d=a.distance+(path.closed?0:start);this.turn=a.turn;this.distance=d;this.waiting=a.waiting;
    path.frame(d,p,q,.24);q.multiply(turnQ.setFromAxisAngle(UP,a.turn));
    for(let i=0;i<n;i++){
     const o=cars[i];
     path.frame(d+(i-1)*.421,o.position,o.quaternion);
     targets[i].point.set(0,.127,0).applyQuaternion(o.quaternion).add(o.position);
    }
    if(!path.closed)for(const {track,pillars,sleepers} of trackSections)track.visible=pillars.visible=sleepers.visible=riding;
   },
   lod(camera,riding,view){
    const near=camera.position.distanceToSquared(p)<90;
    for(const {mid,track,pillars,sleepers} of trackSections){
     if(path.closed){
      // Let the renderer's frustum reject off-screen chunks; reject chunks
      // beyond the curvature before submitting either track or sleepers.
      const front=mid.dot(camera.position)>Math.max(43,mid.length()*8.5-2.2*camera.position.length());
      const range=mid.distanceToSquared(camera.position);
      track.visible=front;pillars.visible=front&&range<405;
      sleepers.visible=front&&range<(riding?72:100);
     }else if(!riding&&camera.position.length()<20){
      track.visible=pillars.visible=true;sleepers.visible=near;
     }
    }
    for(const [i,o] of cars.entries()){
     o.visible=!riding||view!==2||i!==1;
     o.children[0].visible=near;
    }
   }
 };
}

// Visible cream roofs and vermilion bodies identify this single service even
// from orbit. The marking is physically attached to the middle coach.
function mailLivery(index){
 const group=new T.Group(),g=build();
 g.box(0xffdb8b,0,.261,0,.281,.026,.137);
 for(const side of [-1,1])g.box(0xffdc88,0,.102,side*.088,.272,.021,.006);
 if(index!==1){g.box(0x84262b,0,.278,0,.133,.029,.105);group.add(light(g,'朱红邮车车顶'));return group;}
 group.add(light(g,'第七课邮车铭牌'));
 const c=document.createElement('canvas');c.width=192;c.height=96;
 const ctx=c.getContext('2d');ctx.fillStyle='#fff1c4';ctx.fillRect(0,0,192,96);
 ctx.strokeStyle='#86262a';ctx.lineWidth=6;ctx.strokeRect(5,5,182,86);
 ctx.fillStyle='#86262a';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='bold 76px Georgia';ctx.fillText('07',96,52);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide});
 const badge=new T.Mesh(new T.PlaneGeometry(.244,.122),mat);badge.name='邮车 07';badge.position.y=.276;badge.rotation.x=-Math.PI/2;group.add(badge);
 return group;
}
function makeBoat(ferry){
 const o=ferry.boat,p=o.position,q=o.quaternion;
 const target={id:'ferry',mode:'boat',point:new V(),radius:.25,object:o};
 return {id:'ferry',mode:'boat',name:'红桥邮轮',targets:[target],p,q,scale:o.scale.x,
   update(t){ferry.pose(t);target.point.set(0,.09,0).applyQuaternion(q).add(p);},
   lod(camera,riding,view){if(riding&&view===2)o.visible=false;},
 };
}
function makeAir(root,sky,local){
 const o=local?sky.airship:sky.airship.clone();
 const p=new V(),q=new Q(),f=new V(),a=new V(),n=new V(),side=new V(),axes=new M();
 const id=local?'harbor':'aero',target={id,mode:'air',point:p,radius:.35,object:o};
 // Two routes: a quick orbit of the timekeeper and a climb over the world.
 // Distances are measured along a closed spline. Project its tangent onto
 // geodetic up so at no point can a change in longitude flip the horizon.
 let path;
 if(!local){
   root.add(o);o.name='流云邮航';
   o.material=o.material.clone();o.geometry=o.geometry.clone();
   path=new T.CatmullRomCurve3([[1,9,13.18],[32,23,13.79],[67,14,13.12],[87,-5,13.14],[90,-19,13.51],[111,-23,13.53],[130,-7,13.1],[148,19,12.6],[177,25,13.6],[-148,32,13.12],[-110,51,13.85],[-75,47,13.48],[-58,23,12.99],[-42,-9,13.07],[-22,-14,13.11]].map(([lon,lat,h])=>sphereNormal(lon,lat).multiplyScalar(h)),true,'centripetal');
   path.arcLengthDivisions=630;
 }
 return {id,name:local?'风帆环港艇':'流云邮航',mode:'air',p,q,targets:[target],
   update(t){
    if(local){sky.update(t);o.getWorldPosition(p);o.getWorldQuaternion(q);}
    else {
      const u=(t/72+.018)%1;
      path.getPointAt(u,p);n.copy(p).normalize();
      path.getPointAt((u+.002)%1,f).sub(path.getPointAt((u+.998)%1,a));
      side.crossVectors(f,n).normalize();f.crossVectors(n,side).normalize();
      q.setFromRotationMatrix(axes.makeBasis(f,n,side));
      o.position.copy(p);o.quaternion.copy(q);
    }
   },lod(camera,riding,view){o.visible=!riding||view!==2;}
 };
}
export function createFleet(scene,world,{course=false}={}){
 const root=new T.Group();scene.add(root);
 const [east,west,south]=world.traffic.routes.filter(r=>r.mode==='rail');
 const north=railway([east,west]),dunes=railway([south]);
 const lines=[makeTrain(root,'north','雪线特快',red,north,12.1),makeTrain(root,'south','星盘快车',turquoise,dunes,7.1,2.39,1.17)];
 if(course)lines.push(makeTrain(root,'course-mail','第七课 · 九境邮车',0xb5302f,createMailOrbit(world.sampleRadius),mailEpoch,0,0,true));
 if(world.ferry?.ready)lines.push(makeBoat(world.ferry));
 if(world.sky?.airship)lines.push(makeAir(root,world.sky,false),makeAir(root,world.sky,true));
 return {lines,root,update(t,id){for(const l of lines)l.update(t,id===l.id);},
  lod(camera,id,view){for(const l of lines)l.lod(camera,id===l.id,view)},
  dispose(){root.traverse(o=>{if(o.name==='邮车 07')o.material.map.dispose();});dispose(root)}};
}
