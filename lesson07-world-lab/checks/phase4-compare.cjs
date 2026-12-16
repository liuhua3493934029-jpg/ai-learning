// Same CSS viewport, routed camera, pose settling, and unchanged chrome; different event clocks.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const [base,newer,out]=process.argv.slice(2);
const roots={base,newer};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});fs.mkdirSync(out,{recursive:true});const report=[];
try{for(const tag of ['base','newer']){
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));const root=path.resolve(roots[tag]);
  await p.route('http://atlas.test/**',r=>{const u=new URL(r.request().url()).pathname,file=path.resolve(root,'.'+(u==='/'?'/index.html':u));
    return file.startsWith(root+path.sep)&&fs.existsSync(file)?r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]}):r.fulfill({status:404});});
  await p.goto('http://atlas.test/');await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:45000});
  await p.addStyleTag({content:'#ambient-sound{visibility:hidden}'}); // Match the images without the new optional control.
  for(const [name,id] of [['orbit',-1],['harbor',0],['kingdom',4],['canal',5],['future',1],['reef',2]]){
    if(id>=0){if(await p.locator('#route-toggle').getAttribute('aria-expanded')!=='true')await p.locator('#route-toggle').tap();await p.locator('[data-stop="'+id+'"]').tap();
      await p.waitForFunction(n=>{const v=__tinyPlanetBench.journey();return v.selected===n&&v.reached},id,{timeout:30000});await p.locator('#route-toggle').tap();}
    await p.evaluate(async()=>{for(let i=0;i<20;i++)await new Promise(requestAnimationFrame);});
    await p.screenshot({path:path.join(out,tag+'-'+name+'.jpg'),type:'jpeg',quality:91,timeout:45000});
    const state=await p.evaluate(()=>({j:__tinyPlanetBench.journey(),r:__tinyPlanetBench.ride().camera,s:__tinyPlanetBench.stats()}));
    report.push({tag,name,view:state.r,j:state.j,draws:state.s.calls,triangles:state.s.triangles,backend:state.s.backend});
    console.log(tag,name,state.s.calls,state.s.triangles);
  }
  if(errors.length)throw Error(errors.join('; '));await p.close();
}}
finally {fs.writeFileSync(path.join(out,'poses.json'),JSON.stringify(report,null,2));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
