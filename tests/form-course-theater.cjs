const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});


  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));
  await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
  const grid=page.locator('[data-course-gallery]').first(),art=page.locator('.course-art').first(),book=page.locator('.course-book').first();
  const position=n=>page.waitForFunction(n=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-n)<.002,n);
  await position(0);const progress=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:900});await position(0);
    await grid.evaluate(g=>{g.style.scrollSnapType='none';g.scrollTo({left:g.clientWidth*.5,behavior:'instant'});});await position(.5);
    assert.ok(+await art.getAttribute('data-stage-scale')>(width>700?1.6:2.5),'sculpture expands substantially at '+width);
    assert.ok(+await art.getAttribute('data-stage-energy')>.99,'eight sections at full expansion');
    assert.equal(await book.locator('.course-stage').evaluate(e=>getComputedStyle(e).opacity),'1','full stage takes over');
    assert.equal(await grid.locator('.card h3').first().evaluate(e=>getComputedStyle(e).opacity),'0','course title exits at the climax');
    assert.equal(await grid.locator('.card-actions').first().evaluate(e=>getComputedStyle(e).pointerEvents),'none','hidden controls do not intercept the gesture');
    const a=await art.boundingBox(),b=await book.boundingBox();assert.ok(Math.abs(a.x+a.width/2-b.x-b.width/2)<2,'sculpture moves to stage center');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no document overflow');
    await grid.evaluate(g=>{g.scrollTo({left:0,behavior:'instant'});g.style.removeProperty('scroll-snap-type');});await position(0);
  }
  await page.setViewportSize({width:1440,height:1000});await position(0);
  const started=await page.evaluate(()=>{document.querySelector('.course-pager [aria-label="下一课"]').click();return performance.now();});
  await page.waitForFunction(()=>{const g=document.querySelector('[data-course-gallery]');return g.dataset.performing==='true'&&+g.dataset.coursePosition>.25&&+g.dataset.coursePosition<.75;});
  await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing);await position(1);
  const elapsed=await page.evaluate(started=>performance.now()-started,started);assert.ok(elapsed>=1300&&elapsed<6000,'button turn has deliberate finite performance timing: '+elapsed);
  await page.evaluate(()=>document.querySelector('.course-pager [aria-label="下一课"]').click());
  await page.waitForFunction(()=>+document.querySelector('[data-course-gallery]').dataset.coursePosition>1.15);
  await grid.dispatchEvent('wheel',{deltaX:-20});assert.equal(await grid.getAttribute('data-performing'),null);assert.equal(await grid.evaluate(g=>g.style.scrollSnapType),'');
  await page.waitForTimeout(300);const interrupted=await grid.getAttribute('data-course-position');await page.waitForTimeout(1500);assert.equal(await grid.getAttribute('data-course-position'),interrupted,'cancelled animation does not resume');
  await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-90,behavior:'instant'}));
  await page.evaluate(()=>document.querySelector('.course-pager [aria-label="下一课"]').click());
  await page.waitForFunction(()=>{const p=+document.querySelector('[data-course-gallery]').dataset.coursePosition;return p%1>.28&&p%1<.65;});
  const box=await grid.boundingBox();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5,{steps:5});
  assert.equal(await grid.getAttribute('data-performing'),null,'grabbing the stage interrupts automatic playback');assert.equal(await grid.getAttribute('data-dragging'),'true','the visible stage accepts mouse dragging');
  await page.mouse.up();await page.waitForFunction(()=>{const p=+document.querySelector('[data-course-gallery]').dataset.coursePosition;return Math.abs(p-Math.round(p))<.002;});
  await page.locator('[data-form-course="old-11"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.performing==='true');await position(6);await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'course-old-11');
  await page.evaluate(()=>document.querySelector('.course-pager [aria-label="下一课"]').click());await page.waitForFunction(()=>+document.querySelector('[data-course-gallery]').dataset.coursePosition>6.15);
  await page.locator('[data-theme-choice="classic"]').click();assert.equal(await grid.getAttribute('data-performing'),null);assert.equal(await book.locator('.course-stage').isVisible(),false);
  await page.locator('[data-theme-choice="space"]').click();assert.equal(await book.locator('.course-stage').isVisible(),false);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-theme-choice="form"]').click();
  await page.locator('.course-pager [aria-label="下一课"]').first().click();assert.equal(await grid.getAttribute('data-performing'),null);assert.equal(await book.locator('.course-stage').isVisible(),false);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),progress,'performance does not change learning data');
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: large centered stage at three widths, title/control choreography, timed button performance, wheel interruption, animated course-index navigation, theme interruption, reduced motion and unchanged learning data.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
