import {bellName,bellAnchor} from './vertical/shoal.js';
// 九境 • little mechanisms. Only the active vignette draws, via ≤3 reusable
// batches. One native letter reader, no second loop or physics.
// All shapes, motions and placements are original. Three.js MIT, same as atlas.
import {skyLetter} from './sky-letter.js';
import {basis, sites} from './vertical/model.js';
import {sphereNormal} from './zones.js';
import {REGIONS} from './regions.js';

const {sin,cos,PI,atan,atan2,asin,abs,min,max}=Math, tau=2*PI, rad=PI/180;
const clamp=x=>min(1,max(0,x)), ease=x=>clamp(x)**2*(3-2*clamp(x));
const breath=(p,k=.12)=>ease(p/k)*ease((1-p)/k);
const gold=0xffbd32,cream=0xfff2c2,coral=0xff4931,ink=0x174461,mint=0x53ffdb;
const windmill='kingdom: turning sails';

export function createInteractions({THREE:T,scene,world,camera,canvas}){
  const V=T.Vector3,M=T.Matrix4, colour=new T.Color(), pose=new T.Object3D();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const letter=canvas?skyLetter(canvas,stop,reduced):null;
  const letterTip=new V();
  const root=new T.Group();
  root.matrixAutoUpdate=false;
  root.visible=false;
  root.name='九境 • 旅行小景';
  const surface=[],water=[];
  let clock=0,active=null,inside=false,disposed=false,batches=null,material;

  // Use the same local axes as landmarks.js. Fixing a degree offset instead
  // would move the snow station away from the mail slot near the pole.
  function plot(id,x=0,z=0,yaw=0){
    const {lon,lat}=REGIONS.find(d=>d.id===id);
    const east=sphereNormal(lon+90,0), up=sphereNormal(lon,lat);
    const n=up.clone().multiplyScalar(10.18).addScaledVector(east,x)
      .addScaledVector(new V().crossVectors(east,up),z).normalize();
    const south=new V().crossVectors(east,n).normalize(), e=new V().crossVectors(n,south);
    const r=world.sampleRadius(atan2(n.x,n.z)/rad,asin(n.y)/rad);
    return new M().makeBasis(e,n,south).multiply(new M().makeRotationY(yaw)).setPosition(n.multiplyScalar(r));
  }
  function register(id,label,frame,x,y,z,radius,duration,paint,underwater=false) {
    const slot={id,label,frame,point:new V(x,y,z).applyMatrix4(frame),radius,duration,paint,underwater,
      activate(){
        if(disposed||inside!==underwater)return false;
        if(active?.slot===slot && clock-active.start<duration-.12)return false;
        if(!batches)prepare();
        active={slot,start:clock};
        if(id==='skymail')letter?.begin();
        root.matrix.copy(frame);root.matrixWorldNeedsUpdate=true;
        return true;
      }};
    (underwater?water:surface).push(slot);
    return slot;
  }
  function prepare(){
    material=new T.MeshLambertMaterial();
    const pool=(g,n)=>{
      const b=new T.InstancedMesh(g,material,n);
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      b.setColorAt(0,colour);b.instanceColor.setUsage(T.DynamicDrawUsage);
      b.frustumCulled=false;b.count=0;b.visible=false;
      // These painted particles are never additional input targets.
      b.raycast=()=>{};
      root.add(b);return b;
    };
    batches=[pool(new T.BoxGeometry(),90),pool(new T.IcosahedronGeometry(.5,0),108),
      pool(new T.TorusGeometry(1,.046,5,24),13)];
    scene.add(root);
  }
  function place(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,gain=1.6){
    if(w<.0002||h<.0002||d<.0002)return;
    const b=batches[type],i=b.count++;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();
    b.setMatrixAt(i,pose.matrix);b.setColorAt(i,colour.setHex(c).multiplyScalar(gain));
  }
  const box=(...a)=>place(0,...a), gem=(...a)=>place(1,...a);
  const ring=(c,x,y,z,r,rx=PI/2,ry=0,rz=0,k=3)=>place(2,c,x,y,z,r,r,r,rx,ry,rz,k);
  const star=(c,x,y,z,r)=>gem(c,x,y,z,r,r,r,0,0,0,5);
  function mail(x,y,z,s,yaw,tilt){
    // Cream envelope, folded vermilion flap and wax seal on both sides.
    const X=cos(yaw),Z=sin(yaw);
    box(cream,x,y,z,.355*s,.208*s,.027*s,0,yaw,tilt);
    for(const j of [-1,1]){
      for(const k of [-1,1]){
        const u=(.081*k*cos(tilt)-.049*sin(tilt))*s,v=(.081*k*sin(tilt)+.049*cos(tilt))*s;
        box(coral,x+u*X+j*.015*s*Z,y+v,z-u*Z+j*.015*s*X,.19*s,.018*s,.009*s,0,yaw,tilt+.49*k);
      }
      gem(coral,x+j*.016*s*Z,y,z+j*.016*s*X,.062*s,.062*s,.034*s,0,yaw);
    }
  }
  // ① Bridge towers relay the tide signal along the exact curved suspension
  // cables. Sample once; do not traverse or modify the baked harbour mesh.
  function pier(l){
    const lat=a=>8+7*sin(2*a*rad)-3*sin(4*a*rad)+4*sin(a*rad);
    const n=sphereNormal(l,lat(l)),t=sphereNormal(l+.01,lat(l+.01)).sub(n).normalize();
    const side=t.cross(n).normalize(),r=10.21+.14*ease(1-abs(l)/22);
    return new M().makeBasis(new V().crossVectors(n,side),n,side).setPosition(n.multiplyScalar(r));
  }
  const snags=[];
  for(let j=-18;j<=18;j++){
    const f=pier(j),h=abs(j)<10?.26+1.07*(j/10)**2:1.33-.119*(abs(j)-10);
    for(const side of [-1,1])snags.push({j,v:new V(0,h+.058,side*.268).applyMatrix4(f)});
  }
  const towers=[-10,10].map(l=>pier(l));
  function signal(p){
    for(const {j,v} of snags){
      const pulse=(p*2.1-(j+18)/57+1)%1;
      const k=breath(p)*(.39+1.13*(1-ease(pulse*3.2)));
      star(pulse<.071?mint:j%3?gold:cream,v.x,v.y,v.z,.196*k);
    }
    for(const [i,tower] of towers.entries()){
      const v=new V(0,1.487,0).applyMatrix4(tower);
      for(let j=0;j<6;j++){
        const k=(p*2.2+i*.48+.048*j)%1;
        const a=i?1:-1,d=.55*k;
        const x=v.x+a*d, y=v.y+1.22*sin(PI*k), z=v.z+.31*sin(k*tau);
        star(j?cream:coral,x,y,z,breath(p)*sin(k*PI)*(.301-.043*j));
      }
    }
  }
  for(const [i,m] of towers.entries()){
    const p=new V(0,.98,0).applyMatrix4(m);
    register(i?'port-east':'port','红桥 · 潮信',new M(),p.x,p.y,p.z,.596,4.1,signal);
  }
  const span=new V(0,.18,0).applyMatrix4(pier(0));
  register('port-span','红桥 · 潮信',new M(),span.x,span.y,span.z,.408,4.1,signal);

  // ② Spin up the real mill; exactly two extra turns so it settles back
  // onto the world clock without a discontinuity. Chaff is carried east.
  const sails=scene.getObjectByName(windmill);
  register('kingdom','风铃王国 · 麦浪',plot('kingdom',-1.73,.825,.45),0,.889,.38,.692,4.8,p=>{
    if(sails?.parent?.visible)sails.rotateZ(-tau*2*ease(p));
    for(let j=0;j<31;j++){
      const q=(p*1.38+j*.389)%1, a=j*2.399+tau*q;
      const y=.7+.34*sin(a)+q*.84;
      const s=breath(q)*breath(p)*(.057+.028*cos(j));
      gem(j%3?gold:cream,-.47+q*2.86,y,.48+.365*cos(a),s,s*2.8,s*.61,a*.31,q*tau,a,3);
    }
  });

  // ③ The orange control tower scans the rail viaduct, lifting a stack of
  // luminous rotating arcs from its observation deck.
  const a=.287,city=plot('future',.891*cos(a)+.641*sin(a),.891*sin(a)-.641*cos(a),-a);
  register('future','未来城 · 脉冲塔',city,0,1.106,0,.468,4.5,p=>{
    const v=breath(p);
    for(let j=0;j<3;j++){
      const u=(p*2+j/3)%1,r=.329+.706*ease(u),y=1.095+1.228*u;
      for(let k=0;k<18;k++){
        if(k%6===0)continue;
        const b=k*tau/18+p*6*(j%2?1:-1);
        box(k%6===1?gold:mint,sin(b)*r,y,cos(b)*r,.29*r,.073*v*breath(u),.051*v*breath(u),0,b,0,4.7);
      }
    }
    for(let k=0;k<10;k++){
      const b=k*tau/10;
      box(cream,.301*sin(b),1.112,.301*cos(b),.049,.091*v,.021,0,b,0,5);
    }
  });

  // ④ Traditional paper lanterns with an inner wick, bindings and a tassel.
  for(const z of [.92,-1.13]){
    const u=1.47*z+.23;
    register(z>0?'east':'east-north','青瓦水巷 · 放天灯',plot('east',.345*sin(u),z,atan(.345*1.47*cos(u))),0,.417,0,.668,6,p=>{
      for(let j=0;j<7;j++){
        const q=clamp((p-.058*j)/.652),s=.193*breath(q,.18)*(1+.14*sin(j*7));
        const x=sin(j*4.2)*(.51+.43*q)+.14*sin(q*7+j),y=.615+q*(1.8+.39*cos(j*3)),d=.121+.365*sin(7.8*j+q*2);
        gem(j%3?coral:gold,x,y,d,s*1.25,s*1.57,s*1.25,0,q*4,0,5);
        for(const k of [-1,1])box(gold,x,y+k*.52*s,d,.72*s,.115*s,.72*s,0,q*4);
        star(cream,x,y-.59*s,d,s*.39);
        box(coral,x+.042*s,y-.84*s,d,s*.11,s*.471,s*.109,0,q*4,.14*sin(q*9+j));
      }
    });
  }
  // ⑤ Alpine mail dispatch. The clock sends one sealed letter over the roofs.
  register('polar','雪线邮站 · 一封急件',plot('polar',-.2,-.716,.329),.37,.965,.035,.491,5.3,p=>{
    const q=ease(p);
    const x=.45-2.73*q+.59*sin(q*tau),y=.65+1.65*sin(q*PI)+.894*q,z=.54+.719*sin(q*tau);
    mail(x,y,z,1.48*breath(p),.48*cos(q*tau),.234*sin(q*9));
    for(let j=0;j<29;j++){
      const u=(p+j/29)%1, b=2.4*j+u*2.1;
      star(j%2?cream:0x9ae6ff,.368+u*1.09*cos(b),1.82+.763*sin(PI*u)-1.75*u*u,.036+u*1.066*sin(b),
        .087*breath(p)*breath(u,.21));
    }
  });

  // ⑥ The brass instrument plots a seven-star asterism; points connect in
  // order and three inner planets rise into a moving armillary.
  const dipper=[[-.99,.34],[-.761,.194],[-.465,.29],[-.115,.086],[.284,-.136],[.65,-.091],[.921,.141]];
  register('desert','星盘驿 · 观星',plot('desert',.592,-.91,-.19),0,1.565,0,.641,6.15,p=>{
    const v=breath(p),u=ease(p*2.9), h=1.59+.921*u;
    ring(gold,0,h,0,.401*v,.85,p*tau);
    ring(mint,0,h,0,.356*v,-.243,-p*tau);
    star(cream,0,h,0,.223*v);
    for(let i=0;i<7;i++){
      const q=ease((p-.047*i)*11)*v,[x,z]=dipper[i],y=h+.215+.328*z;
      star(i%2?mint:cream,x*q,y,z*q,.147*q);
      if(i===0)continue;
      const [xx,zz]=dipper[i-1], dx=x-xx,dz=(z-zz)*1.052, length=Math.hypot(dx,dz);
      box(gold,(xx+x)*.5*q,h+.215+.164*(zz+z),(zz+z)*.5*q,length*q,.024*q,.024*q,
        0,-atan2(z-zz,dx),atan2(.328*(z-zz),Math.hypot(dx,z-zz)),3.6);
    }
  });

  // ⑦ A strombolian pulse: separate fountains, broken basalt crust and
  // fading cinders. Individual grains follow ballistic arcs, not a glow decal.
  register('volcano','烬海岬 · 熔泉',basis([-168,-32,10.18]),0,1.558,-.12,.65,4.8,p=>{
    for(let j=0;j<58;j++){
      const u=(p*2.74+.718*j)%1,b=2.399*j,d=u*(.58+.377*cos(j*4.1));
      const k=breath(p), h=4*u*(1-u)*(.81+.59*sin(j*5.9))*k;
      const w=breath(u,.18)*k*(.094+.072*cos(j*1.65));
      gem(j%4?j%2?gold:coral:0x9f3725,sin(b)*d,1.519+h-.591*d*d,cos(b)*d-.12,
        w,w*(j%4?1.92:1.27),w*.86,b,u*5,1.24*(u-.5),j%4?6:2.4);
    }
    for(let j=0;j<10;j++){
      const u=(p*1.412+j/10)%1,k=sin(PI*u)*breath(p);
      gem(j%2?0xdb8871:0xa17375,u*1.25+.275*sin(4*j),1.64+2.24*u,-.45+.316*sin(j*3.5),.691*k,.58*k,.721*k,0,j,0,1.148);
    }
  });

  // ⑧ The diving bell breathes out pearl rings and a small golden school.
  function bubble(p){
    const k=breath(p);
    for(let i=0;i<7;i++){
      const q=(2.45*p+i/7)%1,x=.59+.091*sin(q*6+i),y=-1.219+q*.889,z=.31+.075*cos(q*6+i);
      const r=(.026+.064*q)*k*breath(q);
      ring(i%2?mint:cream,x,y,z,r,.208*sin(i),.32*sin(i));
      star(cream,x-r*.692,y+r*.723,z,r*.241);
    }
    for(let i=0;i<9;i++){
      const a=-p*tau*1.25+i*.21, d=.398+.074*cos(i*7);
      const x=.59+sin(a)*d,y=-1.124+.364*p+.059*sin(2*a+i*7),z=.31+d*cos(a);
      const s=.14*breath(p)*(.73+.25*cos(i*3));
      gem(i%3?gold:coral,x,y,z,s*1.23,s*.715,s*.559,0,a,0,3.6);
      gem(cream,x+.712*cos(a)*s,y,z-.712*sin(a)*s,s*.526,s*.667,s*.185,0,a);
      star(ink,x-.285*cos(a)*s,y+.117*s,z+.285*sin(a)*s,s*.251);
    }
  }
  register('reef','礁湾 · 潜水钟',basis(sites.reef),.59,-1.445,.31,.195,5.3,bubble,true);

  // The same story is legible from above, without capturing normal zoom.
  const shallowBell=scene.getObjectByName(bellName);
  if(shallowBell){
    const near=basis(sites.reef).multiply(new M().makeTranslation(...bellAnchor))
      .multiply(new M().makeScale(1,.435,1)).multiply(new M().makeTranslation(-.59,1.445,-.31));
    register('reef','浅礁 · 水镜钟',near,.59,-1.445,.31,.22,5.3,bubble);
    const slot=surface[surface.length-1];
    slot.shoal=shallowBell;
    slot.exposed=()=>shallowBell.parent?.visible&&shallowBell.parent.parent?.visible;
  }

  // ⑨ Cloud clock. Gyroscope wheels spin and dispatch a flock of swifts.
  const gyro=scene.getObjectByName('黄铜经纬环');
  register('sky','天空港 · 候鸟归航',basis(sites.sky),-.12,.862,-.09,.64,5.92,p=>{
    if(gyro?.parent?.visible)gyro.rotation.y=clock*.43+tau*2*ease(p);
    for(let j=0;j<9;j++){
      const q=clamp((p-.034*j)/.726), a=q*1.39*tau+.191*j, d=.29+q*1.94+.214*sin(j*4);
      const x=-.12+sin(a)*d,y=1.39+.196*sin(j*3)+.392*sin(PI*q)+.23*q,z=-.09+cos(a)*d;
      const s=breath(q)*(.104+.014*cos(j)),f=.75*sin(12*tau*q+j);
      gem(j%3?cream:gold,x,y,z,1.84*s,s*.718,s*.71,0,a);
      for(const i of [-1,1]){
        const h=sin(f)*.674*s,b=i*cos(f)*.751*s;
        box(i===1?cream:0x94ebff,x+sin(a)*b,y+h,z+cos(a)*b,.69*s,.186*s,1.59*s,-f*i,a,0,2.2);
      }
    }
  });

  // Optional finds. No checklist, badges, prompts, unlocks or stored progress.
  const mailbox=register('skymail','空邮筒 · 远方来信',basis(sites.sky),.413,.133,.451,.113,5.2,p=>{
    const q=ease(min(p,.46)),a=q*PI;
    letterTip.set(.413+1.16*sin(a),.214+1.19*sin(a)+.483*q,.451+.412*sin(3*a)+.774*q);
    mail(letterTip.x,letterTip.y,letterTip.z,1.34*breath(p),.39-.672*sin(3*a),.247*cos(3*a));
  });
  // The gust starts at the real slot and returns there. The little courier
  // uses the existing two shape buffers, depth test and world clock. Its
  // centre is also the tap target; there is no overlay or invisible unlock.
  const flying={id:'skymail-flight',point:new V(),radius:0,airmail:true,
    activate(){
      if(!inFlight||!mailbox.activate())return false;
      active.caught={point:flying.point.clone(),size:flightSize,yaw:bank,tilt:roll,beat};
      inFlight=false;
      return true;
    }};
  let inFlight=false,flightSize=0,bank=0,roll=0,beat=0;
  const breeze=new V(),caught=new V(),wingPitch=new M();
  function airpost(point,size,yaw,tilt,flap){
    // A banked, depth-tested envelope. Show the sealed face even looking
    // straight down at the island, when a vertical card would be edge-on.
    root.matrix.makeRotationFromQuaternion(camera.quaternion)
      .multiply(wingPitch.makeRotationX(-.23+.18*flap)).setPosition(point);
    root.matrixWorldNeedsUpdate=true;
    mail(0,0,0,size,yaw,tilt);
    // Indigo/red edge and bright ochre wax leave a readable silhouette at 1x.
    const c=cos(tilt),s=sin(tilt),x=cos(yaw),z=sin(yaw);
    box(ink,0,0,0,.374*size,.227*size,.018*size,0,yaw,tilt);
    for(let i=-2;i<=2;i++){
      const u=(.06*i*c+.082*s)*size,w=(.06*i*s-.082*c)*size;
      box(i%2?ink:coral,u*x+.016*size*z,w,-u*z+.016*size*x,
        .036*size,.017*size,.007*size,0,yaw,tilt+.24);
    }
    gem(gold,.034*size*z,0,.034*size*x,.036*size,.036*size,.014*size,0,yaw,0,3);
    // Two folded paper feathers at each crease beat out of phase.
    for(const side of [-1,1])for(let i=0;i<2;i++){
      const bend=.38+.45*flap-.24*i,span=.046-.014*i;
      const dx=side*(.174+span*cos(bend)),dy=.063-.048*i+span*sin(bend);
      const u=(dx*c-dy*s)*size,v=(dx*s+dy*c)*size;
      box(i?0xffbd43:0xfff8df,u*x,v,-u*z,span*2.15*size,.044*size,.015*size,
        0,yaw,tilt+side*bend,2.6);
    }
  }
  function glide(u){
    // Away from the tower and over the open channel east of the pier.
    // An eddy holds the letter within reach for several seconds.
    const k=ease(u/1.3)*ease((6.8-u)/1.47),a=tau*u/6.8;
    flying.point.set(.413+k*(1.04+.20*sin(a)),.15+k*(1.22+.14*sin(2*a)),
      .51+k*(.30-.235*cos(a))).applyMatrix4(mailbox.frame);
    bank=.45*sin(2*a+.5);roll=.26*cos(2*a)-.14*sin(a);beat=sin(7*a);
    flightSize=1.43*ease(k*1.45);
    flying.radius=flightSize*.186;
    inFlight=k>.54;
    airpost(flying.point,flightSize,bank,roll,beat);
  }
  function deliver(from,p){
    // Keep the first frame at the actual place the player touched. The
    // short approach ends on the same point used by the native reader.
    const q=ease(p/.46),axis=breeze.set(0,0,-1).applyQuaternion(camera.quaternion);
    const d=axis.dot(caught.copy(from.point).sub(camera.position));
    caught.copy(camera.position).addScaledVector(axis,d*.69);
    letterTip.lerpVectors(from.point,caught,q);
    airpost(letterTip,from.size*(1+.52*q),from.yaw*(1-q),from.tilt*(1-q)+.18*sin(PI*q),from.beat*(1-q));
  }
  for(const [j,[lon,lat]] of [[-34,-27],[8,-74]].entries()){
    register(j?'comet-south':'comet','观测台 · 彗尾',basis([lon,lat,10.16]),0,.94,.429,.818,5,p=>{
      for(let i=0;i<36;i++){
        const q=clamp(1.43*p-.011*i),h=breath(q)*(.315-.0084*i);
        star(i%3?mint:cream,-3.29+6.58*q,1.412+1.53*sin(PI*q)+.053*sin(i*9),.861-.686*q+.044*sin(i*1.8),h);
      }
    });
  }
  for(const [j,[lon,lat]] of [[26,-24],[155,-40],[-108,-39]].entries()){
    register(['cove','cove-west','cove-south'][j],'守夜灯塔 · 掠海光',basis([lon,lat,10.16]),0,1.152,0,.496,5.45,p=>{
      const a=p*tau*1.54, v=breath(p);
      star(cream,0,1.474,0,.474*v);
      for(let i=0;i<27;i++){
        const d=.166+.072*i;
        const b=a-.086*d;
        const w=.104*breath(i/28)*v;
        gem(i%4?gold:cream,sin(b)*d,1.474-.139*d,cos(b)*d,w,w,w,0,0,0,5);
      }
    });
  }
  const withFlight=[...surface,flying];
  // A wink in the scenery, never a screen-space marker. At most one cue,
  // on the same clock, materials and instance buffers as an active scene.
  // Test the view at 5 Hz, not per mesh per frame. Ordinary depth testing
  // hides samples behind buildings. Suppress them in cabins and while reading.
  const aim=new V(),viewDir=new V();
  let nextCheck=0,subject=null,since=0,lastCue=null;
  function nearby(opts){
    const list=inside?water:surface;
    let winner=null,best=Infinity;
    for(const slot of list){
      const {id,point}=slot;
      if(slot.shoal&&!slot.exposed())continue;
      if(opts?.sky&&id!=='sky'&&id!=='skymail')continue;
      if(id==='port-span'||(!opts?.sky&&id==='sky'))continue;
      if(id==='skymail'&&(!letter||!world.sky?.root.visible))continue;
      aim.copy(point).project(camera);
      if(aim.z>=1||aim.z<=-1||abs(aim.x)>.98||abs(aim.y)>.84)continue;
      if(!inside){
        viewDir.copy(camera.position).sub(point);
        if(viewDir.dot(point)<0||viewDir.lengthSq()>(id==='skymail'?27:22)**2)continue;
      }
      const score=aim.x*aim.x+aim.y*aim.y+(id==='sky'?.42:id==='skymail'?-.12:0);
      if(score<best){winner=slot;best=score;}
    }
    return winner;
  }
  function idle(t,opts,riding){
    if(!canvas||riding||letter?.busy()||(!inside&&opts?.dive)){
      subject=null;nextCheck=0;return;
    }
    if(t>=nextCheck||(subject&&subject.underwater!==inside)){
      nextCheck=t+.2;
      const next=nearby(opts);
      if(next!==subject){subject=next;since=t;}
    }
    if(!subject)return;
    const id=subject.id;
    const isMail=id==='skymail';
    if((reduced&&!isMail)||(isMail&&!world.sky.root.visible))return;
    const u=reduced?2.7:((t-since)%(isMail?9.4:6.2))-.24;
    const p=u/(id==='reef'?2.25:isMail?7.25:1.48);
    if(p<=0||p>=1)return;
    const k=breath(p,.3),wave=sin(PI*p);
    if(!batches)prepare();
    root.matrix.copy(subject.frame);root.matrixWorldNeedsUpdate=true;
    for(const b of batches)b.count=0;
    if(id==='reef'){
      for(let i=0;i<3;i++){
        const q=clamp((p-i*.16)/.68),x=.59+.034*sin(q*6+i),y=-1.22+.46*q;
        ring(0xbbfbff,x,y,.31,.028*breath(q,.26),.22,1.9*q+i,0,4);
      }
    }else if(id==='skymail'){
      if(u>.45){glide(u-.45);lastCue=id;publish();return;}
      // A glint at the slot just before the wind lifts the letter.
      const wave=sin(PI*u/.45),k=wave,h=.19+.154*wave;
      box(gold,.486,.18+.069*wave,.45,.016*k,.17*wave,.016*k);
      box(0xff4620,.543,h,.45,.119*k,.081*k,.024,0,.36,.13*sin(t*4),4.2);
      box(cream,.411,.151,.514+.046*k,.112*k,.057*k,.014,.55,.03,.15,5);
      star(gold,.49,h+.048,.45,.071*k);
    }else if(id.startsWith('comet')){
      const a=sin(PI*p),s=.098*a;
      box(cream,0,1.569,1.115,s,.62*k,s,0,0,.28,6);
      box(mint,0,1.569,1.115,.55*k,s,s,0,0,.28,5);
      star(cream,0,1.57,1.126,.265*k);
    }else if(id.startsWith('cove')){
      const a=p*PI*1.1;
      star(cream,0,1.474,0,.437*k);
      for(let i=1;i<6;i++){
        const d=.185*i,w=(.119-.015*i)*k;
        gem(gold,sin(a)*d,1.474-.18*d,cos(a)*d,w,w,.222*k,0,a,0,4);
      }
    }else if(id==='sky'){
      ring(gold,-.12,1.338,-.09,.39*k,p*PI,0,0,4);
    }else if(id.startsWith('port')){
      const pos=subject.point;
      aim.copy(pos).setLength(pos.length()+.46);
      star(gold,aim.x,aim.y,aim.z,.224*k);
    }else if(id==='future'){
      ring(mint,0,1.12+.46*p,0,.46*k);
    }else if(id.startsWith('east')){
      gem(gold,0,.58+.34*wave,0,.15*k,.205*k,.15*k,0,t,0,4);
    }else if(id==='kingdom'){
      for(let i=0;i<3;i++)star(gold,p*.78-.3,.91+.2*sin(p*5+i),.58,.089*k);
    }else if(id==='polar'){
      star(cream,.37,.965+.38*wave,.035,.176*k);
    }else if(id==='desert'){
      for(let i=0;i<3;i++)star(cream,.3*cos(t+i*2.09),1.77+.11*wave,.3*sin(t+i*2.09),.122*k);
    }else if(id==='volcano'){
      for(let i=0;i<3;i++)star(gold,.17*cos(i*2.1),1.53+.42*wave,.17*sin(i*2.1),.1*k);
    }
    lastCue=id;publish();
  }
  function publish(){
    root.visible=true;
    for(const b of batches){
      b.visible=b.count>0;
      if(b.visible)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
    }
  }
  function stop(){
    if(!active)return;
    // world.update supplies the authoritative phases on every visible frame.
    active=null;root.visible=false;
  }
  return {
    targets:()=>disposed?[]:inside?water:inFlight?withFlight:surface,
    update(t,dt,opts,riding=false){
      if(disposed)return;
      clock=t;
      inside=!!opts?.inside;
      lastCue=null;inFlight=false;
      if(!active){root.visible=false;idle(t,opts,riding);return;}
      subject=null;nextCheck=0;
      const {slot,start,caught:from}=active,p=(t-start)/(from?1.88:slot.duration);
      if(letter&&slot.id==='skymail'&&(p>=.46||reduced)){
        for(const b of batches)b.count=0;
        if(from)deliver(from,.46);
        else{slot.paint(.46);letterTip.applyMatrix4(slot.frame);}
        letterTip.project(camera);
        letter.reveal(letterTip.x,letterTip.y);
        stop();return;
      }
      if(p>=1||p<0||inside!==slot.underwater){stop();return;}
      for(const b of batches)b.count=0;
      if(from)deliver(from,p);else slot.paint(p);
      publish();
    },
    active:()=>active?.slot.id??null,
    cue:()=>lastCue,
    clear:stop,
    dispose(){
      disposed=true;stop();letter?.dispose();
      if(!batches)return;
      root.removeFromParent();
      for(const b of batches){b.geometry.dispose();b.dispose();}
      material.dispose();batches=null;
    }
  };
}

