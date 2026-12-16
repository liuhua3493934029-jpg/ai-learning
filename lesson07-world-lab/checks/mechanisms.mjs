// After sh lesson07-world-lab/build.sh: node lesson07-world-lab/checks/mechanisms.mjs
import * as T from '../dist/phase1/vendor/three.module.js';
import {createWorld} from '../dist/world-lab.js';
import {createInteractions} from '../dist/interactions.js';
import {strict as assert} from 'node:assert';
const scene=new T.Scene(),g=new T.Group(),camera=new T.PerspectiveCamera(44,1,.08,100);
scene.add(g);
const world=createWorld(g,{journey:true});
const count=scene.children.length;
const interactions=createInteractions({THREE:T,scene,world,camera});
assert.equal(scene.children.length,count);
assert(scene.getObjectByName('kingdom: turning sails'));
assert(scene.getObjectByName('黄铜经纬环'));
let t=0,maxT=0,log=[];
for(const inside of [false,true]){
  const opts=inside?{inside:true,dive:.95}:null;
  const step=dt=>{t+=dt;world.update(dt,t,camera,844,opts);interactions.update(t,dt,opts);};
  step(0);
  const zones=interactions.targets();
  assert.equal(zones.length,inside?1:17);
  for(const slot of zones){
    assert(slot.point.length()>7 && slot.point.length()<14.5 && slot.radius>0);
    camera.position.copy(slot.point).normalize().multiplyScalar(inside?9.67:15.2);
    camera.lookAt(slot.point);camera.updateMatrixWorld();
    assert(slot.activate());assert(!slot.activate());
    let peak=0;
    for(let i=0;i<90;i++){
      step(slot.duration/89);
      const fx=scene.children.at(-1);
      let tris=0;
      for(const m of fx.children)if(fx.visible&&m.visible){
        assert(m.count<=m.instanceMatrix.count);
        assert(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite));
        assert(m.instanceColor.array.slice(0,m.count*3).every(Number.isFinite));
        tris+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
      }
      peak=Math.max(peak,tris);
    }
    assert(peak>0);assert(!interactions.active());assert(!scene.children.at(-1).visible);
    log.push([slot.id,peak]);maxT=Math.max(maxT,peak);
  }
}
interactions.dispose();assert.equal(scene.children.length,count);
assert.equal(interactions.targets().length,0);
world.dispose();
console.log({log,maxT});

