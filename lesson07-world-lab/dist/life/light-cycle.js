// Optional Stage 4 experiment. Call update() once after world.update(), with
// the same paused world time and transit object. No new lamps in the lighting
// equation, shadows, post process, background filter, or shared materials.
import * as T from '../phase1/vendor/three.module.js';
import {coords,createVisibility,sphereNormal} from '../zones.js';

const {cos,sin,PI}=Math;
const mix=T.MathUtils.lerp, clamp=(x)=>Math.min(1,Math.max(0,x));
const smooth=(x,a,b)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};
const v=(x,y,z)=>new T.Vector3(x,y,z);
const pigment=(hex,energy)=>new T.Color(hex).multiplyScalar(energy);

// Match landmarks.js's terrain frame: build-world coordinates, not screen
// position. The inner glass faces sit inside the leading sill, behind trims.
function plot(lon,lat,x,z,yaw,sampleRadius){
 const n=sphereNormal(lon,lat),e=sphereNormal(lon+90,0),s=v().crossVectors(e,n);
 n.multiplyScalar(10.18).addScaledVector(e,x).addScaledVector(s,z).normalize();
 s.crossVectors(e,n).normalize();e.crossVectors(n,s);
 return new T.Matrix4().makeBasis(e,n,s).multiply(new T.Matrix4().makeRotationY(yaw))
  .setPosition(n.multiplyScalar(sampleRadius(...coords(n))));
}
const save=(light)=>light&&{
 light,color:light.color.clone(),intensity:light.intensity,ground:light.groundColor?.clone()
};
function restore(rec){
 if(!rec)return;
 rec.light.color.copy(rec.color);rec.light.intensity=rec.intensity;
 if(rec.ground)rec.light.groundColor.copy(rec.ground);
}

export function lightCycleMode(params){
 const mode=params.get('light');
 return ['afternoon','blue','cycle'].includes(mode)?mode:null;
}
export function worldDusk(time,mode){
 if(mode==='blue')return 1;
 if(mode!=='cycle')return 0;
 const t=((time%118)+118)%118;
 // Time in world seconds. A long blue hold and a gentle reset; never a
 // gameplay gate or forced camera. Fixed presets make A/B reproducible.
 return smooth(t,20,55)*(1-smooth(t,89,118));
}

