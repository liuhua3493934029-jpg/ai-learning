/* Real pager interaction must keep the performance and new reading point visible. */
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.BROWSER||'chromium',root=path.join(__dirname,'..'),out=process.env.FORM_REVIEW_DIR,rows=[],errors=[];
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(n)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',n.endsWith('.js')?'application/javascript':n.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,n)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  for(const [width,height] of [[430,320],[480,320],[844,390]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));await p.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);await p.waitForFunction(()=>document.querySelector('.course-art').dataset.courseSurface);
   const grid=p.locator('[data-course-gallery]').first(),nav=p.locator('.course-pager').first(),next=nav.locator('[aria-label="下一课"]'),previous=nav.locator('[aria-label="上一课"]');const saved=await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
   const settled=async id=>{await p.waitForFunction(id=>document.querySelector('[data-course-gallery]').dataset.currentCourse===id&&!document.querySelector('[data-course-gallery]').dataset.performing,id);await p.waitForFunction(()=>!document.querySelector('.course-book').dataset.courseCamera);await p.waitForTimeout(40);};
   const titlePosition=async id=>{const r=await p.locator(`[data-course-id="${id}"] h3`).boundingBox();assert.ok(Math.abs(r.y-70)<3,`${width} ${id} reading point ${r.y}`);};
   await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-90,behavior:'instant'}));
   assert.ok((await nav.boundingBox()).y+74<=height-60,'original pager is reachable above theme controls');
   await next.tap();await p.waitForFunction(()=>document.querySelector('.course-book').dataset.courseCamera==='true'&&+document.querySelector('.course-art').dataset.stagePhase>.38&&+document.querySelector('.course-art').dataset.stagePhase<.68);
   const frame=await p.locator('.course-book').first().evaluate(book=>{
    const art=book.querySelector('.course-art'),canvas=art.querySelector('canvas'),r=canvas.getBoundingClientRect(),caption=book.querySelector('.course-stage-caption').getBoundingClientRect(),pager=book.nextElementSibling.getBoundingClientRect();let total=0,inside=0,overlap=0;
    if(art.dataset.courseSurface==='ribbon-webgl'){const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>160){total++;const px=r.x+(x+.5)/canvas.width*r.width,py=r.y+(y+.5)/canvas.height*r.height;if(px>=0&&px<innerWidth&&py>=0&&py<pager.top)inside++;if(px>caption.left-4&&px<caption.right+4&&py>caption.top-4&&py<caption.bottom+4)overlap++;}}
    return {surface:art.dataset.courseSurface,total,inside,overlap,ratio:inside/total,pagerTop:pager.top,caption:{top:caption.top,bottom:caption.bottom},title:book.querySelector('.course-stage-title').textContent};
   });
   rows.push({width,height,...frame});if(frame.surface==='ribbon-webgl'){assert.ok(frame.total>100);assert.ok(frame.ratio>.97,JSON.stringify(frame)+' sculpture stays in the viewing area');assert.equal(frame.overlap,0,'artwork does not cover the title');}
   assert.ok(frame.caption.top>=0&&frame.caption.bottom<=frame.pagerTop,'target title clears navigation');assert.equal(frame.title,'Codex 制作视频实战');
   await settled('old-2');await titlePosition('old-2');
   // Two quick native commands keep one camera and finish on the actual course.
   await next.tap();await next.tap();await settled('old-5');await titlePosition('old-5');
   await previous.tap();await settled('old-3');await titlePosition('old-3');
   // A late destination change must not jump the camera to the other envelope end.
   await next.tap();await p.waitForFunction(()=>{const f=+document.querySelector('.course-art').dataset.stagePhase;return f>.78&&f<.94;});
   const retarget=await p.evaluate(()=>new Promise(resolve=>{const before={y:scrollY,phase:+document.querySelector('.course-art').dataset.stagePhase};document.querySelector('.course-pager [aria-label="下一课"]').click();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({before,after:{y:scrollY,phase:+document.querySelector('.course-art').dataset.stagePhase}})));}));
   assert.ok(Math.abs(retarget.after.y-retarget.before.y)<24,JSON.stringify(retarget)+' late retarget keeps a continuous camera');
   await settled('old-6');await titlePosition('old-6');await previous.tap();await settled('old-5');
   // A real mouse can take over the running performance on the original grid.
   await next.tap();await p.waitForFunction(()=>document.querySelector('.course-book').dataset.stageActive==='true');const dragBox=await grid.boundingBox();
   await p.mouse.move(dragBox.x+dragBox.width*.9,100);await p.mouse.down();await p.mouse.move(dragBox.x+dragBox.width*.6,100,{steps:8});assert.equal(await grid.getAttribute('data-dragging'),'true');await p.mouse.up();
   await p.waitForFunction(()=>{const g=document.querySelector('[data-course-gallery]');return !g.dataset.performing&&!g.dataset.settling&&Math.abs(+g.dataset.coursePosition-Math.round(+g.dataset.coursePosition))<.002&&!g.parentElement.dataset.courseCamera;});await titlePosition(await grid.getAttribute('data-current-course'));
   // A vertical wheel gesture stops camera movement, including after the score ends.
   await next.tap();await p.waitForFunction(()=>!!document.querySelector('.course-book').dataset.courseCamera);
   await p.evaluate(()=>{const original=window.scrollTo;window.cameraScrollCalls=0;window.trackCameraScroll=false;window.scrollTo=function(...args){if(window.trackCameraScroll)window.cameraScrollCalls++;return original.apply(window,args);};window.restoreCameraScroll=()=>window.scrollTo=original;addEventListener('wheel',()=>window.trackCameraScroll=true,{capture:true,once:true});addEventListener('keydown',()=>window.trackCameraScroll=true,{capture:true,once:true});});
   if(engine==='webkit')await p.keyboard.press('PageDown');else await p.mouse.wheel(0,70);await p.waitForTimeout(1800);
   assert.equal(await p.evaluate(()=>window.cameraScrollCalls),0,'camera makes no programmatic scroll after vertical intent; native inertia remains allowed');assert.equal(await p.locator('.course-book').first().getAttribute('data-course-camera'),null);await p.evaluate(()=>restoreCameraScroll());
   await p.emulateMedia({reducedMotion:'reduce'});await p.locator('[data-form-course="new-spec"]').click();await settled('new-spec');await titlePosition('new-spec');assert.equal(await p.evaluate(()=>document.activeElement.id),'course-new-spec');
   await next.tap();await settled('old-11');await titlePosition('old-11');assert.equal(await p.locator('.course-book').first().getAttribute('data-course-camera'),null);
   await p.emulateMedia({reducedMotion:'no-preference'});await next.tap();await p.waitForFunction(()=>document.querySelector('.course-book').dataset.courseCamera==='true'&&+document.querySelector('.course-art').dataset.stagePhase>.35);await p.emulateMedia({reducedMotion:'reduce'});
   await p.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing&&!document.querySelector('.course-book').dataset.courseCamera);await titlePosition(await grid.getAttribute('data-current-course'));
   await p.emulateMedia({reducedMotion:'no-preference'});await next.tap();await p.waitForFunction(()=>document.querySelector('.course-book').dataset.courseCamera==='true'&&+document.querySelector('.course-art').dataset.stagePhase>.35);await p.locator('[data-theme-choice="classic"]').tap();
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const current=await grid.getAttribute('data-current-course'),classicTitle=await p.locator(`[data-course-id="${current}"] h3`).boundingBox();assert.ok(classicTitle.y>=0&&classicTitle.y+classicTitle.height<height-60,JSON.stringify({width,current,classicTitle})+' theme interruption preserves a visible current title');
   await p.locator('[data-theme-choice="form"]').tap();await p.emulateMedia({reducedMotion:'reduce'});
   await p.locator('[data-tab="all"]').click();assert.equal(await p.locator('#courses .card').count(),22);const optional=p.locator('[data-course-gallery]').nth(1),optionalNav=p.locator('.course-pager').nth(1);
   await optional.locator('.card').first().evaluate(card=>scrollTo({top:card.getBoundingClientRect().top+scrollY+card.querySelector('h3').offsetTop-70,behavior:'instant'}));
   assert.equal(await optionalNav.locator('[aria-label="下一课"]').evaluate(button=>{const r=button.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===button;}),true,'other group pager is not covered by a stale sticky pager');
   await optionalNav.locator('[aria-label="下一课"]').tap();await p.waitForFunction(()=>document.querySelectorAll('[data-course-gallery]')[1].dataset.currentCourse==='new-claude');assert.ok(Math.abs((await p.locator('[data-course-id="new-claude"] h3').boundingBox()).y-70)<3);
   if(engine==='chromium'&&width===480){
    await p.emulateMedia({reducedMotion:'no-preference'});const session=await p.context().newCDPSession(p),r=await optional.boundingBox(),x=r.x+r.width*.92,y=110;
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:7}]});
    for(let step=1;step<=8;step++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-r.width*.78*step/8,y,id:7}]});await p.waitForTimeout(20);}
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>{const g=document.querySelectorAll('[data-course-gallery]')[1];return g.dataset.currentCourse!=='new-claude'&&!g.parentElement.dataset.courseCamera&&Math.abs(+g.dataset.coursePosition-Math.round(+g.dataset.coursePosition))<.002;});
    const id=await optional.getAttribute('data-current-course');assert.ok(Math.abs((await p.locator(`[data-course-id="${id}"] h3`).boundingBox()).y-70)<3,'native swipe reaches a readable new lesson');await session.detach();
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'navigation never writes learning data');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
   for(const theme of ['classic','space','form']){await p.locator(`[data-theme-choice="${theme}"]`).tap();assert.equal(await p.locator('#pct').textContent(),'30%');}
   await p.close();
  }
  const fallback=await browser.newPage({viewport:{width:480,height:320},isMobile:true,hasTouch:true});fallback.on('pageerror',e=>errors.push(e.message));await fallback.addInitScript(()=>{localStorage.setItem('ai_learning_form_cover','compact');const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return this.className==='course-ribbon-buffer'?null:get.call(this,type,...args);};});await fallback.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);await fallback.waitForFunction(()=>document.querySelector('.course-art').dataset.courseSurface==='ribbon-svg');await fallback.locator('.course-pager [aria-label="下一课"]').first().tap();await fallback.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-2'&&!document.querySelector('.course-book').dataset.courseCamera&&!document.querySelector('[data-course-gallery]').dataset.performing);
  await fallback.locator('[data-course-id="old-2"] [data-action="toggle"]').tap();assert.equal(await fallback.locator('#pct').textContent(),'20%');await fallback.locator('[data-course-id="old-2"] [data-action="toggle"]').tap();assert.equal(await fallback.locator('#pct').textContent(),'30%');await fallback.close();
  assert.deepEqual(errors,[]);if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,engine+'-short-courses.json'),JSON.stringify({rows,errors},null,2));}
  console.log(`PASS ${engine}: visible short-screen course stage, title/art separation, native adjacent/multi-page/reverse navigation, continuous late retarget, actual mouse handoff, readable arrivals, vertical/live motion/theme interruption, all-course toolbars, SVG completion/undo and unchanged browsing data${engine==='chromium'?', native touch swipe':''}.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
