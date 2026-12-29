import * as T from './phase1/vendor/three.module.js';
const RAD=Math.PI/180, R_OCC=9.89, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const sphereNormal=(lon,lat)=>new T.Vector3(Math.sin(lon*RAD)*Math.cos(lat*RAD),Math.sin(lat*RAD),Math.cos(lon*RAD)*Math.cos(lat*RAD));
export const coords=(v)=>[Math.atan2(v.x,v.z)/RAD,Math.atan2(v.y,Math.hypot(v.x,v.z))/RAD];

export function partitionGeometry(geometry,{tileDegrees=45}={}){
 const tilesX=Math.ceil(360/tileDegrees),tilesY=Math.ceil(180/tileDegrees);
 const index=geometry.index.array, attrs=geometry.attributes, xyz=attrs.position.array;
 const byTile=new Map();
 const start=geometry.drawRange.start, end=Math.min(index.length,start+geometry.drawRange.count);
 for(let i=start;i+2<end;i+=3){
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
  const xx=xyz[a]+xyz[b]+xyz[c], yy=xyz[a+1]+xyz[b+1]+xyz[c+1], zz=xyz[a+2]+xyz[b+2]+xyz[c+2];
  const lon=Math.atan2(xx,zz)/RAD, lat=Math.atan2(yy,Math.hypot(xx,zz))/RAD;
  const ix=clamp(Math.floor((lon+180)/tileDegrees),0,tilesX-1), iy=clamp(Math.floor((lat+90)/tileDegrees),0,tilesY-1);
  const key=tilesX*iy+ix;
  let tile=byTile.get(key);
  if(!tile){tile={ix,iy,local:new Map(),vertices:[],triangles:[]}; byTile.set(key,tile);}
  for(let j=0;j<3;j++){
   const global=index[i+j];
   if(!tile.local.has(global)){tile.local.set(global,tile.vertices.length);tile.vertices.push(global);}
   tile.triangles.push(tile.local.get(global));
  }
 }
 const result=[];
 for(const {ix,iy,vertices,triangles} of byTile.values()){
  const dir=sphereNormal(-180+tileDegrees*(ix+.5),-90+tileDegrees*(iy+.5));
  let cap=0,rmax=0,rmin=Infinity;
  const tile=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(attrs)){
   const data=new attr.array.constructor(vertices.length*attr.itemSize);
   for(let i=0;i<vertices.length;i++){
    const source=vertices[i]*attr.itemSize;
    for(let j=0;j<attr.itemSize;j++)data[i*attr.itemSize+j]=attr.array[source+j];
    if(name==='position'){
     const k=i*3, x=data[k],y=data[k+1],z=data[k+2],r=Math.hypot(x,y,z);
     if(r>0){cap=Math.max(cap,Math.acos(clamp((dir.x*x+dir.y*y+dir.z*z)/r,-1,1)));rmin=Math.min(rmin,r);rmax=Math.max(rmax,r);}
    }
   }
   tile.setAttribute(name,new T.BufferAttribute(data,attr.itemSize,attr.normalized));
  }
  tile.setIndex(triangles);
  tile.computeBoundingSphere();
  // Conservative radial padding: keep an extra margin for boundary triangles.
  result.push({geometry:tile,dir,cap:cap+.025,rmax:rmax+.02,rmin,triangleCount:triangles.length/3});
 }
 return result;
}

export function createVisibility(){
 const cameraUnit=new T.Vector3(), proj=new T.Matrix4(), frustum=new T.Frustum();
 let d=100,limb=0, viewport=1,camera;
 return {
  start(c,height){camera=c;d=c.position.length();cameraUnit.copy(c.position).normalize();
   limb=d>R_OCC?Math.acos(R_OCC/d):Math.PI;viewport=height/(2*Math.tan(c.fov*RAD/2));
   frustum.setFromProjectionMatrix(proj.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  },
  beyond(dir,cap,maxRadius){
   if(maxRadius<=R_OCC || d<=R_OCC || cap>=Math.PI/2)return false;
   const end=limb+Math.acos(clamp(R_OCC/maxRadius,0,1))+cap+.035;
   return end<Math.PI && cameraUnit.dot(dir)<Math.cos(end);
  },
  intersects(sphere){return frustum.intersectsSphere(sphere);},
  diameterPixels(sphere){return 2*sphere.radius*viewport/Math.max(.1,camera.position.distanceTo(sphere.center)-sphere.radius);}
 };
}

export function zoneBase(baseGroup, target,{tileDegrees=45,discardSource=false}={}){
 const zoneList=[];
 for(const mesh of [...baseGroup.children]){
  if(!mesh.isMesh||mesh.isInstancedMesh||!['Lagoon & tidal shelves','Town, harbour bridges, forests and mountains'].includes(mesh.name))continue;
  mesh.frustumCulled=false;
  const tiles=partitionGeometry(mesh.geometry,{tileDegrees});
  mesh.visible=false;
  for(const tile of tiles){
   const node=new T.Mesh(tile.geometry, mesh.material);
   node.name=mesh.name+' • tile'; node.frustumCulled=false; target.add(node);zoneList.push({...tile,node});
  }
  if(discardSource){mesh.geometry.dispose();mesh.geometry=new T.BufferGeometry();}
 }
 return {zoneList,dispose(){for(const z of zoneList){target.remove(z.node);z.geometry.dispose();}}};
}
