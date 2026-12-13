const {chromium}=require('playwright');
const fs=require('node:fs'), assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').resolve(__dirname,'../space-worlds/kingdom-perf.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/tmp/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const mobile of [true,false]){
  const page=await browser.newPage({viewport:mobile?{width:360,height:760}:{width:1220,height:800},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?3:1,permissions:['clipboard-read','clipboard-write']});
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.route('https://unit.test/**',route=>route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"/><canvas id="space-canvas" width=300 height=170></canvas>'}));
  await page.goto('https://unit.test/?theme=space&other=private');
  await page.addScriptTag({type:'module',content:source+'; window.createHUD=createKingdomProfiler;'});
  await page.waitForFunction(()=>window.createHUD);
  assert.equal(await page.evaluate(()=>createHUD()),null);
  assert.equal(await page.locator('#kingdom-perf').count(),0);
  await page.evaluate(()=>{
   history.pushState({},'',location.href+'&kingdomPerf=1&kingdomRes=legacy');
   window.calls=0; addEventListener('pointerdown',()=>window.calls++);
   window.h=createHUD(); window.s=(t,stage='穿窗',m=true)=>h.sample(t,stage,m);
   s(0);s(16);s(80);s(150,'低飞');s(171,'低飞');s(172,'低飞',false);s(9827);s(9927);h.pause();s(12927);s(12943);h.setVisible(false);s(13000);s(13100);h.setVisible(true);s(17000);s(17020);
  });
  const rep=await page.evaluate(()=>h.snapshot(true));
  assert.deepEqual(rep.frames.map(f=>f.ms),[16,64,70,21,100,16,20]);
  assert.deepEqual(rep.overall,{intervals:7,activeMs:307,fps:22.8,meanMs:43.86,p95Ms:100,p99Ms:100,maxMs:100,over50ms:3,longestStreakOver50ms:2});
  assert.equal(rep.shots[1].intervals,1);assert.equal(rep.shots[0].longestStreakOver50ms,2);
  assert.deepEqual(rep.options,{kingdomPerf:'1',kingdomRes:'legacy'});
  assert.equal(rep.frames[0].w,300);
  const click=async name=>page.getByRole('button',{name,exact:true})[mobile?'tap':'click']({timeout:3000});
  await click('展开第一课性能诊断');await click('暂停');
  await page.evaluate(()=>{s(18000);s(18020)});
  assert.equal(await page.evaluate(()=>h.snapshot().overall.intervals),7);
  assert.equal(await page.evaluate(()=>calls),0);
  await click('标记刚才抖动');
  await click('复制');
  await page.getByText('分镜统计已复制').waitFor({timeout:2000});
  const copied=await page.evaluate(async()=>JSON.parse(await navigator.clipboard.readText()));
  assert.equal(copied.schema,2);assert.equal(copied.events.find(e=>e.type==='jitter').nearby.length,7);assert.ok(copied.events.some(e=>e.type==='viewport'));
  assert.equal(copied.overall.activeMs,307);assert.equal(copied.frames,undefined);
  const dl=page.waitForEvent('download',{timeout:3000});
  await click('导出');
  const payload=JSON.parse(fs.readFileSync(await (await dl).path(),'utf8'));
  assert.equal(payload.frames.length,7);
  await page.screenshot({path:mobile?'/tmp/lesson1-phase2-hud-phone.png':'/tmp/lesson1-phase2-hud-wide.png'});
  await click('重测');
  assert.equal(await page.evaluate(()=>h.snapshot().overall.intervals),0);
  await click('收起');
  await page.evaluate(()=>{for(let i=0;i<=8300;i++)s(i*16);});
  assert.deepEqual(await page.evaluate(()=>{const d=h.snapshot();return [d.overall.intervals,d.droppedOldest,d.overall.fps]}),[8192,108,62.5]);
  await page.evaluate(()=>{h.destroy();s(999999);});
  assert.equal(await page.locator('#kingdom-perf').count(),0);
  assert.deepEqual(errs,[]);
  await page.goto('https://unit.test/?kingdomPerf=1&kingdomCompare=1'); await page.addScriptTag({type:'module',content:source+'; window.h=createKingdomProfiler();'});await page.getByRole('button',{name:'展开第一课性能诊断'}).click();await page.getByRole('button',{name:'切换对照版本'}).click();await page.waitForURL('**/review/');
  console.log(mobile?'touch':'desktop','ok: opt in, split, idle, restore, pause, stop, copy, download, reset, cap, teardown');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
