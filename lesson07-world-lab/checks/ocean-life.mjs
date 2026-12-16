// Geometry/animation audit. No browser, FPS or claim about player interest.
// sh build.sh && node checks/ocean-life.mjs
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld as makeBase} from '../dist/prototype-base.js';
import {createWorld} from '../dist/world-lab.js';
import {coords,sphereNormal} from '../dist/zones.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {oceanScenes} from '../dist/life/ocean-scenes.js';
import {harborScenes,regattaPose} from '../dist/life/harbor-scenes.js';
import {basis} from '../dist/vertical/model.js';

const V=T.Vector3,M=T.Matrix4;
const SEA=9.96,stage=new T.Group(),camera=new T.PerspectiveCamera(58,1,.1,160);
const base=makeBase(stage,{story:true,retireFerryLoops:true});
const world=createWorld(new T.Group(),{interactive:true,harborUpgrade:true});
const packet=stage.getObjectByName('Packet boats');
const corridors=[];
function reserve(p,size,name){corridors.push({p:p.clone().setLength(SEA),size,name})}
const pose={},matrix=new M(),sailBasis=basis(harborScenes[0].anchor);
for(let i=0;i<360;i++){
 base.update(1/60,i*Math.PI/(.098*180),camera);
 for(let j=0;j<packet.count;j++){
   packet.getMatrixAt(j,matrix);
   reserve(new V().setFromMatrixPosition(matrix),1.08,'packet including wake');
 }
 world.ferry.pose(i/360*world.ferry.period);
 reserve(world.ferry.boat.position,.64,'journey ferry and wash');
 regattaPose(i*25.4/360,0,pose);
 reserve(new V(pose.x,pose.y,pose.z).applyMatrix4(sailBasis),1.12,'regatta and wake');
}
for(const p of world.ferry.places)reserve(p,.178,'channel light');
reserve(sphereNormal(2,-38),3.42,'reef, islands and tender');
reserve(sphereNormal(-17,0),2.29,'sorting quay');
reserve(sphereNormal(-3,-13),3.79,'tern ground track');
for(const [lon,start] of [[-27,-3],[29,3],[-156,-14],[-98,-42],[74,-40]]){
 let lat=start;
 while(lat<86&&base.land(lon,lat)<3)lat++;
 while(lat> -62&&base.land(lon,lat)>0)lat--;
 reserve(sphereNormal(lon,lat),1.85,'jetty');
}
for(const route of world.traffic.routes)for(const p of route.samples)reserve(p,.41,route.mode);
world.dispose();

const cameraTest={intersects:()=>true,beyond:()=>false};
const p=new V(),s=new V(),stats=[];
for(const cell of oceanScenes){
 const focus=new V().setFromMatrixPosition(cell.anchor);
 const pool=corridors.filter(c=>focus.distanceTo(c.p)<cell.radius+c.size+1.35);
 const root=new T.Group(),layer=createWorldLife(root,null,[cell]);
 const actions=new Set(),lodMax=[0,0,0],maxParts=[0,0];let limit='no corridor inside broad phase',margin=1.35,land=-100,outer=0;
 for(const [level,z] of [[0,60],[1,35],[2,16]]){
  camera.position.copy(focus).setLength(z);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  for(let i=0;i<=900;i++){
    layer.update(i/10,camera,844,cameraTest);
    const d=layer.data(),c=d.cells[0];assert.equal(c.lod,level);assert(d.draws<=2);
    lodMax[level]=Math.max(lodMax[level],d.triangles);actions.add(c.action);
    maxParts[0]=Math.max(maxParts[0],c.boxes);maxParts[1]=Math.max(maxParts[1],c.wedges);
    if(level!==2)continue;
    for(const mesh of root.children)for(let k=0;k<mesh.count;k++){
      mesh.getMatrixAt(k,matrix);p.setFromMatrixPosition(matrix);s.setFromMatrixScale(matrix);
      assert(Number.isFinite(p.length()+s.length()));
      const radius=s.length()*.5;
      outer=Math.max(outer,p.distanceTo(focus)+radius);
      if(p.length()+radius<SEA-.02)continue; // fully occluded
      const safe=radius*SEA/Math.max(p.length()-radius,8);
      p.setLength(SEA);
      land=Math.max(land,base.land(...coords(p)));
      for(const r of pool){
        const gap=p.distanceTo(r.p)-r.size-safe;
        if(gap<margin){margin=gap;limit=r.name}
      }
    }
  }
 }
 stats.push({id:cell.id,lodMax,maxParts,land,outer,margin,limit,actions:[...actions]});
 layer.sleep();assert.equal(layer.data().draws,0);
 layer.dispose();assert.equal(root.children.length,0);
}
base.dispose();
console.log(JSON.stringify(stats,null,2));
for(const [i,g] of stats.entries()){
 assert(g.land< -3,g.id+' crosses shore');
 assert(g.outer<oceanScenes[i].radius,g.id+' exceeds cell bound');
 assert(g.margin>.031,g.id+' near '+g.limit);
 assert(g.lodMax[0]<1600&&g.lodMax[2]<3800,'wildlife over budget');
 assert(g.actions.length>=2,g.id+' stalled');
}
