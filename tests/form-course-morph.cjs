const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});

  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));
  await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
  const grid=page.locator('[data-course-gallery]').first(),art=page.locator('.course-art').first();
  const position=async n=>{try{await page.waitForFunction(n=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-n)<.002,n);}catch(error){await page.screenshot({path:'/tmp/form-course-morph-failure.png'});throw new Error(`Expected page ${n}; current ${await grid.getAttribute('data-course-position')}: ${error.message}`);}};
  await position(0);
  assert.equal(await art.locator('.course-art-canvas').count(),1);assert.ok(['ribbon-webgl','ribbon-svg'].includes(await art.getAttribute('data-course-surface')));assert.equal(await grid.locator('.course-art').count(),0);
  const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  const scrub=async n=>{await grid.evaluate((g,n)=>{g.style.scrollSnapType='none';g.scrollTo({left:n*g.clientWidth,behavior:'instant'});},n);await position(n);return art.evaluate(a=>a.dataset.courseSurface==='ribbon-webgl'?a.querySelector('canvas').toDataURL():a.querySelector('.course-art-surface').innerHTML);};
  const start=await scrub(0),middle=await scrub(.5);
  assert.equal(await grid.locator('.card').nth(1).evaluate(c=>getComputedStyle(c,'::before').opacity),'0','incoming ordinal clears the sculpture during the turn');
  const end=await scrub(1);
  assert.notEqual(start,middle);assert.notEqual(middle,end);await scrub(.8);assert.equal(await scrub(.5),middle,'reversal retraces identical rendered ribbon');
  await scrub(0);await grid.evaluate(g=>g.style.removeProperty('scroll-snap-type'));
  await page.evaluate(()=>{const n=document.querySelector('.course-pager button[aria-label="下一课"]');n.click();n.click();n.click();});await position(3);
  await page.evaluate(()=>{const p=document.querySelector('.course-pager button[aria-label="上一课"]');p.click();p.click();});await position(1);
  // Opposite commands in the same frame must cancel the scheduled destination.
  await page.evaluate(()=>{const nav=document.querySelector('.course-pager');nav.querySelector('[aria-label="下一课"]').click();nav.querySelector('[aria-label="上一课"]').click();});await position(1);await page.waitForTimeout(600);await position(1);
  await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-100,behavior:'instant'}));
  const drag=async fraction=>{const box=await grid.boundingBox(),x=box.x+box.width*.9,y=box.y+90;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-box.width*fraction,y,{steps:12});};
  await drag(.65);await position(1.65);assert.equal(await grid.getAttribute('data-dragging'),'true');
  assert.ok(+await art.getAttribute('data-morph-position')>1.5,'mouse drag drives the actual illustration');
  await page.mouse.up();await position(2);assert.equal(await grid.getAttribute('data-dragging'),null);
  // Text/control interaction must not be intercepted by the drag recognizer.
  const title=grid.locator('.card').nth(2).locator('h3');const tb=await title.boundingBox();await page.mouse.move(tb.x+10,tb.y+10);await page.mouse.down();await page.mouse.move(tb.x+80,tb.y+10,{steps:5});assert.equal(await grid.getAttribute('data-dragging'),null);await page.mouse.up();
  await page.evaluate(()=>getSelection().removeAllRanges());
  await drag(.25);await page.locator('[data-theme-choice="classic"]').evaluate(b=>b.click());await page.mouse.up();
  assert.equal(await grid.getAttribute('data-dragging'),null);assert.equal(await grid.evaluate(g=>g.style.scrollSnapType),'');
  assert.equal(await art.isVisible(),false);await page.locator('[data-theme-choice="form"]').click();await position(2);
  await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-100,behavior:'instant'}));
  await drag(.2);await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').hasAttribute('data-dragging'));await page.mouse.up();await position(2);
  assert.equal(await art.evaluate(a=>getComputedStyle(a).transform),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await drag(.2);await page.setViewportSize({width:1280,height:900});await page.mouse.up();await position(2);assert.equal(await grid.getAttribute('data-dragging'),null);
  // Explicit course selection overrides an in-flight sequence of next commands.
  await page.evaluate(()=>{const n=document.querySelector('.course-pager button[aria-label="下一课"]');n.click();n.click();document.querySelector('[data-form-course="old-11"]').click();});await position(6);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'course browsing leaves learning data unchanged');
  await grid.locator('[data-course-id="old-11"] [data-action="toggle"]').click();await position(6);assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-course-id]')?.dataset.courseId),'old-11','rerender retains original completion-button focus');assert.equal(await page.locator('.course-art').count(),1);assert.equal(await page.locator('#pct').textContent(),'40%');
  await grid.locator('[data-course-id="old-11"] [data-action="toggle"]').click();await position(6);assert.equal(await page.locator('#pct').textContent(),'30%');
  await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming);
  await page.waitForTimeout(150);
  const mutations=await art.evaluate(a=>new Promise(resolve=>{let count=0;const observer=new MutationObserver(records=>count+=records.length);observer.observe(a,{attributes:true,subtree:true});setTimeout(()=>{observer.disconnect();resolve(count);},300);}));assert.equal(mutations,0,'idle gallery does not redraw the sculpture');
  await page.locator('[data-tab="all"]').click();assert.equal(await page.locator('.course-art').count(),4);assert.equal(await page.locator('.course-art-canvas').count(),4);assert.equal(await page.locator('#courses .card').count(),22);
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: shared reversible morph, rapid and opposing navigation, actual mouse drag, text selection, theme/motion/resize interruption, route override, progress preservation, idle redraw and 22 courses.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
