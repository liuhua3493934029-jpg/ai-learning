const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.json':'application/json','.woff':'font/woff','.mp3':'audio/mpeg'};
const [,,mode='normal',width='390',height='844']=process.argv;
const out=path.join(process.cwd(),'qa-'+mode+'-'+width);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--enable-webgl']});
 try{
 const p=await browser.newPage({viewport:{width:+width,height:+height},hasTouch:+width<900,isMobile:+width<900,deviceScaleFactor:1,reducedMotion:mode==='reduce'?'reduce':'no-preference'});
 p.on('pageerror',e=>console.log('ERROR',e));p.on('console',e=>{if(e.type()==='error')console.log(e.text())});
 await p.route('**/*',r=>{
 const url=new URL(r.request().url()),n=url.pathname.replace(/\/$/,'/index.html'),f=path.resolve(root,'.'+n);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){console.log('404',n);return r.fulfill({status:404,body:''})}
 return r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'});
 });
 await p.addInitScript(({mode})=>{
 if(window.parent===window){window.markers=[];window.failFirst=mode==='retry';}
 const ctx=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(k,a){
 if(k==='webgl2'){
 parent.markers.push({event:'gl-init',at:parent.performance.now(),phase:parent.document.body.dataset.planetPhase});
 if(parent.failFirst)return null;
 }
 return ctx.call(this,k,a);
 };
 if(window.parent===window){
 addEventListener('message',e=>{if(e.data?.channel==='nine-horizons')markers.push({event:e.data.event,at:performance.now()})});
 addEventListener('dusk:transition-ready',e=>markers.push({event:'ready',at:performance.now()}));
 }
 },{mode});
 const snap=async k=>{await p.screenshot({path:out+'/'+k+'.png'});console.log(k,await p.evaluate(()=>[Math.round(performance.now()),document.body.dataset.planetPhase,document.body.dataset.atlas]))};
 const wait=async fn=>p.waitForFunction(fn,null,{timeout:80000});
 await p.goto('https://preview.test/dusk-photo/play/#from-paper');
 await p.locator('#start').click();
 await wait(()=>document.body.dataset.lessonPaper==='offered');
 await p.locator('#lesson-sheet').click();
 await p.locator('#lesson-done').click();
 await p.locator('#lesson-return').click();
 await wait(()=>document.body.dataset.planetPhase==='presenting');
 await p.waitForTimeout(mode==='reduce'?105:685);await snap('palms');
 await wait(()=>document.body.dataset.planetPhase==='moving');
 if(mode!=='reduce'){await p.waitForTimeout(1350);await snap('push')}
 if(mode==='retry'){await wait(()=>!document.getElementById('atlas-retry').hidden);await snap('failure');await p.evaluate(()=>window.failFirst=false);await p.locator('#atlas-retry').click();}
 if(mode!=='retry'){
 await wait(()=>!document.getElementById('planet-farewell-subtitle').hidden);await snap('voice')}
 await wait(()=>document.body.dataset.atlas==='explore');
 await p.waitForTimeout(850);await snap('explore');
 const data=await p.evaluate(()=>markers);console.log(data);
 assert(data.some(x=>x.event==='gl-init')&&data.filter(x=>x.event==='gl-init').every(x=>x.phase==='settled'));
 const frame=p.frameLocator('#planet-atlas');await frame.locator('#atlas-replay').click();
 await wait(()=>document.body.dataset.shot==='S01'&&!document.querySelector('iframe'));await snap('replay');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
