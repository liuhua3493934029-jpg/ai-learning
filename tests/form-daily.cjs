/* BROWSER=webkit PLAYWRIGHT_BROWSERS_PATH=/tmp/fieldwork-browsers node tests/form-daily.cjs */
const playwright=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
(async()=>{
 const files={'/':'index.html','/index.html':'index.html','/space.css':'space.css','/space.js':'space.js', '/space-worlds.js':'space-worlds.js','/terrain.css':'terrain.css','/terrain.js':'terrain.js','/weft.css':'weft.css','/weft.js':'weft.js','/form.css':'form.css','/form.js':'form.js','/form-performance.css':'form-performance.css','/form-performance.js':'form-performance.js','/form-renderer.js':'form-renderer.js','/form-render-worker.js':'form-render-worker.js'};
 const server=http.createServer((req,res)=>{
  const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(__dirname,'..',file)));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 const engine=process.env.BROWSER||'chromium';
 try{
  browser=await playwright[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.paintCount=0;document.addEventListener('formrender',e=>{if(e.detail.renderer==='worker')paintCount++;},true);const original=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='form-canvas')paintCount++;return original.apply(this,args);};});
  const url=`http://127.0.0.1:${server.address().port}`;
  await p.goto(url+'/?theme=form');await p.waitForFunction(()=>paintCount>0);
  assert.equal(await p.locator('#form-cover-toggle').getAttribute('aria-expanded'),'true');
  const quick=p.locator('#form-quick');
  assert.equal(await quick.getAttribute('href'),await p.locator('#continue-link').getAttribute('href'));
  assert.equal(await quick.getAttribute('rel'),'noopener noreferrer');
  assert.ok((await quick.boundingBox()).y<100,'direct course entry visible without scrolling');
  for(const width of [320,390,580,700,768,1024,1440]){
   await p.setViewportSize({width,height:844});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'viewport '+width);
   await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   const entry=await p.locator('.form-enter').boundingBox(),dock=await p.locator('.theme-switch').boundingBox();
   assert.ok(entry.y>=0&&entry.y+entry.height<dock.y,'cover study entry fits the first screen '+width);
   for(const name of await p.locator('.form-fold-name').all()){
    assert.equal(await name.isVisible(),true);
    assert.ok(await name.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'fold name fits '+width);
   }
  }
  await p.setViewportSize({width:390,height:844});
  await p.locator('#form-route-steps button').last().focus();
  assert.ok(await p.locator('#form-route-steps').evaluate(e=>e.scrollLeft>0),'mobile course index scrolls to keyboard focus');
  const progress=await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
  await p.locator('#form-cover-toggle').focus();await p.keyboard.press('Enter');
  assert.equal(await p.locator('#form-cover-toggle').getAttribute('aria-expanded'),'false');
  assert.equal(await p.locator('#form-angle').isVisible(),false);
  await p.waitForTimeout(100);const paints=await p.evaluate(()=>paintCount);await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>paintCount),paints);
  await p.reload();
  assert.equal(await p.locator('#form-cover-toggle').getAttribute('aria-expanded'),'false');
  assert.equal(await p.evaluate(()=>paintCount),0,'compact start does not paint sculpture');
  const next=await p.locator('#continue-link').boundingBox();assert.ok(next.y+next.height<770,'next lesson appears in compact first screen');
  assert.equal(await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),progress,'cover preference does not write learning data');
  await p.locator('[data-theme-choice=classic]').click();assert.equal(await p.locator('.form-quick').isVisible(),false);assert.equal(await p.locator('.form-cover-note').isVisible(),false);
  await p.locator('[data-theme-choice=space]').click();assert.equal(await p.locator('.form-quick').isVisible(),false);
  await p.locator('[data-theme-choice=form]').click();assert.equal(await p.locator('#form-cover-toggle').getAttribute('aria-expanded'),'false');
  await p.locator('#form-find-next').focus();await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'course-old-5');
  await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
  await p.waitForFunction(()=>document.querySelector('[data-form-course=old-6]').dataset.state==='next');
  assert.equal(await quick.getAttribute('href'),await p.locator('#continue-link').getAttribute('href'));
  const allDone=await p.evaluate(()=>Object.fromEntries(courses.filter(c=>c.group==='core').map(c=>[c.id,'done'])));
  await p.locator('#file').setInputFiles({name:'done.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,statuses:allDone}))});
  await p.waitForFunction(()=>document.querySelector('#file').value==='');
  assert.equal(await quick.getAttribute('href'),'#learning-library');assert.equal(await quick.getAttribute('target'),null);
  await p.locator('#form-cover-toggle').click();await p.waitForFunction(()=>paintCount>0);
  await p.reload();assert.equal(await p.locator('#form-cover-toggle').getAttribute('aria-expanded'),'true');
  // Expanded and compact screenshots use fresh data, independent of functional fixtures.
  const preview=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});await preview.goto(url+'/?theme=form');await preview.waitForTimeout(200);
  fs.mkdirSync('/tmp/fieldwork-review',{recursive:true});
  await preview.screenshot({path:`/tmp/fieldwork-review/${engine}-daily-desktop.png`});
  await preview.setViewportSize({width:390,height:844});await preview.screenshot({path:`/tmp/fieldwork-review/${engine}-daily-mobile.png`});
  await preview.locator('#form-cover-toggle').click();await preview.screenshot({path:`/tmp/fieldwork-review/${engine}-daily-compact.png`});
  await preview.locator('.form-route').scrollIntoViewIfNeeded();await preview.screenshot({path:`/tmp/fieldwork-review/${engine}-daily-folds.png`});
  const blocked=await browser.newPage();await blocked.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')};});await blocked.goto(url+'/?theme=form');await blocked.locator('#form-cover-toggle').click();assert.match(await blocked.locator('.form-cover-note').textContent(),/未能保存/);
  assert.deepEqual(errors,[]);
  console.log(`PASS ${engine}: direct next-course entry, explicit remembered cover, no compact rendering, keyboard navigation, named folds at seven widths, theme isolation, completion/import synchronization, blocked storage.`);
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
