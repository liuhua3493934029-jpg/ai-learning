/* The real visible course, its original controls and keyboard order must agree. */
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium',out=process.env.FORM_REVIEW_DIR,records=[],errors=[];
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(n)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',n.endsWith('.js')?'application/javascript':n.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,n)));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});
  for(const [width,height] of [[1280,900],[390,844],[480,320]]){
   const page=await browser.newPage({viewport:{width,height}});page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));await page.addInitScript(()=>localStorage.setItem('ai_learning_form_cover','compact'));await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
   const grid=page.locator('[data-course-gallery]').first(),saved=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
   const settled=async id=>{await page.waitForFunction(id=>{const g=document.querySelector('[data-course-gallery]');return g.dataset.currentCourse===id&&!g.dataset.performing&&!g.parentElement.dataset.courseCamera;},id);};
   const focusedCourse=()=>page.evaluate(()=>document.activeElement.closest('[data-course-id]')?.dataset.courseId);
   await grid.focus();for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');await settled('old-6');
   await page.keyboard.press('Tab');assert.equal(await focusedCourse(),'old-6','Tab follows the selected page');assert.ok(await page.evaluate(()=>document.activeElement.matches('a.link')));
   await page.keyboard.press('Tab');assert.equal(await focusedCourse(),'old-6');assert.ok(await page.evaluate(()=>document.activeElement.matches('[data-action=toggle]')));assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),saved,'keyboard browsing alone does not change progress');
   await page.keyboard.press('Enter');assert.equal(await page.locator('#pct').textContent(),'40%');assert.equal(await focusedCourse(),'old-6','original rerender retains focused completion control');await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming);
   await page.keyboard.press('Space');assert.equal(await page.locator('#pct').textContent(),'30%');assert.equal(await focusedCourse(),'old-6');await page.waitForFunction(()=>!document.querySelector('[data-course-gallery]').dataset.confirming);
   await page.keyboard.press('Shift+Tab');assert.ok(await page.evaluate(()=>document.activeElement.matches('a.link')));await page.keyboard.press('Shift+Tab');assert.ok(await grid.evaluate(g=>document.activeElement===g),'reverse Tab reaches the original gallery region');
   await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.stagePhase>.3&&+document.querySelector('.course-art').dataset.stagePhase<.7);
   await page.keyboard.press('Tab');const interrupted=await focusedCourse();assert.ok(interrupted,'Tab reaches a real course control during the show');await settled(interrupted);await page.waitForFunction(()=>+document.querySelector('.course-art').dataset.stagePhase<.002);
   assert.ok(await page.evaluate(()=>{const el=document.activeElement,r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'keyboard-interrupted control is visible and clear of stage/pager/theme');
   await grid.focus();const rect=await grid.boundingBox(),x=rect.x+rect.width*.86,y=Math.max(75,Math.min(rect.y+90,height-160));await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-rect.width*.42,y,{steps:8});await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.dragging==='true');
   await page.keyboard.press('Tab');const draggedCourse=await focusedCourse();assert.ok(draggedCourse);assert.equal(await grid.getAttribute('data-dragging'),null,'Tab releases the previous mouse gesture');await settled(draggedCourse);await page.mouse.move(x-rect.width*.62,y,{steps:3});await page.mouse.up();await settled(draggedCourse);assert.equal(await focusedCourse(),draggedCourse,'old pointer movement cannot move away from the keyboard-focused course');
   if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,`${engine}-${width}-keyboard.png`)});}
   const progress=await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2'));
   for(const theme of ['classic','space','form']){
    await page.locator(`[data-theme-choice="${theme}"]`).click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    if(theme!=='form')assert.ok(await page.locator('.card a,.card button').evaluateAll(nodes=>nodes.every(el=>!el.hasAttribute('tabindex'))),'classic/space restore every original tab stop');
    assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),progress);
   }
   await page.locator('[data-tab="all"]').click();await page.waitForFunction(()=>document.querySelectorAll('[data-course-gallery]').length===4);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const groups=await page.locator('[data-course-gallery]').evaluateAll(grids=>grids.map(grid=>{const current=grid.dataset.currentCourse;return {current,tabbable:[...grid.querySelectorAll('a,button')].filter(el=>el.tabIndex>=0).map(el=>el.closest('[data-course-id]').dataset.courseId),courses:grid.children.length};}));
   assert.equal(groups.reduce((n,g)=>n+g.courses,0),22);assert.ok(groups.every(g=>g.tabbable.length>=1&&g.tabbable.every(id=>id===g.current)),'all four groups expose only their current page to sequential Tab');
   await page.emulateMedia({reducedMotion:'reduce'});await grid.focus();const reducedTarget=await grid.evaluate(g=>{const cards=[...g.children],index=cards.findIndex(c=>c.dataset.courseId===g.dataset.currentCourse);return cards[Math.min(index+1,cards.length-1)].dataset.courseId;});await page.keyboard.press('ArrowRight');await page.keyboard.press('Tab');assert.equal(await focusedCourse(),reducedTarget,'immediate Tab reaches the requested reduced-motion course');await settled(reducedTarget);
   assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_tracker_v2')),progress);records.push({width,height,interrupted,groups,progress:'30%'});await page.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS ${engine}: selected-page Tab/Shift+Tab, native Enter/Space completion and focus restoration, visible mid-show keyboard handoff, original theme tab stops, all22 and reduced motion.`);
 }finally{if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,`${engine}-keyboard.json`),JSON.stringify({records,errors},null,2)+'\n');}await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
