// Browser smoke + actual rendered route observations. Requires Playwright.
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib');
const folder=path.resolve(__dirname,'../dist'),out=process.env.OUT||'/tmp/journey-browser';
const M={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://localhost').pathname;if(u.endsWith('/'))u+='index.html';
 const file=path.join(folder,u);if(!file.startsWith(folder+'/')||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('content-type',M[path.extname(file)]||'application/octet-stream');
 if(/\.(js|html|css|svg)$/.test(file)&&(/gzip/.test(req.headers['accept-encoding']||''))){
  res.setHeader('content-encoding','gzip');res.end(zlib.gzipSync(fs.readFileSync(file)));
 }else res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
 fs.mkdirSync(out,{recursive:true});
 const log=[],url='http://127.0.0.1:'+server.address().port;
 try{
 for(const phone of (process.env.ONE==='desktop'?[false]:process.env.ONE==='phone'?[true]:[true,false])){
  const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1050,height:720},deviceScaleFactor:1,isMobile:phone,hasTouch:phone});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(url+'/?perf=1');await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:55000});
  const mode=phone?'phone':'desktop';
  // Retain the actual canvas identity through all waypoints.
  await p.evaluate(()=>{document.querySelector('canvas').dataset.smoke='same-renderer';});
  async function snap(k){
   const d=await p.evaluate(()=>{const c=document.querySelector('canvas'),b=__tinyPlanetBench;
    return {same:c.dataset.smoke==='same-renderer',state:b.journey(),stats:b.stats(),stage:document.querySelector('#place').textContent,view:[innerWidth,innerHeight]};});
   if(!d.same)throw Error('Canvas was replaced');log.push({k,mode,...d});console.log(mode,k,d.state,d.stats.calls,d.stats.triangles);
   if(process.env.SHOTS!=='0'){
    await p.addStyleTag({content:'body:has(#perf:not([hidden])) .route{bottom:85px} #perf{display:none!important}'});
    await p.screenshot({path:path.join(out,mode+'-'+k+'.jpg'),type:'jpeg',quality:88,timeout:45000});
   }
  }
  const waitReady=()=>p.waitForFunction(()=>window.__tinyPlanetBench.journey().reached,null,{timeout:85000});
  for(const [index,id] of ['port','future','reef'].entries()){
   await p.locator('#route-steps button').nth(index).click();await waitReady();await snap(id);
  }
  if(phone){
   const c=await p.context().newCDPSession(p);
   const send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',[{x:155,y:362,id:0},{x:235,y:362,id:1}]);
   await send('touchMove',[{x:140,y:362,id:0},{x:250,y:362,id:1}]);
   await send('touchMove',[{x:116,y:362,id:0},{x:274,y:362,id:1}]);
   await send('touchMove',[{x:85,y:362,id:0},{x:305,y:362,id:1}]);
   await send('touchEnd',[]);
   await p.waitForFunction(()=>window.__tinyPlanetBench.journey().diving,null,{timeout:15000});
  }else{
   await p.mouse.move(525,320);await p.mouse.wheel(0,-300);
   await p.waitForFunction(()=>window.__tinyPlanetBench.journey().diving,null,{timeout:15000});
  }
  await p.locator('#dive-depth').fill('1000');
  await p.waitForFunction(()=>{const s=window.__tinyPlanetBench.journey();return s.inside&&s.depth>.96;},null,{timeout:85000});
  await snap('deep');
  await p.locator('#route-next').click();
  await p.waitForFunction(()=>!window.__tinyPlanetBench.journey().diving,null,{timeout:85000});
  await snap('surface');
  await p.locator('#home').click();await p.waitForFunction(()=>window.__tinyPlanetBench.journey().selected<0,null,{timeout:85000});
  if(errors.length)throw Error('Browser errors: '+errors.join('; '));
  await p.close();
 }
 }finally{fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(log,null,2));await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
