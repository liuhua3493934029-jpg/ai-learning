// Independent ride QA. node ride.cjs <repo> mobile|desktop|small <tag> rail,boat,air [frames per seat]
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),crypto=require('crypto');
const [root,view='mobile',tag='ride',selection='rail,boat,air',N=24]=process.argv.slice(2);
const dir=path.resolve(root,'lesson07-world-lab','dist');
const [width,height,mobile]=view==='desktop'?[1100,740,false]:view==='small'?[320,568,true]:view==='landscape'?[844,390,true]:[390,844,true];
const out='test-'+tag+'-'+view, log={view,width,height,selection,N,errors:[],shots:[],checks:[],memory:[],samples:[],manifest:{}};
fs.mkdirSync(out,{recursive:true});
const save=()=>fs.writeFileSync(out+'/results.json',JSON.stringify(log,null,1));
const check=(label,value,detail)=>{log.checks.push({label,value,detail});console.log(value?'OK':'FAIL',label,JSON.stringify(detail)?.slice(0,220));save()};
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ogg':'audio/ogg','.wav':'audio/wav','.mp3':'audio/mpeg'};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||path.resolve("chrome/chromium"),args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
 try{
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(13500); p.on('pageerror',e=>log.errors.push(e.message)); p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text())});
  await p.route('**/*',r=>{const name=new URL(r.request().url()).pathname.replace(/\/$/,'/index.html'),f=path.resolve(dir,'.'+name);if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){log.errors.push('404 '+name);return r.fulfill({status:404,body:''})}
    const body=fs.readFileSync(f);log.manifest[name]=[body.length,crypto.createHash('sha256').update(body).digest('hex')];return r.fulfill({body,contentType:mime[path.extname(name)]||'application/octet-stream'})});
  const c=await p.context().newCDPSession(p);
  await p.goto('https://qa.test/?bench=1');
  await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:60000});
  await p.evaluate(()=>{window.B=__tinyPlanetBench;window.R=()=>B.ride();window.J=()=>B.journey();window.ok=(x,y)=>x>12&&x<innerWidth-12&&y>12&&y<innerHeight-12&&document.elementFromPoint(x,y)?.tagName==='CANVAS';window.find=(kind,visible=true)=>{const r=B.ride(true);return r.subjects.filter(s=>s.mode===kind&&!!s.visible===visible&&ok(s.x,s.y)&&(!visible?!r.subjects.some(a=>a.visible&&Math.hypot(a.x-s.x,a.y-s.y)<40):true)).sort((a,b)=>Math.hypot(a.x-innerWidth/2,a.y-innerHeight/2)-Math.hypot(b.x-innerWidth/2,b.y-innerHeight/2))[0]}});
  const frames=count=>p.evaluate(async count=>{for(let i=0;i<count;i++)await new Promise(requestAnimationFrame)},count);
  const state=()=>p.evaluate(()=>({r:B.ride(true),j:J(),s:B.stats()}));
  const shot=async name=>{let s=await state();log.shots.push({name,...s});console.log('shot',name,s.r.phase,s.r.mode,s.r.id,s.r.view,s.s.calls,s.s.triangles);await p.screenshot({path:out+'/'+name+'.png'});save()};
  const mem=async when=>{await c.send('HeapProfiler.collectGarbage');let m={when,...await c.send('Runtime.getHeapUsage'),...await c.send('Memory.getDOMCounters'),...await state()};log.memory.push(m);console.log('gc',when,m.usedSize,m.nodes,m.jsEventListeners,m.s.geometries);save()};
  const sample=async(name,n)=>{let l=await p.evaluate(async n=>{const next=()=>new Promise(requestAnimationFrame),rows=[];let time=await next(),cam=R().camera;
   for(let i=0;i<n;i++){let now=await next(),r=R(),s=B.stats(),C=r.camera,q=C.quaternion,P=C.position;
    let angle=2*Math.acos(Math.min(1,Math.abs(q.reduce((t,v,i)=>t+v*cam.quaternion[i],0))))*180/Math.PI;
    let move=Math.hypot(...P.map((v,i)=>v-cam.position[i]));
    rows.push({dt:+(now-time).toFixed(1),angle:+angle.toFixed(3),move:+move.toFixed(4),radius:+Math.hypot(...P).toFixed(3),mode:r.mode,id:r.id,phase:r.phase,view:r.view,calls:s.calls,tris:s.triangles});
    time=now;cam=C;
   }return rows},n);
   const pct=(k,f)=>l.map(r=>r[k]).sort((a,b)=>a-b)[Math.ceil(l.length*f)-1];
   const brief={name,n:l.length,fps:+(1000*l.length/l.reduce((t,r)=>t+r.dt,0)).toFixed(2),p50:pct('dt',.5),p95:pct('dt',.95),p99:pct('dt',.99),over50:l.filter(r=>r.dt>50).length,drawPeak:pct('calls',1),triPeak:pct('tris',1),angleMax:pct('angle',1),moveMax:pct('move',1),minRadius:pct('radius',.00001)};
   log.samples.push({brief,rows:l});console.log('sample',JSON.stringify(brief));save();
   check(name+' stable seat',l.every(r=>r.angle!==null&&r.angle<25&&r.radius>9.5&&r.move<1&&r.phase==='seated'&&r.id===l[0].id));
  };
  const touch=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
  const tap=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const click=sel=>p.locator(sel)[mobile?'tap':'click']({timeout:4200});
  const fold=async closed=>{let b=p.locator('#route-toggle');if(await b.isVisible()&&await b.getAttribute('aria-expanded')===String(closed))await click('#route-toggle')};
  const drag=async(x,y,dx=54,dy=21)=>{if(mobile){await touch('touchStart',[{id:1,x,y}]);for(let i=1;i<=6;i++)await touch('touchMove',[{id:1,x:x+dx*i/6,y:y+dy*i/6}]);await touch('touchEnd')}else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up()}await frames(5)};
  const pinch=async(x,y)=>{if(mobile){const points=d=>[{id:1,x:x-d,y},{id:2,x:x+d,y}];await touch('touchStart',points(26));for(let i=1;i<=6;i++)await touch('touchMove',points(26+4*i));await touch('touchEnd')}else{await p.mouse.move(x,y);await p.mouse.wheel(0,-400)}await frames(7)};
  const choose=async(kind)=>{let target=await p.evaluate(kind=>find(kind),kind);if(target)return target;
   for(let q of ({rail:[[109,45,2.5],[159,64,3],[-101,47,2],[99,-38,2.4],[77,43,1.2]],boat:[[15,-21,1.25],[21,-41,2.45],[0,0,1.8]],air:[[103,5,1.7],[150,-49,1.7],[89,-22,1.5]]})[kind]){
    await p.evaluate(args=>B.pose(...args),q);await frames(35);
    target=await p.evaluate(kind=>find(kind),kind);if(target)return target;
   }return null;
  };
  const wait=async(test,arg)=>p.waitForFunction(test,arg,{timeout:18000});
  const exit=async()=>{if((await state()).r.phase==='free')return;await click('#ride-exit');await wait(()=>R().phase==='free');await frames(4)};
  const start=async(kind)=>{for(let attempt=0;attempt<3;attempt++){let target=await choose(kind);if(!target)return false;console.log('target',JSON.stringify(target).slice(0,100));await tap(target.x,target.y);await frames(3);let r=(await state()).r;
   if(r.mode===kind){await wait(()=>R().phase==='seated');let seated=(await state()).r;check(kind+' seat id matches',seated.id===target.id,[target.id,seated.id]);return true}
   if(r.mode)await exit();
   }return false
  };
  log.renderer=(await state()).s.backend;log.browser=b.version();console.log(log.renderer);await fold(true);await frames(10);await mem('start');await shot('free');
  if(selection.includes('gesture')){
   let hidden=await p.evaluate(()=>find('rail',false)||find('air',false)||find('boat',false));if(hidden){await tap(hidden.x,hidden.y);await frames(5);check('occluded object rejected',(await state()).r.phase==='free',hidden);await exit()}else console.log('no hidden sample');
   let target=await choose('rail');if(target){await drag(target.x,target.y,target.x>width*.5?-52:52);check('drag on train not boarding',(await state()).r.phase==='free',target);await exit()}
   await pinch(width*.5,height*.5);check('pinch not boarding',(await state()).r.phase==='free');await exit();
  }
  for(const [index,kind] of selection.split(',').entries()){
   if(!['rail','boat','air'].includes(kind))continue;
   const key=index+'-'+kind;
   await fold(true);let ok=await start(kind);check(key+' board',ok);if(!ok){await shot(key+'-failed');continue}
   await frames(5);await shot(key+'-chase');
   const views=await p.evaluate(()=>[...document.querySelectorAll('[data-seat]')].filter(e=>e.offsetWidth).map(e=>+e.dataset.seat));
   if(kind==='rail')check(key+' 3 views',new Set(views).size===3,views);
   for(let v of views){
    if((await state()).r.view!==v){await click('[data-seat="'+v+'"]');await wait(v=>R().phase==='seated'&&R().view===v,v)}
    await frames(4);await shot(key+'-'+v);await sample(key+'-'+v,Number(N));
    const before=(await state()).r;
    await drag(width*.5,height*.5);const after=(await state()).r;check(key+'-'+v+' drag',before.id===after.id&&after.phase==='seated'&&after.camera.quaternion.some((x,i)=>Math.abs(x-before.camera.quaternion[i])>.001));await shot(key+'-'+v+'-look');
   }
   await exit();await shot(key+'-return');await mem(key+'-return');
  }
  if(selection.includes('local')||selection.includes('special')){
   const trigger=async(id,n)=>{
    const target=await p.evaluate(id=>B.ride(true).subjects.filter(a=>a.mode==='local'&&(a.id===id||a.id.startsWith(id+'-'))&&ok(a.x,a.y)).sort((a,b)=>Number(b.visible)-Number(a.visible))[0],id);
    if(!target){check(id+' screen target',false,(await state()).r.subjects?.filter(a=>a.id.includes(id)));await shot(id+'-miss');return}
    await tap(target.x,target.y);await frames(7);let r=(await state()).r;
    check(id+' tap',r.phase==='free'&&r.active===target.id,[target.id,target.x,target.y,target.visible,r.active,r.phase]);
    await frames(8);await shot(id+'-event');
    if(r.mode)await exit()
   };
   for(let [id,n] of [['port',0],['kingdom',4],['future',1],['east',5],['polar',6],['desert',7],['volcano',8],['reef',2],['sky',3]]){
    if(selection.includes('special')&&n!==2&&n!==3)continue;await fold(false);await click('[data-stop="'+n+'"]');await wait(n=>J().selected===n&&J().reached,n);await frames(5);
    if(n===2||n===3){await click('#route-next');await wait(n=>n===2?J().inside:J().flying,n);await frames(25)}
    await fold(true);await frames(4);if(n===2){
      for(let i=0;i<13;i++){
       const q=(await state()).r.subjects.find(a=>a.id===id);
       if(q.visible&&q.x>28&&q.x<width-28&&q.y>90&&q.y<height-90)break;
       await drag(width*.5,height*.5,64,0);await frames(9);
      }
    }
    await trigger(id,n);
    if(n===3)await trigger('skymail',n);
    if(n===2||n===3){await p.locator('canvas').focus();await p.keyboard.press('Escape');await wait(()=>!J().sky&&!J().diving);await frames(5)}
   }
   for(let [id,q] of [['comet',[-34,-27,3.6]],['cove',[26,-24,3.6]]]){
    await p.evaluate(q=>B.pose(...q),q);await frames(45);await trigger(id,-1);
   }
  }
  if(selection.includes('cycle')){
   for(let i=0;i<4;i++){let ok=await start('rail');if(!ok){check('repeat boarding',false);break}await exit();await mem('cycle-'+i)}
  }
  check('runtime errors',!log.errors.length,log.errors);
  log.complete=true;
 }finally{save();await b.close()}
})().catch(e=>{log.errors.push(String(e));save();console.error(e);process.exitCode=1});

