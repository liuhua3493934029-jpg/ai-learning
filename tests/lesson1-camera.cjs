// Run from this repo: CHROMIUM_PATH=... node tests/lesson1-camera.cjs [source] [outdir] [mode=clock|real|gesture]
// HZ=120 for a second cadence; PARAMS=kingdomCamera=legacy to isolate the camera from other changes.
// A clock or gesture run checks the current version by default. Older sources and legacy mode
// are measured without enforcing bug-fix thresholds. "real" uses actual rAF and WebGL, not a phone.
// Browser camera regression, not an FPS test. Offline fixture; clock mode evaluates the real path,
// layout, native scroll and camera matrices at specified timestamps, omitting GPU raster after the matrices.
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const source=path.resolve(process.argv[2]||'.'), output=path.resolve(process.argv[3]||'l1-camera-output'), mode=process.argv[4]||'clock';
const hz=Number(process.env.HZ)||60, params=process.env.PARAMS||'';
const expectFixed=fs.readFileSync(path.join(source,'space.js'),'utf8').includes('kingdomMirrorY') &&
  new URLSearchParams(params).get('kingdomCamera')!=='legacy';
assert(['clock','gesture','real'].includes(mode),'Choose clock, gesture or real');
assert(hz>=20 && hz<=240,'Use a refresh rate between 20 and 240 Hz');
fs.mkdirSync(output,{recursive:true});
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',webp:'image/webp',mp4:'video/mp4',mp3:'audio/mpeg',glb:'model/gltf-binary',gz:'application/octet-stream',woff2:'font/woff2'};
function instrument(text){
  const insert=(needle,prefix)=>{assert(text.includes(needle),needle);text=text.replace(needle,prefix+needle)};
  insert('    if (active && !frame && !document.hidden', '    if (window.__shot?.hold) return;\n');
  insert('  choices.forEach(button => button.addEventListener',`
  window.__shot={
    rows:[], stencil:false, active:()=>!!navigation,
    state:()=>({progress,cameraProgress, cameraVelocity,scrollY,viewHeight, ambient:ambience, active:!!navigation,ready:graphics?.kingdom?.ready,anchors:entries.map(e=>e.anchor),docked:currentCard?.dataset.courseId,request:requestedIndex}),
    tick:ms=>{cancelAnimationFrame(frame);draw(ms)}, invalidate:()=>invalidateLayout(),
    tap:()=>document.getElementById('space-next').click()
  };
`);
  insert('    const audible=!motion.matches',`
    if (window.__shot?.record) {
      const q=window.__shot;
      q.rows.push({t:performance.now(),elapsed:navigation?.elapsed, progress, cameraProgress,cameraVelocity,scrollY,viewHeight,quality,eye:[...eye],basis:[...basis],focal:lens[2],stage:flightStage.textContent});
      if(q.stencil){updateFlightStatus(value,arrival);return;}
    }
`);
  return text;
}
function stats(rows){
 // Metrics use authored animation time (capped by the application for long frames),
 // not display time. Eye basis rotation is the Frobenius norm of R1−R0:
 // ||R1−R0|| = 2√2 sin(angle/2). Count only frames reaching the camera.
 const metrics={};
 for(const [leg,start,end] of [['village',7.45,10],['roll',10,12.66],['castle',12.66,14.86],['crowning',15.25,16.74],['crossing',18.69,20.92],['turn',20.92,21.55],['study',21.55,22.55],['book',22.55,23.1],['route',4.77,22.55]]){
  const a=rows.filter(r=>r.elapsed>=1000*start&&r.elapsed<1000*end);
  const vel=[],ang=[];
  let stops=0,repeats=0,bounce=0,longest=0,pause=0;
  for(let i=1;i<a.length;i++){
   const prev=a[i-1],cur=a[i],dt=cur.elapsed-prev.elapsed;
   if(cur.scrollY===prev.scrollY)repeats++;
   if(cur.cameraProgress===prev.cameraProgress){stops++;longest=Math.max(longest,pause+=dt)}else pause=0;
   const angle=2*Math.asin(Math.min(1,Math.hypot(...cur.basis.map((v,j)=>v-prev.basis[j]))/(2*Math.SQRT2)))*180/Math.PI;
   vel.push((cur.cameraProgress-prev.cameraProgress)/dt*1000);ang.push(angle/dt*1000);
   if(cur.cameraProgress<prev.cameraProgress)bounce++;
  }
  const diff=x=>x.slice(1).map((v,i)=>Math.abs(v-x[i]));
  const p=(x,y)=>+([...x].sort((a,b)=>a-b)[Math.min(x.length-1,Math.floor(y*x.length))]||0).toFixed(3);
  metrics[leg]={n:Math.max(0,a.length-1),stops,repeats,bounce,longest:Math.round(longest),speedDelta95:p(diff(vel),.95),angleSpeedDelta95:p(diff(ang),.95),angMax:p(ang,1),velMax:p(vel,1)};
 }
 return metrics;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()), key=url.pathname.slice(1)||'index.html', file=path.resolve(source,key);
  if(url.hostname!=='localhost'||!file.startsWith(source+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
  const body=key==='space.js'?instrument(fs.readFileSync(file,'utf8')):fs.readFileSync(file);
  return route.fulfill({contentType:types[key.split('.').pop()]||'application/octet-stream',body});
 });
 await page.goto('http://localhost/?theme=space&'+params);
 await page.waitForFunction(()=>window.__shot?.state().anchors.length>1&&document.documentElement.dataset.spaceReady,{},{timeout:15000});
 await page.evaluate(()=>scrollTo({top:__shot.state().anchors[1],behavior:'instant'}));
 await page.waitForFunction(()=>__shot.state().docked==='old-2'&&__shot.state().ready,{},{timeout:20000});
 await page.waitForTimeout(550);
 const start=await page.evaluate(()=>__shot.state());
 console.log('Browser',browser.version(),'mode',mode,'start',start);
 if(mode==='clock'){
 const result=await page.evaluate((hz)=>{
    const m=__shot;
    m.tap(); m.stencil=true;m.record=true;
    let t=performance.now();
    for(let j=0;j<hz*27 && m.active();j++){
      t+=1000/hz;
      m.tick(t);
    }
    m.record=false; m.stencil=false;
    return {rows:m.rows,end:m.state()};
 },hz);
 save(result);
 } else if (mode==='gesture') {
 // Real browser viewport and input, fixed RAF timestamps. Suppress autonomous rAF while advancing by hand.
 const init=await page.evaluate(()=>{
    const m=__shot; m.hold=true; m.tap(); m.stencil=true; m.record=true; m.now=performance.now();
    m.step=(ms=1000/60)=>{m.now+=ms;m.tick(m.now);return m.state()};
    for(let j=0;j<660;j++)m.step();
    return m.state();
 });
 const samples=[init];
 for (const height of [807,768,730,762,844,831,844]) {
    await page.setViewportSize({width:390,height});
    samples.push(await page.evaluate(()=>{__shot.invalidate();return __shot.step()}));
 }
 const before=await page.evaluate(()=>__shot.state());
 await page.touchscreen.tap(185,368);
 const after=await page.evaluate(()=>{const m=__shot;return Array.from({length:25},()=>m.step());});
 const reverse=await page.evaluate(()=>{const m=__shot;scrollBy({top:-6,behavior:'instant'});return Array.from({length:45},()=>m.step());});
 const resume=await page.evaluate(()=>{const m=__shot;m.tap();return Array.from({length:5},()=>m.step());});
 const end=await page.evaluate(()=>{const m=__shot;for(let i=0;i<1600&&m.active();i++)m.step();return Array.from({length:10},()=>m.step());});
 const bookResize=[];
 for (const height of [810,772,844]) {
    await page.setViewportSize({width:390,height});
    bookResize.push(await page.evaluate(()=>{const m=__shot;m.invalidate();for(let i=0;i<44;i++)m.step();return m.state();}));
 }
 const fixture={start,samples,before,after,reverse,resume,end,bookResize,issues:errors,browser:browser.version()};
 fs.writeFileSync(path.join(output,'gestures.json'),JSON.stringify(fixture,null,2));
 console.table([...samples,before,after[0],after.at(-1),reverse.at(-1),resume[0],end[0],end.at(-1),...bookResize].map(row=>({height:row.viewHeight,scroll:row.scrollY,cam:row.cameraProgress,progress:row.progress,active:row.active,docked:row.docked})));
 assert.deepEqual(errors,[]);
 if(expectFixed){
   assert(samples.every((r,i)=>r.active && (!i || r.cameraProgress>samples[i-1].cameraProgress)),
     'viewport changes cannot reverse a forward automated flight');
   assert(after.every(r=>!r.active && r.cameraProgress===before.cameraProgress),
     'tap during the roll must stop at the displayed position');
   assert(reverse.at(-1).cameraProgress<before.cameraProgress,'manual reversal must still work');
   assert(resume[0].active && resume[0].cameraProgress>reverse.at(-1).cameraProgress,
     'next must resume from the paused camera');
   assert([...end,...bookResize].every(r=>r.docked==='old-3' && r.cameraProgress===2),
     'changing height at rest must not undock the book');
 }
 } else if(mode==='real'){
 await page.evaluate(()=>__shot.record=true);
 await page.locator('#space-next').tap();
 await page.waitForFunction(()=>__shot.state().docked==='old-3'&&!__shot.active(),null,{timeout:120000});
 await page.waitForTimeout(550);
 save(await page.evaluate(()=>({rows:__shot.rows,end:__shot.state()})));
 }
 function save(result){
  const measurements={start,end:result.end,issues:errors,metrics:stats(result.rows),mode,
    hz:mode==='clock'?hz:null,browser:browser.version(),camera:expectFixed?'continuous':'baseline'};
  fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(measurements,null,2));
  fs.writeFileSync(path.join(output,'camera.json'),JSON.stringify(result.rows));
  console.log('end',result.end,errors);
  console.table(measurements.metrics);
  assert.deepEqual(errors,[]);
  assert.equal(result.end.docked,'old-3');
  const {route,roll}=measurements.metrics;
  assert(roll.n>0 && route.n>0,'Missing samples');
  if(expectFixed){
    assert.equal(route.stops+route.bounce,0,'Unexpected held or reversed camera');
    assert.equal(result.end.cameraProgress,2,'Book must retain exact logical stop');
    if(mode==='clock')assert(roll.angMax<200 && roll.angMax>100,'Barrel roll was lost or jerked');
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
