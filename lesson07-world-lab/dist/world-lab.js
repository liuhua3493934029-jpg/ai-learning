import {createOcean} from './ocean-expanse.js';
import {corridor} from './post-road.js';
import * as T from './phase1/vendor/three.module.js';
import {createWorld as base} from './prototype-base.js';
import {zoneBase,createVisibility,sphereNormal} from './zones.js';
import {REGIONS,LINKS} from './regions.js';
import {buildLandmarks} from './landmarks.js';
import {createTraffic,routeProfile} from './traffic.js';
import {createSky} from './vertical/model.js';
import {createSkyHarbor,SKY_HARBOR} from './sky-harbor.js';
import {createReef} from './vertical/reef.js';
import {createJourneyFerry} from './journey-ferry.js';
import {createLife} from './life/index.js';
import {createKingdomDetail} from './living-kingdom-detail.js';
import {createQuarterDetail} from './life/quarter-detail.js';
import {createLandDetail} from './life/land-detail.js';
import {createHarborLife} from './harbor-life.js';
import {createHarborDetail} from './harbor-detail.js';
const skyDir=sphereNormal(101,-9),reefDir=sphereNormal(2,-38);
export {REGIONS};
const localBound=id=>id==='east'||id==='polar'||id==='volcano'||id==='desert';

