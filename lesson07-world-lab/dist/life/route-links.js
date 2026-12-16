// The existing south express is the clock and the transport. This dispatch
// has one item, not a second route, a quest, or a simulated world inventory.
import * as T from '../phase1/vendor/three.module.js';
import {railway,timetable} from '../ride-fleet.js';

const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,E=T.Euler;
const {smoothstep:s}=T.MathUtils;
const START=2.39, OVERHANG=1.17, EPOCH=7.1;
// The bottom clears the roof cap of the actual middle mail coach by 3 mm.
const ROOF=.257, tray=.076, zs=.30, zr=.238, lift=.385;
const navy=0x153950, brick=0xe14931, pale=0xffedab, gold=0xffb835;
const oak=0xc38444, jade=0x24c3ad;
const mod=(t,period)=>((t%period)+period)%period;

export function createSouthDispatch(rails){
 const south=rails?.[2];
 if(!south||south.len<=START+OVERHANG)return null;
 const path=railway([south]),span=path.length-START-OVERHANG;
 const period=timetable(0,span).period,leg=period*.5-4;
 function at(t){
  const a=mod(t+EPOCH,period),train=timetable(t+EPOCH,span),d=START+train.distance;
  const handled=leg+1.88, stow=leg+7.8, pack=period-2.96;
  if(a<leg)return {stage:'train',a,d,leg,z:0,y:ROOF,scale:1,waiting:train.waiting};
  if(a<handled){
    // Pick up, slide underneath the gantry, lower into the receiving cart.
    const u=a-leg;
    return {stage:'receive',a,d,leg,z:zr*s(u,.58,1.29),y:ROOF+(lift-ROOF)*s(u,.2,.61)-(lift-tray)*s(u,1.27,1.88),scale:1,waiting:train.waiting};
  }
  if(a<stow){
    const u=a-handled;
    return {stage:'delivered',a,d,z:zr,y:tray-.101*s(u,5.12,5.79),gate:1-s(u,5.81,6.08),scale:1,waiting:train.waiting};
  }
  if(a>=pack){
    // Rise from the supply box; raise the same wrapping to travel height;
    // traverse the short beam and lower it onto the stationary rail coach.
    const u=a-pack;
    return {stage:'load',a,d,z:zs*(1-s(u,1.12,2.03)),y:tray-.122+.122*s(u,.24,.73)+(lift-tray)*s(u,.73,1.18)-(lift-ROOF)*s(u,2,2.74),gate:s(u,0,.26),scale:1,waiting:train.waiting};
  }
  return {stage:'return',a,d,scale:0,waiting:train.waiting};
 }
 function trackFrame(d){
  const p=new V(),q=new Q();
  path.frame(d,p,q);return new M().makeRotationFromQuaternion(q).setPosition(p);
 }
 return {path,period,leg,at,origin:trackFrame(START),destination:trackFrame(path.length-OVERHANG),middle:trackFrame(START+span/2),span};
}

function parcel(g,lod,y=0,z=0,size=1){
 // Durable three-colour seal that can be picked out in both contexts:
 // gold straps on a cobalt box, with a scarlet destination tag on top.
 const W=.177*size,H=.104*size,D=.140*size;
 g.box(0x087da0,0,y+H*.5,z,W,H,D);
 g.box(0x0c6380,0,y+H*.85,z,W*1.04,H*.32,D*1.05);
 for(const k of [-1,1])g.box(gold,k*W*.255,y+H*.503,z,W*.112,H*1.031,D*1.071);
 g.box(brick,W*.03,y+H*1.02,z+.023*size,W*.55,H*.057,D*.39,0,-.3,0);
 if(lod===2)g.box(pale,W*.079,y+H*1.06,z+.023*size,W*.3,H*.048,D*.075,0,-.3,0);
}

