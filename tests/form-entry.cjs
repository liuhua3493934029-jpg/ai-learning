const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});




  const url=`http://127.0.0.1:${server.address().port}/`,errors=[];
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  const load=async()=>{await page.goto(url+'?theme=form');await page.waitForFunction(()=>document.querySelector('#form-poster').dataset.formSurface||document.querySelector('#form-poster').dataset.formRenderer==='none');};
  const start=async()=>{await page.locator('.form-enter').click();await page.waitForFunction(()=>document.documentElement.dataset.formEntry==='running');};
  const clean=async()=>{await page.waitForFunction(()=>!document.documentElement.dataset.formEntry);assert.equal(await page.locator('.form-entry-overlay').count(),0);assert.equal(await page.locator('.course-art').count(),1);assert.equal(await page.locator('.theme-switch').evaluate(d=>d.parentElement.classList.contains('header-right')),true);assert.equal(await page.locator('.course-book>.course-art').evaluate(e=>e.style.visibility),'');};
  await load();const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),cover=await page.evaluate(()=>localStorage.getItem('ai_learning_form_cover'));
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===1440?1000:844});await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(250);await start();
    await page.waitForFunction(()=>+document.querySelector('.form-entry-backdrop').style.opacity>.99);
    if(width===1440){assert.equal(await page.locator('.form-entry-copy').count(),1,'entry carries the rendered cover image');assert.ok(await page.locator('.form-entry-copy').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>120)n++;return n>100;}),'snapshot has actual sculpture pixels');}
    const layer=await page.locator('.form-entry-overlay').boundingBox();assert.ok(Math.abs(layer.x)<1&&Math.abs(layer.y)<1,'entry stays fixed to the viewport');
    assert.ok(await page.locator('.form-entry-sculpture>.course-art').isVisible());
    assert.equal(await page.locator('.form-entry-caption p').textContent(),'Agent Skills with Anthropic');
    assert.equal(await page.locator('[data-theme-choice="classic"]').evaluate(b=>{const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-theme-choice]')===b;}),true,'theme dock remains reachable above the stage');
    await clean();assert.equal(await page.evaluate(()=>document.activeElement.id),'course-old-5');assert.equal(await page.locator('[data-course-gallery]').getAttribute('data-current-course'),'old-5');
    assert.ok(Math.abs((await page.locator('[data-course-id="old-5"]').boundingBox()).y-90)<2,'landed course clears sticky navigation');
    assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved);assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_form_cover')),cover);
    await page.goBack();await page.waitForFunction(()=>location.hash===''&&scrollY<10);
  }
  // Entry can be cancelled without leaving temporary geometry or a moved dock.
  await start();await page.mouse.wheel(0,60);await clean();await page.waitForTimeout(300);const stopped=await page.evaluate(()=>scrollY);await page.waitForTimeout(1800);assert.equal(await page.evaluate(()=>scrollY),stopped,'cancelled entry never resumes scrolling');
  await load();await start();await page.keyboard.press('Escape');await clean();
  await load();await start();await page.locator('body').evaluate(e=>{e.tabIndex=-1;e.focus({preventScroll:true});});await page.keyboard.press('Space');await clean();
  await load();await start();await page.locator('[data-theme-choice="classic"]').click();await clean();assert.equal(await page.locator('html').getAttribute('data-theme'),'classic');
  await load();await start();await page.setViewportSize({width:768,height:900});await clean();
  await load();await start();await page.emulateMedia({reducedMotion:'reduce'});await clean();
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.locator('.form-enter').click();assert.equal(await page.locator('.form-entry-overlay').count(),0);assert.equal(await page.evaluate(()=>document.activeElement.id),'course-old-5','reduced motion reaches the same next course directly');
  await page.emulateMedia({reducedMotion:'no-preference'});await load();
  await page.locator('#performance-play').click();await page.locator('.form-enter').click();await page.waitForFunction(()=>document.documentElement.dataset.formEntry==='running');assert.equal(await page.locator('#performance-play').getAttribute('aria-pressed'),'false','cover playback stops on departure');await clean();
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-course-id="old-5"] [data-action="toggle"]').click();assert.equal(await page.locator('#pct').textContent(),'40%');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.locator('.form-enter').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'course-old-6','entry reads the current learning state');
  const complete=await page.evaluate(()=>Object.fromEntries(courses.filter(c=>c.group==='core').map(c=>[c.id,'done'])));
  await page.locator('#file').setInputFiles({name:'complete.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,statuses:complete}))});await page.waitForFunction(()=>document.querySelector('#file').value==='');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.locator('.form-enter').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'form-library-title','all-complete entry opens the library');assert.equal(await page.locator('#pct').textContent(),'100%');
  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});touch.setDefaultTimeout(15000);touch.on('pageerror',e=>errors.push(e.message));
  await touch.addInitScript(()=>{
    // Test the pointer sequence under an opaque stage, independently of the
    // finite 1.8s choreography tested above. Hold its rAF timestamp after entry.
    const request=window.requestAnimationFrame;let held;
    window.requestAnimationFrame=callback=>request(now=>{
      const running=!!document.documentElement.dataset.formEntry;
      callback(callback.name==='frame'&&running&&held!==undefined?held:now);
      if(callback.name==='frame'&&running&&document.querySelector('[data-course-id="old-5"]')?.getBoundingClientRect().top<100)held??=now;
      if(!document.documentElement.dataset.formEntry)held=undefined;
    });
    window.entryPointerTrace=[];
    for(const type of ['pointerdown','pointerup','click'])addEventListener(type,event=>entryPointerTrace.push({type,pointerId:event.pointerId,detail:event.detail,pointerType:event.pointerType,entry:!!document.documentElement.dataset.formEntry,target:event.target.id||String(event.target.className)}),true);
  });
  await touch.goto(url+'?theme=form');await touch.waitForFunction(()=>document.querySelector('#form-poster').dataset.formSurface);
  await touch.locator('.form-enter').tap();await touch.waitForFunction(()=>document.documentElement.dataset.formEntry&&document.querySelector('[data-course-id="old-5"]').getBoundingClientRect().top<100);
  const hiddenButton=await touch.locator('[data-course-id="old-5"] [data-action="toggle"]').boundingBox(),originalProgress=await touch.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  await touch.touchscreen.tap(hiddenButton.x+hiddenButton.width/2,hiddenButton.y+hiddenButton.height/2);const pointerTrace=await touch.evaluate(()=>entryPointerTrace);assert.ok(pointerTrace.some(e=>e.type==='pointerdown'&&e.entry&&e.target==='form-entry-backdrop'),'the touch actually starts on the covering stage');assert.equal(await touch.locator('.form-entry-overlay').count(),0);assert.equal(await touch.locator('#pct').textContent(),'30%',JSON.stringify(pointerTrace)+' tapping the stage cannot complete the hidden lesson');assert.equal(await touch.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),originalProgress);
  await touch.locator('[data-course-id="old-5"] [data-action="toggle"]').tap();assert.equal(await touch.locator('#pct').textContent(),'40%','the visible original control remains usable');await touch.locator('[data-course-id="old-5"] [data-action="toggle"]').tap();assert.equal(await touch.locator('#pct').textContent(),'30%');
  await touch.goto(url+'?theme=form');await touch.waitForFunction(()=>document.querySelector('#form-poster').dataset.formSurface);await touch.locator('.form-enter').tap();await touch.waitForFunction(()=>!!document.documentElement.dataset.formEntry);await touch.locator('[data-theme-choice="classic"]').tap();assert.equal(await touch.locator('html').getAttribute('data-theme'),'classic');assert.equal(await touch.locator('.form-entry-overlay').count(),0);assert.equal(await touch.locator('#pct').textContent(),'30%');
  // Canvas failure keeps the entry, course data and learning operation usable.
  const fallback=await browser.newPage({viewport:{width:390,height:844}});fallback.setDefaultTimeout(15000);fallback.on('pageerror',e=>errors.push(e.message));await fallback.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null);await fallback.goto(url+'?theme=form');await fallback.locator('.form-enter').click();await fallback.waitForFunction(()=>!!document.documentElement.dataset.formEntry);await fallback.waitForFunction(()=>!document.documentElement.dataset.formEntry);assert.equal(await fallback.evaluate(()=>document.activeElement.id),'course-old-5');assert.equal(await fallback.locator('.form-entry-overlay').count(),0);assert.equal(await fallback.locator('#pct').textContent(),'30%');
  // Long real course titles use the left column in compact landscape. The
  // artwork is checked by its opaque pixels rather than a transparent box.
  const compact=await browser.newPage({viewport:{width:430,height:320},hasTouch:true,isMobile:true});compact.on('pageerror',e=>errors.push(e.message));
  await compact.addInitScript(()=>localStorage.setItem('ai_learning_tracker_v2',JSON.stringify({version:2,statuses:{'old-1':'done','old-2':'done','old-3':'done','old-5':'done','old-6':'done'}})));
  for(const [width,height] of [[430,320],[480,320],[844,390]]){
   await compact.setViewportSize({width,height});await compact.goto(url+'?theme=form');await compact.waitForFunction(()=>document.querySelector('#form-poster').dataset.formSurface);
   const progress=await compact.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));await compact.locator('.form-enter').tap();
   await compact.waitForFunction(()=>+document.querySelector('.form-entry-caption')?.style.opacity>.99&&+document.querySelector('.form-entry-sculpture>.course-art')?.style.opacity>.99);
   const composition=await compact.locator('.form-entry-overlay').evaluate(layer=>{
    const caption=layer.querySelector('.form-entry-caption').getBoundingClientRect(),art=layer.querySelector('.course-art'),canvas=art.querySelector('canvas'),r=canvas.getBoundingClientRect(),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let occupied=0,overlap=0;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]>160){occupied++;const px=r.x+(x+.5)/canvas.width*r.width,py=r.y+(y+.5)/canvas.height*r.height;if(px>caption.left-8&&px<caption.right+8&&py>caption.top-8&&py<caption.bottom+8)overlap++;}
    return {surface:art.dataset.courseSurface,occupied,overlap,captionRight:caption.right,captionTop:caption.top,clipped:layer.querySelector('.form-entry-caption p').scrollWidth>layer.querySelector('.form-entry-caption p').clientWidth};
   });
   assert.ok(composition.captionRight<=width*.5&&composition.captionTop>=0&&!composition.clipped,'long title stays in its visible left column');
   if(composition.surface==='ribbon-webgl'){assert.ok(composition.occupied>100);assert.equal(composition.overlap,0,'opaque artwork clears the long title by 8px');}
   await compact.waitForFunction(()=>!document.documentElement.dataset.formEntry);assert.equal(await compact.evaluate(()=>document.activeElement.id),'course-new-spec');assert.equal(await compact.locator('#pct').textContent(),'50%');assert.equal(await compact.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),progress);
   await compact.locator('[data-theme-choice="classic"]').tap();await compact.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const classicTitle=await compact.locator('[data-course-id="new-spec"] h3').boundingBox();assert.ok(classicTitle.y>=0&&classicTitle.y+classicTitle.height<height-60,'short reader remains on a visible title in classic');
   await compact.locator('[data-theme-choice="form"]').tap();await compact.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(Math.abs((await compact.locator('[data-course-id="new-spec"] h3').boundingBox()).y-70)<3,'returning to the short reader restores the title');
  }
  await compact.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await compact.locator('.form-enter').tap();await compact.waitForFunction(()=>document.documentElement.dataset.formEntry&&document.querySelector('[data-course-id="new-spec"]').getBoundingClientRect().top<100);await compact.locator('[data-theme-choice="classic"]').tap();await compact.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const interruptedTitle=await compact.locator('[data-course-id="new-spec"] h3').boundingBox();assert.ok(interruptedTitle.y>=0&&interruptedTitle.y+interruptedTitle.height<330,'theme interruption of a wide short entry leaves the course readable');assert.equal(await compact.locator('#pct').textContent(),'50%');assert.equal(await compact.locator('.form-entry-overlay').count(),0);
  await compact.close();
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: full cover-to-course entry, compact landscape long-title/art clearance, fixed stage and reachable dock, focus/reading position/history, interruption, playback stop, current next-course state and no-Canvas fallback.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
