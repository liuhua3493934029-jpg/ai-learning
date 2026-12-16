// A cell authors actors in the same tangent frame as the atlas (+X east,
// +Y radial up, +Z south). Closed-form world time instead of local timers.
// Each cell stages its own reusable arrays; all visible regions share one
// draw per shape while still sleeping independently beyond the horizon.
import * as T from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {sin,cos}=Math;
const V=T.Vector3,M=T.Matrix4;
const ink=0x19314b,cream=0xffefcc,skin=0xffbe85;
function wedgeGeometry(){
 // Triangular sail prism. Local XY vertices (-.5,-.5),(.5,-.5),(-.5,.5).
 const g=new T.BufferGeometry(),p=[];
 const a=[-.5,-.5,.5],b=[.5,-.5,.5],c=[-.5,.5,.5];
 const d=[-.5,-.5,-.5],e=[.5,-.5,-.5],f=[-.5,.5,-.5];
 p.push(...a,...b,...c,...d,...f,...e);
 for(const [u,v,w,q] of [[a,d,e,b],[b,e,f,c],[c,f,d,a]])p.push(...u,...v,...w,...u,...w,...q);
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
 return g;
}
function staging(n){
 return {matrices:new Float32Array(n*16),rgb:new Float32Array(n*3),capacity:n,count:0,offset:-1};
}
function makeRig(cell,palette){
 const frame=new M(),unit=new M(),model=new M(),q=new T.Quaternion(),angles=new T.Euler();
 const p=new V(),scale=new V();
 const setFrame=(x=0,y=0,z=0,yaw=0,pitch=0,roll=0,size=1)=>{
   unit.compose(p.set(x,y,z),q.setFromEuler(angles.set(pitch,yaw,roll,'YXZ')),scale.setScalar(size));
   frame.multiplyMatrices(cell.placement,unit);
 };
 function part(bank){
   return (hex,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
     if(w<=0||h<=0||d<=0)return;
     const i=bank.count++;
     if(i>=bank.capacity)throw new RangeError('Life cell capacity exceeded: '+cell.scene.id);
     if(rx||ry||rz)unit.compose(p.set(x,y,z),q.setFromEuler(angles.set(rx,ry,rz,'XYZ')),scale.set(w,h,d));
     else unit.makeScale(w,h,d).setPosition(x,y,z);
     model.multiplyMatrices(frame,unit).toArray(bank.matrices,i*16);
     // Numeric sRGB costume colours recur across every rig. Linear tints
     // bypass this bounded world-local cache, including animated colours.
     let c=hex;
     if(!c.isColor){
       c=palette.get(hex);
       if(!c){
         c=new T.Color(hex);
         if(palette.size<512)palette.set(hex,c);
       }
     }
     c.toArray(bank.rgb,i*3);
   };
 }
 const box=part(cell.box),wedge=part(cell.wedge);
 function person(x,y,z,yaw,coat,hat,{walk=0,reach=0,wave=0,lean=0,size=1}={}){
   setFrame(x,y,z,yaw,0,0,size);
   const lod=cell.lod;
   const bob=.012*Math.abs(walk),tilt=.46*lean;
   const dx=.071*sin(tilt),dy=.16+bob-.071*(1-cos(tilt));
   if(!lod){
     box(ink,0,.048,0,.079,.095,.089);
     box(coat,dx,dy,0,.113,.152,.129,0,0,-tilt);
     box(hat,2*dx,dy+.114,0,.137,.078,.139,0,0,-tilt);
     return;
   }
   for(let j=-1;j<=1;j+=2){
     const a=j*walk*.42;
     box(ink,.046*sin(a),.054,j*.027,.038,.093,.038,0,0,a);
     if(lod===2)box(ink,.093*sin(a)+.011,.016,j*.027,.053,.025,.042);
     const swing=reach*1.28+(j>0?wave*2.32:0)-a*.74;
     const ax=dx+.052*sin(swing),ay=dy+.013-.052*cos(swing);
     box(coat,ax,ay,j*.068,.039,.101,.033,0,0,swing);
     if(lod===2)box(skin,ax+.055*sin(swing),ay-.055*cos(swing),j*.068,.034,.036,.034);
   }
   box(coat,dx,dy-.014,0,.103,.133,.111,0,0,-tilt);
   box(skin,2*dx+.009,dy+.073,0,.102,.097,.107,0,0,-tilt);
   box(hat,2*dx,dy+.132,0,.129,.046,.134,0,0,-tilt);
   if(lod===2){
     box(cream,dx,dy+.024,0,.123,.019,.116,0,0,-tilt);
     box(ink,2*dx+.047,dy+.106,0,.101,.014,.136,0,0,-tilt);
     for(let j=-1;j<=1;j+=2)box(ink,2*dx+.061,dy+.079,j*.028,.01,.014,.013);
   }
 }
 return {frame:setFrame,box,wedge,person};
}

