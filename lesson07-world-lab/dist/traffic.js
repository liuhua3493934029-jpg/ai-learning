import * as T from './phase1/vendor/three.module.js';
import {sphereNormal,coords} from './zones.js';
const wrap=x=>((x%1)+1)%1;
const V=T.Vector3,Q=T.Quaternion,S=T.Matrix4;
export function routeProfile(link, nodes, surface){
 const points=[nodes.get(link.from),...(link.waypoints??[]).map(([lon,lat])=>({lon,lat})),nodes.get(link.to)].filter(Boolean);
 if(points.length<2)return null;
 const mode=link.mode;
 const curve=new T.CatmullRomCurve3(points.map(p=>sphereNormal(p.lon,p.lat)),false,'centripetal');
 const samples=Array.from({length:161},(_,i)=>{
  const q=curve.getPoint(i/160).normalize(),[lon,lat]=coords(q);
  return q.multiplyScalar(mode==='boat' ? 9.984 : mode==='air' ? 10.9+1.9*Math.sin(Math.PI*i/160) : Math.max(10.22,surface.sampleRadius(lon,lat)+.035));
 });
 if(mode==='boat'&&samples.slice(10,-10).some(p=>surface.land(...coords(p))>-2.15))return null;
 const segments=[0];
 for(let i=1;i<samples.length;i++)segments.push(segments.at(-1)+samples[i].distanceTo(samples[i-1]));
 const len=segments.at(-1);
 return {mode,samples,len,point(s,out){
  const pos=T.MathUtils.clamp(s,0,1)*len;
  let low=0,high=segments.length-1;
  while(high-low>1){const m=(low+high)>>1;if(segments[m]<=pos)low=m;else high=m;}
  return out.copy(samples[low]).lerp(samples[high],(pos-segments[low])/Math.max(1e-7,segments[high]-segments[low]));
 }};
}
function vehicle(kind){
 const mat=new T.MeshLambertMaterial({color:0xffffff});
 const parts=[];
 const add=(g,x,y,z,angle=0)=>{g.rotateY(angle).translate(x,y,z);parts.push(g);};
 if(kind==='rail'){
  add(new T.BoxGeometry(.34,.13,.15),0,.12,0);add(new T.BoxGeometry(.26,.085,.13),0,.207,0);
  for(const a of [-1,1])for(const b of [-1,1])add(new T.BoxGeometry(.065,.07,.037),a*.105,.055,b*.076);
 } else if(kind==='boat'){
  add(new T.CylinderGeometry(.135,.09,.083,8).scale(1.8,1,.74),0,.03,0);
  add(new T.BoxGeometry(.125,.095,.124),-.03,.105,0); add(new T.BoxGeometry(.021,.18,.021),.085,.15,0);
 } else {
  add(new T.SphereGeometry(.08,8,6).scale(2.8,1,.83),0,0,0);add(new T.BoxGeometry(.115,.028,.4),-.055,0,0,.11);
  add(new T.BoxGeometry(.076,.02,.19),-.163,.039,0); add(new T.BoxGeometry(.039,.1,.018),-.17,.072,0);
 }
 const positions=[],normals=[];
 for(const geometry of parts){
  const arr=geometry.index?.array ?? Array.from({length:geometry.attributes.position.count},(_,i)=>i);
  for(const p of arr){const ix=p*3;positions.push(...geometry.attributes.position.array.subarray(ix,ix+3));normals.push(...geometry.attributes.normal.array.subarray(ix,ix+3));}
  geometry.dispose();
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 return {mat,g};
}
export function createTraffic(group,regions,links,surface,load,enabled=true,rideMode=false){
 const byId=new Map(regions.map(x=>[x.id,x]));
 const routes=links.map(x=>routeProfile(x,byId,surface)).filter(Boolean);
 const rot=new Q(),basis=new S(),mt=new S(),n=new V(),p=new V(),p2=new V(),heading=new V(),side=new V();
 const stampSph=new T.Sphere(p,.4);
 const palettes={rail:[0xf3bd67,0x6ac3bb,0xf7eee1,0xa0b8d1],boat:[0xe2a967,0xeae1cb,0xce7262,0x79bbb3],air:[0xefe0be,0x8dc5d7,0xb9b5d8,0xefbc83]};
 const batches=[];
 for(const mode of ['rail','boat','air']){
  const my=routes.filter(x=>x.mode===mode);
  if(!my.length||!enabled||rideMode&&mode==='rail')continue;
  const {mat,g}=vehicle(mode);
  const count=(mode==='rail' ? 8 : mode==='boat' ? 7 : 5)*load;
  const total=count*my.length;
  const mesh=new T.InstancedMesh(g,mat,total);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);
  for(let j=0;j<total;j++)mesh.setColorAt(j,new T.Color(palettes[mode][j%4]));
  batches.push({mesh,g,mat,my,count,total,mode,last:-Infinity,cachedActive:0});
 }
 const lines=[];
 for(const route of routes){
  if(route.mode!=='rail')continue;
  const xyz=[],a=new V(),b=new V(),left=new V();
  for(let k=1;k<route.samples.length;k++){
   a.copy(route.samples[k-1]);b.copy(route.samples[k]);
   left.crossVectors(a,b).normalize().multiplyScalar(.034);
   for(const [v,o] of [[a,-1],[a,1],[b,1],[a,-1],[b,1],[b,-1]]){
    xyz.push(v.x+o*left.x,v.y+o*left.y,v.z+o*left.z);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const m=new T.MeshBasicMaterial({color:0x856d52,side:T.DoubleSide});
  const track=new T.Mesh(g,m);group.add(track);lines.push(track);
 }
 return {
  routes, total:batches.reduce((a,b)=>a+b.total,0), submitted:0,
  update(t,visibility,optimized){
   this.submitted=0;
   for(const {mesh,my,count,total,mode} of batches){
    let cursor=0;
    for(let i=0;i<total;i++){
     const r=my[Math.floor(i/count)], initial=(i%count+.2*Math.sin(i))/count;
     const loop=rideMode&&mode==='air';
     const phase=wrap((loop?(i%count)/count:initial)+t*(mode==='air'?.92:mode==='boat'?.42:.59)/(2*r.len));
     const dir=phase<.5?1:-1;
     const theta=2*Math.PI*phase;
     const u=loop?.5-.42*Math.cos(theta):phase<.5?2*phase:2-2*phase;
     r.point(u,p);n.copy(p).normalize();
     if(optimized&&(visibility.beyond(n,.033,p.length()+.5)||!visibility.intersects(stampSph)))continue;
     r.point(T.MathUtils.clamp(u+(u>.998?-.001:.001),0,1),p2);
     heading.subVectors(p2,p).normalize().multiplyScalar(dir*(u>.998?-1:1));
     side.crossVectors(heading,n).normalize();heading.crossVectors(n,side).normalize();
     if(loop){
       // Smooth closed racetrack: reciprocal traffic stays on opposite
       // sides; stagger altitude at intersections between routes.
       if(dir<0){heading.negate();side.negate();}
       p.addScaledVector(side,.62*Math.sin(theta)).addScaledVector(n,.16*Math.floor(i/count));
       heading.multiplyScalar(.42*r.len*Math.sin(theta)).addScaledVector(side,.62*Math.cos(theta)).normalize();
       side.crossVectors(heading,n).normalize();
     }
     rot.setFromRotationMatrix(basis.makeBasis(heading,n,side));
     mesh.setMatrixAt(cursor,mt.compose(p,rot,scale));mesh.setColorAt(cursor,color.set(palettes[mode][i%4]));cursor++;
    }
    mesh.count=cursor;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;this.submitted+=cursor;
   }
  },
  dispose(){for(const b of batches){group.remove(b.mesh);b.mesh.dispose();b.g.dispose();b.mat.dispose();}for(const line of lines){group.remove(line);line.geometry.dispose();line.material.dispose();}}
 };
}
const scale=new V(1,1,1),color=new T.Color();
