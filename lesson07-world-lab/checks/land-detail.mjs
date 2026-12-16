// Shape clearance uses the shipped rail profiles and actual emitted life
// meshes from all stance phases; not a device performance test.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {createLandDetail} from '../dist/life/land-detail.js';
import {createWorldLife} from '../dist/life/runtime.js';
import {landScenes} from '../dist/life/land-scenes.js';
const scene=new T.Group(),world=createWorld(scene,{interactive:true}),root=new T.Group();
scene.add(root);
const patch=createLandDetail(root,world);
const camera=new T.PerspectiveCamera(65,390/844,.12,160),height=844;
const rails=world.traffic.routes.filter(r=>r.mode==='rail');
const results={};
const V=T.Vector3, tri=new T.Triangle(), closest=new V(),p=new V(), q=new V();
function triangles(base){
  const data=[];
  for(const mesh of base.children){
    const {index, attributes:{position}}=mesh.geometry;
    assert.equal(mesh.material,base.children[0].material);
    for(let i=0;i<index.count;i+=3){
      const coords=[0,1,2].map(k=>new V().fromBufferAttribute(position,index.getX(i+k)));
      assert(coords.every(v=>v.toArray().every(Number.isFinite)));
      data.push(coords);
    }
  }
  return data;
}
for(const [id,M] of Object.entries(patch.anchors)){
  const base=root.children[id==='polar'?0:1], triList=triangles(base);
  const C=new V(...(id==='polar'?[-.739,.30,0]:[-.212,.076,.823])).applyMatrix4(M),N=C.clone().normalize();
  const matrix=M.clone().invert();
  let minRail=Infinity,minStory=Infinity;
  function distance(point){
    let s=Infinity;
    for(const points of triList){
      tri.set(...points).closestPointToPoint(point,closest);
      s=Math.min(s,closest.distanceTo(point));
    }
    return s;
  }
  for(const rail of rails)for(let k=0;k<=1200;k++){
    rail.point(k/1200,p);
    if(p.distanceToSquared(C)>9)continue;
    minRail=Math.min(minRail,distance(p));
  }
  assert(minRail>.40,id+' track / child seating clearance '+minRail);
  // The layers never cross the platform edge or enter the blue-green spring.
  // The frames here are the source platform / pond frames, not visual guesses.
  for(const t of triList)for(const v of t){
    q.copy(v).applyMatrix4(matrix);
    if(id==='polar')assert(q.z<.174&&q.x<-.572&&q.y>.10);
    else assert(q.z>.576||q.x>.25);
  }
  function view(dist){
    camera.position.copy(C).addScaledVector(N,dist);
    camera.lookAt(C);camera.updateMatrixWorld(true);patch.update(0,camera,height);
    return patch.data()[id];
  }
  const far=view(59),mid=view(21),near=view(3);
  assert.equal(far.draws,0);assert.equal(mid.draws,1);assert.equal(near.draws,2);
  assert(near.tris<=1050);
  camera.position.copy(C).normalize().multiplyScalar(-28);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  patch.update(0,camera,height);assert.equal(patch.data()[id].draws,0);
  const crowd=new T.Group(),life=createWorldLife(crowd,world,
       landScenes.filter(cell=>id==='polar'?cell.id==='polar-platform':cell.id==='desert-post'),{rails});
  camera.position.copy(C).addScaledVector(N,4);camera.lookAt(C);camera.updateMatrixWorld(true);
  const obs={intersects:()=>true,beyond:()=>false};const A=new T.Matrix4(),B=new T.Matrix4();
  const box=new T.Box3(new V(-.5,-.5,-.5),new V(.5,.5,.5)),mask=new T.Box3();
  const mesh=crowd.children[0];
  let samples=0;
  for(let k=0;k<68*20;k++){
    life.update(k/20,camera,height,obs);
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,A);
      p.setFromMatrixPosition(A);
      if(C.distanceToSquared(p)>.87)continue;
      minStory=Math.min(minStory,distance(p));
      mask.copy(box).applyMatrix4(A).expandByScalar(.007);
      B.copy(A).invert();
      for(const [a,b,c] of triList){
        if(!mask.containsPoint(a)&&!mask.containsPoint(b)&&!mask.containsPoint(c)){
          // A face can span this small box without a vertex in it.
          tri.set(a,b,c);
          if(!mask.intersectsTriangle(tri))continue;
        }
        tri.a.copy(a).applyMatrix4(B);tri.b.copy(b).applyMatrix4(B);tri.c.copy(c).applyMatrix4(B);
        assert(!box.intersectsTriangle(tri),id+' life overlaps art: '+k+'/'+j);
      }
      samples++;
    }
  }
  assert(samples>90);life.dispose();
  results[id]={far,mid,near,minRail,minStory,samples};
}
patch.dispose();assert.equal(root.children.length,0);world.dispose();
console.log(JSON.stringify(results,null,2));
