// R2 headless browser check. Node + Playwright; start with built dist dirs.
// CHROMIUM_PATH=... OUT=test.json FRAMES=160 SCENES=6,5,1 MODES=fixed,auto node r2-perf.cjs old-dist new-dist
// RUNS=0:-,1:2,1:4,1:6 compares old unmodified and three social population tiers.
// Each RUN=directoryIndex:socialQuery or '-' (original route), comma-separated.
// Local gzip; DPR 1; fixed branch hides routes so only restore controls while selecting a guide.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const dirs=process.argv.slice(2);if(!dirs.length)throw Error('Pass one or two dist directories');
const env=process.env, n=+env.FRAMES||160, view=(env.SCENES||'6,5,1').split(',').map(Number);
const cases=(env.RUNS||(dirs.length>1?'0:-,1:-,1:-,0:-':'0:-')).split(',').map(v=>v.split(':'));
const modes=(env.MODES||'fixed,auto').split(',');
const out=env.OUT||'r2-results.json', warm=+env.WARM||3000;
const pct=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*p)-1)];
const round=x=>Math.round(100*x)/100;
const mime={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',json:'application/json'};
const cache=new Map(),results=[];
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),m=url.pathname.match(/^\/(\d+)\/(.*)$/);
 if(!m)throw Error();
 const dir=path.resolve(dirs[Number(m[1])]),f=path.resolve(dir,m[2]||'index.html');
 if(!f.startsWith(dir+path.sep))throw Error();
 if(!cache.has(f))cache.set(f,zlib.gzipSync(fs.readFileSync(f)));
 res.setHeader('Content-Type',mime[path.extname(f).slice(1)]||'application/octet-stream');
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Encoding','gzip');res.end(cache.get(f));
 }catch(e){res.writeHead(404).end()}});
async function run(browser,mode,index,tier){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(msg.type()==='error')console.warn(msg.text())});
 // Track bytes submitted by bufferSubData, not resident memory/GPU cost. All world batches.
 await page.addInitScript(()=>{
  window.__r2bytes=0;
  const proto=WebGL2RenderingContext.prototype,old=proto.bufferSubData;
  proto.bufferSubData=function(target,offset,src,start=0,len=0){
    window.__r2bytes+=len?len*src.BYTES_PER_ELEMENT:src.byteLength-start*(src.BYTES_PER_ELEMENT||1);
    return old.apply(this,arguments);
  };
 });
 let url='http://127.0.0.1:'+server.address().port+'/'+index+'/?'+(mode==='fixed'?'fixed&':'')+(tier==='-'?'':'social='+tier);
 await page.goto(url);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const c=await page.context().newCDPSession(page);await c.send('Performance.enable');
 const metrics=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]));
 const row={mode,index,tier,browser:browser.version(),warm,n,errors,started:new Date().toISOString(),load:await page.evaluate(()=>{
   const {backend,firstFrame}=__tinyPlanetBench.stats();
   const transfer=performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).reduce((s,v)=>s+v.transferSize,0);
   return {backend,firstFrame,transfer};
 }),scenes:[]};
 results.push(row);console.log(JSON.stringify({...row,scenes:undefined}));
 // The default adaptive setting can drop to 0.85x after three sampling windows.
 const nav=await page.addStyleTag({content:'.route{display:block!important}'});
 const toggle=page.locator('#route-toggle');
 for(const stop of view){
  if((await toggle.getAttribute('aria-expanded'))==='false')await toggle.tap();
  await page.locator('#route-steps button').nth(stop).tap();
  await page.waitForFunction(i=>{const j=__tinyPlanetBench.journey();return j.selected===i&&j.reached},stop);
  if((await toggle.getAttribute('aria-expanded'))==='true')await toggle.tap();
  if(mode==='auto'&&row.scenes.length===0)await page.waitForFunction(()=>__tinyPlanetBench.stats().dpr===.85||performance.now()>23000);
  await page.waitForTimeout(warm);
  const before=await metrics();
  const data=await page.evaluate(n=>new Promise((done,fail)=>{
   let prev,bytes=window.__r2bytes;const frames=[],life=[];const start=performance.now();
   function sample(now){
    const bench=__tinyPlanetBench,st=bench.stats();
    if(prev!=null)frames.push([Math.round((now-prev)*10)/10,st.calls,st.triangles,st.dpr,window.__r2bytes-bytes]);
    if(frames.length%10===0||frames.length===n){
     const l=bench.life();
     life.push([frames.length,l.draws,l.triangles,l.cells.filter(c=>c.active).map(c=>[c.id,c.lod,c.action?.visibleResidents,c.action?.highDetailResidents])]);
    }
    bytes=window.__r2bytes;prev=now;
    if(frames.length===n)done({frames,life,ms:performance.now()-start});
    else if(performance.now()-start>120000)fail(Error('Timeout'));
    else requestAnimationFrame(sample);
   }requestAnimationFrame(sample);
  }),n);
  if(tier!=='-'){
    const social=await page.evaluate(()=>__tinyPlanetBench.stats().socialCount);assert.equal(social,+tier);
    const selected=c=>stop===1?c[0]==='future-plaza':/^canal-(teahouse|garden|board)$/.test(c[0]);
    if(stop===1||stop===5) for(const s of data.life)assert.equal(s[3].filter(selected).reduce((n,c)=>n+(c[3]||0),0),+tier,'not all residents in expected high-detail tier');
  }
  const after=await metrics(),dt=data.frames.map(t=>t[0]),pt=(c,p=.95)=>pct(data.frames.map(t=>t[c]),p);
  const summary={stop,fps:round(n*1000/dt.reduce((a,b)=>a+b)),p50:pt(0,.5),p95:pt(0),p99:pt(0,.99),max:pt(0,1),over50:dt.filter(t=>t>50).length,over100:dt.filter(t=>t>100).length,drawP95:pt(1),triP95:pt(2),dpr:[...new Set(data.frames.map(t=>t[3]))],uploadedBytesP95:pt(4),scriptMsPerFrame:round(1000*(after.ScriptDuration-before.ScriptDuration)/n),heapMiB:round(after.JSHeapUsedSize/1048576),lifeDrawP95:pct(data.life.map(t=>t[1]),.95),lifeTriP95:pct(data.life.map(t=>t[2]),.95),sampleCells:data.life[0][3].filter(t=>t[2]!=null)};
  console.log(JSON.stringify(summary));row.scenes.push({summary,data});fs.writeFileSync(out,JSON.stringify(results));
  if(env.SHOTS)await page.screenshot({path:env.SHOTS+'-'+mode+'-'+index+'-'+tier+'-'+stop+'.png'});
  assert.deepEqual(errors,[]);
 }
 await page.close();
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 try{for(const mode of modes)for(const [index,tier] of cases)await run(browser,mode,index,tier)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

