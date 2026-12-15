import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/prototype-base.js';
import {partitionGeometry,createVisibility,sphereNormal} from '../dist/zones.js';
const g=new T.Group(),base=createWorld(g);
const {start,beyond,intersects}=createVisibility(),camera=new T.PerspectiveCamera(75,390/844,.12,160);
for(const degrees of [30,45,60,90]){
 const a=g.children.filter(x=>!x.isInstancedMesh).flatMap(x=>partitionGeometry(x.geometry,{tileDegrees:degrees}));
 const rs=[];
 for(const d of [15,25,43]){
  let calls=0,tris=0;
  for(let i=0;i<240;i++){
   const lon=i*4.789,lat=Math.asin(1-2*(i+.5)/240)*180/Math.PI;
   camera.position.copy(sphereNormal(lon,lat)).multiplyScalar(d);
   camera.lookAt(sphereNormal(lon,lat).multiplyScalar(10));camera.updateMatrixWorld();start(camera,844);
   for(const tile of a)if(!beyond(tile.dir,tile.cap,tile.rmax)&&intersects(tile.geometry.boundingSphere)){calls++;tris+=tile.triangleCount;}
  }
  rs.push([d,calls/240,Math.round(tris/240)]);
 }
 a.forEach(x=>x.geometry.dispose());
 console.log(JSON.stringify({degrees,tileCount:a.length,views:720,rs}));
}
base.dispose();
