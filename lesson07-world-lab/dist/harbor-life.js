// West mail slip. A physical round trip: a parcel becomes a reply in a paper glider.
// Motion is evaluated from world time, not a timer queue. No events can be missed,
// repeated, or blocked by orbiting away, boarding a train, or pausing the world.
import * as T from './phase1/vendor/three.module.js';
import {basis,build,mesh,dispose} from './vertical/model.js';
import {sphereNormal} from './zones.js';

const {PI,cos,sin}=Math,{smoothstep:s,lerp}=T.MathUtils;
const V=T.Vector3,ink=0x153652,glass=0x1c7485,cream=0xfff3cf,red=0xe94228,
      teal=0x17998c,ochre=0xffae27,mahogany=0x964934,timber=0xe49554,foam=0xbdf9ef;
const PERIOD=36;
const deck=x=>.038-.055*x-.041*x*x;
const cx=.91,cz=-.085,reach=.654,dropAngle=2.735,loadAngle=1.306;
const dx=cx+reach*cos(dropAngle),dz=cz+reach*sin(dropAngle);
const bx=cx+reach*cos(loadAngle)+.209,bz=cz+reach*sin(loadAngle);
const hinge=-.377;
const field=basis([-17,0,10.18]);

// One static, vertex-coloured batch. The curved timber boards follow the west
// shoreline's grade; the gate faces the sea so it's readable in the low orbit.
function landing(){
 const g=build(),{box,line,drum,rock}=g;
 for(let i=-8;i<=13;i++){
  const x=i*.1,wide=i<=0, z=wide?.071:.073, d=wide?.74:.487;
  box(mahogany,x,deck(x)-.058,z,.104,.084,d,[0,0,-.055-.082*x]);
  box(i%3===0?0xf3bf79:0xe5a260,x,deck(x)-.014,z,.095,.027,d+.019,[0,0,-.055-.082*x]);
  if(i%3===1||i===-7)for(const f of [-1,1]){
   if(f>0&&i<=4&&i>0)continue; // clear the carrying lane
   const a=z+f*(d/2-.023);drum(ink,x,deck(x)-.19,a,.028,.034,.46,7);
   drum(cream,x,deck(x)+.038,a,.033,.033,.018,7);
  }
 }
 // Tiny sorting loft, cream siding, red standing-seam roof, open dispatch slot.
 box(0x5f4533,hinge,.102,-.099,.611,.093,.402);
 box(cream,hinge,.31,-.10,.542,.373,.376);
 for(const k of [-1,1]){
  const x=hinge+k*.239;
  box(teal,x,.305,.098,.039,.382,.035);
  box(teal,x,.305,-.287,.039,.382,.035);
  box(glass,x+.037*k,.32,-.092,.015,.16,.182);
  box(cream,x+.047*k,.32,-.092,.011,.16,.012);
  box(0x982e25,hinge,.532,-.10+k*.12,.66,.052,.286,[-k*-.43,0,0]);
  box(red,hinge,.56,-.10+k*.12,.664,.034,.286,[k*.43,0,0]);
  for(let j=-2;j<=2;j++)box(0xff7444,hinge+j*.126,.575,-.10+k*.12,.013,.014,.282,[k*.43,0,0]);
 }
 box(mahogany,hinge,.307,.092,.39,.262,.02);
 box(ink,hinge,.298,.106,.347,.215,.011);
 box(timber,hinge,.188,.13,.406,.026,.107);
 box(cream,hinge,.452,.119,.382,.063,.042);
 for(let i=-3;i<=3;i++)box(i%2===0?red:cream,hinge+.061*i,.421,.158,.062,.019,.122,[.29,0,0]);
 box(red,hinge,.63,-.10,.69,.054,.038);
 box(teal,hinge,.65,-.10,.24,.077,.14);
 box(ink,hinge,.692,-.10,.18,.014,.072);
 // Station's enamel envelope plaque.
 box(ink,hinge-.267,.435,.136,.116,.117,.032);
 box(cream,hinge-.267,.435,.155,.105,.069,.011);
 for(const k of [-1,1])line(red,[hinge-.267+k*.048,.463,.163],[hinge-.267,.422,.163],.006);
 // A working derrick, winch house and braced feet on the opposite end.
 const h=deck(cx);
 drum(ink,cx,h+.052,cz,.103,.125,.109,9);
 drum(teal,cx,h+.172,cz,.07,.09,.235,8);
 drum(ochre,cx,h+.28,cz,.102,.102,.039,8);
 drum(ink,cx,h+.365,cz,.042,.05,.15,8);
 for(const side of [-1,1])line(ink,[cx+side*.164,deck(cx+side*.164),cz+.022],[cx,h+.235,cz],.017);
 for(const x of [.04,.174,1.185,1.28]){
   box(mahogany,x,deck(x)+.051,-.084,.095,.11,.108);
   box(ochre,x,deck(x)+.058,-.084,.026,.103,.113);
 }
 for(let i=0;i<6;i++) rock(i%2?teal:0x577481,-.69+.09*i,-.124,.438+.033*sin(i),.17,.282,.132);
 return mesh(g.flush());
}