function worldWindows(sampleRadius,harbor){
 const cells=[];
 const amber=pigment(0xffb869,2.8), warm=pigment(0xffd2a0,3.52);
 const ice=pigment(0xa5f5ff,2.18), seafoam=pigment(0x9cffd2,2.4);
 function cell(id,lon,lat,r,rad,define){
  const points=[];
  function box(frame,x,y,z,w,h,d,c,late){
   points.push({
    matrix:frame.clone().multiply(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)),
    color:c, late
   });
  }
  define(box);
  const up=sphereNormal(lon,lat);
  cells.push({id,points,up,radius:r+rad,cap:Math.asin(rad/r)+.02,sphere:new T.Sphere(up.clone().multiplyScalar(r),rad)});
 }
 cell('future',73,-31,10.81,2.29,(box)=>{
  const a=.287;
  const city=(x,z,yaw=0)=>plot(73,-31,x*cos(a)-z*sin(a),x*sin(a)+z*cos(a),yaw-a,sampleRadius);
  // Front and back offices of the twin sails, with quiet unlit floors.
  for(const [x,z,w,d,h,k] of [[-.377,-.611,.452,.418,1.85,-1],[.219,-.683,.377,.386,1.394,1]]){
   const p=city(x,z);
   for(let j=0;j<6;j++){
    const t=j/6,H=(h-.16)/6,W=w*(1-.51*t*t),X=(w-W)*.484*k,Y=.165+(j+.5)*H;
    for(const side of [-1,1]){
     if((j+side*k+4)%5===0)continue;
     box(p,X+side*W*.204,Y,side*(d*.5+.0037),.021,H*.42,.004,j%3===1?warm:ice,j%3);
    }
   }
  }
  // A handful of apartments light as people come home, not a facade wash.
  for(const [x,z,w,d,f,yaw] of [[-.375,.457,.41,.393,3,.04],[.158,.438,.346,.443,2,.04],
   [-.292,.962,.558,.34,2,-.101],[.913,.428,.363,.38,3,.073],[-1.092,.451,.327,.31,2,-.161]]){
   const p=city(x,z,yaw);
   for(let j=0;j<f;j++){
    const D=d*(1-.122*j),Z=(D-d)*.46;
    for(let n=0;n<3;n++)if((j+n+f)%3!==0)box(p,w*(n*.272-.19),.144+j*.156,Z+D*.502+.0056,.054,.058,.005,(j+n)%2===0?warm:seafoam,n%3);
   }
  }
 });
 cell('polar',169,68,10.64,2.66,(box)=>{
  const buildings=[
   [-.20,-.716,1.225,.497,.535,.329],[-1.43,-.324,.648,.368,.424,.427],
   [-1.973,.019,.545,.295,.406,.475],[1.02,-.92,.634,.318,.38,.18],
   [-.953,1.448,.685,.416,.436,.387],[-.232,1.835,.492,.324,.376,-.204],
   [.749,1.294,.733,.394,.426,-.471]
  ];
  for (const [i,[x,z,w,h,d,yaw]] of buildings.entries()){
   const p=plot(169,68,x,z,yaw,sampleRadius),y=.1+h;
   for(const k of [-1,1]){
    // Two panes separated by the existing wood mullion.
    for(const q of [-1,1])for(const j of [-1,1])
     box(p,q*w*.322+j*w*.032,y-.47*h,k*(d*.5+.0289),w*.058,h*.385,.004,warm,i%3);
    box(p,k*(w*.503+.0124),y-.444*h,-d*.112,.004,h*.31,d*.155,amber,(i+1)%3);
    box(p,k*(w*.503+.0124),y-.444*h,d*.112,.004,h*.31,d*.155,warm,(i+1)%3);
   }
  }
 });
 // These are small interior glows, not interchangeable strings of bulbs.
 // Reserve 24 added instances across two districts (max 1,896 tris even
 // if every region submits). Keep the astronomical dial, bridge interactions
 // and hidden objects free of competing emissive decoration.
 cell('windbell',-69,26,10.85,2.49,(box)=>{
  // Windmill windows and only the two visible castle flank towers.
  const mill=plot(-69,26,-1.73,.825,.45,sampleRadius);
  for(const x of [-.11,.11])box(mill,x,.669,.226,.053,.111,.004,warm,0);
  const castle=plot(-69,26,0,-.41,0,sampleRadius);
  for(const side of [-1,1])for(const angle of [-PI/3,0,PI/3]){
   const radius=.212,H=side>0?1.036:1.159;
   const frame=castle.clone().multiply(new T.Matrix4().makeTranslation(side*.616,H-radius*.99,.363))
    .multiply(new T.Matrix4().makeRotationY(angle));
   box(frame,0,0,radius*.955+.012,radius*.308,radius*.58,.004,amber,2);
  }
 });
 cell('water-lane',72,37,10.52,1.77,(box)=>{
  const paper=pigment(0xff8d4d,2.75);
  const size=.75, outer=.065*size, apothem=outer*cos(PI/8);
  for(const z of [.92,-1.13]){
   const x=.345*sin(1.47*z+.23), yaw=Math.atan(.345*1.47*cos(1.47*z+.23));
   const bridge=plot(72,37,x,z,yaw,sampleRadius);
   for(const side of [-1,1])for(const angle of [-7*PI/8,-PI/8,PI/8,7*PI/8]){
    const frame=bridge.clone().multiply(new T.Matrix4().makeTranslation(side*.637,.438,.18))
     .multiply(new T.Matrix4().makeRotationY(angle));
    // Match the eight-sided paper cover; don't draw over its golden fittings.
    box(frame,0,0,apothem+.001,.027,.068,.0025,paper,0);
   }
  }
 });
 if(harbor)cell('red-bridge',0,8,10.48,3.69,(box)=>{
  const lat=a=>8+7*sin(2*a*PI/180)-3*sin(4*a*PI/180)+4*sin(a*PI/180);
  for (const l of [-16,-5,5,16]){
   const n=sphereNormal(l,lat(l)),e=sphereNormal(l+.01,lat(l+.01)).sub(n),s=v().crossVectors(e,n).normalize();
   const m=new T.Matrix4().makeBasis(v().crossVectors(n,s),n,s)
    .setPosition(n.multiplyScalar(10.21+.14*smooth(1-Math.abs(l)/22,0,1)));
   for(const sign of [-1,1])box(m,0,.324,sign*.302,.064,.071,.067,warm,0);
  }
 });
 return cells;
}

