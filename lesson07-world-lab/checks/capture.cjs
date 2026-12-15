// Local independent-browser visual and motion smoke test. Optional dependency: Playwright.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../dist'),dest=process.env.OUT||'/tmp/world-lab-review', exe=process.env.CHROMIUM_PATH;
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const s=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://localhost').pathname;if(u.endsWith('/'))u+='index.html';
 const file=path.join(root,u);
 if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('content-type',MIME[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({executablePath:exe,args:exe?['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']:[]});
fs.mkdirSync(dest,{recursive:true});
const log=[],url='http://127.0.0.1:'+s.address().port;
try{
 for(const phone of [true,false]){
  const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:960,height:610},deviceScaleFactor:1,isMobile:phone,hasTouch:phone});
  p.on('pageerror',e=>log.push({error:e.message}));p.on('console',m=>{if(m.type()==='error')log.push({error:m.text()})});
  await p.goto(url+'/?fixed=1');await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
  const frame=async(name)=>{await p.screenshot({path:path.join(dest,name+'.jpg'),type:'jpeg',quality:87,timeout:30000});log.push({name,...await p.evaluate(()=>__tinyPlanetBench.stats())});};
  await frame(phone?'orbit-phone':'orbit-desktop');
  await p.locator('#districts summary').click();
  await p.getByRole('button',{name:phone?/未来都市/:/童话王国/}).click();
  await p.evaluate(async()=>{for(let i=0;i<32;i++)await new Promise(requestAnimationFrame);});
  await frame(phone?'city-phone':'kingdom-desktop');
  if(!phone){
    for(const [lon,lat,zoom,label] of [[-169,-32,1.83,'volcano'],[169,68,1.6,'polar'],[101,-9,1.55,'sky']]){
      await p.evaluate(([x,y,z])=>__tinyPlanetBench.pose(x,y,z),[lon,lat,zoom]);
      await p.evaluate(async()=>{for(let i=0;i<30;i++)await new Promise(requestAnimationFrame);});
      await frame(label);
    }
  }
  await p.close();
 }
}finally{await browser.close();s.close();fs.writeFileSync(path.join(dest,'visual.json'),JSON.stringify(log,null,2));console.log(JSON.stringify(log));}
if(log.some(r=>r.error))process.exitCode=1;
})().catch(e=>{console.error(e);s.close();process.exitCode=1});
