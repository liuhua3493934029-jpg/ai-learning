// QA only. Run SCENES=1,5 SHOTS=4 TIER=6 OUT=mask.json node r2-mask.cjs path/to/dist
// Never compare frame timings from these diagnostic renders. Query defaults to six per neighbourhood.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const dirs=process.argv.slice(2);if(!dirs.length)throw Error('Pass one or two dist directories');
const env=process.env, view=(env.SCENES||'6,5,1').split(',').map(Number);


const out=env.OUT||'r2-mask.json';


const mime={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',json:'application/json'};
const cache=new Map(),results=[];
const server=http.createServer((req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),m=url.pathname.match(/^\/(\d+)\/(.*)$/);
 if(!m)throw Error();
 const dir=path.resolve(dirs[Number(m[1])]),f=path.resolve(dir,m[2]||'index.html');
 if(!f.startsWith(dir+path.sep))throw Error();
 if(!cache.has(f))cache.set(f,zlib.gzipSync(instrument(f)));
 res.setHeader('Content-Type',mime[path.extname(f).slice(1)]||'application/octet-stream');
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Encoding','gzip');res.end(cache.get(f));
 }catch(e){res.writeHead(404).end()}});

// Run only in a separate visual pass. No performance timings here. HTTP QA copy
// exposes actor instance ranges in memory, never edits the checkout.
// Test occlusion with actual geometry, original materials, scene, renderer and camera.
// A/B an offscreen render against one changed actor colour at a time. Diffs are
// materially visible (max channel Δ≥10/255). No DOM overlays, no measures of interest.
function instrument(f){
 let src=fs.readFileSync(f);
 if(f.endsWith('/atlas.js'))src=src.toString().replace('start=performance.now();begin();','window.__qa={renderer,T,scene,camera,world,time:()=>t};start=performance.now();begin();');
 if(f.endsWith('/harbor-life.js')){
   src=src.toString()
      .replace('const bounce=.32', 'window.__port={root,props,audit:[{start:count,kind:"courier"}]};const bounce=.32')
      .replace('// Receiving window opens','window.__port.audit[0].end=count;// Receiving window opens')
      .replace('part(ink,hinge-.102', 'window.__port.audit.push({start:count,end:count+3,kind:"receiver"});part(ink,hinge-.102');
 }
 if(f.endsWith('/life/runtime.js')){
  src=src.toString().replace('cell.rig=makeRig(cell,palette);return cell;',`
   cell.rig=makeRig(cell,palette);cell.audit=[];
   for(const kind of ['person','socialPerson']){
     const original=cell.rig[kind];if(!original)continue;
     cell.rig[kind]=(...args)=>{
       const start=cell.box.count, result=original(...args);
       cell.audit.push({start,end:cell.box.count,kind});
       return result;
     };
   }
   return cell;`)
  .replace('c.action=c.scene.step','c.audit=[];c.action=c.scene.step')
  .replace('return {update,sleep,data,dispose','window.__cells=cells;return {update,sleep,data,dispose');
 }
 return src;
}
async function readMasks(){
 const {renderer,T,scene,camera,time}=window.__qa;
 const cells=window.__cells.filter(c=>c.active&&c.audit.length);
 const mesh=scene.getObjectByName('世界生活 · box');
 if(window.__port?.root.visible)cells.push({
  scene:{id:'harbor-delivery'},box:{offset:0},audit:__port.audit,mesh:__port.props,lod:null
 });
 const W=390,H=844;
 const panels=[...document.querySelectorAll('.mast,#finder,#districts,#fieldnote,.route,.controls,.legend,#ambient-sound')].filter(el=>el.checkVisibility()).map(el=>el.getBoundingClientRect());
 let underUI=0;
 const target=new T.WebGLRenderTarget(W,H);
 target.texture.colorSpace=T.SRGBColorSpace;
 const saved=renderer.getRenderTarget();renderer.setRenderTarget(target);
 function render(buf){renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,W,H,buf)}
 const base=new Uint8Array(W*H*4),tmp=new Uint8Array(W*H*4);render(base);render(tmp);
 if(!tmp.every((v,i)=>v===base[i]))throw Error('unreliable reference render');
 const output=[];
 for(const c of cells){
  for(const [i,a] of c.audit.entries()){
   const start=3*(c.box.offset+a.start),end=3*(c.box.offset+a.end),attr=(c.mesh||mesh).instanceColor;
   const savedRGB=attr.array.slice(start,end);
   for(let k=start;k<end;k+=3){attr.array[k]=3;attr.array[k+1]=0;attr.array[k+2]=3}
   attr.needsUpdate=true;render(tmp);
   attr.array.set(savedRGB,start);attr.needsUpdate=true;
   underUI=0;let left=W,top=H,right=-1,bottom=-1,pixels=0;
   for(let k=0;k<tmp.length;k+=4){
     if(Math.max(Math.abs(tmp[k]-base[k]),Math.abs(tmp[k+1]-base[k+1]),Math.abs(tmp[k+2]-base[k+2]))<10)continue;
     const x=(k/4)%W,y=H-1-Math.floor(k/(W*4));
     if(panels.some(r=>x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom))underUI++;
     left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);pixels++;
   }
   output.push({cell:c.scene.id,order:i,kind:a.kind,lod:c.lod,pixels,underUI,bounds:pixels?[left,top,right,bottom]:null});
  }
 }
 renderer.setRenderTarget(saved);target.dispose();
 return {worldTime:time(),output};
}
(async()=>{
 while(fs.existsSync("wait-for-ab")) await new Promise(r=>setTimeout(r,500));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:'+server.address().port+'/0/?social='+(env.TIER||6)+'&wave='+(env.WAVE||2));await page.waitForFunction(()=>document.body.dataset.ready==='true');
 for(const stop of view){
   if((await page.getAttribute('#route-toggle','aria-expanded'))==='false')await page.locator('#route-toggle').tap();await page.locator('#route-steps button').nth(stop).tap();
   await page.waitForFunction(i=>__tinyPlanetBench.journey().selected===i&&__tinyPlanetBench.journey().reached,stop);
   if(await page.getAttribute('#route-toggle','aria-expanded')==='true')await page.locator('#route-toggle').tap();
   await page.waitForTimeout(1500);
   if(env.ZOOM){for(let z=0;z<+env.ZOOM;z++){await page.locator('#in').tap();await page.waitForTimeout(350)} await page.waitForTimeout(1500);}
   for(let i=0;i<+(env.SHOTS||4);i++){
     const shot=await page.evaluate(readMasks);results.push({stop,...shot});console.log(stop,JSON.stringify(shot));
     fs.writeFileSync(out,JSON.stringify(results,null,1));
     await page.screenshot({path:out+'-'+stop+'-'+i+'.png'});
     if(i+1<+(env.SHOTS||4))await page.waitForTimeout(+env.GAP||1800);
   }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

