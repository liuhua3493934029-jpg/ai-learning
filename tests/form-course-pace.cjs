/* Actual native-button timing: a long title needs a readable, moving passage. */
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium',out=process.env.FORM_REVIEW_DIR,records=[],errors=[];
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((q,r)=>{const n=new URL(q.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(n)){r.writeHead(404);return r.end();}r.setHeader('Content-Type',n.endsWith('.js')?'application/javascript':n.endsWith('.css')?'text/css':'text/html;charset=utf-8');r.end(fs.readFileSync(path.join(root,n)));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  for(const [width,from,turns] of [[390,4,1],[1280,4,1],[1280,9,-1],[390,3,2]]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
   const grid=page.locator('[data-course-gallery]').first();await grid.evaluate((g,n)=>{g.scrollTo({left:n*g.clientWidth,behavior:'instant'});scrollTo({top:g.getBoundingClientRect().top+scrollY-90,behavior:'instant'});},from);await page.waitForFunction(n=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-n)<.002,from);await page.emulateMedia({reducedMotion:'no-preference'});
   const saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),expected=await grid.locator('.card').nth(from+turns).getAttribute('data-course-id'),title=await grid.locator('.card').nth(from+turns).locator('h3').textContent(),direction=turns>0?'下一课':'上一课';
   await page.evaluate(direction=>{
    const grid=document.querySelector('[data-course-gallery]'),book=grid.parentElement,caption=book.querySelector('.course-stage-caption'),stage=book.querySelector('.course-stage');window.coursePace={samples:[],done:false};
    book.nextElementSibling.querySelector(`[aria-label="${direction}"]`).addEventListener('click',()=>{const start=performance.now();const tick=now=>{coursePace.samples.push({time:now-start,position:+grid.dataset.coursePosition,phase:+book.dataset.performancePhase,label:+getComputedStyle(caption).opacity,stage:+getComputedStyle(stage).opacity,title:book.querySelector('.course-stage-title').textContent});if(grid.dataset.performing)requestAnimationFrame(tick);else{coursePace.done=true;coursePace.duration=now-start;}};requestAnimationFrame(tick);},{once:true});
   },direction);
   for(let i=0;i<Math.abs(turns);i++)await page.locator(`.course-pager [aria-label="${direction}"]`).first().click();
   await page.waitForFunction(()=>coursePace.done);const result=await page.evaluate(()=>coursePace),readable=result.samples.filter(s=>s.label>=.98&&s.stage>=.98);
   const duration=readable.length?readable.at(-1).time-readable[0].time:0;
   assert.ok(readable.length>=4&&duration>=650,`${width} ${title}: actual readable passage ${duration.toFixed(1)}ms`);assert.ok(readable.every(s=>s.title===title),'the readable title is the actual requested course');
   assert.ok(Math.max(...readable.map(s=>s.phase))-Math.min(...readable.map(s=>s.phase))>.2,'sculpture keeps moving through the readable passage');
   assert.ok(result.duration>=1600&&result.duration<5000,'deliberate finite turn timing');
   assert.ok(result.samples.every((s,i,a)=>!i||(s.position-a[i-1].position)*Math.sign(turns)>=-.002),'position advances continuously in the requested direction');
   const record={width,from,turns,expected,title,readableMs:duration,...result};records.push(record);
   record.beforeFinalFrame=await grid.evaluate(g=>({position:+g.dataset.coursePosition,nativePosition:g.scrollLeft/g.clientWidth,phase:+g.parentElement.dataset.performancePhase}));
   // The timer removes "performing" before the queued final paint. Wait for
   // that paint's real position, then keep the exact resting-opacity check.
   await page.waitForFunction(({id,index})=>{const g=document.querySelector('[data-course-gallery]');return g.dataset.currentCourse===id&&!g.dataset.performing&&Math.abs(+g.dataset.coursePosition-index)<.0005;},{id:expected,index:from+turns});
   record.restingOpacity=await page.locator(`[data-course-id="${expected}"] h3`).evaluate(h=>getComputedStyle(h).opacity);assert.equal(record.restingOpacity,'1');assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved);await page.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: four native forward/reverse/multi-page long-title passages >=650ms, moving sculpture, continuous selection, readable landing and unchanged progress.`);
 }finally{if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,`${engine}-course-pace.json`),JSON.stringify({records,errors},null,2)+'\n');}await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
