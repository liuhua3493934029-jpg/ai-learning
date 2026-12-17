// Run after sh build.sh. Diagnostic tier is a per-neighbourhood budget, NOT a count
// of visible people. A registered cell can be off-screen or behind a building.
import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {sphereNormal} from '../dist/zones.js';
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
 const world=createWorld(group,{...options,socialCount:count});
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
