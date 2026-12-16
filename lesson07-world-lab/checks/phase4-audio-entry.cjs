const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:320,height:568},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://sound.test/**',r=>{const u=new URL(r.request().url()).pathname,f=path.resolve(dist,'.'+(u==='/'?'/index.html':u));return f.startsWith(dist+path.sep)&&fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]}):r.fulfill({status:404});});
 await p.goto('http://sound.test/');
 await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
 const button=p.getByRole('button',{name:'环境声音'});const stats=()=>p.evaluate(()=>__tinyPlanetBench.ambient());
 assert.equal((await stats()).state,'idle');assert.equal(await button.getAttribute('aria-pressed'),'false');
 await button.tap();await p.waitForFunction(()=>__tinyPlanetBench.ambient().zones.some(v=>v.gain>0),null,{timeout:20000});
 const once=await stats();assert(once.connected&&once.zones.length<=2);assert.equal(await button.getAttribute('aria-pressed'),'true');
 await button.tap();await p.waitForFunction(()=>!__tinyPlanetBench.ambient().connected);
 assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal((await stats()).zones.length,0);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({entry:'320x568 shipped atlas actual touch',once,muted:await stats()}));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
