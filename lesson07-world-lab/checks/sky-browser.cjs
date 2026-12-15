// On authorised local QA origin, verify ground → sky → sea → return in one canvas.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [target,dir='/tmp/sky-browser']=process.argv.slice(2);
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
  const ready=(field,value=true)=>p.waitForFunction(([field,value])=>window.__tinyPlanetBench?.journey()?.[field]===value,[field,value],{timeout:55000});
  await p.goto(url+'?fixed&perf=1');
  await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
  await p.addStyleTag({content:'#perf{display:none!important} .route{display:block!important;bottom:75px!important}'});
  const get=()=>p.evaluate(()=>({j:__tinyPlanetBench.journey(),stats:__tinyPlanetBench.stats(),c:document.querySelector('canvas').dataset.qa}));
  await p.evaluate(()=>document.querySelector('canvas').dataset.qa='same');
  const goto=i=>p.locator('#route-steps button').nth(i).click();
  const action=()=>p.locator('#route-next').click();
  await goto(3);await ready('reached');
  await p.evaluate(()=>{
   const samples=[];let prev=0;
   window.harborFrames=samples;
   const f=t=>{const q=window.__tinyPlanetBench,j=q.journey(),s=q.stats();
    if(prev)samples.push([t-prev,j.skyProgress,j.flying,s.calls,s.triangles]);prev=t;
    if(samples.length<1400)requestAnimationFrame(f);};
   requestAnimationFrame(f);
  });
  await action();await ready('flying');
  const sky=await get();assert.equal(sky.c,'same');assert(sky.stats.calls>0);
  await p.screenshot({path:dir+'/'+tag+'-harbor.jpg',type:'jpeg',quality:90});
  if(hasTouch){
   const d=await p.context().newCDPSession(p);const send=(type,touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints});
   for(const [type,pts] of [['touchStart',[{x:155,y:360,id:0},{x:235,y:360,id:1}]],['touchMove',[{x:134,y:360,id:0},{x:256,y:360,id:1}]],['touchMove',[{x:108,y:360,id:0},{x:282,y:360,id:1}]],['touchEnd',[]]])await send(type,pts);
  }else{
   await p.mouse.move(width/2,height/2);await p.mouse.wheel(0,-320);
   await p.mouse.down();await p.mouse.move(width/2+145,height/2+20,{steps:8});await p.mouse.up();
  }
  for(let i=0;i<12;i++)await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(ok)));
  const frames=await p.evaluate(()=>window.harborFrames.slice());
  await action();await ready('sky',false);
  assert.equal((await get()).j.selected,3);
  await goto(2);await ready('reached');await action();await ready('inside');
  assert.equal((await get()).c,'same');
  await goto(3);await ready('selected',3);await ready('reached');
  await action();await ready('flying');
  await p.locator('#home').click();await ready('selected',-1);
  assert.equal((await get()).j.sky,false);assert.deepEqual(errors,[]);
  results.push({tag,width,height,sky:sky.stats,frames});
  console.log(tag,sky.stats.backend,sky.stats.calls,sky.stats.triangles,'same canvas');
  await p.close();
 }
 }finally {fs.writeFileSync(dir+'/results.json',JSON.stringify(results));await b.close();server?.close();}
})().catch(e=>{console.error(e);server?.close();process.exitCode=1});