function createCell(scene,options,palette){
 const placement=scene.anchor.isMatrix4?scene.anchor.clone():basis(scene.anchor);
 const center=new V().setFromMatrixPosition(placement),distance=center.length();
 const sphere=new T.Sphere(center,scene.radius);
 const cell={scene,placement,sphere,axis:center.clone().normalize(),
   cap:Math.asin(Math.min(1,scene.radius/distance)),outer:distance+scene.radius,
   box:staging(scene.capacity),wedge:staging(scene.wedges||0),active:false,
   context:{...options,pixel:0,camera:null},lod:-1,last:-Infinity,updates:0,action:null,dirty:false};
 cell.rig=makeRig(cell,palette);return cell;
}
function makeBatch(parent,cells,name,geometry,material){
 const capacity=cells.reduce((n,c)=>n+c[name].capacity,0);
 if(!capacity){geometry.dispose();return null;}
 const mesh=new T.InstancedMesh(geometry,material,capacity);
 mesh.name='世界生活 · '+name;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage);
 mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.matrixAutoUpdate=false;
 parent.add(mesh);
 const stride=geometry.index?geometry.index.count/3:geometry.attributes.position.count/3;
 return {
   mesh,stride,
   sync(){
     let n=0,first=Infinity,end=0;
     for(const c of cells){
       const bank=c[name];
       if(!c.active||!bank.count)continue;
       if(c.dirty||bank.offset!==n){
         const {count,matrices,rgb}=bank;
         mesh.instanceMatrix.array.set(matrices.subarray(0,count*16),n*16);
         mesh.instanceColor.array.set(rgb.subarray(0,count*3),n*3);
         bank.offset=n;first=Math.min(first,n);end=n+count;
       }
       n+=bank.count;
     }
     mesh.visible=n>0;mesh.count=n;
     if(end){
       for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
         // One GL range per attribute; unchanged ends need no upload.
         // A hidden/skipped draw may still have an unsent range.
         const pending=a.updateRanges[0];
         const lo=pending?Math.min(pending.start,first*a.itemSize):first*a.itemSize;
         const hi=pending?Math.max(pending.start+pending.count,end*a.itemSize):end*a.itemSize;
         a.clearUpdateRanges();a.addUpdateRange(lo,hi-lo);a.needsUpdate=true;
       }
     }
   },
   dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();}
 };
}
export function createWorldLife(parent,surface,scenes,options={}){
 if(new Set(scenes.map(s=>s.id)).size!==scenes.length)throw new Error('Duplicate world life id');
 const palette=new Map();
 const cells=scenes.map(s=>createCell(s,{surface,...options},palette));
 const material=new T.MeshLambertMaterial();
 const batches=[makeBatch(parent,cells,'box',new T.BoxGeometry(),material),
                makeBatch(parent,cells,'wedge',wedgeGeometry(),material)].filter(Boolean);
 let tick=0;
 function update(t,camera,height,visibility){
   const px=height*.5*camera.projectionMatrix.elements[5];
   tick++;
   for(const c of cells){
     c.dirty=false;
     if(!visibility.intersects(c.sphere)||visibility.beyond(c.axis,c.cap,c.outer)){
       c.active=false;continue;
     }
     const p=px/Math.max(.1,camera.position.distanceTo(c.sphere.center));
     const level=p>(c.lod===2?37:42)?2:p>(c.lod>=1?18:22)?1:0;
     // Reconstruct from the common clock immediately after visibility changes.
     const age=t-c.last;
     if(c.active&&c.lod===level&&age>=0&&age<(level===2?.00001:level===1?1/30-.00001:1/18-.00001))continue;
     c.active=c.dirty=true;c.last=t;c.lod=level;c.updates++;
     c.context.camera=camera;c.context.pixel=p;
     c.box.count=c.wedge.count=0;c.rig.frame();
     c.action=c.scene.step(c.rig,t,level,c.context);
   }
   for(const b of batches)b.sync();
 }
 function sleep(){
   for(const c of cells)c.active=false;
   for(const b of batches){b.mesh.visible=false;b.mesh.count=0;}
 }
 function data(){
   return {tick,draws:batches.reduce((s,b)=>s+Number(b.mesh.visible),0),
     triangles:batches.reduce((s,b)=>s+b.mesh.count*b.stride,0),
     cells:cells.map(c=>({id:c.scene.id,active:c.active,lod:c.lod,updates:c.updates,
       boxes:c.active?c.box.count:0,wedges:c.active?c.wedge.count:0,action:c.active?c.action:null}))};
 }
 return {update,sleep,data,dispose(){for(const b of batches)b.dispose();material.dispose();}};
}
