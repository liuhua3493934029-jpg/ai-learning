import * as T from './phase1/vendor/three.module.js';
import {createWorld as base} from './prototype-base.js';
import {zoneBase,createVisibility,sphereNormal} from './zones.js';
import {REGIONS,LINKS} from './regions.js';
import {buildLandmarks} from './landmarks.js';
import {createTraffic} from './traffic.js';
import {createSky} from './vertical/model.js';
import {createReef} from './vertical/reef.js';
const skyDir=sphereNormal(101,-9),reefDir=sphereNormal(2,-38);
export {REGIONS};

export function createWorld(group,{load=1,mode='zoned',scenario='mixed',map='double'}={}){
 const ground=new T.Group(),zoned=new T.Group(),details=new T.Group();
 group.add(ground,zoned,details);
 const b=base(ground,{reservations:REGIONS.filter(r=>!['port','reef','sky'].includes(r.id)).map(r=>[r.lon,r.lat,11])});
 const fishCount=scenario==='sea'||(scenario==='mixed'&&load>1)?28*load:0;
 const reef=fishCount?createReef(ground,{count:fishCount}):null;
 const {zoneList,dispose}=mode==='merged'?{zoneList:[],dispose(){}}:zoneBase(ground,zoned);
 const l=buildLandmarks(T,details,REGIONS,{load:scenario==='traffic'?1:load,sampleRadius:b.sampleRadius,scenario});
 const flyers=scenario==='static'?0:3*load,sky=createSky({count:flyers});details.add(sky.root);
 const seaStops=[{id:'water-a',lon:0,lat:3},{id:'water-b',lon:44,lat:-35.2}];
 const graphLinks=[...LINKS.filter(link=>['rail','air','boat'].includes(link.mode)),{from:'water-a',to:'water-b',mode:'boat',waypoints:[[0,-18],[2,-38],[22,-43],[37,-43]]}];
 const traffic=createTraffic(details,[...REGIONS,...seaStops],graphLinks,b,load,scenario!=='static');
 const visibility=createVisibility();
 const bounds=l.pieces.map(x=>{
  x.root.updateWorldMatrix(true,true);
  const bounds=new T.Box3().setFromObject(x.root).getBoundingSphere(new T.Sphere());
  const r=bounds.center.length(),dir=bounds.center.clone().normalize();
  return {...x,dir,bounds,maxR:r+bounds.radius,cap:Math.asin(Math.min(1,bounds.radius/Math.max(1e-6,r))),visibleLOD:true};
 });
 const optional=(x,on)=>Array.isArray(x)?x.forEach(v=>v.visible=on):x&&(x.visible=on);
 const state={active:0,activeZones:0,detailRegions:0,dynamic:0,totalDynamic:traffic.total+48+flyers+fishCount,routeCount:traffic.routes.length,mode,load,scenario,map};
 let frame=0;
 return {
  radius:b.radius, maxRadius:Math.max(14.2,...bounds.map(v=>v.maxR)),
  sampleRadius:b.sampleRadius, data:()=>({...state}),
  update(dt,t,camera,height=600){
   // Background/slow-frame resumption uses world-clock absolute phase for the new services.
   b.update(dt,t,camera);visibility.start(camera,height);
   const smart=mode==='zoned';
   let active=0,detailCount=0;
   for(const z of zoneList){
    z.node.visible=!smart||!visibility.beyond(z.dir,z.cap,z.rmax)&&visibility.intersects(z.geometry.boundingSphere);
    if(z.node.visible)active++;
   }
   for(const v of bounds){
    v.root.visible=!smart||(!visibility.beyond(v.dir,v.cap,v.maxR)&&visibility.intersects(v.bounds));
    const size=visibility.diameterPixels(v.bounds);
    if(!smart)v.visibleLOD=true;
    else if(v.visibleLOD&&size<112)v.visibleLOD=false;
    else if(!v.visibleLOD&&size>145)v.visibleLOD=true;
    optional(v.details,v.visibleLOD);
    if(v.root.visible&&v.visibleLOD)detailCount++;
   }
   
   sky.root.visible=!smart||!visibility.beyond(skyDir,.3,14.25);
   if(sky.root.visible)sky.update(t);
   let fishVisible=false;
   if(reef){
    const show=!smart||!visibility.beyond(reefDir,.25,10.4);
    reef.root.visible=show;
    if(show){reef.update(t,.52);fishVisible=true;}
    else reef.water.visible=false;
   }
   traffic.update(t,visibility,smart);
   state.active=mode==='merged'?2:active;state.activeZones=mode==='merged'?2:zoneList.length;state.detailRegions=detailCount;state.dynamic=48+traffic.submitted+(sky.root.visible?flyers:0)+(fishVisible?fishCount:0);frame++;
  },
  dispose(){traffic.dispose();sky.dispose();reef?.dispose();l.dispose();dispose();b.dispose();group.remove(ground,zoned,details);}
 };
}
