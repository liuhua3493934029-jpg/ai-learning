// Original provisional silhouette. One skinned vertex-colored mesh. The gameplay
// collider and world time do not own this rig; a later GLB player can replace it.
import {dressCandidate} from './traveler-candidate.mjs';
import * as T from '../preflight/package/build/three.module.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PI=Math.PI, TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const ease=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));
const c={
 coat:0x284450, coatLit:0x3d6271, seam:0x657e84, lining:0x202c39, pants:0x2b3442,
 leather:0x594238, belt:0x2d2223, sole:0x201a21, brass:0xbf9762, shadow:0x131b26,
 scarf:0x873b45, lip:0xb66f61, skin:0xc38d6c, skinShade:0x9f6a53, eye:0x252229, hair:0x312831
};
export function makeTraveler({candidate=false}={}){
 const figure=new T.Group(), rig=[], points=[], normals=[], colors=[], ind=[], weights=[];
 function joint(parent,x,y,z,name){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);
  if(parent!==null)rig[parent].add(b);
  rig.push(b);return rig.length-1;
 }
 const hip=joint(null,0,.93,0,'hips');
 const spine=joint(hip,0,.12,0,'torso');
 const neck=joint(spine,0,.455,0,'neck');
 const head=joint(neck,0,.145,-.008,'head');
 const scarf=joint(spine,.097,.39,.137,'scarf');
 const limbs=[-1,1].map(s=>{
  const thigh=joint(hip,s*.105,0,0,s<0?'leftThigh':'rightThigh');
  const shin=joint(thigh,0,-.426,0,s<0?'leftShin':'rightShin');
  const foot=joint(shin,0,-.419,0,s<0?'leftFoot':'rightFoot');
  const shoulder=joint(spine,s*.218,.345,0,s<0?'leftArm':'rightArm');
  const elbow=joint(shoulder,s*.028,-.264,0,s<0?'leftForearm':'rightForearm');
  const wrist=joint(elbow,s*.013,-.23,-.012,s<0?'leftHand':'rightHand');
  const tail=joint(hip,s*.12,.105,.038,s<0?'leftCoat':'rightCoat');
  return {s,thigh,shin,foot,shoulder,elbow,wrist,tail};
 });
 const light = new T.Color(), matrix=new T.Matrix4(), v=new T.Vector3(), n=new T.Vector3(), q=new T.Quaternion();
 function attach(source,b,color,offset,scale,rotation=[0,0,0],alternate=null){
  const geo=source.index?source.toNonIndexed():source;
  const pos=geo.getAttribute('position'), nor=geo.getAttribute('normal'), tint=geo.getAttribute('color');
  q.setFromEuler(new T.Euler(...rotation));
  const sizing=new T.Vector3(...scale);
  matrix.compose(new T.Vector3(...offset),q,sizing);
  let o=rig[b]; const bind=new T.Vector3();
  while(o?.isBone){bind.add(o.position);o=o.parent;}
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix).add(bind);
   n.fromBufferAttribute(nor,i).divide(sizing).normalize().applyQuaternion(q);
   if(tint)light.fromBufferAttribute(tint,i);else light.setHex(color);
   light.multiplyScalar(clamp(.94+v.y*.09+n.x*.07-n.z*.025,.76,1.13));
   let w=alternate?.weight(v)??0;
   points.push(v.x,v.y,v.z); normals.push(n.x,n.y,n.z);
   colors.push(light.r,light.g,light.b); ind.push(b,alternate?.sideBones?.[v.x<0?0:1]??alternate?.bone??b,0,0);weights.push(1-w,w,0,0);
  }
  if(geo!==source)geo.dispose();source.dispose();
 }
 function ell(b,color,x,y,z,w,h,d,rot=[0,0,0],blend=null){
  attach(new T.SphereGeometry(1,12,8),b,color,[x,y,z],[w,h,d],rot,blend);
 }
 function ring(b,color,x,y,z,top,bottom,height,ratio=1,rot=[0,0,0]){
  attach(new T.CylinderGeometry(top,bottom,height,12),b,color,[x,y,z],[1,1,ratio],rot);
 }
 function tor(b,color,x,y,z,r,t,scale=[1,1,1],rot=[0,0,0]){
  attach(new T.TorusGeometry(r,t,7,18),b,color,[x,y,z],scale,rot);
 }
 function robe(b,color,profile,start,end,offset=[0,0,0],z=.65,blend=null){
  const shape=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),16,start,end-start);
  attach(shape,b,color,offset,[1,1,z],[0,0,0],blend);
 }
 function bar(b,color,a,end,width,depth){
  const d=new T.Vector3(...end).sub(new T.Vector3(...a));const t=new T.Vector3(...a).addScaledVector(d,.5);
  const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));
  attach(new T.BoxGeometry(width,d.length(),depth),b,color,t.toArray(),[1,1,1],rot.toArray().slice(0,3));
 }
 if(candidate)dressCandidate({hip,spine,head,neck,scarf,limbs,attach,bar});
 else dressClassic();
 function dressClassic(){
 // Coat closure, layered shoulder capelet, sash, seams, brass loops, map case.
 ell(hip,c.pants,0,.01,0,.216,.166,.139);
 robe(spine,c.coat,[[.205,-.11],[.218,.016],[.187,.11],[.205,.22],[.244,.334],[.23,.392],[.144,.437],[.087,.438]],0,TAU);
 robe(spine,c.coatLit,[[.222,.269],[.254,.331],[.252,.38],[.187,.436],[.093,.454]],-1.17,4.27,[0,0,.016],.69);
 ring(hip,c.belt,0,.112,0,.211,.22,.067,.691);
 for(const s of [-1,1]){
  ell(spine,c.coatLit,s*.121,.342,-.071,.09,.079,.089);
  bar(spine,c.lining,[s*.13,.378,-.137],[s*.052,.12,-.135],.04,.012);
  bar(spine,c.seam,[s*.142,.377,-.139],[s*.067,.122,-.14],.009,.011);
 }
 for(let j=0;j<5;j++)ell(spine,c.brass,.055,.08+j*.052,-.145,.014,.014,.009);
 tor(hip,c.brass,-.017,.113,-.157,.033,.006,[1.15,.75,1]);
 ell(spine,c.leather,.135,.109,.141,.101,.14,.065);
 ell(spine,c.belt,.132,.164,.179,.108,.082,.047);
 bar(spine,c.leather,[-.148,.4,.102],[.124,.055,.158],.041,.024);
 bar(spine,c.leather,[-.15,.394,-.162],[.142,.042,-.154],.031,.024);
 ell(spine,c.brass,.139,.158,.225,.022,.020,.008);
 // Short scarf with its own trailing joint. The collar surrounds the neck without clipping face.
 ring(neck,c.scarf,0,-.018,0,.098,.104,.071,.87);
 tor(neck,0xa65558,0,.013,0,.098,.013,[1,1,.89],[PI/2,0,0]);
 ell(scarf,c.scarf,.018,-.137,.057,.057,.169,.029,[-.32,0,-.26]);
 ell(scarf,0x9e4f54,.04,-.22,.09,.034,.103,.018,[-.43,0,-.26]);
 // Head not spherical: jaw, nose, ears, brows and hood rim have distinct planes.
 ell(neck,c.skin,0,.052,-.003,.064,.114,.062);
 ell(head,c.skin,0,.006,-.027,.119,.151,.107);
 ell(head,c.skin,0,-.058,-.051,.088,.093,.09,[.13,0,0]);
 ell(head,c.skinShade,0,-.02,-.13,.023,.042,.021,[.28,0,0]);
 ell(head,c.lip,0,-.063,-.134,.032,.006,.006);
 for(const s of [-1,1]){
  ell(head,c.skinShade,s*.107,-.017,-.02,.018,.041,.026);
  ell(head,c.eye,s*.044,.015,-.122,.024,.008,.008,[0,s*.24,s*.09]);
  ell(head,c.hair,s*.045,.033,-.121,.025,.005,.006,[0,s*.24,s*.14]);
  ell(head,c.hair,s*.098,.036,-.049,.026,.085,.055,[.08,0,s*.12]);
 }
 ell(head,c.hair,0,.091,-.013,.123,.072,.107);
 // Open hood: its face remains open when approached from the front.
 robe(head,c.coat,[[.104,-.126],[.135,-.072],[.148,.008],[.147,.09],[.125,.175],[.06,.196],[0,.189]],-2.13,2.13,[0,0,.026],.94);
 robe(head,c.seam,[[.132,-.075],[.143,.005],[.144,.087],[.124,.16],[.092,.184]],-2.18,-2.06,[0,0,.025],.94);
 robe(head,c.seam,[[.132,-.075],[.143,.005],[.144,.087],[.124,.16],[.092,.184]],2.06,2.18,[0,0,.025],.94);
 for(const l of limbs){
  const {s,thigh,shin,foot,shoulder,elbow,wrist,tail}=l;
  ell(thigh,c.pants,0,-.177,.007,.104,.259,.114,[.05,0,0],{bone:shin,weight:p=>clamp((.565-p.y)*9,0,.55)});
  ell(shin,c.pants,0,-.135,.014,.083,.19,.087);
  ring(shin,c.leather,0,-.306,0,.091,.067,.237,.94);
  ring(shin,c.belt,0,-.228,0,.096,.092,.033,.97);
  ell(foot,c.leather,0,-.018,-.044,.08,.067,.142);
  ell(foot,c.sole,0,-.069,-.058,.082,.015,.145);
  bar(foot,c.brass,[s*.020,.035,-.031],[s*.020,.023,-.089],.018,.009);
  ell(shoulder,c.coatLit,0,-.047,0,.091,.123,.098);
  ell(shoulder,c.coat,0,-.145,.008,.079,.151,.083,[0,0,s*.12],{bone:elbow,weight:p=>clamp((1.18-p.y)*10,0,.5)});
  ell(elbow,c.coat,0,-.093,0,.066,.134,.070);
  ring(elbow,c.leather,s*.009,-.191,-.007,.065,.058,.065,.96,[.06,0,0]);
  ring(elbow,c.brass,s*.009,-.208,-.006,.059,.059,.010,.96);
  ell(wrist,c.skin,s*.006,-.050,-.01,.046,.071,.030,[0,0,s*.05]);
  ell(wrist,c.skinShade,-s*.031,-.042,-.029,.020,.036,.022);
  // Split coat panels, blended back to the hips where cloth meets the waist.
  const start=s<0?PI:0;
  robe(tail,c.coat,[[.107,-.41],[.123,-.386],[.125,-.256],[.114,-.088],[.091,.025]],start,start+PI,[s*-.04,0,-.013],.98,{bone:hip,weight:p=>clamp((p.y-.87)*4,0,1)});
  robe(tail,c.coatLit,[[.108,-.418],[.112,-.393],[.119,-.376]],start,start+PI,[s*-.04,0,-.013],.98);
 }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ind,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const skin=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide}));
 skin.add(rig[hip]);skin.frustumCulled=false;skin.bind(new T.Skeleton(rig));figure.add(skin);

 let stepDistance,stride=0,clock=0,gait=0,power=0,lift=0,land=0,onGround=false;
 const feet=[0,0];
 const speedForPose=state=>clamp(state.speed??0,0,5);
 function update(dt,state,{flow=false,rewind=false}={}){
  dt=clamp(dt,0,candidate?.083:.05);clock+=dt;
  const vel=speedForPose(state),moving=clamp(vel/.7,0,1),run=smooth(clamp((vel-2.5)/2.3,0,1));
  gait=ease(gait,moving,13,dt);
  power=ease(power,rewind?1:flow?.82:0,rewind||flow?10:6,dt);
  lift=ease(lift,state.grounded?0:1,state.grounded?18:12,dt);
  if(state.grounded&&!onGround&&lift>.28)land=.084;
  onGround=state.grounded;land*=Math.exp(-dt*12);
  // One cycle spans two steps. At a run a shorter portion of the cycle
  // is spent on the ground. Stance travel tracks the measured world speed.
  const length=candidate?mix(1.46,2.30,run):mix(.76,1.18,run);
  const stance=candidate?mix(.48,.31,run):.58;
  // A short stick deflection shortens the step without dragging the boot.
  const pace=candidate?vel/Math.max(.24,gait):vel;
  if(candidate)stepDistance=length*.5*Math.max(.24,gait);
  stride=(stride+dt*pace/length)%1;
  const step=TAU*stride;
  rig[hip].position.y=.909-.021*gait+.018*gait*Math.cos(step*2)-land+.008*Math.sin(clock*2.7)+.045*lift;
  rig[hip].rotation.set(-.04*run,0,.026*gait*Math.sin(step));
  rig[spine].rotation.set(-.13*run-.08*power+land*.45,.08*gait*Math.sin(step)+.11*power,-.025*gait*Math.sin(step));
  rig[head].rotation.set(.04*run,-.08*power,-.055*power+.025*Math.sin(clock*1.7));
  rig[scarf].rotation.set(.37*run+.15*power+.09*Math.sin(clock*6),.10*Math.sin(clock*5),.17*gait*Math.sin(step));
  if(candidate){
   // Lower the hips at contact to keep the reaching ankle within IK range.
   const dip=(1-Math.cos(2*step-2*PI*stance))*.5;
   rig[hip].rotation.x=0;
   rig[spine].rotation.x-=.04*run;
   // Account for the controller's 25 mm skin and the boot sole thickness.
   rig[hip].position.y=.887-land+.005*Math.sin(clock*2.7)+.045*lift
     -gait*(1-lift)*(.01+mix(.055,.084,run)*dip);
   rig[spine].rotation.y=.095*gait*Math.cos(step)+.11*power;
   rig[head].rotation.y=-.065*gait*Math.cos(step)-.18*power+.04*Math.sin(clock*1.4)*(1-gait);
   rig[head].rotation.x=.048*run-.065*power;
   rig[scarf].rotation.set(-.055-.51*run-.12*lift-.08*gait+.04*Math.sin(clock*5),
     .065*Math.sin(clock*3.6),.07*gait*Math.sin(step));
  }
  limbs.forEach(({s,thigh,shin,foot,shoulder,elbow,wrist,tail},i)=>{
   const p=(stride+i*.5)%1;const swing=p>stance;
   const h=swing?(p-stance)/(1-stance):p/stance;
   const travel=length*stance*((swing?smooth(1-h):h)-.5);
   const rise=swing?Math.sin(PI*h)*mix(.09,.20,run):0;
   const z=mix(travel*gait,s===1?-.145:.17,lift);
   const y=mix((candidate?.06:.082)+rise*gait,state.verticalSpeed>0?.25+(s===1?.075:0):.19,lift);
   feet[i]=y;
   const down=rig[hip].position.y-y;
   const d=clamp(Math.hypot(down,z),.22,.842);
   const knee=Math.acos(clamp((d*d-.426**2-.419**2)/(2*.426*.419),-1,1));
   const top=Math.atan2(-z,down)+Math.acos(clamp((.426**2+d*d-.419**2)/(2*.426*d),-1,1));
   rig[thigh].rotation.x=top;rig[shin].rotation.x=-knee;
   rig[foot].rotation.x=-top+knee+(swing?.26*Math.sin(PI*h)*gait:0);
   const swingArm=candidate?-.49*gait*Math.cos(step+i*PI)-.13:.51*gait*Math.sin(step+i*PI);
   const cast=s===1?power:power*.18;
   rig[shoulder].rotation.set(mix(swingArm+.28*lift,1.29,cast),-s*.11, s*(.12+.21*lift)+cast*.15);
   rig[elbow].rotation.set(.25+.18*run+.30*lift+.37*cast,0,-s*.03);
   rig[wrist].rotation.set(-.24*cast,.13*s*cast,.16*cast);
   rig[tail].rotation.set(-.29*run-.12*lift+.09*gait*Math.sin(step+i*PI),.05*gait*Math.sin(step+i*PI),s*.085*gait);
   if(candidate){
    rig[tail].rotation.x-=.16*gait+.02*Math.sin(clock*3.2);
    rig[elbow].rotation.x+=.16*run;
   }
  });
 }
 update(0,{grounded:true,speed:0});
 return {figure,skin,update,get stepDistance(){return stepDistance;},inspect:()=>({bones:rig.length,triangles:points.length/9,gait,power,lift,feet:[...feet]})};
}
