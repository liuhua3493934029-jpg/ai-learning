import assert from 'node:assert/strict';
const src=p=>import(new URL('../dist/'+p,import.meta.url)),T=await src('phase1/vendor/three.module.js'),{createControls}=await src('phase1/controls.js'),{sphereNormal}=await src('zones.js'),{canalLens}=await src('canal.js');
const base=new Map();let maxExtra=0, count=0;
for(let lens of [null,canalLens]){
for(const [width,height] of [[390,844],[1100,740],[844,390],[320,568]]) for(const lon of [72,84,92,96,105])
for(let [x,y] of [[.5,.5],[.66,.5],[.66,.58],[.73,.44],[.24,.42]]){
 const box={style:{},getAttribute(){},setAttribute(){},addEventListener(){},removeEventListener(){}};
 const c=new T.PerspectiveCamera(Math.max(39,Math.atan(Math.tan(.35)*height/width)*360/Math.PI),width/height,.12,160);
 const input=createControls(c,box,{radius:10,maxRadius:14.4,lens});
 input.focus(sphereNormal(lon,37),3.53,true);for(let i=0;i<150;i++)input.update();
 const a=new T.Vector2(x*2-1,1-y*2),cast=new T.Raycaster(); cast.setFromCamera(a,c);const p=cast.ray.intersectSphere(new T.Sphere(new T.Vector3(),10),new T.Vector3());
 const zm=c.zoom;
 input.zoomBy(1.31,a);for(let i=0;i<150;i++)input.update();
 if(!p)continue;
 const b=p.project(c), drift=Math.hypot((b.x-a.x)*width/2,(a.y-b.y)*height/2);
 const key=[width,lon,x,y].join();
 if(!lens)base.set(key,drift);
 else {
  const extra=drift-base.get(key);count++;
  maxExtra=Math.max(maxExtra,extra);
  assert(extra<1.5,'Optical zoom increased anchor drift at '+key+': '+extra+'px');
  if(width>=844)assert.equal(c.zoom,1,'Keep regular lens on wide viewports');
 }
}
}
assert(count>=95);
console.log({testedAnchors:count,maximumAddedDriftCssPx:maxExtra});