// Pass already-present scene lights and the atlas world/sampleRadius. Pass
// harbor:false for A/B runs without harbor-detail.js; when present, use
// harborVisible:()=>world.harbor()?.detail?.visible to honour its view LOD.
// Call dispose() before the caller destroys its renderer.
export function createLightCycle({
 parent,sun,hemi,rim,sampleRadius=()=>10.18,mode='afternoon',harbor=false,harborVisible=()=>true
}){
 const records=[save(sun),save(hemi),save(rim)];
 const hemiStart=records[1];
 const schemes=[
  [new T.Color(0xffc589),.98,new T.Color(0xffd8ae),.43],
  [new T.Color(0xffecd8),.98,new T.Color(0xc3d5ff),.78],
  [new T.Color(0xb3def5),1.05,new T.Color(0xaeccff),1.73]
 ];
 const groundA=new T.Color(0x647b9a),groundB=new T.Color(0x626097),source=new T.Color();
 const cells=worldWindows(sampleRadius,harbor), vis=createVisibility();
 const capacity=cells.reduce((n,c)=>n+c.points.length,0);
 const geom=new T.BoxGeometry(), mat=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
 const mesh=new T.InstancedMesh(geom,mat,capacity);
 mesh.name='Dusk • lit windows and lantern interiors';mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage);
 parent.add(mesh);
 // Lighting interpolation does not add lights or invalidate shader programs.
 // The repeated matrix/color upload only happens when a visibility/stage bit changes.
 const mask=new Uint8Array(cells.length);
 let key='', phase=0, blend=0, dead=false;
 function update(time,camera,height,transit){
  if(dead)return;
  const sub=clamp(transit?.sub??(transit?.inside?1:0));
  blend=1-smooth(sub,.12,.82);
  phase=worldDusk(time,mode);
  for(const [i,record] of records.entries()){
   if(!record)continue;
   const {light,color,intensity}=record,[a,ai,b,bi]=schemes[i];
   light.color.copy(color).lerp(source.copy(a).lerp(b,phase),blend);
   light.intensity=intensity*mix(1,mix(ai,bi,phase),blend);
  }
  if(hemiStart)hemi.groundColor.copy(hemiStart.ground).lerp(source.copy(groundA).lerp(groundB,phase),blend);
  // Alpha envelope only while lights phase in (never a full-scene treatment).
  mat.opacity=smooth(phase,.25,.77)*blend;
  if(mat.opacity<.015){
   mesh.visible=false;mesh.count=0;key='';return;
  }
  vis.start(camera,height);
  for (const [i,c] of cells.entries())mask[i]=Number((c.id!=='red-bridge'||harborVisible())
   &&vis.intersects(c.sphere)&&!vis.beyond(c.up,c.cap,c.radius));
  const stage=phase<.42?0:phase<.59?1:2;
  const nextKey=stage+':'+mask.join('');
  if(key!==nextKey){
   let n=0;
   for (const [i,c] of cells.entries())if(mask[i])for(const p of c.points)if(p.late<=stage){
    mesh.setMatrixAt(n,p.matrix);mesh.setColorAt(n++,p.color);
   }
   mesh.count=n;
   for(const a of [mesh.instanceMatrix,mesh.instanceColor])if(n){
    a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;
   }
   key=nextKey;
  }
  mesh.visible=mesh.count>0;
 }
 return {update,data:()=>({phase,blend,draws:mesh.visible?1:0,triangles:mesh.count*12,windows:mesh.count,capacity}),
  dispose(){if(dead)return;dead=true;records.forEach(restore);mesh.removeFromParent();mesh.dispose();geom.dispose();mat.dispose()}};
}
