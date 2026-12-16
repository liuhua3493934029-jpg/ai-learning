// Run after build.sh with Playwright and CHROMIUM_PATH available.
// Resolves this checkout's actual entry without a development server.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const dir=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]||'out-rides');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
 try{
  for(let [width,height,mobile] of [[390,844,true],[1200,780,false],[320,568,true]]){
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
   p.setDefaultTimeout(28000);p.on('pageerror',e=>console.error(e.message));
   await p.route('https://planet.test/**',r=>{
    const pathname=new URL(r.request().url()).pathname.replace(/\/$/,'/index.html');
    const file=path.resolve(dir,'.'+pathname);
    if(!file.startsWith(dir+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''});
    return r.fulfill({path:file});
   });
   await p.goto('https://planet.test/');
   await p.waitForFunction(()=>document.body.dataset.ready==='true');
   const shot=(key)=>p.screenshot({path:out+'/'+width+'-'+key+'.png'});
   const click=css=>mobile?p.locator(css).tap():p.locator(css).click();
   const seats=width===390?['rail','boat','air','rail','air']:['air'];
   await shot('free');
   for(const [i,m] of seats.entries()){
    await click('[data-locate="'+m+'"]');
    const label=i+'-'+m;
    const here=()=>p.evaluate(()=>{let q=document.querySelector('#find-pin'),r=q.getBoundingClientRect();return {name:q.textContent,x:r.x+r.width/2,y:r.y+r.height+30,hidden:q.hidden}});
    await p.waitForFunction(()=>!document.querySelector('#find-pin').hidden);
    await p.waitForTimeout(720);
    await shot(label+'-find');
    let q=await here();console.log(width,label,q);
    if(q.hidden){await p.waitForFunction(()=>!document.querySelector('#find-pin').hidden);q=await here()}
    if(mobile)await p.touchscreen.tap(q.x,q.y);else await p.mouse.click(q.x,q.y);
    await p.waitForFunction(m=>{const r=__tinyPlanetBench.ride();return r.mode===m&&r.phase==='seated'},m);
    console.log('boarded',await p.evaluate(()=>__tinyPlanetBench.ride().id));await shot(label+'-board');
    if(i===2||width===1200){
      for(let j of [1,2]){await click('[data-seat="'+j+'"]');await p.waitForFunction(j=>__tinyPlanetBench.ride().view===j&&__tinyPlanetBench.ride().phase==='seated',j);await shot(label+'-seat'+j);}
    }
    await click('#ride-exit');await p.waitForFunction(()=>__tinyPlanetBench.ride().phase==='free');
   }
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
