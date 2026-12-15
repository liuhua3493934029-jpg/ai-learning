// Local rendered smoke/measurement runner. Requires Playwright and a separately installed browser.
// CHROMIUM_PATH=/absolute/chromium DIST=/absolute/dist node compare.cjs
const {chromium}=require('playwright'),path=require('node:path'),http=require('node:http'),fs=require('node:fs'),zlib=require('node:zlib');
const env=process.env,dist=path.resolve(env.DIST||'dist'),tag=env.TAG||'test';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
const srv=http.createServer((req,res)=>{
 let pathName=new URL(req.url,'http://localhost').pathname;
 if(pathName.endsWith('/'))pathName+='index.html';
 let base=dist;
 if(env.OVERRIDE_STRESS&&pathName.startsWith('/stress/'))base=path.resolve(env.OVERRIDE_STRESS);
 let f=path.join(base,pathName);
 if(!f.startsWith(base+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 const ext=path.extname(f),data=fs.readFileSync(f);
 res.setHeader('content-type',mime[ext]||'application/octet-stream');
 res.setHeader('cache-control','no-store');
 if(/\.(html|css|js|svg|json)$/.test(f)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){res.setHeader('content-encoding','gzip');res.end(zlib.gzipSync(data))}
 else res.end(data)
});
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:env.CHROMIUM_PATH||undefined,args:env.SOFTWARE?['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']:[]});
try {
const phone=!env.DESKTOP,viewport=phone?{width:390,height:844}:{width:1280,height:720};
const p=await b.newPage({viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone});
p.on('pageerror',e=>console.error('error',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
const origin='http://127.0.0.1:'+srv.address().port;
if (env.BASELINE){
 await p.goto(origin+'/phase1/index.html?perf=1&fixed=1');await p.waitForFunction(()=>document.body.dataset.ready==='true'); 
 console.log(await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),performance.now()]}));
 await p.waitForFunction(()=>window.tidalPlanet.sample()!=null,null,{timeout:60000});
 console.log(await p.evaluate(()=>[window.tidalPlanet.sample(),document.querySelector('#perf').textContent])); await p.screenshot({path:tag+'-baseline.png'}); return;
}
await p.goto(origin+'/stress/');
await p.screenshot({path:tag+'-ready.png'});
await p.selectOption('#variant',env.VARIANT||'all');
await p.selectOption('#load',env.LOAD||'1');
await p.selectOption('#scenario',env.SCENARIO||'mixed');
await p.selectOption('#seconds',env.SECONDS_PER_RUN||'16');
await p.click('#start');
await p.waitForFunction(()=>document.body.dataset.state==='done'||document.body.dataset.state==='error',null,{timeout:900000});
const out=await p.evaluate(()=>window.stressResult);
console.log(JSON.stringify(out.map(r=>({label:r.label,ratio:r.ratio,...r.overall,calls:r.calls,triangles:r.triangles,renderer:r.renderer,error:r.error,scales:r.scales}))));
fs.writeFileSync(tag+'.json',JSON.stringify(out,null,2));
console.log(await p.locator('#message').innerText());
await p.screenshot({path:tag+'-results.png',fullPage:true});
if(!out.length||out.some(r=>r.error)) process.exitCode=1;
} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>srv.close());