function cutter(){
 // +X is towards the wheelhouse; keep the cream foredeck clear of the parcel.
 const g=build(),{box,drum,line}=g;
 drum(ink,0,.02,0,.148,.125,.09,8);
 box(ink,0,.038,0,.636,.104,.261);
 box(red,0,.088,0,.652,.055,.269);
 box(cream,0,.124,0,.66,.025,.28);
 box(0xb3733f,-.174,.142,0,.291,.013,.237);
 box(teal,.121,.223,0,.25,.188,.225);
 box(glass,.121,.253,0,.261,.102,.235);
 for(const k of [-1,1]){
  for(const x of [.004,.118,.238])box(cream,x,.258,k*.12,.016,.1,.018);
  line(cream,[-.32,.18,k*.126],[-.066,.18,k*.126],.006);
  for(const x of [-.314,-.065])box(ink,x,.153,k*.126,.012,.066,.012);
  drum(cream,.134,.088,.143*k,.049,.049,.02,10,[PI/2,0,0]);
  drum(red,.134,.088,.151*k,.031,.031,.02,10,[PI/2,0,0]);
 }
 box(cream,.121,.316,0,.32,.04,.279);
 box(ochre,.121,.339,0,.323,.021,.28);
 drum(ink,.205,.39,0,.038,.04,.11,9);
 drum(red,.205,.422,0,.043,.043,.029,9);
 drum(cream,.02,.408,0,.009,.009,.14,6);
 box(red,.087,.461,0,.129,.056,.012);
 return mesh(g.flush());
}

