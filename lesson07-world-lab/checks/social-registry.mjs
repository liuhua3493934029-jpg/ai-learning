// Run after sh build.sh. Diagnostic tier is a per-neighbourhood budget, NOT a count
// of visible people. A registered cell can be off-screen or behind a building.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {sphereNormal} from '../dist/zones.js';
import {makeSnowSocialScenes} from '../dist/life/social-snow.js';
import {makeSkySocialScenes} from '../dist/life/social-sky.js';
const options={interactive:true,harborUpgrade:true,lifeUpgrade:true};
let ids;
for(const count of [0,2,4,6]){
 const group=new T.Group(),camera=new T.PerspectiveCamera(76.6,390/844,.12,160);
 const world=createWorld(group,{...options,socialCount:count,socialWave:1});
 assert.equal(world.data().socialCount,count);
 assert.equal(world.data().socialWave,count?1:0);
 const life=world.life();assert.equal(life.socialCount,count);assert.equal(life.socialWave,count?1:0);
 const names=life.cells.map(c=>c.id);
 if(!count)ids=names;
 assert.deepEqual(names.filter(id=>ids.includes(id)),ids,'missing or reordered baseline cells');
 const added=names.filter(id=>!ids.includes(id));assert(count?added.length>=2:added.length===0);
 const awake=new Set();
 let t=0;
 for(const [lon,lat] of [[72,37],[73,-31]]){
  const u=sphereNormal(lon,lat);
  for(const d of [48,30,21,17.5,-23]){
   camera.position.copy(d<0?sphereNormal(72,0):u).multiplyScalar(d);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   world.update(.016,t+=.5,camera,844);
   const data=world.life(),extra=data.cells.filter(c=>added.includes(c.id)&&c.active);
   if(d<0)assert.equal(extra.length,0);
   else if(count){
    assert(extra.length,'new neighbourhood not enabled at '+lon+','+lat);
    for(const c of extra)if(c.boxes>0)awake.add(c.id);
    const local=extra.filter(c=>c.id.startsWith(lat>0?'canal-':'future-'));
    if(d===21||d===48) {
     // Count updated rigs, not individually visible people: this test has no depth buffer.
     const total=key=>local.reduce((sum,c)=>sum+c.action[key],0);
     assert.equal(total('visibleResidents'),count,'staged residents in local cells');
     assert.equal(total('highDetailResidents'),d===21?count:0,'near/far detail tier');
    }
   }
   assert(data.draws<=2,'extra life batch');
   group.traverse(o=>{
    if(o.isInstancedMesh&&o.name.startsWith('世界生活')){
     assert(o.count<=o.instanceMatrix.count);
     for(const attr of [o.instanceMatrix,o.instanceColor])assert(attr.array.subarray(0,o.count*attr.itemSize).every(Number.isFinite));
    }
   });
  }
 }
 assert.deepEqual([...awake].sort(),added.sort(),'all new cells should produce active geometry');
 world.dispose();assert.equal(group.children.length,0);
 console.log({count,added,awake:[...awake]});
}

// Wave 2 strictly extends wave 1. These are render submissions and not player
// visibility; the browser depth tests handle actual geometry occlusion.
for(const count of [0,2,4,6]){
 const group=new T.Group(),camera=new T.PerspectiveCamera(76.6,390/844,.12,160);
 // Run exact Wave 2 regression even when the lab defaults to Wave 3.
 const world=createWorld(group,{...options,socialCount:count,socialWave:2});
 const expected={
   ...(count>=2?{'harbor-lookout':count}:{}),
   ...(count>=4?{'kingdom-bakery-square':count/2,'kingdom-picnic-lawn':count/2}:{}),
 };
 const ids=()=>world.life().cells.map(c=>c.id);
 assert.equal(world.data().socialWave,count?2:0);
 assert.equal(world.life().socialWave,count?2:0);
 assert.equal(world.data().socialCount,count);
 const pilot=new T.Group(),pilotWorld=createWorld(pilot,{...options,socialCount:count,socialWave:1});
 const pilotIds=pilotWorld.life().cells.map(c=>c.id);
 assert.deepEqual(ids().filter(id=>pilotIds.includes(id)),pilotIds);
 assert.deepEqual(ids().filter(id=>!pilotIds.includes(id)).sort(),Object.keys(expected).sort());
 pilotWorld.dispose();
 let t=0;
 for(const [u,region] of [[sphereNormal(18.4,2.45),'harbor-'],[sphereNormal(-69,26),'kingdom-']]){
  for(const d of [48,21,-23]){
   camera.position.copy(u).multiplyScalar(d);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   world.update(.016,t+=.5,camera,844);
   const snapshot=world.life(),local=snapshot.cells.filter(c=>c.id.startsWith(region)&&Object.hasOwn(expected,c.id));
   for(const cell of local){
    assert.equal(cell.active,d>0,cell.id+' visibility');
    if(d<0)assert.equal(cell.action,null,cell.id+' should sleep behind the planet');
    else{
     assert(cell.boxes>0);
     assert.equal(cell.action.visibleResidents,expected[cell.id]);
     assert.equal(cell.action.highDetailResidents,d===21?expected[cell.id]:0);
    }
   }
   assert(snapshot.draws<=2,'extra life batch');
  }
 }
 world.dispose();assert.equal(group.children.length,0);
 console.log({wave:count?2:0,count,expected});
}

