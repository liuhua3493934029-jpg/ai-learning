// Exercise the actual entry with Chromium/WebGL software rendering.
// Usage: CHROMIUM_PATH=… NODE_PATH=… node checks/mail-passenger.cjs /tmp/qa
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const dir=path.resolve(__dirname,'../dist'),out=process.argv[2];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
 try{
  for(const [width,height] of [[390,844],[320,568],[1000,730]]){
   const mobile=width<500;
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
   p.setDefaultTimeout(35000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://planet.test/**',r=>{
    const file=path.resolve(dir,'.'+new URL(r.request().url()).pathname.replace(/\/$/,'/index.html'));
    return file.startsWith(dir+path.sep)&&fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404,body:''});
   });
   const external='https://www.deeplearning.ai/courses/mcp-build-rich-context-ai-apps-with-anthropic';
   await p.context().route(external,r=>r.fulfill({contentType:'text/html',body:'<title>Official link target fixture</title>'}));
   await p.goto('https://planet.test/?view=port');
   await p.waitForFunction(()=>document.body.dataset.ready==='true');
   const rail=p.locator('[data-locate="rail"]');
   for(let j=0;j<3;j++)await rail.click();
   await p.waitForFunction(()=>!document.querySelector('#find-pin').hidden&&document.querySelector('#find-pin').textContent.includes('九境邮车'));
   const select=async(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
   const target=await p.evaluate(()=>__tinyPlanetBench.ride().subjects.filter(x=>x.id==='course-mail')[1]);
   await select(target.x,target.y);
   await p.waitForFunction(()=>{const r=__tinyPlanetBench.ride();return r.id==='course-mail'&&r.phase==='seated'});
   const info=()=>p.evaluate(()=>__tinyPlanetBench.ride(true));
   const clickPaper=async()=>{
    const a=(await info()).pocket;assert(a&&a.width>26&&a.height>22,JSON.stringify(a));
    await select(a.left+a.width*.5,a.top+a.height*.40);
   };
   const shot=async(label)=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,width+'-'+label+'.png')});}};
   assert.equal(await p.locator('[data-seat="2"]').textContent(),'乘客席');
   assert.equal(await p.locator('[data-seat="1"]').isVisible(),false);
   const initial=await info();console.log(width,'paper',initial.pocket,initial.camera.fov);
   await shot('passenger');
   // Drag beginning ON the paper must not open it.
   const a=initial.pocket,x=a.left+a.width*.5,y=a.top+a.height*.40;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-45,y,{steps:5});await p.mouse.up();
   const dialog=p.locator('[data-lesson07-reader]');
   assert.equal(await dialog.isVisible(),false);
   await p.locator('[data-seat="0"]').click();await p.waitForFunction(()=>__tinyPlanetBench.ride().view===0&&__tinyPlanetBench.ride().phase==='seated');
   assert.equal((await info()).pocket,null);
   await p.locator('[data-seat="2"]').click();await p.waitForFunction(()=>__tinyPlanetBench.ride().view===2&&__tinyPlanetBench.ride().phase==='seated');
   await clickPaper();
   await dialog.waitFor({state:'visible'});
   assert(await dialog.evaluate(e=>e.classList.contains('l7-postcard--unfold')&&e.getAnimations().length>0));
   await p.waitForFunction(()=>document.querySelector('[data-lesson07-reader]').getAnimations().length===0);
   await shot('unfolded');
   assert.equal(await dialog.locator('a').getAttribute('href'),external);
   const [popup]=await Promise.all([p.context().waitForEvent('page'),dialog.locator('a').click()]);
   await popup.waitForLoadState();assert.equal(popup.url(),external);await popup.close();
   await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   assert.equal((await info()).id,'course-mail');

   await p.evaluate(()=>{
    window.__curtainEvents=[];
    window.addEventListener('nine-horizons:onward',e=>__curtainEvents.push({
      transition:e.detail.payload.transition,reason:e.detail.payload.reason,
      stage:document.querySelector('.onward-cabin').dataset.phase
    }));
   });
   await clickPaper();await dialog.waitFor({state:'visible'});
   await p.waitForFunction(()=>document.querySelector('[data-lesson07-reader]').getAnimations().length===0);
   await dialog.locator('[data-lesson07-onward]').click();
   assert.equal(await dialog.evaluate(e=>e.classList.contains('l7-postcard--returning')),true);
   await shot('folding');
   await p.waitForFunction(()=>document.querySelector('.onward-cabin')?.dataset.phase==='closing');
   await shot('closing');
   await p.waitForFunction(()=>window.__curtainEvents.length===1);
   await shot('covered');
   assert.deepEqual(await p.evaluate(()=>__curtainEvents),[{transition:'mail-window-curtain',reason:'curtain-closed',stage:'closed'}]);
   await p.waitForFunction(()=>document.querySelector('.onward-cabin')?.dataset.phase==='arrived');
   await shot('revealed');
   assert.equal(await dialog.isVisible(),false);
   await p.locator('.onward-end button').click();
   assert.equal((await info()).id,'course-mail');
   await clickPaper();await dialog.waitFor({state:'visible'});await p.keyboard.press('Escape');

   // Turn all the way around; direction is unrestricted but the eye is seated.
   for(let j=0;j<39;j++)await p.keyboard.press('ArrowRight');
   await p.waitForFunction(()=>__tinyPlanetBench.ride().yaw< -6.36);
   await p.locator('[data-seat="0"]').click();await p.waitForFunction(()=>__tinyPlanetBench.ride().view===0&&__tinyPlanetBench.ride().phase==='seated');
   await p.locator('[data-seat="2"]').click();await p.waitForFunction(()=>__tinyPlanetBench.ride().view===2&&__tinyPlanetBench.ride().phase==='seated');
   await clickPaper();await dialog.waitFor({state:'visible'});await p.keyboard.press('Escape');
   await p.locator('#ride-exit').click();await p.waitForFunction(()=>__tinyPlanetBench.ride().phase==='free');
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height,'board, drag not tap, unfolded sheet, link, 360°, curtain handoff, reopen and leave verified');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

