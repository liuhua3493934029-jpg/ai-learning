// Deterministic offline bake of *the live model*. First frame, transparent WebGL
// canvas, no UI, no stars. Run sh build.sh before use. Requires Playwright.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const src=path.resolve(__dirname,'../dist');
const dst=path.resolve(__dirname,'../../dusk-photo/play/planet/nine.png');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:1094,height:1094},deviceScaleFactor:1,reducedMotion:'reduce'});
  p.on('pageerror',console.error);
  await p.route('**/*',r=>{
   const n=new URL(r.request().url()).pathname.replace(/\/$/,'/index.html'),f=path.resolve(src,'.'+n);
   if(!f.startsWith(src+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});
   return r.fulfill({body:fs.readFileSync(f),contentType:types[path.extname(f)]||'application/octet-stream'});
  });
  await p.addInitScript(()=>{
   // Capture with the original camera, light rig, render pass and antialiasing.
   const ctx=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(k,opts){
    return ctx.call(this,k,k==='webgl2'?{...opts,preserveDrawingBuffer:true}:opts);
   }
  });
  await p.goto('https://bake.test/');
  await p.waitForFunction(()=>document.body.dataset.ready==='true');
  const {url,stats}=await p.evaluate(()=>({url:document.querySelector('#view canvas').toDataURL('image/png'),stats:__tinyPlanetBench.stats()}));
  const png=Buffer.from(url.split(',')[1],'base64');
  if(png.length<100000||stats.triangles<130000)throw Error('Empty or incomplete render');
  fs.writeFileSync(dst,png);
  console.log({stats,bytes:png.length});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