// Wave 3 preserves the exact Wave 2 order and only adds local districts.
// Looking directly toward a cell tests staging and horizon culling, not whether
// a given player's camera angle lets them see every resident past scenery.
for(const count of [0,2,4,6]){
 const group=new T.Group(),camera=new T.PerspectiveCamera(76.6,390/844,.12,160);
 const world=createWorld(group,{...options,socialCount:count});
 const oldGroup=new T.Group(),oldWorld=createWorld(oldGroup,{...options,socialCount:count,socialWave:2});
 const expected={
  ...(count>=2?{'polar-warming-stoop':count===6?3:2,'sky-lookout':2}:{}),
  ...(count>=4?{'polar-snow-game':count===6?3:2,'sky-garden':2}:{}),
  ...(count>=6?{'sky-pinwheels':2}:{}),
 };
 const names=life=>life.cells.map(c=>c.id),old=names(oldWorld.life()),now=names(world.life());
 assert.deepEqual(now.slice(0,old.length),old);
 assert.deepEqual(now.slice(old.length).sort(),Object.keys(expected).sort());
 assert.equal(world.data().socialWave,count?3:0);
 assert.equal(world.life().socialWave,count?3:0);
 assert.equal(world.life().socialCount,count);
 oldWorld.dispose();assert.equal(oldGroup.children.length,0);
 const cfg={socialCount:count,socialWave:3,surface:{sampleRadius:world.sampleRadius},sky:world.sky,ferry:world.ferry,
  rails:world.traffic.routes.filter(r=>r.mode==='rail')};
 const scenes=[...makeSnowSocialScenes(cfg),...makeSkySocialScenes(cfg)];
 let t=0;
 for(const scene of scenes){
  assert(Object.hasOwn(expected,scene.id));
  const a=scene.anchor,point=a.isMatrix4?new T.Vector3().setFromMatrixPosition(a):sphereNormal(a[0],a[1]).multiplyScalar(a[2]);
  for(const d of [point.length()+60,point.length()+8,-23]){
   camera.position.copy(point).normalize().multiplyScalar(d);camera.lookAt(0,0,0);camera.updateMatrixWorld();
   world.update(.016,t+=.5,camera,844,{sky:scene.id.startsWith('sky-')&&d>0});
   const data=world.life(),cell=data.cells.find(c=>c.id===scene.id);
   assert.equal(cell.active,d>0,scene.id+' visibility');
   if(d<0)assert.equal(cell.action,null,scene.id+' should sleep behind the planet');
   else{
    assert(cell.boxes>0,scene.id+' missing submitted boxes');
    assert.equal(cell.action.visibleResidents,expected[scene.id],scene.id+' staged count');
    assert.equal(cell.action.highDetailResidents,d<40?expected[scene.id]:0,scene.id+' staged LOD count');
   }
   assert(data.draws<=2,'extra life batch');
  }
 }
 for(const o of group.children) o.traverse(n=>{
  if(n.isInstancedMesh&&n.name.startsWith('世界生活'))for(const b of [n.instanceMatrix,n.instanceColor])
   assert(b.array.subarray(0,n.count*b.itemSize).every(Number.isFinite));
 });
 world.dispose();assert.equal(group.children.length,0);
 console.log({wave:count?3:0,count,expected});
}