function dock(g,t,lod,state,receive){
 const action=receive?state.stage==='receive':state.stage==='load';
 const here=receive&&(action||state.stage==='delivered')||!receive&&action;
 const yFloor=receive?-.025:-.049;
 const color=receive?oak:jade, stopZ=receive?zr:zs, z=stopZ+(receive ? .076 : .12);
 // Short cantilever beside an existing turn-around, not a second platform.
 for(const x of [-.134,.134]){
  g.box(navy,x,(.468+yFloor)*.5,z,.038,.488-yFloor,.044);
  g.box(color,x,.099,z,.057,.205,.065);
  if(lod)g.box(navy,x,.382,z-.035,.022,.144,.023,-.45,0,0);
 }
 const well=stopZ+.009, w=receive ? .161 : .223;
 // Offset the rail beside the hook so a top-down orbit can see the parcel.
 g.box(color,-.148,.529,(z-.07)*.5,.076,.043,z+.084);
 g.box(navy,-.148,.511,(z-.07)*.5,.084,.014,z+.091);
 g.box(gold,-.148,.528,-.073,.091,.038,.027);
 g.box(color,0,.511,z,.321,.042,.050);
 g.box(color,0,yFloor+.013,well,.293,.038,w);
 const door=here?(state.gate??1):0;
 for(const side of [-1,1]){
  g.box(color,side*.071,.014,well,.020,.126,w);
  g.box(color,side*(.041+.088*door),.09,well,.091,.023,w*.83);
 }
 for(const side of [-1,1]){
  g.box(navy,0,.072,well+side*w*.5,.293,.034,.022);
  g.box(navy,side*.139,.072,well,.025,.035,w);
 }
 g.box(brick,-.127,.14,z+.023,.073,.10,.037);
 if(lod){
  g.box(pale,-.127,.156,z+.043,.031,.026,.011);
  for(const x of [-.084,.075])g.box(pale,x,.063,well+w*.5+.009,.057,.013,.009,0,0,.4);
 }
 const approach=state.stage==='train';
 const cableZ=action?state.z:!approach?stopZ:receive?
     stopZ*(1-s(state.a,state.leg-.71,state.leg-.05)):stopZ*s(state.a,.15,.89);
 const easeIn=action&&receive?s(state.a,state.leg,state.leg+.21):1;
 const drop=action ? .465+(Math.min(.48,state.y+.11)-.465)*easeIn:.465;
 g.box(gold,-.148,.510,cableZ,.082,.035,.055);
 g.box(gold,-.072,.497,cableZ,.145,.021,.031);
 g.box(navy,0,(.505+drop)*.5,cableZ,.013,.505-drop,.013);
 g.box(gold,0,drop,cableZ,.071,.021,.075);
 if(here)parcel(g,lod,state.y,state.z,state.scale);
 // Same geometry budget as an existing world-life actor; its hands never
 // reach into the track. The hook does the loading, not a fixed NPC pose.
 if(lod){
  g.person(.218,yFloor+.006,z-.009,-2.91+.5*(1-s(state.z??stopZ,.155,stopZ)),
    receive?0xb65a2d:0x007483,receive?pale:gold,
    {size:.81,reach:action ? .65+.30*Math.sin(t*5):0,wave:action?Math.max(0,Math.sin(3.3*t))*.55:0});
 }
 return here?state.stage:'idle';
}

export function routeLinkScenes(rails){
 const trip=createSouthDispatch(rails);
 if(!trip)return [];
 const inv=trip.middle.clone().invert();
 const qi=new Q().setFromRotationMatrix(inv);
 const p=new V(),q=new Q(),e=new E();
 return [
  {id:'parcel-future-dispatch',anchor:trip.origin,radius:1.06,capacity:56,
    step(g,t,lod){return dock(g,t,lod,trip.at(t),false);}},
  {id:'parcel-salt-delivery',anchor:trip.destination,radius:1.06,capacity:56,
    step(g,t,lod){return dock(g,t,lod,trip.at(t),true);}},
  {id:'parcel-south-express',anchor:trip.middle,radius:trip.span*.5+.57,capacity:10,
   step(g,t,lod){
    const state=trip.at(t);
    if(state.stage!=='train')return 'idle';
    // Identical span (.124), centre distance and un-reversed quaternion as
    // cars[1]; the roof wrapping follows the coach through every curve.
    trip.path.frame(state.d,p,q);
    p.applyMatrix4(inv);q.premultiply(qi);e.setFromQuaternion(q,'YXZ');
    g.frame(p.x,p.y,p.z,e.y,e.x,e.z);parcel(g,lod,ROOF);
    return 'train';
   }}
 ];
}
