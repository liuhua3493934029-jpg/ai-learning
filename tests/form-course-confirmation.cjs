const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),crypto=require('node:crypto');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});




  const url=`http://127.0.0.1:${server.address().port}/`,errors=[];
  const page=await browser.newPage({viewport:{width:390,height:844}});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));
  await page.goto(url+'?theme=form');await page.emulateMedia({reducedMotion:'reduce'});
  const grid=page.locator('[data-course-gallery]').first(),art=page.locator('.course-art').first(),card=page.locator('[data-course-id="old-5"]');
  const position=n=>page.waitForFunction(n=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-n)<.002,n);
  await page.locator('[data-form-course="old-5"]').click();await position(3);await page.emulateMedia({reducedMotion:'no-preference'});
  const picture=()=>art.evaluate(a=>a.dataset.courseSurface==='ribbon-webgl'?a.querySelector('canvas').toDataURL():a.querySelector('.course-art-surface').innerHTML);
  // Capture the pixels in the same browser task that observes the finite cue.
  // A second remote round trip can arrive after the 1.1s feedback has ended.
  const during=async(p,threshold)=>{
    const handle=await p.waitForFunction(threshold=>{const a=document.querySelector('.course-art'),phase=+a.dataset.confirmation;if(phase<=threshold)return false;return {phase,pixels:a.dataset.courseSurface==='ribbon-webgl'?a.querySelector('canvas').toDataURL():a.querySelector('.course-art-surface').innerHTML};},threshold);
    const result=await handle.jsonValue();await handle.dispose();return result;
  };
  const signature=pixels=>crypto.createHash('sha256').update(pixels).digest('hex');
  await page.waitForFunction(()=>document.querySelector('.course-art').dataset.confirmation==='0.0000');const baseline=await picture();
  const immediate=await card.locator('[data-action="toggle"]').evaluate(b=>{b.click();return {pct:document.querySelector('#pct').textContent,saved:JSON.parse(localStorage.getItem('ai_learning_tracker_v2'))};});
  assert.equal(immediate.pct,'40%','business state updates in the click handler');assert.ok(JSON.stringify(immediate.saved).includes('old-5'));
  assert.equal(await card.getAttribute('data-form-feedback-count'),'04 / 10');assert.equal(await card.getAttribute('data-form-feedback-kind'),'done');
  assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-course-id]')?.dataset.courseId),'old-5','original button focus survives rebuilding');
  const seal=await during(page,.85);assert.ok(seal.phase>.85);assert.notEqual(signature(seal.pixels),signature(baseline),'actual sculpture folds into a confirmation seal');
  assert.equal(await card.locator('h3').evaluate(h=>getComputedStyle(h).opacity),'1');assert.equal(await page.locator('.course-book').getAttribute('data-stage-active'),'false','confirmation keeps course controls visible');
  await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming&&document.querySelector('.course-art').dataset.confirmation==='0.0000');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.ok(await picture()===baseline,'finite feedback returns to the exact resting sculpture');
  // Undo can be reversed again while still animating without resetting the image.
  await card.locator('[data-action="toggle"]').click();assert.equal(await page.locator('#pct').textContent(),'30%');await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.confirmation<-.65);
  const continuation=await page.evaluate(async()=>{const before=+document.querySelector('.course-art').dataset.confirmation;document.querySelector('[data-course-id="old-5"] [data-action="toggle"]').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {before,after:+document.querySelector('.course-art').dataset.confirmation,pct:document.querySelector('#pct').textContent};});
  assert.equal(continuation.pct,'40%');assert.ok(Math.abs(continuation.before-continuation.after)<.04,'rapid reversal preserves the painted fold: '+JSON.stringify(continuation));
  await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.confirmation>.5);
  await grid.evaluate(g=>g.scrollTo({left:4*g.clientWidth,behavior:'instant'}));await position(4);
  assert.equal(await art.getAttribute('data-confirmation'),'0.0000','a different course does not inherit the previous confirmation');
  await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming);
  // Receipt anchors to the action row at every width and leaves the note clear.
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-form-course="old-5"]').click();await position(3);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});await position(3);await card.locator('[data-action="toggle"]').click();
    assert.ok(await card.evaluate(c=>{const a=c.querySelector('.card-actions'),s=getComputedStyle(a,'::after'),r=a.getBoundingClientRect(),note=c.querySelector('.note').getBoundingClientRect();const height=parseFloat(s.lineHeight)+parseFloat(s.paddingTop)+parseFloat(s.paddingBottom)+2;return s.content.includes(' / ')&&r.top-6-height>=note.bottom-1;}),'receipt clears the note at '+width);
    assert.equal(await grid.getAttribute('data-confirming'),null,'reduced motion uses static feedback');
    assert.equal(await card.locator('.toggle svg').evaluate(e=>getComputedStyle(e).animationName),'none');
  }
  // Optional progress remains separate; imported state never celebrates itself.
  const corePct=await page.locator('#pct').textContent();await page.locator('[data-tab="optional"]').click();await page.locator('.card [data-action="toggle"]').first().click();
  assert.equal(await page.locator('#pct').textContent(),corePct);assert.equal(await page.locator('.card').first().getAttribute('data-form-feedback-count'),'01 / 06');
  const almost=await page.evaluate(()=>Object.fromEntries(courses.filter(c=>c.group==='core').map((c,i,a)=>[c.id,i===a.length-1?'todo':'done'])));
  await page.locator('#file').setInputFiles({name:'almost.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,statuses:almost}))});await page.waitForFunction(()=>document.querySelector('#file').value==='');assert.equal(await page.locator('#pct').textContent(),'90%');assert.equal(await page.locator('.form-changed').count(),0,'import is not a completion gesture');
  await page.locator('[data-form-course="new-eval"]').click();await position(9);await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-course-id="new-eval"] [data-action="toggle"]').click();
  assert.equal(await page.locator('#pct').textContent(),'100%');assert.equal(await page.locator('[data-course-id="new-eval"]').getAttribute('data-form-feedback'),'这一程，已成形。');assert.equal(await page.locator('#form-find-next').isDisabled(),true);
  await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.confirmation>.3);await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming);assert.equal(await art.getAttribute('data-confirmation'),'0.0000');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('[data-course-id="new-eval"] [data-action="toggle"]').click();await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.confirmation<-.3);
  for(const theme of ['classic','space','form']){await page.locator(`[data-theme-choice="${theme}"]`).click();assert.equal(await grid.getAttribute('data-confirming'),null);assert.equal(await page.locator('#pct').textContent(),'90%');}
  await page.reload();await page.waitForFunction(()=>document.querySelector('.course-art').dataset.confirmation==='0.0000');assert.equal(await page.locator('#pct').textContent(),'90%');assert.equal(await grid.getAttribute('data-confirming'),null,'reload does not replay old feedback');
  // No-WebGL still deforms, acknowledges completion, and returns to idle.
  const fallback=await browser.newPage({viewport:{width:390,height:844}});fallback.setDefaultTimeout(15000);fallback.on('pageerror',e=>errors.push(e.message));
  await fallback.addInitScript(()=>{localStorage.setItem('ai_learning_form_cover','compact');const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return this.className==='course-ribbon-buffer'?null:get.call(this,type,...args);};});
  await fallback.goto(url+'?theme=form');await fallback.emulateMedia({reducedMotion:'reduce'});await fallback.locator('[data-form-course="old-5"]').click();await fallback.emulateMedia({reducedMotion:'no-preference'});
  await fallback.waitForFunction(()=>document.querySelector('.course-art').dataset.courseSurface==='ribbon-svg');const before=await fallback.locator('.course-art-surface').evaluate(s=>s.innerHTML);await fallback.locator('[data-course-id="old-5"] [data-action="toggle"]').click();assert.equal(await fallback.locator('#pct').textContent(),'40%');const svgSeal=await during(fallback,.8);assert.ok(svgSeal.phase>.8);assert.notEqual(signature(svgSeal.pixels),signature(before));await fallback.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming&&document.querySelector('.course-art').dataset.confirmation==='0.0000');await fallback.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.ok(await fallback.locator('.course-art-surface').evaluate(s=>s.innerHTML)===before,'SVG feedback returns to its resting geometry');
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: synchronous learning state, real done/undo sculpture, stable focus, continuous rapid reversal, no cross-course cue, responsive receipt, optional counts, import/milestone behavior, reduced motion, themes/reload and SVG fallback.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
