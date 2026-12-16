// Screenshot a frozen world clock but use the actual atlas, orbit, meshes,
// routes and animations. Optional OUT and CHROMIUM_PATH. Run after build.sh.
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist'),out=process.env.OUT||'/tmp/phase4-route-links-shots';
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 let u=new URL(req.url,'http://localhost').pathname;
 if(u.endsWith('/'))u+='index.html';
 const file=path.join(dist,u);
 if(!file.startsWith(dist+'/')||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('content-type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');
 let source=fs.readFileSync(file);
 if(u==='/atlas.js')source=source.toString().replace('if(!paused)t+=ms/1000;',
   'if(Number.isFinite(window.__testStamp))t=window.__testStamp;else if(!paused)t+=ms/1000;');
 if(u==='/life/index.js'&&!source.includes('routeLinkScenes')){
  source="import {routeLinkScenes} from './route-links.js';\n"+source.toString().replace('...harborScenes,','...routeLinkScenes(options.rails),...harborScenes,');
 }
 res.end(source);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[390,844],[900,690]]){
   const mobile=width<height,errors=[];
   const p=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const click=s=>p.locator(s)[mobile?'tap':'click']();
   const wait=fn=>p.waitForFunction(fn,null,{timeout:40000});
   const focus=(point)=>p.evaluate(a=>__tinyPlanetBench.pose(...a),point);
   const stamp=t=>p.evaluate(t=>{window.__testStamp=t},t);
   const shot=name=>p.screenshot({path:path.join(out,width+'-'+name+'.png')});
   const route=async i=>{await click('#route-toggle');await click('#route-steps button:nth-child('+(i+1)+')');await wait(()=>__tinyPlanetBench.journey().reached);await click('#route-toggle');};
   const state=()=>p.evaluate(()=>[__tinyPlanetBench.life().cells.filter(c=>c.id.startsWith('parcel-')),__tinyPlanetBench.stats().backend]);
   const stable=()=>p.evaluate(async()=>{for(let i=0;i<23;i++)await new Promise(requestAnimationFrame)});
   await p.goto(url);await wait(()=>document.body.dataset.ready==='true');
   await stamp(14.85);
   await route(1);await stable();await shot('future-normal');
   await focus([88.50,-34,3.6]);await stable();
   let [cells,backend]=await state();
   assert(cells.some(c=>c.action==='load'));await shot('load');
   await stamp(19.9);await focus([101.9,-40,3.5]);await stable();
   [cells]=await state();assert(cells.some(c=>c.action==='train'));await shot('carry');
   await stamp(25.6);await route(7);await stable();await shot('desert-normal');
   await focus([119,-45,3.75]);await stable();
   [cells]=await state();assert(cells.some(c=>c.action==='receive'));await shot('receive');
   await stamp(28.1);await stable();
   [cells]=await state();assert(cells.some(c=>c.action==='delivered'));await shot('delivered');
   assert.deepEqual(errors,[]);
   console.log(width,backend,'load/carry/receive/delivered observed in the live world');
   await p.close();
  }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
