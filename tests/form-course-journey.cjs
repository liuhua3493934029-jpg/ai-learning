const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});



  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));
  await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
  const grid=page.locator('[data-course-gallery]').first(),book=page.locator('.course-book').first(),art=page.locator('.course-art').first();
  const position=n=>page.waitForFunction(n=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-n)<.002,n);
  await position(0);const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  await page.evaluate(()=>{
    window.scoreTrace=[];window.courseAnnouncements=[];const b=document.querySelector('.course-book'),g=document.querySelector('[data-course-gallery]');
    new MutationObserver(()=>scoreTrace.push({position:+g.dataset.coursePosition,phase:+b.dataset.performancePhase,show:+b.style.getPropertyValue('--course-show'),performing:!!g.dataset.performing})).observe(b,{attributes:true});
    const status=document.querySelector('.course-page-announcement');new MutationObserver(()=>courseAnnouncements.push(status.textContent)).observe(status,{childList:true});
    const n=document.querySelector('.course-pager [aria-label="下一课"]');n.click();n.click();n.click();
  });
  await page.waitForFunction(()=>{const q=+document.querySelector('.course-book').dataset.performancePhase;return q>.3&&q<.5;});
  const extension=await page.evaluate(async()=>{const b=document.querySelector('.course-book'),before=+b.dataset.performancePhase,n=document.querySelector('.course-pager [aria-label="下一课"]');n.click();n.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {before,after:+b.dataset.performancePhase};});
  assert.ok(Math.abs(extension.after-extension.before)<.035,'extending a trip preserves the displayed pose: '+JSON.stringify(extension));
  assert.equal(await book.locator('.course-stage-title').textContent(),await grid.locator('.card').nth(5).locator('h3').textContent(),'stage names the actual final destination');
  await position(5);await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing);
  await page.waitForFunction(()=>document.querySelector('.course-page-announcement').textContent.startsWith('第 6 课'));
  assert.equal(await page.evaluate(()=>courseAnnouncements.length),1,'one trip announces only its final visible course');
  const trace=await page.evaluate(()=>scoreTrace.filter(s=>s.performing));
  const boundaries=new Set();let lastFloor=0;
  for(const sample of trace){if(sample.phase>=.28&&sample.phase<=.72)assert.ok(sample.show>.995,'stage stays open through the middle of the trip');const floor=Math.floor(sample.position);if(floor!==lastFloor&&sample.phase>.28&&sample.phase<.72)boundaries.add(floor);lastFloor=floor;}
  assert.ok(boundaries.size>=2,'multiple real course boundaries crossed within one continuous stage');
  let openings=0,open=false;for(const sample of trace){const next=sample.show>.45;if(next&&!open)openings++;open=next;}assert.equal(openings,1,'rapid navigation has one opening, not one per course');
  // A reversed destination rewinds from the current pose, rather than restarting.
  await page.evaluate(()=>{const n=document.querySelector('.course-pager [aria-label="下一课"]');n.click();n.click();});
  await page.waitForFunction(()=>{const q=+document.querySelector('.course-book').dataset.performancePhase;return q>.35&&q<.55;});
  const reversal=await page.evaluate(async()=>{const b=document.querySelector('.course-book'),before=+b.dataset.performancePhase,p=document.querySelector('.course-pager [aria-label="上一课"]');p.click();p.click();p.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {before,after:+b.dataset.performancePhase};});
  assert.ok(Math.abs(reversal.after-reversal.before)<.035,'reverse command preserves the displayed pose: '+JSON.stringify(reversal));await position(4);await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing);
  // Grab a multi-page performance in its middle, then stop on an intermediate course.
  await grid.evaluate(g=>scrollTo({top:g.getBoundingClientRect().top+scrollY-90,behavior:'instant'}));
  const box=await grid.boundingBox(),x=box.x+box.width*.65,y=box.y+box.height*.48;await page.mouse.move(x,y);
  await grid.evaluate(g=>g.addEventListener('pointerdown',()=>{window.grabProbe={phase:+document.querySelector('.course-art').dataset.stagePhase,performing:!!g.dataset.performing,position:+g.dataset.coursePosition};},{capture:true,once:true}));
  await page.evaluate(()=>{const p=document.querySelector('.course-pager [aria-label="上一课"]');p.click();p.click();});
  await page.waitForFunction(()=>{const q=+document.querySelector('.course-book').dataset.performancePhase;return q>.43&&q<.58;});
  await page.mouse.down();await page.waitForTimeout(30);
  const probe=await page.evaluate(()=>grabProbe),grabAfter=+await art.getAttribute('data-stage-phase');
  assert.equal(probe.performing,true,'the pointer actually captures a running performance');assert.ok(Math.abs(grabAfter-probe.phase)<.1,'mouse capture keeps the existing multi-course phase: '+JSON.stringify({probe,grabAfter}));
  await page.mouse.move(x-box.width*.12,y,{steps:6});assert.equal(await grid.getAttribute('data-performing'),null);assert.equal(await grid.getAttribute('data-dragging'),'true');
  await page.mouse.up();await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.settling==='true');
  await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.settling&&document.querySelector('.course-book').dataset.journey==='false');
  assert.equal(await book.locator('.course-stage').evaluate(s=>getComputedStyle(s).opacity),'0','interrupted trip gracefully closes at the chosen intermediate course');
  const resting=+await grid.getAttribute('data-course-position');assert.ok(Math.abs(resting-Math.round(resting))<.002);await page.waitForTimeout(700);assert.equal(+await grid.getAttribute('data-course-position'),resting,'old trip never resumes');

  // A destination added during the exit gets a full continuation, not a nearly
  // invisible scroll through the last few percent of a finished performance.
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-form-course="old-1"]').click();await position(0);await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>document.querySelector('.course-pager [aria-label="下一课"]').click());
  await page.waitForFunction(()=>{const b=document.querySelector('.course-book'),g=document.querySelector('[data-course-gallery]');return g.dataset.performing&&+b.dataset.performancePhase>.84&&+b.dataset.performancePhase<.98;});
  const late=await page.evaluate(async()=>{const b=document.querySelector('.course-book'),before=+b.dataset.performancePhase,performing=!!document.querySelector('[data-course-gallery]').dataset.performing,n=document.querySelector('.course-pager [aria-label="下一课"]');n.click();n.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {before,after:+b.dataset.performancePhase,performing};});
  assert.ok(late.performing&&late.before>.8,'the additional goal arrives during the actual exit');
  assert.ok(Math.abs(late.before-late.after)<.035,'late retarget also preserves the displayed pose');
  await page.waitForFunction(()=>{const b=document.querySelector('.course-book');return +b.dataset.performancePhase>.28&&+b.dataset.performancePhase<.72&&+b.style.getPropertyValue('--course-show')>.995;});
  await position(3);await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.performing);

  assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'choreography leaves learning state untouched');
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: one stage across real page boundaries, continuous retarget and reversal, destination title, actual mouse handoff, intermediate-page closure, no resumed motion and unchanged learning data.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
