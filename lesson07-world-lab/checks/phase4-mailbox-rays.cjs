// World-clock diagnostic only. No runtime source changes, loaded in browser.
// Real taps at the identical mailbox pixel; record first triangle hit and
// the existing center-ray occlusion decision at two distinct airship phases.
const {chromium,devices}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'dist')),out=path.resolve(process.argv[3]||__dirname);
const addr='http://mail-ray.test/';
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'};
const atlas=fs.readFileSync(path.join(dir,'atlas.js'),'utf8').replace("import {coastTrial", "import {basis,sites} from './vertical/model.js';import {coastTrial")
 .replace("world=createWorld(group,opts);",`world=createWorld(group,opts);
 window.__mailEpoch=s=>{paused=true;t=s;};
 window.__mailRay=()=>{
  const viewport=renderer.domElement.getBoundingClientRect(),M=basis(sites.sky),inv=M.clone().invert();
  const point=new T.Vector3(.413,.133,.451).applyMatrix4(M),pr=point.clone().project(camera);
  const x=viewport.left+(pr.x+1)*viewport.width/2,y=viewport.top+(1-pr.y)*viewport.height/2;
  const tx=Math.round(x),ty=Math.round(y);
  const valid=[];
  scene.traverseVisible(m=>{if(m.isMesh&&!m.isInstancedMesh&&!m.material?.transparent)valid.push(m);});
  const r=new T.Raycaster();r.setFromCamera({x:(tx-viewport.left)*2/viewport.width-1,y:1-(ty-viewport.top)*2/viewport.height},camera);
  function record(){
    return r.intersectObjects(valid,false).slice(0,3).map(o=>({name:o.object.name,distance:o.distance,local:o.point.clone().applyMatrix4(inv).toArray()}));
  }
  const exact=record();
  const d=point.distanceTo(camera.position);r.set(camera.position,point.clone().sub(camera.position).normalize());r.far=d-.113*1.3;
  return {t,x,y,tx,ty,d,exact,projectCenterBlock:record(),
   raw:__tinyPlanetBench.ride().subjects.filter(s=>['skymail','harbor'].includes(s.id)),
   withOcclusion:__tinyPlanetBench.ride(true).subjects.filter(s=>['skymail','harbor'].includes(s.id))};
 };`);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
   args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 const results=[];
 try{
  const p=await b.newPage({...devices['Pixel 7'],viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(addr+'**',r=>{let u=new URL(r.request().url()).pathname;if(u==='/')u='/index.html';
     const f=path.resolve(dir,'.'+u);return f.startsWith(dir+path.sep)&&fs.existsSync(f)?r.fulfill({body:u==='/atlas.js'?atlas:fs.readFileSync(f),
     contentType:mime[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404});});
  const wait=(fn,arg)=>p.waitForFunction(fn,arg,{timeout:28000,polling:100});
  await p.goto(addr);await wait(()=>document.body.dataset.ready==='true');
  await p.locator('#route-toggle').tap();await p.locator('[data-stop="3"]').tap();await wait(()=>__tinyPlanetBench.journey().reached);
  await p.locator('#route-next').tap();await wait(()=>__tinyPlanetBench.journey().flying);await p.locator('#route-toggle').tap();
  for(const [name,epoch] of [['actual-airship-front',0],['mailbox-ray-hits-not-airship',26.90],['unblocked-control',5]]){
   await p.evaluate(t=>__mailEpoch(t),epoch);
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const before=await p.evaluate(()=>__mailRay());
   await p.screenshot({path:path.join(out,'mail-ray-'+name+'.png')});
   assert(await p.evaluate(x=>document.elementFromPoint(x.tx,x.ty)?.tagName==='CANVAS',before));
   await p.touchscreen.tap(before.tx,before.ty);
   await p.waitForTimeout(230);
   const after=await p.evaluate(()=>({ride:__tinyPlanetBench.ride().id,active:__tinyPlanetBench.ride().active,
     modal:document.querySelector('#sky-letter[open]')?.dataset.phase??null}));
   results.push({name,before,after});console.log(name,JSON.stringify({before,after}));
   if(after.ride){await p.locator('#ride-exit').tap();await wait(()=>__tinyPlanetBench.ride().phase==='free');}
   if(after.modal){const skip=p.locator('#letter-skip');if(await skip.isVisible())await skip.tap();else await p.locator('#letter-close').tap();
      await wait(()=>!document.querySelector('#sky-letter').open);}
  }
  assert.deepEqual(errors,[]);
 }finally{fs.writeFileSync(path.join(out,'mailbox-rays.json'),JSON.stringify(results,null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
