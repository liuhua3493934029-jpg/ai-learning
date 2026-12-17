// Physical touch path through all five lines, three seats each, at 390×844.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dist=process.argv[2],out=process.argv[3];if(!dist||!out)throw Error('Pass normalized dist directory and output JSON');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});const c=await p.context().newCDPSession(p);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
await p.route('http://seats.test/**',r=>{const u=new URL(r.request().url()).pathname,f=path.resolve(dist,'.'+(u==='/'?'/index.html':u));return f.startsWith(dist+path.sep)&&fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]}):r.fulfill({status:404});});
await p.goto('http://seats.test/?wave=2&social=6');await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
const state=()=>p.evaluate(()=>__tinyPlanetBench.ride());
const send=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
async function swipe(dx,dy){const x=190,y=420;await send('touchStart',x,y);await send('touchMove',x+dx*.5,y+dy*.5);await send('touchMove',x+dx,y+dy);await send('touchEnd');}
const result=[];
for(const [mode,id] of [['rail','north'],['rail','south'],['boat','ferry'],['air','aero'],['air','harbor']]){
  await p.locator('[data-locate="'+mode+'"]').tap();
  await p.waitForFunction(()=>!document.querySelector('#find-pin').hidden,null,{timeout:20000});
  const target=await p.evaluate(()=>{const pin=document.querySelector('#find-pin'),r=pin.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
  await p.touchscreen.tap(target.x,target.y);
  await p.waitForFunction(id=>{const s=__tinyPlanetBench.ride();return s.id===id&&s.phase==='seated'},id,{timeout:16000});
  await p.evaluate(()=>{const m=document.querySelector('#motion');if(m.getAttribute('aria-pressed')==='false')m.click()});
  const seats=[];
  for(const view of [0,1,2]){
    if(view){await p.locator('[data-seat="'+view+'"]').tap();await p.waitForFunction(v=>{const s=__tinyPlanetBench.ride();return s.view===v&&s.phase==='seated'},view);}
    const fixed=await state();
    await swipe(55,-33);
    await p.waitForFunction(()=>{const s=__tinyPlanetBench.ride();return s.yaw<-.24&&s.pitch>.135},null,{timeout:11000});
    const moved=await state();
    assert.equal(fixed.camera.fov,moved.camera.fov);
    assert(fixed.camera.position.every((x,i)=>Math.abs(x-moved.camera.position[i])<1e-8));
    await p.locator('[data-seat="'+view+'"]').tap();assert.equal((await state()).view,view);
    seats.push({view,fov:moved.camera.fov,yaw:moved.yaw,pitch:moved.pitch});
  }
  await p.locator('#ride-exit').tap();await p.waitForFunction(()=>__tinyPlanetBench.ride().phase==='free');
  result.push({id,seats});console.log(JSON.stringify(result.at(-1)));
}
const before=(await state()).camera.quaternion;await swipe(75,0);
await p.waitForFunction(q=>Math.abs(__tinyPlanetBench.ride().camera.quaternion.reduce((sum,x,i)=>sum+x*q[i],0))<.997,before);
assert.deepEqual(errors,[]);fs.writeFileSync(out,JSON.stringify(result,null,2));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
