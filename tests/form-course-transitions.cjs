const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));
  await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
  const grid=page.locator('[data-course-gallery]').first(),next=page.locator('.course-pager button[aria-label="下一课"]').first();
  await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-1');
  const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  await next.click();
  await page.waitForFunction(()=>{const p=+document.querySelector('[data-course-gallery]').dataset.coursePosition;return p>0&&p<1;});
  assert.ok(await grid.locator('.card').first().evaluate(c=>parseFloat(c.style.getPropertyValue('--course-fold'))>0),'scroll has an actual intermediate fold');
  await page.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-1)<.002);
  assert.equal(await grid.getAttribute('data-current-course'),'old-2');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'browsing does not mark completion');
  await grid.focus();await page.keyboard.press('ArrowLeft');await page.waitForFunction(()=>+document.querySelector('[data-course-gallery]').dataset.coursePosition===0);
  if(engine==='chromium'){
   await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-100,behavior:'instant'}));const box=await grid.boundingBox(),cdp=await page.context().newCDPSession(page),y=box.y+140;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width-24,y}]});
   for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width-24-i*25,y}]});await page.waitForTimeout(20);}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-1)<.002);await cdp.detach();
  }else{await next.click();await page.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-1)<.002);}
  await grid.locator('[data-course-id="old-2"] [data-action="toggle"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-2');
  assert.equal(await page.locator('#pct').textContent(),'20%');
  await grid.locator('[data-course-id="old-2"] [data-action="toggle"]').click();await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-2');
  assert.equal(await page.locator('#pct').textContent(),'30%');
  assert.equal(await page.locator('.course-pager').count(),1,'no duplicate enhancements on render');
  await page.locator('[data-form-course="old-11"]').click();
  await page.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-6)<.002);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'course-old-11');
  await page.waitForFunction(()=>Math.abs(document.querySelector('[data-course-id="old-11"]').getBoundingClientRect().top-90)<2);
  const readingY=(await grid.locator('[data-course-id="old-11"]').boundingBox()).y;
  await page.locator('[data-theme-choice="classic"]').click();assert.ok(Math.abs((await grid.locator('[data-course-id="old-11"]').boundingBox()).y-readingY)<3,'current course reading anchor survives classic: '+JSON.stringify({before:readingY,after:(await grid.locator('[data-course-id="old-11"]').boundingBox()).y,scroll:await page.evaluate(()=>scrollY)}));assert.equal(await grid.evaluate(g=>getComputedStyle(g).display),'grid');assert.equal(await page.locator('.course-pager').isVisible(),false);
  await page.locator('[data-theme-choice="space"]').click();assert.equal(await page.locator('.course-pager').isVisible(),false);
  await page.locator('[data-theme-choice="form"]').click();await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-11');
  await page.locator('[data-tab="all"]').click();assert.equal(await page.locator('#courses .card').count(),22);assert.equal(await page.locator('.course-pager').count(),4);
  for(const width of [320,568,1024,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no page overflow at '+width);}
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-tab="core"]').click();await next.click();
  await page.waitForFunction(()=>document.querySelector('[data-course-gallery] .card').style.getPropertyValue('--course-fold')==='0');
  assert.equal(await grid.locator('.course-page-fold').first().isVisible(),false);
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: intermediate course fold, next/previous/keyboard${engine==='chromium'?'/native swipe':''}, progress-preserving rerender, route focus, theme isolation, 22 courses, responsive/reduced-motion behavior.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
