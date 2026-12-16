// With Playwright installed: node <repo>/lesson07-world-lab/checks/nine-browser.cjs <repo> bench mobile trial1
// Run from an empty results directory. Set CHROMIUM_PATH when using a standalone binary.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),crypto=require('crypto'),assert=require('assert/strict');
const [which,task='bench',view='mobile',tag='',load='1']=process.argv.slice(2),src=path.resolve(which,'lesson07-world-lab/dist'),out=[path.basename(path.resolve(which)),task,view,tag].filter(Boolean).join('-');
const [width,height,isMobile]=view==='landscape'?[844,390,true]:view==='small'?[320,568,true]:view==='desktop'?[1100,740,false]:[390,844,true];
assert(['mobile','small','landscape','desktop'].includes(view));
assert(['bench','all','ride','dive','smoke','stress','layout','takeover','reduce'].includes(task));
assert(/^[a-zA-Z0-9_-]*$/.test(tag),'tag must not contain a path');
assert(fs.existsSync(path.join(src,'phase1/controls.js')), 'Build the target with sh lesson07-world-lab/build.sh first.');
fs.mkdirSync(out,{recursive:true});
const log={which,width,height,view,isMobile,task,tag,load,errors:[],manifest:{},bytes:0,shots:[],memory:[],ui:[]},save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(log,null,1));
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const route=p=>p.route('**/*',r=>{
 const url=new URL(r.request().url()),n=url.pathname.replace(/\/$/,'/index.html'),f=path.resolve(src,'.'+n);
 if(!f.startsWith(src+path.sep)||!fs.existsSync(f)){log.errors.push('unserved '+n);return r.fulfill({status:404,body:''});}
 const body=fs.readFileSync(f);log.manifest[n]=crypto.createHash('sha256').update(body).digest('hex');log.bytes+=body.length;
 return r.fulfill({body,contentType:types[path.extname(f)]||'application/octet-stream'});
});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
 try{
  log.browser=browser.version();const p=await browser.newPage({viewport:{width,height},hasTouch:isMobile,isMobile,deviceScaleFactor:1,reducedMotion:task==='reduce'?'reduce':'no-preference'});
  p.on('pageerror',e=>log.errors.push(e.message));p.on('console',e=>{if(e.type()==='error')log.errors.push(e.text())});await route(p);
  await p.goto('https://local.test/'+(task==='bench'?'?fixed=1&load='+load:''));
  await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:40000});
  const c=await p.context().newCDPSession(p);
  await p.evaluate(()=>window.viewCanvas=document.querySelector('canvas'));
  const wait=(fn,arg)=>p.waitForFunction(fn,arg,{timeout:55000});
  const click=sel=>p.locator(sel)[isMobile?'tap':'click']({timeout:14500});
  const fold=async closed=>{const btn=p.locator('#route-toggle');if(await btn.count()&&await btn.getAttribute('aria-expanded')===String(closed))await click('#route-toggle')};
  const next=async()=>{await fold(false);await click('#route-next')},stop=async n=>{await fold(false);await click('[data-stop="'+n+'"]')};
  const settle=async(n)=>{await wait(n=>{const j=__tinyPlanetBench.journey();return j.selected===n&&j.reached},n);await frames(7)};
  const frames=n=>p.evaluate(n=>new Promise(res=>{const tick=()=>--n<=0?res():requestAnimationFrame(tick);requestAnimationFrame(tick)}),n);
  const state=()=>p.evaluate(()=>({j:__tinyPlanetBench.journey(),s:__tinyPlanetBench.stats(),motion:document.getElementById('motion').getAttribute('aria-pressed'),cta:document.getElementById('route-next').textContent,elapsed:Math.round(performance.now()),sameCanvas:viewCanvas===document.querySelector('canvas')}));
  const shot=async name=>{let a=await state();log.shots.push({name,...a});console.log(name,a.s.calls,a.s.triangles,a.s.backingPixels,a.elapsed,a.j.selected,a.cta);await p.screenshot({path:out+'/'+name+'.png',timeout:20000});save()};
  const touch=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
  const drag=async()=>{const x=Math.round(width*.4),y=Math.round(height*.45);
   if(isMobile){await touch('touchStart',[{id:1,x,y}]);for(let i=1;i<8;i++)await touch('touchMove',[{id:1,x:x+i*9,y:y+i*2}]);await touch('touchEnd');}
   else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+58,y+22,{steps:6});await p.mouse.up()}
   await frames(4);
  };
  const pinch=async(reverse=false)=>{const x=Math.round(width*(width>height?.48:.59)),y=Math.round(height*.48);
   if(isMobile){const zoom=(type,d)=>touch(type,d?[{id:1,x:x-d,y},{id:2,x:x+d,y}]:[]);await zoom('touchStart',reverse?84:51);for(let d=54;d<=84;d+=6)await zoom('touchMove',reverse?135-d:d);await zoom('touchEnd',0)}
   else{await p.mouse.move(x,y);await p.mouse.wheel(0,reverse?460:-460)}await frames(11)};
  const ui=async()=>{const checks=await p.evaluate(()=>[...document.querySelectorAll('.route button, .controls button, #motion, summary, .tool-links a')].filter(b=>b.offsetWidth).map(b=>{const r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;return [b.id||b.innerText,b.contains(document.elementFromPoint(cx,cy)),Math.round(r.width),b.scrollWidth-b.clientWidth,Math.round(cx),Math.round(cy)]}));log.ui.push(checks);console.log('UI',checks.filter(([,hit,,overflow])=>!hit||overflow>1))};
  const key=async k=>{await p.locator('canvas').focus();await p.keyboard.press(k);await frames(3)};
  const dest=async n=>{await stop(n);await settle(n);assert.equal((await state()).j.selected,n);await shot('stop-'+n);};
  const tour=async n=>{await next();await wait(()=>__tinyPlanetBench.journey().excursionProgress>.08);assert.equal((await state()).j.selected,n)};
  const touchdown=async()=>{await wait(()=>!__tinyPlanetBench.journey().sky&&!__tinyPlanetBench.journey().diving);await frames(5)};
  const mem=async(when)=>{await c.send('HeapProfiler.collectGarbage');log.memory.push({when,...await c.send('Runtime.getHeapUsage'),...await c.send('Memory.getDOMCounters'),...await state()});save()};
  await mem('first');log.initial=log.memory[0].s;
  if(task!=='bench'){await ui();await shot('wide')}
  if(task==='bench'){
  log.raw=await p.evaluate(async()=>{
   const b=window.__tinyPlanetBench,tick=()=>new Promise(resolve=>requestAnimationFrame(resolve)),round=x=>Math.round(x*100)/100;
   let rows=[],prev=0;
   for(let k=0;k<10;k++)prev=await tick();
   for(const [name,pose,length] of [['wide',null,14],['bridge',[-1.4,4.3,2.72],15],['reef',[2,-38,2.95],15],['desert',[128,-47,4.1],17],['volcano',[-168,-32,4.1],17],['polar',[169,68,3.79],17],['home',null,13]]){
    if(pose)b.pose(...pose);else if(name==='home')b.reset();
    for(let k=0;k<length;k++){
     const now=await tick(),s=b.stats();
     rows.push({name,dt:round(now-prev),calls:s.calls,tris:s.triangles,geos:s.geometries,dyn:s.dynamic,dpr:s.dpr});prev=now;
    }
   }
   return rows;
  });
  await mem('after');
  const sample=rows=>{const values=f=>rows.map(row=>row[f]).sort((a,b)=>a-b),p=(k,t)=>values(k)[Math.ceil(t*rows.length)-1],round=v=>+v.toFixed(2);
   return {n:rows.length,FPS:round(1000*rows.length/rows.reduce((s,r)=>s+r.dt,0)),p50:p('dt',.5),p95:p('dt',.95),p99:p('dt',.99),over50:rows.filter(r=>r.dt>50).length,over100:rows.filter(r=>r.dt>100).length,calls:[p('calls',.5),p('calls',1)],tris:[p('tris',.5),p('tris',1)],geom:p('geos',1),dpr:[...new Set(values('dpr'))]}};
  log.samples=Object.fromEntries(['all',...new Set(log.raw.map(r=>r.name))].map(name=>[name,sample(log.raw.filter(r=>name==='all'||r.name===name))]));
  console.log(out,log.initial.firstFrame,JSON.stringify(log.samples.all),log.errors);
  } else if(task==='all'){
    for(let n of [0,4,5,6,1,2])await dest(n);
    await next();await wait(()=>__tinyPlanetBench.journey().inside);await frames(13);await shot('dive');await ui();
    await fold(true);await drag();await key('ArrowLeft');await shot('dive-alt');await next();await touchdown();await shot('waterline');
    await dest(3);await next();await wait(()=>__tinyPlanetBench.journey().flying);await shot('sky');await fold(true);await pinch();await drag();await shot('sky-alt');await key('Escape');await touchdown();await shot('sky-return');
    for(let n of [7,8]){await dest(n);await fold(true);await pinch(true);await shot(n+'-out');await pinch();await shot(n+'-in');await key('ArrowRight');await key('-');await key('=');await frames(10);await shot(n+'-key')}
    await click('#home');await frames(32);await ui();await shot('home');
    for(let n of [7,8]){await click('#districts summary');await click('#district-list button:nth-child('+(n-1)+')');await settle(n);await shot('atlas-'+n)}
    await click('#motion');await frames(12);await shot('pause');await frames(15);await shot('pause2');assert.equal((await state()).motion,'true');await click('#motion');assert.equal((await state()).motion,'false');
    await p.setViewportSize({width:height,height:width});await frames(9);await ui();await shot('orientation');
    await click('#home');await frames(10);await mem('return');
  } else if(task==='dive'){
    await dest(2);await fold(true);await pinch();await wait(()=>__tinyPlanetBench.journey().inside);await frames(20);await shot('pinch-depth');await drag();await key('Escape');await touchdown();await shot('surface');await click('#home');await mem('return');
  } else if(task==='ride'){
    for(let n of [7,8]){
     if(n===8)await dest(8);
     await tour(n);await fold(true);
     for(let [f,k] of [[.195,'entry'],[.415,'mid'],[.64,'late'],[.765,'exit']]){await wait(f=>__tinyPlanetBench.journey().excursionProgress>f,f);await shot(n+'-'+k)}
     await settle(n);await shot(n+'-final');await ui();
    }
  } else if(task==='takeover'){
    for(let n of [7,8,6,5,0]){
      await stop(n);await settle(n);
      if(n===0){await next();await wait(()=>__tinyPlanetBench.journey().roadProgress>.12)}else await tour(n);
      if(n===8||n===6)await pinch(true);else await drag();
      await shot('override-'+n);const j=(await state()).j;assert.equal(j.selected,-1);assert(!j.excursion&&!j.road);
    }
    await click('#home');await mem('home');
  } else if(task==='reduce'){
    await next();await settle(7);assert(!(await state()).j.excursion);assert.equal((await state()).motion,'true');await shot('no-motion');
    await dest(8);await next();await settle(8);assert(!(await state()).j.excursion);await shot('no-motion-8');
  } else if(task==='smoke'){
    for(let n of [7,8,2])await dest(n);
    await next();await wait(()=>__tinyPlanetBench.journey().inside);await frames(19);await shot('water');await ui();await click('#home');await touchdown();
  } else if(task==='layout'){
   for(let [w,h] of [[320,568],[390,844],[844,390],[568,320],[375,667],[591,640],[1100,740]]){
    await p.setViewportSize({width:w,height:h});await frames(4);console.log('view',w,h);await fold(false);await ui();await shot('wide'+w);
    await click('#route-toggle');await frames(2);assert(!await p.locator('#route-next').isVisible());await click('#route-toggle');await frames(2);assert(await p.locator('#route-next').isVisible());
    await click('#districts summary');await frames(3);await p.locator('#district-list button:nth-child(9)').scrollIntoViewIfNeeded();await frames(1);
    console.log('Tap 9',await p.locator('#district-list button:nth-child(9)').evaluate(e=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));await click('#districts summary');
   }
  } else if(task==='stress'){
    for(let pass=0;pass<3;pass++){
     for(let n of [7,8,6,2,1,3,0,4,5]){await stop(n);await frames(3);await key('ArrowLeft');await key('=');await key('-')}
     await stop(2);await settle(2);await next();await wait(()=>__tinyPlanetBench.journey().inside);
     await stop(3);await settle(3);await next();await wait(()=>__tinyPlanetBench.journey().flying);
     await click('#home');await touchdown();await frames(23);await mem('loop-'+pass);await shot('return-'+pass);
    }
    await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));await p.waitForTimeout(500);
    await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await dest(8);await shot('restored');
    const loss=await p.evaluate(()=>{let gl=viewCanvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');if(!ext)return false;window.ext=ext;ext.loseContext();return true});
    if(loss){await wait(()=>!document.querySelector('#status').hidden);await p.waitForTimeout(500);await p.evaluate(()=>ext.restoreContext());await wait(()=>document.querySelector('#status').hidden);await frames(5);await shot('restored-gl')}
  }
  assert(log.shots.every(t=>t.sameCanvas&&t.s.calls>0&&t.s.triangles>0));assert.deepEqual(log.errors,[]);log.complete=true;
 }finally{save();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
