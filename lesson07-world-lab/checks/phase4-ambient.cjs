// Exercise default muted policy and the real native WebAudio signal on normal
// scene navigation. Mount only the button/API hookup when testing in isolation.
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../dist');
const harness=`
import * as THREE from './phase1/vendor/three.module.js';
import {createAmbient} from './life/ambient.js';
const button=document.createElement('button');
button.id='amb-qa';button.type='button';button.textContent='环境声音';
button.style='position:fixed;top:14px;left:44%;z-index:99';
document.body.append(button);
const ambient=createAmbient({button}),camera=new THREE.PerspectiveCamera();
window.ambientQA=ambient;
let live=true;
window.stopAmbient=()=>{live=false;ambient.dispose()};
function frame(){
 if(!live)return;
 const b=window.__tinyPlanetBench,r=b?.ride(),j=b?.journey();
 if(r){
  camera.position.fromArray(r.camera.position);
  camera.quaternion.fromArray(r.camera.quaternion);
  camera.updateMatrixWorld();
  ambient.update(camera,{sky:j.sky,inside:j.inside,ride:r.mode});
 }
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
`;
const server=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://localhost').pathname;
 if(u==='/ambient-harness.js'){res.setHeader('content-type','text/javascript');return res.end(harness);}
 if(u.endsWith('/'))u+='index.html';
 const f=path.join(dir,u);
 if(!f.startsWith(dir+'/')||!fs.existsSync(f)){res.writeHead(404).end();return;}
 res.setHeader('content-type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[path.extname(f)]||'application/octet-stream');
 res.end(u==='/index.html'?fs.readFileSync(f,'utf8').replace('</body>','<script type="module" src="/ambient-harness.js"></script></body>'):fs.readFileSync(f));
});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.contexts=[];window.testMeter=[];
   const Audio=window.AudioContext,connect=AudioNode.prototype.connect;
   Object.defineProperty(window,'AudioContext',{value:class extends Audio{constructor(){super();contexts.push(this);}},configurable:true});
   AudioNode.prototype.connect=function(dest,...rest){
    const output=connect.call(this,dest,...rest);
    if(dest===this.context.destination){
     const analyser=this.context.createAnalyser();
     connect.call(this,analyser);testMeter.push(analyser);
    }
    return output;
   };
   window.readLevel=()=>{
    const a=testMeter.at(-1);if(!a)return 0;
    const s=new Float32Array(a.fftSize);a.getFloatTimeDomainData(s);
    return Math.sqrt(s.reduce((x,y)=>x+y*y,0)/s.length);
   };
  });
  const wait=fn=>p.waitForFunction(fn,null,{timeout:42000});
  const st=()=>p.evaluate(()=>ambientQA.stats());
  const click=s=>p.locator(s).tap();
  const playing=()=>wait(()=>ambientQA.stats().state==='running'&&ambientQA.stats().zones.length>0&&readLevel()>.0005);
  const stopped=()=>wait(()=>!ambientQA.stats().connected&&ambientQA.stats().zones.length===0&&contexts.at(-1)?.state==='suspended');
  const route=async i=>{await click('#route-toggle');await click('#route-steps button:nth-child('+(i+1)+')');await wait(()=>__tinyPlanetBench.journey().reached);await click('#route-toggle');};
  await p.goto(url);await wait(()=>window.ambientQA&&document.body.dataset.ready==='true');
  await p.evaluate(()=>document.querySelector('#amb-qa').click()); // synthetic event must not create audio
  await click('#home');assert.equal(await p.evaluate(()=>contexts.length),0);
  assert(!(await st()).on);
  await click('#amb-qa');await playing();
  console.log('Orbit:',await st(),await p.evaluate(()=>readLevel()));
  await route(3);
  await click('#route-toggle');await click('#route-next');await wait(()=>__tinyPlanetBench.journey().flying);await click('#route-toggle');
  await wait(()=>ambientQA.stats().zones.some(z=>z.id==='sky'&&z.gain>.45)&&readLevel()>.008);
  console.log('Sky:',await st(),await p.evaluate(()=>readLevel()));
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await stopped();assert((await st()).on);
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await playing();
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await stopped();await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await playing();
  await click('#amb-qa');await stopped();assert(!(await st()).on);
  await click('#amb-qa');await playing();
  assert((await st()).zones.length<=2);
  assert.equal(await p.evaluate(()=>contexts.length),1);
  await p.evaluate(()=>stopAmbient());
  await wait(()=>contexts.at(-1).state==='closed');
  assert(!((await st()).connected));
  assert.equal((await st()).buffers,0);
  await click('#amb-qa');assert.equal(await p.evaluate(()=>contexts.length),1);
  assert.deepEqual(errors,[]);
  console.log('Trusted tap, signal, sky blend, hidden/tab return, bfcache round trip, mute, re-enable, teardown all passed');

  const noAudio=await b.newPage();
  await noAudio.addInitScript(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;});
  await noAudio.goto(url);await noAudio.waitForFunction(()=>!!window.ambientQA);
  assert(await noAudio.locator('#amb-qa').isDisabled());
  assert.equal(await noAudio.evaluate(()=>ambientQA.stats().supported),false);
  await noAudio.close();
  const denied=await b.newPage();
  await denied.addInitScript(()=>{
   const Audio=window.AudioContext;
   window.AudioContext=class extends Audio{resume(){return Promise.reject(new DOMException('test gesture rejection','NotAllowedError'));}};
  });
  await denied.goto(url);await denied.waitForFunction(()=>!!window.ambientQA);
  await denied.locator('#amb-qa').click();
  await denied.waitForFunction(()=>/重试/.test(document.querySelector('#amb-qa').title));
  assert.equal(await denied.evaluate(()=>ambientQA.stats().connected),false);
  console.log('Unsupported and policy rejection paths passed');
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