export function createWorld(group,{load=1,mode='zoned',scenario='mixed',map='double',tileDegrees=60,journey=true,interactive=false,harborUpgrade=false,lifeUpgrade=false,socialCount=0,socialWave=3}={}){
 const ground=new T.Group(),zoned=new T.Group(),details=new T.Group();
 group.add(ground,zoned,details);
 const hideTwoLegacyBoats=journey&&scenario!=='static';
 const railReserve=[];
 if(interactive){
   const stops=REGIONS.map(r=>r.id==='kingdom'?{...r,lon:-77.2,lat:34.4}:r.id==='east'?{...r,lon:91.4,lat:36.8}:r);
   const index=new Map(stops.map(r=>[r.id,r]));
   for(const link of LINKS.filter(l=>l.mode==='rail'))
     for(const p of routeProfile(link,index,{sampleRadius:()=>10.18}).samples)
       railReserve.push(p.normalize());
 }
 const b=base(ground,{railReserve,reservations:REGIONS.filter(r=>!['port','reef','sky'].includes(r.id)).map(r=>[r.lon,r.lat,r.id==='future'?13:journey?(r.id==='desert'?18:r.id==='volcano'?20:17):11]).concat(journey?corridor():[]),story:journey,retireFerryLoops:hideTwoLegacyBoats});
 const fishCount=journey||scenario==='sea'||(scenario==='mixed'&&load>1)?(load===1?28:28*load):0;
 const discardSource=mode!=='merged';
 const reef=fishCount?(journey?createOcean:createReef)(ground,{count:fishCount,restoreSource:!discardSource}):null;
 const {zoneList,dispose}=mode==='merged'?{zoneList:[],dispose(){}}:zoneBase(ground,zoned,{tileDegrees,discardSource});
 const sky=journey?createSkyHarbor():createSky({count:scenario==='static'?0:3*load});
 const flyers=journey?SKY_HARBOR.animatedCount:(scenario==='static'?0:3*load);
 details.add(sky.root);
 const skyBounds=new T.Sphere(skyDir.clone().multiplyScalar(SKY_HARBOR.radius),SKY_HARBOR.localRadius);
 let skyDetail=true; const showSky=()=>visibility.intersects(skyBounds);
 const seaStops=[{id:'water-a',lon:0,lat:3},{id:'water-b',lon:44,lat:-35.2}];
 const graphLinks=LINKS.filter(link=>['rail','air','boat'].includes(link.mode));
 if(!hideTwoLegacyBoats)graphLinks.push({from:'water-a',to:'water-b',mode:'boat',waypoints:[[0,-18],[2,-38],[22,-43],[37,-43]]});
 const stations=journey?REGIONS.map(r=>r.id==='kingdom'?{...r,lon:-77.2,lat:34.4}:r.id==='east'?{...r,lon:91.4,lat:36.8}:r.id==='volcano'?{...r,lon:179.18,lat:-38.15}:r):REGIONS;
 const traffic=createTraffic(details,[...stations,...seaStops],graphLinks,b,load,scenario!=='static',interactive);
 const railLines=traffic.routes.filter(r=>r.mode==='rail');
 if(interactive)railLines[2].clearBed=true;
 const living=lifeUpgrade&&interactive&&journey&&scenario!=='static';
 // Non-atlas callers (legacy tests and comparison pages) remain opt-in.
 if(!living||![2,4,6].includes(socialCount))socialCount=0;
 const configuredWave=socialCount?([1,2,3].includes(socialWave)?socialWave:3):0;
 const l=buildLandmarks(T,details,REGIONS,{load:scenario==='traffic'?1:load,sampleRadius:b.sampleRadius,scenario,story:journey,railLines,living});
 const ferry=hideTwoLegacyBoats?createJourneyFerry(T,details,b,{load,interactive}):null;
 // Experimental layer only: retain the same world, controls and navigation in A/B.
 const showHarbor=harborUpgrade&&interactive&&journey;
 const harborDetail=showHarbor?createHarborDetail(details):null;
 const harborLife=showHarbor&&scenario!=='static'?createHarborLife(details,b):null;
 const life=living
   ?createLife(details,b,{rails:railLines,ferry,sky,socialCount,socialWave:configuredWave}):null;
 const kingdomDetail=life?createKingdomDetail(details,b):null;
 const quarterDetail=life?createQuarterDetail(details,b):null;
 const landDetail=life?createLandDetail(details,b):null;
 const visibility=createVisibility();
 const bounds=l.pieces.map(x=>{
  x.root.updateWorldMatrix(true,true);
  // The canal boat turns within the basin; its entire swept volume lies inside
  // the stationary banks. A radial bound is tighter than the box diagonal.
  const bounds=journey&&localBound(x.id)?new T.Sphere(x.center,x.boundRadius):new T.Box3().setFromObject(x.root).getBoundingSphere(new T.Sphere());
  const r=bounds.center.length(),dir=bounds.center.clone().normalize();
  return {...x,dir,bounds,maxR:r+bounds.radius,cap:Math.asin(Math.min(1,bounds.radius/Math.max(1e-6,r))),visibleLOD:true};
 });
 const legacyDraws=ground.children.filter(x=>x!==reef?.root&&x!==reef?.water).map(node=>[node,node.visible]);
 const legacyCount=(hideTwoLegacyBoats?46:48)+(journey?1:0);
 const animCity=bounds.reduce((n,v)=>n+(v.root.userData.vehicles??0),0);
 const optional=(x,on)=>Array.isArray(x)?x.forEach(v=>v.visible=on):x&&(x.visible=on);
 const state={active:0,activeZones:0,detailRegions:0,dynamic:0,totalDynamic:legacyCount+animCity+(ferry?1:0)+traffic.total+flyers+fishCount+(reef?.extraTotal??0)-(reef&&!reef.fish?fishCount:0),routeCount:traffic.routes.length+(ferry?1:0),mode,load,scenario,map,tileDegrees,inside:false};
 return {
  radius:b.radius, maxRadius:Math.max(14.2,journey?14.4:0,...bounds.map(v=>(v.id==='kingdom'||localBound(v.id))&&journey?v.maxRadius:v.maxR)),
  traffic,ferry,sky,bounds,sampleRadius:b.sampleRadius, data:()=>({...state,socialCount,socialWave:configuredWave}),
  life:()=>life?{...life.data(),socialCount,socialWave:configuredWave,kingdom:kingdomDetail.data(),quarters:quarterDetail.data(),land:landDetail.data()}:null,
  harbor:()=>showHarbor?{detail:harborDetail?.data(),life:harborLife?.data()}:null,
  update(dt,t,camera,height=600,transit){
   const smart=mode==='zoned', inside=!!transit?.inside;
   if(state.inside!==inside){
    for(const [node,visible] of legacyDraws)node.visible=inside?false:visible;
    details.visible=zoned.visible=!inside;
    if(inside)life?.sleep();
   }
   state.inside=inside;
   if(inside&&reef){
    reef.root.visible=true;reef.update(t,transit.dive,true,camera,height);
    state.active=0;state.dynamic=fishCount+(reef.extraVisible??0);state.detailRegions=0;return;
   }
   b.update(dt,t,camera);visibility.start(camera,height);
   let active=0,detailCount=0,animVisible=0;
   for(const z of zoneList){
    z.node.visible=!smart||!visibility.beyond(z.dir,z.cap,z.rmax)&&visibility.intersects(z.geometry.boundingSphere);
    if(z.node.visible)active++;
   }
   for(const v of bounds){
    v.root.visible=!smart||(!visibility.beyond(v.dir,v.cap,v.maxR)&&visibility.intersects(v.bounds));
    // Reserve the waterfront's window lattices, stalls and railings for
    // views that can resolve them. The skyline and river never swap out.
    const size=visibility.diameterPixels(v.bounds)*(journey&&localBound(v.id)?camera.zoom*.46:1);
    if(!smart)v.visibleLOD=true;
    else if(v.visibleLOD&&size<112)v.visibleLOD=false;
    else if(!v.visibleLOD&&size>145)v.visibleLOD=true;
    optional(v.details,v.visibleLOD);
    if(v.root.visible){if(v.visibleLOD)detailCount++;v.root.userData.update?.(t);animVisible+=v.root.userData.vehicles??0;}
   }
   sky.root.visible=!!transit?.sky||!smart||(!visibility.beyond(skyDir,.32,15.2)&&showSky());
   if(sky.root.visible){
    if(!smart||transit?.sky)skyDetail=true;
    else {
     const size=visibility.diameterPixels(skyBounds);
     if(skyDetail&&size<93)skyDetail=false;
     else if(!skyDetail&&size>123)skyDetail=true;
    }
    if(sky.details)sky.details.visible=skyDetail;
    if(scenario!=='static')sky.update(t);
   }
   let fishVisible=false;
   if(reef){
    const show=!!transit&&!transit.sky||!smart||!visibility.beyond(reefDir,.32,10.85);
    reef.root.visible=show;
    if(show){
     const depth=transit?.dive??(scenario==='sea'?.52:0);
     reef.update(t,depth,false,camera,height);fishVisible=reef.deep.visible;
    }else {reef.water.visible=false; if(journey) reef.extraVisible=0;}
   }
   traffic.update(t,visibility,smart);
   ferry?.update(t,camera,{inside});
   harborDetail?.update(t,camera,height);
   harborLife?.update(t,camera,height,visibility);
   life?.update(t,camera,height,visibility);
   kingdomDetail?.update(t,camera,height,visibility);
   quarterDetail?.update(t,camera,height,visibility);
   landDetail?.update(t,camera,height,visibility);
   state.active=mode==='merged'?2:active;state.activeZones=mode==='merged'?2:zoneList.length;state.detailRegions=detailCount;state.dynamic=legacyCount+animVisible+(ferry?1:0)+traffic.submitted+(sky.root.visible?flyers:0)+(fishVisible?fishCount:0)+(reef?.extraVisible??0);
  },
  dispose(){landDetail?.dispose();quarterDetail?.dispose();kingdomDetail?.dispose();life?.dispose();harborLife?.dispose();harborDetail?.dispose();traffic.dispose();sky.dispose();reef?.dispose();ferry?.dispose();l.dispose();dispose();b.dispose();group.remove(ground,zoned,details);}
 };
}
