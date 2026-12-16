// Requires Playwright. Optional CHROMIUM_PATH selects the installed Chromium.
// Usage: node checks/phase4-browser-perf.cjs <baseline-dist> [<candidate-dist>]
// 390×844 fixed DPR1, synthetic device. Not Android.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const dirs=process.argv.slice(2);if(!dirs.length)throw Error('Pass one or two dist directories');
const sampleFrames=Math.max(30,Math.min(300,+process.env.PHASE4_FRAMES||100));
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
const cache=new Map();
const s=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://localhost');const m=u.pathname.match(/^\/(\d+)\/(.*)$/);if(!m){res.writeHead(404).end();return;}
 const base=path.resolve(dirs[+m[1]]),f=path.resolve(base,m[2]||'index.html');if(!f.startsWith(base+path.sep)){res.writeHead(403).end();return;}
 if(!cache.has(f)){const ext=path.extname(f);cache.set(f,{raw:fs.readFileSync(f),ext});}const {raw,ext}=cache.get(f);const gzip=/\.(js|html|css|svg)$/.test(ext);if(gzip)res.setHeader('content-encoding','gzip');
 res.setHeader('content-type',types[ext]||'application/octet-stream');res.setHeader('cache-control','no-store');res.end(gzip?zlib.gzipSync(raw):raw);
 }catch(e){res.writeHead(404).end();}});
const pct=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)];
(async()=>{await new Promise(r=>s.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});const output=[];
try{
for(const index of (dirs.length===1?[0]:[0,1,1,0])){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+s.address().port+'/'+index+'/?fixed&perf=1');await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const c=await page.context().newCDPSession(page);await c.send('Performance.enable');
 const load=await page.evaluate(()=>({navigation:performance.getEntriesByType('navigation').map(({transferSize,encodedBodySize,responseEnd})=>({transferSize,encodedBodySize,responseEnd})),resources:performance.getEntriesByType('resource').map(({name,transferSize,encodedBodySize})=>({file:new URL(name).pathname.slice(3),transferSize,encodedBodySize})),stats:__tinyPlanetBench.stats()}));
 const measure=async(label)=>{await page.waitForTimeout(500);
  const frames=await page.evaluate(n=>new Promise(r=>{let prev;const xs=[];function f(t){if(prev!=null){const s=__tinyPlanetBench.stats();xs.push([t-prev,s.calls,s.triangles]);}prev=t; if(xs.length>=n)r(xs);else requestAnimationFrame(f);}requestAnimationFrame(f);}),sampleFrames);
  const dt=frames.map(f=>f[0]);return {label,frames:dt.length,p50:pct(dt,.5),p95:pct(dt,.95),p99:pct(dt,.99),long50:dt.filter(x=>x>50).length,drawP95:pct(frames.map(f=>f[1]),.95),triP95:pct(frames.map(f=>f[2]),.95)};
 };
 const scenes=[];scenes.push(await measure('home'));
 await page.addStyleTag({content:'.route{display:block!important} #perf{display:none!important}'});
 await page.locator('#route-toggle').click();const goto=async n=>{await page.locator('#route-steps button').nth(n).click();await page.waitForFunction(n=>{const j=__tinyPlanetBench.journey();return j.selected===n&&j.reached},n);};
 for(const [n,label] of [[0,'port'],[4,'kingdom'],[2,'reef']]){await goto(n);scenes.push(await measure(label));}
 const heap=(await c.send('Performance.getMetrics')).metrics.filter(x=>['JSHeapUsedSize','JSHeapTotalSize','Nodes'].includes(x.name));
 assert.equal(errors.length,0,errors.join('; '));output.push({index,browser:browser.version(),viewport:'390x844 @ 1, touch emulated, fixed',load,scenes,heap});console.log(JSON.stringify({index,backend:load.stats.backend,firstFrame:load.stats.firstFrame,transferBytes:[...load.navigation,...load.resources].reduce((a,b)=>a+b.transferSize,0),scenes,heap}));await page.close();
}
}finally{fs.writeFileSync(process.env.OUT||'/tmp/phase4-perf.json',JSON.stringify(output,null,2));await browser.close();s.close();}})().catch(e=>{console.error(e);s.close();process.exitCode=1});
