// CHROMIUM_PATH=... node tests/lesson1-touch.cjs [source] [outdir]
// Optional PARAMS=kingdomSwipe=native for an input-only control on the same build.
// Real CDP touch events, rAF & WebGL through localhost fixture. Not a phone, nor an FPS benchmark.
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=path.resolve(process.argv[2] || '.'), output=path.resolve(process.argv[3] || 'lesson1-gesture-output');
const params=process.env.PARAMS || '', source=fs.readFileSync(path.join(src,'space.js'),'utf8');
const legacy=!source.includes('kingdomSwipe') || new URLSearchParams(params).get('kingdomSwipe')==='native';
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',webp:'image/webp',mp4:'video/mp4',mp3:'audio/mpeg',glb:'model/gltf-binary',gz:'application/octet-stream',woff2:'font/woff2',png:'image/png',webm:'video/webm'};
fs.mkdirSync(output,{recursive:true});
const errors=[], records=[], data={legacy,params,errors,records};
function instrument(code) {
  const insert='  choices.forEach(button => button.addEventListener';
  assert(code.includes(insert));
  return code.replace("    kingdomProfiler?.gesture?.('end',", `
    __test.coast={extra:drag.target-previous,peak:drag.peak,distance};
    kingdomProfiler?.gesture?.('end',`).replace(insert,`
    const seconds=p=>p<1?0:p>=2?23.1:villageFlightTime(p-1)*23.1;
    window.__test={
      go: t=>{const index=t<0?0:1;const y=mix(entries[index].anchor,entries[index+1].anchor,t<0?1+t:villageTravel(t/23.1));scrollTo({top:y,behavior:'instant'})},
      state:()=>({t:performance.now(),p:cameraProgress,story:seconds(cameraProgress),target:progress,y:scrollY,phase:flightStage.textContent,
        dock:currentCard?.dataset.courseId,auto:!!navigation,velocity:cameraVelocity,ready:graphics?.kingdom?.ready,
        touch:getComputedStyle(document.body).touchAction,world:worldSequence?.active}),
      points:[],events:[]
    };
    for(const k of ['pointerdown','pointermove','pointerup','pointercancel','click'])
       addEventListener(k,e=>__test.events.push([k,e.timeStamp,e.clientY,e.target?.tagName]),true);
    `+insert).replace('    updateCourseState(cameraProgress, scroll);',`
    updateCourseState(cameraProgress, scroll);
    if(window.__test) __test.points.push([now, cameraProgress, progress, scrollY, !!navigation]);
    `);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 data.browser=browser.version(); page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*', r=>{
  const u=new URL(r.request().url()),key=u.pathname.slice(1)||'index.html', file=path.resolve(src,key);
  if(u.hostname!=='localhost'||!file.startsWith(src+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});
  return r.fulfill({contentType:types[key.split('.').pop()]||'application/octet-stream',body:key==='space.js'?instrument(source):fs.readFileSync(file)});
 });
 await page.goto('http://localhost/?theme=space&kingdomPerf=1&'+params);
 await page.waitForFunction(()=>document.documentElement.dataset.spaceReady);
 const state=()=>page.evaluate(()=>__test.state());
 const client=await page.context().newCDPSession(page);
 const touch=(type,y,x=184,ms=Date.now())=>client.send('Input.dispatchTouchEvent',
   {type,timestamp:ms/1000,touchPoints:y==null?[]:[{id:1,x,y}]});
 const seek=async t=>{
   // A simultaneous scrollTo doesn't necessarily cancel a browser-native fling.
   if(legacy && records.length){
     await touch('touchStart',350);await touch('touchCancel');await page.waitForTimeout(150);
   }
   await page.evaluate(t=>__test.go(t),t);
   await page.waitForFunction(t=>{const s=__test.state();return Math.abs(s.p-s.target)<.00001 && !s.auto && (t<0 ? Math.abs(s.p-1-t)<.001 : Math.abs(s.story-t)<.5) && !s.world},t,{timeout:14000});
   await page.waitForTimeout(250);
 };
 const play=async(name,{at,dist=110,duration=360,hold=0,count=8,stop='touchEnd',delay=860,change}={})=>{
   if(at!=null) await seek(at);
   const start=await page.evaluate(()=>{__test.events=[];__test.points=[];__test.coast=null;return __test.state()});
   // Keep input timestamps comparable even when software raster blocks a dispatch.
   const y=dist>0?660:186,startAt=Date.now();await touch('touchStart',y,184,startAt);
   for(let n=1;n<=count;n++){
    const d=duration*n/count+startAt-Date.now();if(d>0)await page.waitForTimeout(d);
    await touch('touchMove',y-dist*n/count,184,startAt+duration*n/count);
   }
   if(hold) await page.waitForTimeout(hold);
   await touch(stop,undefined,184,startAt+duration+hold+4);const lift=await state();
   if(change)await change();
   if(delay)await page.waitForTimeout(delay);
   const result=await page.evaluate(()=>({end:__test.state(),pts:__test.points,events:__test.events,coast:__test.coast}));
   const record={name,dist,duration,start,lift,...result};records.push(record);
   fs.writeFileSync(path.join(output,'touch.json'),JSON.stringify(data,null,2));
   console.log(name,'sec',[start,lift,result.end].map(s=>+s.story.toFixed(3)),'px',[start.y,lift.y,result.end.y],result.end.dock,result.end.phase,'time',Math.round(lift.t-start.t),'events',result.events.length,result.end.touch,'coast',result.coast?.extra);
   return record;
 };
 await seek(0);
 await page.waitForFunction(()=>__test.state().ready);
 const street=await play('light-street',{at:8.5,dist:110,duration:350});
 const slow=await play('slow-workshop',{at:10.5,dist:105,duration:480});
 const fast=await play('flick-workshop',{at:10.5,dist:105,duration:80,count:5});
 const held=await play('held-workshop',{at:10.5,dist:105,duration:80,count:5,hold:300});
 const flick=await play('flick-station',{at:0,dist:300,duration:120,count:6});
 const reverse=await play('reverse',{at:13.5,dist:-140,duration:220});
 const pre=await play('flick-prelude',{at:-1,dist:535,duration:110,count:7});
 if(!legacy){
   const diff=r=>r.end.story-r.start.story;
   assert(diff(street)>.2 && diff(street)<1.7,'a light drag should stay in town');
   assert(diff(held)>0 && diff(held)<diff(slow) && diff(slow)<diff(fast) && diff(fast)<2,
      'same distance: hold < slow release < flick; no teleport');
   assert.equal(held.coast.extra,0,'a pause brakes the fling');
   assert(flick.end.p>1 && flick.end.p<1.4,'flick from the station without tapping Next');
   assert(pre.end.y>480 && pre.end.y<700,'the prelude cannot coast through town');
   assert(diff(reverse)<0 && diff(reverse)>-2.4,'a reverse drag rewinds one shot');
   const check=r=>{
     assert(!r.end.auto && !r.end.world && r.events.some(e=>e[0]==='pointerup'));
     assert(Math.abs(r.coast.extra)<=Math.min(Math.abs(r.dist)*.38,844*.075)+.001,
       'finite, viewport-relative release');
   };
   records.forEach(check);
   const up=await play('consecutive-up',{at:12.5,dist:156,duration:210});
   const down=await play('consecutive-down',{dist:-156,duration:210});
   [up,down].forEach(check);
   assert(Math.abs(up.start.story-down.end.story)<.12,'opposite drags return to the same shot');
   await seek(18.4);
   await page.touchscreen.tap(184,350);
   const paused=await state();
   assert(!paused.dock && paused.p>1.936 && paused.p<2);
   await page.locator('#space-next').tap();
   await page.waitForFunction(start=>__test.state().auto && __test.state().p>start,paused.p,{timeout:5000});
   const back=await play('reverse-auto',{dist:-105,duration:240});
   check(back);
   assert(back.start.auto && diff(back)<0,'reverse overrides the automated flight');
   for(const height of [760,844]){
     await page.setViewportSize({width:390,height});await page.waitForTimeout(450);
     assert(Math.abs((await state()).p-back.end.p)<.00001,'resize while paused preserves the displayed pose');
   }
   await page.locator('#space-next').tap();
   await page.waitForFunction(()=>__test.state().dock==='old-3'&&!__test.state().auto,null,{timeout:50000});
   const fromBook=await play('back-from-book',{dist:-180,duration:320});
   const toBook=await play('settle-book',{dist:310,duration:220});
   [fromBook,toBook].forEach(check);
   assert(fromBook.start.p===2 && fromBook.end.p<2 && !fromBook.end.dock);
   assert(toBook.end.dock==='old-3' && toBook.end.p===2,'a return from the book should clamp exactly at the dock');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
