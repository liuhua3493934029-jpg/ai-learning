/* CHROMIUM_PATH=/usr/bin/chromium node tests/form-smoke.cjs */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
(async()=>{
 const files={'/':'index.html','/index.html':'index.html','/space.css':'space.css','/space.js':'space.js', '/space-worlds.js':'space-worlds.js','/terrain.css':'terrain.css','/terrain.js':'terrain.js','/weft.css':'weft.css','/weft.js':'weft.js','/form.css':'form.css','/form.js':'form.js','/form-performance.css':'form-performance.css','/form-performance.js':'form-performance.js','/form-renderer.js':'form-renderer.js','/form-render-worker.js':'form-render-worker.js'};
 const server=http.createServer((req,res)=>{const f=files[new URL(req.url,'http://localhost').pathname];if(!f){res.writeHead(404);return res.end();}res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(__dirname,'..',f)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce',acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.formPaints=0;document.addEventListener('formrender',e=>{window.formPaintAngle=e.detail.angle;window.formLastPaint=Date.now();if(e.detail.renderer==='worker')formPaints++;},true);const clear=CanvasRenderingContext2D.prototype.clearRect;CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='form-canvas')window.formPaints++;return clear.apply(this,args)};});
 const url=`http://127.0.0.1:${server.address().port}`;
 await p.goto(url+'/?theme=form');
 await p.waitForFunction(()=>window.formPaints>0);
 assert.equal(await p.getAttribute('html','data-theme'),'form');
 assert.equal(await p.locator('#pct').textContent(),'30%');
 const paints=await p.evaluate(()=>window.formPaints);
 await p.waitForTimeout(350);
 assert.equal(await p.evaluate(()=>window.formPaints),paints,'no idle painting');
 const before=await p.locator('#form-canvas').evaluate(c=>c.toDataURL());
 await p.locator('#form-angle').focus();await p.keyboard.press('ArrowRight');
 await p.waitForFunction(n=>window.formPaints>n,paints);
 await p.waitForFunction(before=>document.querySelector('#form-canvas').toDataURL()!==before,before);
 assert.notEqual(await p.locator('#form-canvas').evaluate(c=>c.toDataURL()),before,'keyboard rotation changes sculpture');
 for(const [tab,count] of Object.entries({core:10,optional:6,archive:4,skipped:2,all:22})){
  await p.locator(`[data-tab=${tab}]`).click();assert.equal(await p.locator('#courses .card').count(),count);
 }
 assert.equal(await p.locator('#courses a[target="_blank"][rel="noopener noreferrer"]').count(),22);
 await p.locator('[data-tab=core]').click();
 await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
 assert.equal(await p.locator('#pct').textContent(),'40%');
 assert.equal(await p.locator('[data-form-course=old-5]').getAttribute('data-state'),'done');
 assert.equal(await p.locator('[data-form-course=old-6]').getAttribute('data-state'),'next');
 assert.equal(await p.locator('[data-course-id=old-5]').getAttribute('data-form-feedback'),'又一折，已成形。');
 await p.locator('[data-tab=optional]').click();
 await p.locator('[data-form-course=new-review]').click();
 assert.equal(await p.locator('[data-tab=core]').getAttribute('aria-pressed'),'true');
 assert.equal(await p.evaluate(()=>document.activeElement.id),'course-new-review');
 assert.ok((await p.locator('[data-course-id=new-review]').boundingBox()).y>=70,'route target clears sticky navigation');
 await p.locator('#form-find-next').click();
 assert.equal(await p.evaluate(()=>document.activeElement.id),'course-old-6');
 const saved=await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
 for(const theme of ['classic','space','form','classic','form']){
   await p.locator(`[data-theme-choice=${theme}]`).click();
   assert.equal(await p.getAttribute('html','data-theme'),theme);
   assert.equal(await p.locator(`[data-theme-choice=${theme}]`).getAttribute('aria-pressed'),'true');
   assert.equal(await p.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved);
 }
 await p.reload();assert.equal(await p.getAttribute('html','data-theme'),'form');assert.equal(await p.locator('#pct').textContent(),'40%');
 await p.locator('[data-course-id=old-5] [data-action=toggle]').click();assert.equal(await p.locator('#pct').textContent(),'30%');
 const downloadEvent=p.waitForEvent('download');await p.locator('#export').click();const download=await downloadEvent;const backup=fs.readFileSync(await download.path());
 await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
 await p.locator('#file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backup});await p.waitForFunction(()=>document.querySelector('#file').value==='');assert.equal(await p.locator('#pct').textContent(),'30%');
 await p.locator('#file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});await p.waitForFunction(()=>document.querySelector('#file').value==='');assert.equal(await p.locator('#pct').textContent(),'30%');
 await p.locator('.backup-details summary').click();await p.locator('#reset').click();await p.locator('#cancel-reset').click();assert.equal(await p.locator('dialog').evaluate(e=>e.open),false);
 await p.locator('#reset').click();await p.locator('#confirm-reset').click();assert.equal(await p.locator('#pct').textContent(),'30%');
 const course=p.locator('[data-course-id=old-5]');
 await course.evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-130,behavior:'instant'}));
 const y=(await course.boundingBox()).y;
 for(const theme of ['classic','space','form']){await p.locator(`[data-theme-choice=${theme}]`).click();assert.ok(Math.abs((await course.boundingBox()).y-y)<3,'preserve reading position in '+theme);}
 const scroll=await p.evaluate(()=>scrollY);await p.locator('[data-theme-choice=form]').click();assert.equal(await p.evaluate(()=>scrollY),scroll);
 for(const theme of ['form','classic','space']){
  await p.locator(`[data-theme-choice=${theme}]`).click();
  for(const width of [320,390,580,700,768,1024,1440]){await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow '+theme+' '+width);}
 }
 await p.locator('[data-theme-choice=form]').click();await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.setViewportSize({width:1440,height:1000});await p.waitForTimeout(100);
 fs.mkdirSync('/tmp/fieldwork-review',{recursive:true});await p.screenshot({path:'/tmp/fieldwork-review/desktop.png'});
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:'/tmp/fieldwork-review/mobile.png',fullPage:true});
 // Graphics failure and blocked storage must leave learning controls available.
 const fallback=await browser.newPage();await fallback.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});await fallback.goto(url+'/?theme=form');await fallback.waitForSelector('.no-canvas');assert.equal(await fallback.locator('#pct').textContent(),'30%');
 const blocked=await browser.newPage();await blocked.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')};});await blocked.goto(url);await blocked.locator('[data-theme-choice=form]').click();await blocked.locator('[data-course-id=old-5] [data-action=toggle]').click();assert.equal(await blocked.locator('#pct').textContent(),'40%');
 // Imported data drives the route as well as the original dashboard.
 await p.setViewportSize({width:1440,height:1000});
 const complete=await p.evaluate(()=>Object.fromEntries(courses.filter(c=>c.group==='core').map(c=>[c.id,'done'])));
 await p.locator('#file').setInputFiles({name:'complete.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,statuses:complete}))});
 await p.waitForFunction(()=>document.querySelector('#file').value==='');
 assert.equal(await p.locator('#form-route-steps [data-state=done]').count(),10);
 assert.equal(await p.locator('#form-find-next').isDisabled(),true);
 await p.locator('#file').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:backup});
 await p.waitForFunction(()=>document.querySelector('#file').value==='');
 assert.equal(await p.locator('#form-route-steps [data-state=done]').count(),3);
 assert.equal(await p.locator('[data-form-course=old-5]').getAttribute('data-state'),'next');
 // Motion settles; mesh stays inside the canvas through a complete turn.
 await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 await p.emulateMedia({reducedMotion:'no-preference'});
 for(const angle of [-180,-90,0,90,180]) {
   await p.locator('#form-angle').fill(String(angle));
   await p.waitForFunction(angle=>formPaintAngle===angle,angle,{timeout:2500});
   await p.waitForFunction(()=>Date.now()-formLastPaint>=150,{},{timeout:2000});
   const n=await p.evaluate(()=>formPaints);await p.waitForTimeout(120);
   assert.equal(await p.evaluate(()=>formPaints),n,'rotation stops drawing after settling');
   const clipped=await p.locator('#form-canvas').evaluate(c=>{
     const copy=document.createElement('canvas');copy.width=c.width;copy.height=c.height;const ctx=copy.getContext('2d');ctx.drawImage(c,0,0);const {data}=ctx.getImageData(0,0,c.width,c.height);
     for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
       if(x>2&&x<c.width-3&&y>2&&y<c.height-3)continue;
       const i=(y*c.width+x)*4;
       if(data[i+3]>230)return true;
     }return false;
   });
   assert.equal(clipped,false,'sculpture not clipped at '+angle);
 }
 await p.locator('[data-theme-choice=classic]').click();
 const inactivePaints=await p.evaluate(()=>formPaints);await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>formPaints),inactivePaints,'inactive theme does not paint');
 // Touch scrolling over the sculpture remains native; horizontal drag rotates it.
 { const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await mobile.goto(url+'/?theme=form');await mobile.waitForTimeout(200);
 const cdp=await mobile.context().newCDPSession(mobile);
 const box=await mobile.locator('#form-canvas').boundingBox();
 const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height*.25);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*25}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await mobile.waitForTimeout(250);assert.ok(await mobile.evaluate(()=>scrollY>30),'native vertical scroll over sculpture');
 await mobile.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await mobile.waitForTimeout(100);
 const startAngle=await mobile.locator('#form-angle').inputValue();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-60,y}]});
 for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-60+i*20,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.notEqual(await mobile.locator('#form-angle').inputValue(),startAngle,'horizontal touch rotates sculpture');
 await mobile.close(); }
 assert.deepEqual(errors,[]);
 console.log('PASS: folded route navigation/import sync, completion feedback, sculpture bounds/settling, native touch gestures, three themes, persistence, reading anchors, 22 courses, completion/undo, backups, reset/cancel, 21 responsive layouts, keyboard sculpture, idle rendering, reduced motion, graphics/storage failure.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
