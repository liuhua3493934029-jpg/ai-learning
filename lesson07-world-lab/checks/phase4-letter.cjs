// Run after build.sh, with Playwright and optionally CHROMIUM_PATH, OUT.
// Use the normal entry and real tap paths; diagnostics only locate moving meshes.
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist'),out=process.env.OUT||'/tmp/phase4-letter-evidence';
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
  let u=new URL(req.url,'http://localhost').pathname;
  if(u.endsWith('/'))u+='index.html';
  const file=path.join(dist,u);
  if(!file.startsWith(dist+'/')||!fs.existsSync(file)){res.writeHead(404).end();return;}
  res.setHeader('content-type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[390,844],[320,568],[1100,740]]){
   const mobile=width<height,errors=[];
   const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const shot=name=>p.screenshot({path:path.join(out,width+'-'+name+'.png')});
   const tap=({x,y})=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
   const click=selector=>p.locator(selector)[mobile?'tap':'click']();
   const get=()=>p.evaluate(()=>({j:__tinyPlanetBench.journey(),r:__tinyPlanetBench.ride(),s:__tinyPlanetBench.stats()}));
   const wait=fn=>p.waitForFunction(fn,null,{timeout:55000});
   const closed=()=>wait(()=>!document.querySelector('#sky-letter').open);
   const flight=async tag=>{
    // Use the same pause control available to the player for repeatable
    // screenshots. A successful pick resumes the world clock automatically.
    await wait(()=>__tinyPlanetBench.ride().subjects.some(o=>o.id==='skymail-flight'&&o.visible&&o.r>6));
    await p.evaluate(()=>document.querySelector('#motion').click());
    // Pausing the clock does not stop camera damping after the atlas hop.
    await p.evaluate(async()=>{for(let i=0;i<15;i++)await new Promise(requestAnimationFrame)});
    const o=await p.evaluate(()=>__tinyPlanetBench.ride(true).subjects.find(o=>o.id==='skymail-flight'&&o.visible));
    assert(o,'missing or occluded '+tag);
    assert(await p.evaluate(o=>document.elementFromPoint(o.x,o.y).tagName==='CANVAS',o));
    await shot(tag);
    console.log(width,tag,JSON.stringify(o));
    return o;
   };
   const read=async ()=>{
    await wait(()=>document.querySelector('#sky-letter[open][data-phase="reading"]'));
    assert.equal(await p.locator('#sky-letter p').textContent(),'今晚，红桥下的水很静。你的飞艇从海里飞过去了。我朝水里挥了挥手。你在天上看见了吗？');
    assert.equal(await p.locator('#sky-letter footer').textContent(),'潮汐邮港 · 守灯人');
    assert(!(await get()).r.subjects.some(o=>o.id==='skymail-flight'));
    await p.waitForTimeout(620);
   };
   await p.goto(url);await wait(()=>document.body.dataset.ready==='true');
   await click('#route-toggle');await p.locator('#route-steps button').nth(3).click();await wait(()=>__tinyPlanetBench.journey().reached);
   await click('#route-toggle');
   const orb=await flight('orbit');await tap(orb);await read();
   await click('#letter-close');await closed();assert(!(await get()).j.sky);
   await click('#route-toggle');await click('#route-next');await wait(()=>__tinyPlanetBench.journey().flying);
   await click('#route-toggle');
   const fly=await flight('island'),before=await get();
   await tap(fly);await read();await shot('reader');
   await p.keyboard.press('Escape');await closed();
   const after=await get();
   assert.equal(after.r.phase,'free');assert(after.j.flying);
   assert.deepEqual(before.r.camera,after.r.camera);
   const box=after.r.subjects.find(o=>o.id==='skymail');
   await tap(box);await click('#letter-skip');await closed();
   assert.equal((await get()).r.active,null);
   await wait(()=>__tinyPlanetBench.ride().subjects.some(o=>o.id==='skymail-flight'&&o.visible&&o.r>8));
   const recurrent=(await get()).r.subjects.find(o=>o.id==='skymail-flight');assert(recurrent);
   await tap(recurrent);await read();await click('#letter-close');await closed();
   const drag=await flight('replay');
   if(mobile){
    const dev=await p.context().newCDPSession(p);
    const act=(type,touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints});
    const t={id:0,x:drag.x,y:drag.y};
    await act('touchStart',[t]);await act('touchMove',[{...t,x:t.x-45}]);await act('touchEnd',[]);
    await act('touchStart',[t,{...t,id:1,x:t.x-54}]);await act('touchMove',[t,{...t,id:1,x:t.x-75}]);await act('touchEnd',[]);
   }else{
    await p.mouse.move(drag.x,drag.y);await p.mouse.down();await p.mouse.move(drag.x-60,drag.y,{steps:4});await p.mouse.up();
   }
   assert(!await p.locator('#sky-letter').evaluate(e=>e.open));
   await click('#motion');await click('#home');await wait(()=>!__tinyPlanetBench.journey().sky);
   await p.waitForTimeout(2500);
   assert(!(await get()).r.subjects.some(o=>o.id==='skymail-flight'));
   assert.deepEqual(errors,[]);
   console.log(width,after.s.backend,'orbit, ascent, replay, static skip, escape, camera, drag, reset OK');
   await p.close();
  }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
