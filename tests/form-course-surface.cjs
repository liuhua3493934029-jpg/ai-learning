const pw=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
(async()=>{
 const root=path.join(__dirname,'..'),engine=process.env.BROWSER||'chromium';
 const assets=new Set(['index.html','space.css','space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js','form.css','form.js','form-performance.css','form-performance.js','form-renderer.js','form-render-worker.js']);
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!assets.has(name)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html;charset=utf-8');res.end(fs.readFileSync(path.join(root,name)));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await pw[engine].launch(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}:{});


  const url=`http://127.0.0.1:${server.address().port}/`,errors=[];
  const instrument=mode=>{
    window.ribbonContexts=[];window.ribbonDraws=0;window.ribbonAttempts=0;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(this.className==='course-ribbon-buffer'){
        window.ribbonAttempts++;
        if(mode==='unavailable')return null;
        if(mode==='throws')throw Error('Injected context failure');
        const context=get.call(this,type,...args);
        if(context&&!window.ribbonContexts.includes(context)){
          window.ribbonContexts.push(context);
          if(mode==='shader')context.getShaderParameter=()=>false;
          const draw=context.drawArrays.bind(context);context.drawArrays=(...args)=>{window.ribbonDraws++;return draw(...args);};
        }
        return context;
      }
      if(mode==='copy'&&this.className==='course-art-canvas')return null;
      return get.call(this,type,...args);
    };
    localStorage.setItem('ai_learning_form_cover','compact');
  };
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(instrument,'normal');await page.goto(url+'?theme=classic');
  assert.equal(await page.evaluate(()=>ribbonAttempts),0,'classic mode does not initialize the course GPU');
  await page.locator('[data-theme-choice="form"]').click();
  await page.waitForFunction(()=>document.querySelector('.course-art').dataset.courseSurface);
  const art=page.locator('.course-art').first(),grid=page.locator('[data-course-gallery]').first();
  const backend=await art.getAttribute('data-course-surface');
  if(engine==='chromium')assert.equal(backend,'ribbon-webgl','exercise the real GPU shader');
  const pixels=()=>art.evaluate(a=>{
    const c=a.querySelector('canvas'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let occupied=0,border=0;const colors=new Set();
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(data[i+3]>200){occupied++;colors.add(`${data[i]},${data[i+1]},${data[i+2]}`);if(x===0||y===0||x===c.width-1||y===c.height-1)border++;}}
    return {occupied,border,colors:colors.size,width:c.width,css:a.clientWidth};
  });
  if(backend==='ribbon-webgl'){
    const first=await pixels();assert.ok(first.occupied>2000,'actual opaque sculpture pixels');assert.ok(first.colors>100,'continuous shaded surface');
    for(let n=0;n<=9;n+=.5){
      await grid.evaluate((g,n)=>{g.style.scrollSnapType='none';g.scrollTo({left:n*g.clientWidth,behavior:'instant'});},n);
      await page.waitForFunction(n=>Math.abs(+document.querySelector('.course-art').dataset.morphPosition-n)<.002,n);
      const p=await pixels();assert.ok(p.occupied>1000,'visible pose '+n);assert.equal(p.border,0,'unclipped sculpture at '+n);
    }
    await grid.evaluate(g=>g.style.removeProperty('scroll-snap-type'));
  }
  await grid.evaluate(g=>g.scrollTo({left:9*g.clientWidth,behavior:'instant'}));await page.waitForFunction(()=>+document.querySelector('[data-course-gallery]').dataset.coursePosition===9);
  await page.locator('[data-tab="all"]').click();await page.waitForFunction(()=>document.querySelectorAll('.course-art[data-course-surface]').length===4);
  assert.equal(await page.locator('#courses .card').count(),22);
  for(let i=0;i<3;i++){await page.locator('[data-tab="optional"]').click();await page.locator('[data-tab="all"]').click();}
  await page.waitForFunction(()=>document.querySelectorAll('.course-art[data-course-surface]').length===4);
  if(backend==='ribbon-webgl')assert.equal(await page.evaluate(()=>ribbonContexts.length),1,'four galleries and rerenders share a single GPU context');
  const second=page.locator('.course-art').nth(1);const before=await second.getAttribute('data-morph-position');
  await page.locator('.course-pager button[aria-label="上一课"]').first().click();await page.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-8)<.002);
  assert.equal(await second.getAttribute('data-morph-position'),before,'groups keep independent poses');
  await page.waitForTimeout(250);const count=await page.evaluate(()=>ribbonDraws);await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>ribbonDraws),count,'no idle GPU draws');
  if(backend==='ribbon-webgl'){
    await page.evaluate(()=>ribbonContexts[0].getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(()=>[...document.querySelectorAll('.course-art')].every(a=>a.dataset.courseSurface==='ribbon-svg'));
    assert.equal(await art.locator('canvas').isVisible(),false);assert.ok(await art.locator('.course-art-surface path').count()>100,'context loss displays the shaded SVG fallback');
  }
  await page.locator('[data-tab="core"]').click();await page.locator('[data-form-course="old-11"]').click();await page.waitForFunction(()=>document.querySelector('[data-course-gallery]').dataset.currentCourse==='old-11');
  await page.locator('[data-course-id="old-11"] [data-action="toggle"]').click();assert.equal(await page.locator('#pct').textContent(),'40%');
  for(const theme of ['classic','space','form']){await page.locator(`[data-theme-choice="${theme}"]`).click();assert.equal(await page.locator('#pct').textContent(),'40%');}
  for(const width of [701,768,800]){
    await page.setViewportSize({width,height:1000});
    assert.ok(await page.locator('.chips').evaluate(nav=>{const r=nav.getBoundingClientRect();return getComputedStyle(nav).flexDirection==='column'&&nav.scrollWidth<=nav.clientWidth+1&&[...nav.children].every(b=>{const q=b.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1;});}),'all tablet categories fit the sidebar at '+width);
  }
  for(const mode of engine==='chromium'?['unavailable','throws','shader','copy']:['unavailable','throws']){
    const p=await browser.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(instrument,mode);await p.goto(url+'?theme=form');
    await p.waitForFunction(()=>document.querySelector('.course-art').dataset.courseSurface==='ribbon-svg');
    assert.ok(await p.locator('.course-art-surface path').count()>100,mode+' has real fallback geometry');
    const initial=await p.locator('.course-art-surface').evaluate(s=>s.innerHTML);await p.locator('.course-pager button[aria-label="下一课"]').click();await p.waitForFunction(()=>Math.abs(+document.querySelector('[data-course-gallery]').dataset.coursePosition-1)<.002);
    assert.notEqual(await p.locator('.course-art-surface').evaluate(s=>s.innerHTML),initial,mode+' still changes pose');
    await p.locator('[data-course-id="old-2"] [data-action="toggle"]').click();assert.equal(await p.locator('#pct').textContent(),'20%');await p.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS ${engine} (${backend}): lazy/shared renderer, shaded pixels and bounds when GPU available, independent galleries, idle stop, context-loss fallback when GPU available, failure injection, learning actions and three themes.`);
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
