import assert from 'node:assert/strict';
import * as T from '../dist/phase1/vendor/three.module.js';
import {REGIONS} from '../dist/regions.js';
import {sphereNormal} from '../dist/zones.js';
import {ambientMix} from '../dist/life/ambient.js';
import {renderAmbience} from '../dist/life/ambient-worker.js';
const camera=new T.PerspectiveCamera(75,390/844,.12,150);
const direct=(r,h,inside=false)=>{
 camera.position.copy(sphereNormal(r.lon,r.lat)).multiplyScalar(h);
 camera.lookAt(camera.position.clone().setLength(h+(inside ? .3 : -4)));
 camera.updateMatrixWorld();
};
for(const r of REGIONS){
 const pcm=renderAmbience(r.id), fresh=renderAmbience(r.id);
 assert(Buffer.from(pcm.buffer).equals(Buffer.from(fresh.buffer)));
 let sum=0,peak=0,zero=0;
 for(const s of pcm){assert(Number.isFinite(s));sum+=s*s;peak=Math.max(peak,Math.abs(s));zero+=s;}
 const stats={db:(20*Math.log10(Math.sqrt(sum/pcm.length))).toFixed(2),peak:peak.toFixed(3),duration:pcm.length/12000};
 assert(peak<=.391&&Math.abs(zero)<pcm.length*.004&&Math.sqrt(sum/pcm.length)>.036);
 assert(Math.abs(pcm[0])<.00001&&Math.abs(pcm.at(-1))<.00001);
 direct(r,r.id==='sky'?14.5:17);
 const m=ambientMix(camera,r.id==='sky'?{sky:true}:{});
 assert(m[0].id===r.id&&m.length<=2,r.id);
 assert(m.every(x=>x.gain>0&&x.gain<=1&&Math.abs(x.pan)<=.67));
 if(r.id==='reef'){
  direct(r,9.64,true);
  const underwater=ambientMix(camera,{inside:true});
  assert.deepEqual(underwater.map(x=>x.id),['reef']);assert(underwater[0].cutoff<700);
 }
 console.log(r.id,JSON.stringify(stats));
}
direct(REGIONS[0],16);
const free=ambientMix(camera)[0];direct(REGIONS[0],42);
assert(ambientMix(camera)[0].gain<free.gain*.5,'distant orbit should recede in level');
direct(REGIONS[0],16);
assert(ambientMix(camera,{ride:'rail'})[0].cutoff<free.cutoff);
console.log('Nine unique cyclic PCM beds, approach attenuation, undersea and ride filtering OK');
