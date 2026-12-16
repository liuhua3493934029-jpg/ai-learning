// On authorised local QA origin, verify port → pass → castle → manual takeover in one canvas.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [target,dir='/tmp/kingdom-browser']=process.argv.slice(2);
const http=require('node:http'),path=require('node:path');
const fixture=path.resolve(__dirname,'../dist');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg'};
const server=!target||target==='fixture'?http.createServer((req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname;
 const p=path.resolve(fixture,'.'+(route.endsWith('/')?route+'index.html':route));
 if(!p.startsWith(fixture+path.sep)||!fs.existsSync(p)){res.writeHead(404).end();return;}
 res.setHeader('content-type',types[path.extname(p)]??'application/octet-stream');res.end(fs.readFileSync(p));
}):null;
(async()=>{
 if(server)await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url=server?'http://127.0.0.1:'+server.address().port+'/':target;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 fs.mkdirSync(dir,{recursive:true});
 const results=[];
 try{
 for(const [tag,width,height,hasTouch] of [['mobile',390,844,true],['desktop',1100,740,false]]){
  const p=await b.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
  const wait=fn=>p.waitForFunction(fn,null,{timeout:110000});
  const action=()=>p.locator('#route-next').click();
  const shot=s=>p.screenshot({path:dir+'/'+tag+'-'+s+'.jpg',type:'jpeg',quality:92});
  const stats=()=>p.evaluate(()=>window.__tinyPlanetBench.stats());
  await p.evaluate(()=>window.viewCanvas=document.querySelector('canvas'));
  await p.locator('[data-stop="4"]').click();
  await wait(()=>__tinyPlanetBench.journey().reached);
  await p.waitForTimeout(550);
  await shot('castle');
  const castle=await stats();console.log(tag,castle);
  await p.locator('#home').click();
  await p.waitForTimeout(1250);
  await p.locator('[data-stop="0"]').click();
  await action();
  await wait(()=>__tinyPlanetBench.journey().roadProgress>.54);
  await shot('road');
  const pass=await stats();
  await wait(()=>{const j=__tinyPlanetBench.journey();return !j.road&&j.selected===4&&j.reached;});
  await p.waitForTimeout(660);
  await shot('arrival');
  await action();await wait(()=>__tinyPlanetBench.journey().roadProgress>.07);
  await p.mouse.move(width/2,height/2);await p.mouse.down();await p.mouse.move(width/2+42,height/2+10,{steps:7});await p.mouse.up();
  await p.waitForTimeout(800);
  assert(await p.evaluate(()=>{const j=__tinyPlanetBench.journey();return j.selected===-1&&!j.road&&viewCanvas===document.querySelector('canvas')}));
  assert.deepEqual(errors,[]);
  results.push({tag,width,height,castle,pass});
  await p.close();
 }
 }finally {fs.writeFileSync(dir+'/results.json',JSON.stringify(results,null,2));await b.close();server?.close();}
})().catch(e=>{console.error(e);server?.close();process.exitCode=1});
