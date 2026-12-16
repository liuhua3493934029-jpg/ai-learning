// Dynamic lens tests around all districts. Focused ground rays, excluding empty sky.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const from=s=>import(pathToFileURL(resolve(process.argv[2] || '..','lesson07-world-lab/dist',s+'.js')));
const T=await from('phase1/vendor/three.module'),{createWorld,REGIONS}=await from('world-lab'),{createControls}=await from('phase1/controls'),{sphereNormal}=await from('zones'),lensList=await Promise.all(['canal','polar','desert','volcano'].map(async k=>(await from(k))[k+'Lens']));
const root=new T.Group(),world=createWorld(root,{load:1,journey:true});
const lens=(n,p,a)=>Math.max(...lensList.map(fn=>fn(n,p,a)));
const samples=[];
for(let [w,h] of [[390,844],[320,568],[844,390],[1100,740]]){
 const dom={style:{},setAttribute(){},getAttribute(){},addEventListener(){},removeEventListener(){}},c=new T.PerspectiveCamera(Math.max(39,Math.atan(Math.tan(.35)*h/w)*360/Math.PI),w/h,.12,160);
 const input=createControls(c,dom,{radius:world.radius,maxRadius:world.maxRadius,lens});
 for(let {id,lon,lat} of REGIONS){
  const p0=sphereNormal(lon,lat),north=new T.Vector3(0,1,0),east=north.cross(p0).normalize(),south=east.clone().cross(p0),cast=new T.Raycaster(),sphere=new T.Sphere(new T.Vector3(),world.radius),log=[];
  for(let dir=0;dir<360;dir+=30)for(let l of [0,8,14,17,20,24,28,32])for(let [x,y]of [[.73,.44],[.32,.44],[.69,.59],[.37,.58],[.5,.40],[.5,.63],[.81,.48],[.23,.49]]){
   const n=p0.clone().addScaledVector(east,Math.cos(dir*Math.PI/180)*Math.tan(l*Math.PI/180)).addScaledVector(south,Math.sin(dir*Math.PI/180)*Math.tan(l*Math.PI/180)).normalize();
   input.focus(n,3.53,true);for(let i=0;i<28;i++)input.update(1/20);
   const a=new T.Vector2(x*2-1,1-y*2);cast.setFromCamera(a,c);const point=cast.ray.intersectSphere(sphere,new T.Vector3());if(!point)continue;
   input.zoomBy(1.31,a);
   let err=0;for(let i=0;i<44;i++){input.update(1/60);const b=point.clone().project(c);err=Math.max(err,Math.hypot((b.x-a.x)*w/2,(b.y-a.y)*h/2))}
   log.push([err,dir,l,x,y]);
  }
  log.sort((a,b)=>a[0]-b[0]);samples.push({w,h,id,rays:log.length,max:log.at(-1),p95:log[Math.ceil(.95*log.length)-1][0]});
 }
 input.dispose();
}
world.dispose();
console.log(JSON.stringify(samples,null,1));
