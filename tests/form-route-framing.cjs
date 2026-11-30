/* First-view framing must reveal the real next course without taking over browsing. */
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium',out=process.env.FORM_REVIEW_DIR,records=[],errors=[];
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((q,r)=>{const n=new URL(q.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(n)){r.writeHead(404);return r.end();}r.setHeader('Content-Type',n.endsWith('.js')?'application/javascript':n.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(path.join(root,n)));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  const url=`http://127.0.0.1:${server.address().port}/?theme=form`;
  for(const width of [320,390,700,1280]){
   const page=await browser.newPage({viewport:{width,height:900},hasTouch:true,reducedMotion:'reduce'});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));await page.goto(url);
   const strip=page.locator('#form-route-steps'),saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.equal(await page.evaluate(()=>scrollY),0,'initial framing does not move the document');
   const top=await page.locator('.form-route').evaluate(e=>{const y=e.getBoundingClientRect().top+scrollY-90;scrollTo({top:y,behavior:'instant'});return scrollY;});
   await page.waitForFunction(()=>{const s=document.getElementById('form-route-steps'),b=s.querySelector('[data-state=next]'),r=s.getBoundingClientRect(),a=b.getBoundingClientRect();return a.left>=r.left-1&&a.right<=r.right+1;});
   assert.equal(await page.evaluate(()=>scrollY),top,'revealing the next fold only scrolls horizontally');assert.equal(await strip.locator('[data-state=next]').getAttribute('data-form-course'),'old-5');
   const initial=await strip.evaluate(s=>({left:s.scrollLeft,range:s.scrollWidth-s.clientWidth}));if(width<=390)assert.ok(initial.left>0,'next course has entered the narrow mobile view');else if(width>700)assert.equal(initial.left,0);
   if(out){fs.mkdirSync(out,{recursive:true});await page.locator('.form-route').screenshot({path:path.join(out,`${engine}-${width}-route.png`)});}
   if(engine==='chromium'&&width===390){
    const session=await page.context().newCDPSession(page),box=await strip.boundingBox(),x=box.x+box.width*.85,y=box.y+box.height*.5;
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-box.width*.6*i/8,y}]});await page.waitForTimeout(24);}await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(450);
    assert.ok(await strip.evaluate((s,left)=>s.scrollLeft>left+80,initial.left),'native touch pans the strip');assert.ok(Math.abs(await page.evaluate(()=>scrollY)-top)<2);assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'native strip swipe does not open/complete a course');
   }
   if(width<=700){
    await strip.locator('button').first().focus();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const manual=await strip.evaluate(s=>s.scrollLeft);
    await page.locator('[data-course-id="old-5"] [data-action=toggle]').evaluate(b=>b.click());await page.waitForFunction(()=>document.querySelector('#pct').textContent==='40%');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(Math.abs(await strip.evaluate(s=>s.scrollLeft)-manual)<2,'learning updates preserve the user-browsed position');
    await strip.locator('button').last().focus();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const ratio=await strip.evaluate(s=>s.scrollLeft/(s.scrollWidth-s.clientWidth));assert.ok(ratio>.9,'keyboard browsing reaches the final fold');
    await page.setViewportSize({width:width===700?580:width+30,height:900});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(Math.abs(await strip.evaluate(s=>s.scrollLeft/(s.scrollWidth-s.clientWidth))-ratio)<.02,'responsive layout keeps the manual strip position');
    for(const theme of ['classic','space','form'])await page.locator(`[data-theme-choice="${theme}"]`).click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(Math.abs(await strip.evaluate(s=>s.scrollLeft/(s.scrollWidth-s.clientWidth))-ratio)<.02,'theme changes restore the manually browsed strip');
    await page.locator('[data-course-id="old-5"] [data-action=toggle]').evaluate(b=>b.click());assert.equal(await page.locator('#pct').textContent(),'30%');
   }
   records.push({width,initial,progress:await page.locator('#pct').textContent()});await page.close();
  }
  for(const completed of [9,10]){
   const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(completed=>{localStorage.setItem('ai_learning_form_cover','compact');const ids=['old-1','old-2','old-3','old-5','old-6','new-spec','old-11','new-review','new-mcp','new-eval'];localStorage.setItem('ai_learning_tracker_v2',JSON.stringify({version:2,statuses:Object.fromEntries(ids.map((id,i)=>[id,i<completed?'done':'todo']))}));},completed);await page.goto(url);const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));await page.locator('.form-route').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   if(completed===9)await page.waitForFunction(()=>{const s=document.getElementById('form-route-steps'),r=s.getBoundingClientRect(),b=s.querySelector('[data-state=next]').getBoundingClientRect();return b.left>=r.left&&b.right<=r.right+1;});else{assert.equal(await page.locator('#form-route-steps [data-state=next]').count(),0);assert.ok(await page.locator('#form-find-next').isDisabled());}
   assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved);await page.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: visible next fold, unchanged document/progress, native touch where supported, manual/keyboard ownership across learning/theme/resize, last-next and complete states.`);
 }finally{if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,`${engine}-route-framing.json`),JSON.stringify({records,errors},null,2)+'\n');}await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