export function createHarborLife(parent){
 const root=new T.Group();root.name='潮汐邮港 · 西栈桥的回信';root.applyMatrix4(field);parent.add(root);
 const pier=landing(),boat=cutter();
 pier.name='潮汐分拣所';boat.name='回信驳船';
 const props=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),100);
 props.name='吊臂、邮差与纸翼';props.frustumCulled=false;props.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(pier,boat,props);
 const frame=new T.Matrix4(),obj=new T.Matrix4(),world=new T.Matrix4(),orient=new T.Quaternion(),angles=new T.Euler(),
       pos=new V(),scale=new V(),color=new T.Color(),up=new V(),side=new V(),aft=new V(),cargo=new V(),wing=new V(),tangent=new V();
 const center=new V(.63,.36,.89).applyMatrix4(field),bounds=new T.Sphere(center,2.07),axis=sphereNormal(-13,-4);
 let count=0,last=-Infinity,active=false;
 function part(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  obj.compose(pos.set(x,y,z),orient.setFromEuler(angles.set(rx,ry,rz)),scale.set(w,h,d));
  props.setMatrixAt(count,world.multiplyMatrices(frame,obj));
  props.setColorAt(count++,color.setHex(c));
 }
 const launch=new T.CatmullRomCurve3([
  [hinge,.713,-.10],[-.37,1.01,-.116],[.18,1.29,-.148],[1.48,1.07,-.089],[1.9,.81,.568],
  [1.313,.544,1.23],[.55,.47,1.01],[.645,.344,.702],[bx-.209,.002,bz]
 ].map(v=>new V(...v)),false,'centripetal');
 const state={active:false,phase:0,detail:false,action:'',boat:[0,0,0],courier:[0,0,0],mail:[0,0,0]};
 function animate(t,detail){
  const q=t%PERIOD;count=0;state.phase=q;state.detail=detail;
  state.action=q<5.5?'arriving':q<12?'unloading':q<17?'courier':q<20?'sorting':q<27.4?'reply':q<28?'received':'outbound';
  // The boat traces an oval with a genuine berth interval; her bow and load
  // come to rest under the hook. The hull is tangent to the curved water.
  const u=s(q<6?q+PERIOD:q,28,41.5),a=2*PI*u,px=bx-.635*sin(a),pz=bz+.885*(1-cos(a));
  up.set(px,Math.sqrt(9.96**2-px*px-pz*pz),pz).normalize();
  aft.set(.635*cos(a),0,-.885*sin(a));side.crossVectors(aft,up).normalize();aft.crossVectors(up,side);
  boat.position.copy(up).multiplyScalar(9.96+.006*sin(2.62*t)).y-=10.18;
  boat.quaternion.setFromRotationMatrix(frame.makeBasis(aft,up,side));
  frame.setPosition(boat.position);boat.position.toArray(state.boat);
  cargo.set(-.209,.216,0).applyMatrix4(frame);
  const speed=Math.sin(PI*u);
  if(speed>.06&&detail)for(const f of [-1,1])for(let k=0;k<5;k++){
   part(foam,.298+.081*k,.013-.004*k,.141*f*(1+.105*k),.077,.017,.045*speed,0,-f*.21);
  }
  const crane=s(q,8,10.6)-s(q,13.1,16.8),angle=lerp(loadAngle,dropAngle,crane);
  const endX=cx+reach*cos(angle),endZ=cz+reach*sin(angle),base=deck(cx)+.422;
  frame.makeRotationY(-angle).setPosition(cx,base,cz);
  part(teal,-.026,.005,0,.212,.146,.178);
  part(glass,-.016,.051,0,.213,.064,.181);
  part(cream,-.026,.096,0,.239,.025,.211);
  part(ochre,.329,.085,0,.703,.043,.063,0,0,.207);
  part(ink,0,.187,0,.033,.19,.051);
  part(ink,.32,.218,0,.692,.012,.012,0,0,-.189);
  part(red,-.168,-.017,0,.108,.12,.162);
  const raised=s(q,6.7,8.3)-s(q,10.5,11.6),onDeck=deck(dx)+.067;
  const loadY=lerp(lerp(cargo.y,onDeck,crane),base-.049,raised);
  const hook=lerp(base+.052,loadY+.066,s(q,5.28,6.69)-s(q,11.79,12.85));
  const high=base+.156;
  part(ink,reach,(high+hook)*.5,0,.012,high-hook,.012);
  part(ochre,reach,hook+.006,0,.044,.03,.047);
  // Turn, stride to the crane, stoop, carry the parcel to the real mail slot.
  const walk=s(q,8.4,11.26),returning=s(q,12.9,16.1),dist=walk-returning;
  const personX=lerp(hinge,dx-.155,dist),personZ=lerp(.322,dz,dist);
  const j=s(q,11.64,12.43)-s(q,12.43,13);
  const bearing=(s(q,12.9,13.68)+.5*s(q,15.65,16.54))*PI;
  const stride=sin((walk+returning)*PI*8)*.043,raise=s(q,20,21)-s(q,24.6,25.25);
  const hold=s(q,11.73,12.4)-s(q,16.94,17.5);
  const feet=deck(personX)+.003;
  const facing=bearing+(.5*PI*s(q,17.7,19.15));
  frame.makeRotationY(-facing).setPosition(personX,feet,personZ);
  pos.set(personX,feet,personZ).toArray(state.courier);
  part(0x805334,0,.009,0,.155,.009,.121);
  const bounce=.32*Math.abs(stride)-.056*j;
  for(const f of [-1,1]){
   part(ink,f*stride,.051, .028*f,.039,.089,.038,0,0,-f*stride*5);
   part(ink,f*stride*1.45+.004,.018,.028*f,.056,.026,.043);
   const wave=f>0?raise:0;
   part(ochre,.016+hold*.053+(1-hold)*stride*f+.031*wave,.129+bounce+.076*wave-.025*j,.061*f,
     .042,.096,.034,0,0,hold*1.21+.11*(1-hold)+wave*(1.91+.31*sin(q*8)));
   part(cream,.016+hold*.088+(1-hold)*stride*f+.075*wave,.088+bounce+.15*wave+.025*hold-.027*j,.061*f,.035,.035,.036);
  }
  part(ochre,0,.126+bounce,0,.103,.129,.108);
  part(red,0,.185+bounce,0,.116,.025,.111);
  part(0xffc087,.012,.236+bounce,0,.103,.092,.105);
  part(ink,-.043,.243+bounce,0,.019,.069,.109);
  part(teal,0,.294+bounce,0,.126,.05,.129);
  part(ink,.046,.273+bounce,0,.095,.018,.139);
  for(const f of [-1,1])part(ink,.066,.243+bounce,f*.028,.009,.016,.013);
  part(red,-.059,.133+bounce,0,.04,.094,.114);
  part(cream,-.082,.149+bounce,0,.009,.035,.072);
  // Receiving window opens as the courier arrives. The striped dispatch flag
  // rises, then the return envelope takes wing and alights back on the cutter.
  const open=s(q,13.9,15.65)-s(q,18.71,19.69);
  frame.identity();
  for(const f of [-1,1])part(teal,hinge+f*(.085+open*.14),.295,.151,.167,.194,.014,0,0,0);
  if(open>.04){
   part(0xffb946,hinge,.299,.123,.326,.195,.022);
   part(ink,hinge-.102,.241,.152,.098,.088,.033);
   part(0xffc787,hinge-.102,.31,.154,.091,.079,.039);
   part(red,hinge-.102,.345,.157,.124,.028,.051);
  }
  part(ink,-.688,.459,-.051,.014,.82,.014);
  const flag=s(q,17.53,19.41)-s(q,26.44,27.62);
  part(red,-.599,.511+.28*flag,-.055,.181,.113,.019,0,.105*sin(t*3),0);
  part(cream,-.599,.511+.28*flag,-.043,.077,.052,.013);
  const held=s(q,12.19,12.53),feed=s(q,16.55,17.56);
  let x=cargo.x,y=cargo.y,z=cargo.z;
  if(q>=6.7&&q<12.5){x=endX;y=loadY;z=endZ;}
  if(q>=12.19&&q<18.1){
   x=lerp(dx,personX+.151*cos(facing),held);
   y=lerp(onDeck,feet+.13+bounce+.072*feed,held);
   z=lerp(dz,personZ+.151*sin(facing)-.116*feed,held);
  }
  if(q>=18.1&&q<27.4){
   const progress=s(q,19.96,27.4);
   launch.getPoint(progress,wing);launch.getTangent(progress,tangent);
   const landing=s(q,26.44,27.4);
   wing.lerp(cargo,landing);x=wing.x;y=wing.y;z=wing.z;
   const wings=(s(q,19.95,20.57)-s(q,26.7,27.37));
   if(wings>.01){
    frame.makeRotationY(-Math.atan2(tangent.z,tangent.x)).setPosition(wing);
    for(const f of [-1,1]){
     const tilt=f*(.25+.163*sin(q*7)),sweep=.32*f;
     part(cream,-.025,.009,.106*f*wings,.212,.018,.177*wings,tilt,sweep,0);
     // Stripe follows the same folded sheet rather than floating over it.
     pos.set(0,.007,.062*f*wings).applyQuaternion(orient);
     part(red,-.025+pos.x,.009+pos.y,.106*f*wings+pos.z,.208,.014,.034*wings,tilt,sweep,0);
    }
   }
  }
  const extent=1-s(q,17.06,17.67)+s(q,19.14,20.07);
  if(extent>.001){
   const size=extent*(1-.46*(s(q,20.03,20.72)-s(q,26.73,27.33)));
   frame.identity().setPosition(x,y,z);part(0xffcf69,0,0,0,.143*extent,.127*size,.134*extent);
   part(red,0,0,0,.039*extent,.13*size,.139*extent);
   part(red,0,0,0,.147*extent,.13*size,.027*extent);
  }
  state.mail[0]=x;state.mail[1]=y;state.mail[2]=z;
  props.count=count;props.instanceMatrix.needsUpdate=true;props.instanceColor.needsUpdate=true;
 }
 function update(t,camera,height,visibility){
  const distance=camera.position.distanceTo(center),pixel=height*camera.projectionMatrix.elements[5]/(2*distance);
  root.visible=!visibility.beyond(axis,.22,11.63)&&visibility.intersects(bounds);
  active=state.active=root.visible;
  if(!active)return;
  const detail=pixel>19;
  if(!detail&&t>=last&&t-last<1/15)return;
  if(detail&&Math.abs(t-last)<.0001&&state.detail)return;
  last=t;animate(t,detail);
 }
 return {root,update,data:()=>state,dispose:()=>dispose(root)};
}
