// Independent Android-sized WebGL interaction regression. After build.sh:
// CHROMIUM_PATH=... node phase4-pickpoint-touch.cjs /path/to/dist /path/to/report.json
// Primary routing uses regular buttons. Hidden/partly occluded targets can
// use diagnostic focus, but interactions are always real Playwright touch.
const {chromium,devices}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../dist'));
const out=path.resolve(process.argv[3]||'/tmp/phase4-touch-report.json');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const view=process.env.NARROW?{width:320,height:568}:{width:390,height:844};
const origin='http://nine-regression.test/';
const ground=[
 ['port',0,[-10,7.5]],['port-east',0,[10,8.6]],['port-span',0,[0,8]],
 ['future',1,[73,-31]],['reef',2,[2,-38]],
 ['kingdom',4,[-72,23]],['east',5,[73,32]],['east-north',5,[71,40]],
 ['polar',6,[169,68]],['desert',7,[128,-47]],['volcano',8,[-168,-32]],
 ['sky',3,[101,-9]],['skymail',3,[101,-9]],
 ['comet',null,[-34,-27]],['comet-south',null,[8,-74]],
 ['cove',null,[26,-24]],['cove-west',null,[155,-40]],['cove-south',null,[-108,-39]]
];
const text='今晚，红桥下的水很静。你的飞艇从海里飞过去了。我朝水里挥了挥手。你在天上看见了吗？';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
   args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
 const summary={viewport:view,environment:'Android touch and user-agent emulation / Chromium SwiftShader, not phone hardware',targets:[],crossings:[],errors:[]};
 const mobile={...devices['Pixel 7'],viewport:view,deviceScaleFactor:1};
 const p=await b.newPage(mobile);
 p.on('pageerror',e=>summary.errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')summary.errors.push(m.text());});
 const c=await p.context().newCDPSession(p);
 const wait=(pred,arg,time=22000)=>p.waitForFunction(pred,arg,{timeout:time,polling:110});
 const start=Date.now();
 const set=(spec)=>fs.writeFileSync(out,JSON.stringify({...summary,elapsedMs:Date.now()-start,...(spec||{})},null,2));
 const tap=async(x,y)=>p.touchscreen.tap(Math.round(x),Math.round(y));
 const route=p.locator('#route-toggle'), next=p.locator('#route-next');
 const nav=async(on)=>{if((await route.getAttribute('aria-expanded')==='true')!==on)await route.tap();};
 const state=()=>p.evaluate(()=>{const b=__tinyPlanetBench;const r=b.ride();return {j:b.journey(),r,modal:document.querySelector('#sky-letter[open]')?.dataset.phase??null,backend:b.stats().backend};});
 const focus=async(lon,lat,zoom)=>{await p.evaluate(([a,b,z])=>__tinyPlanetBench.pose(a,b,z),[lon,lat,zoom]);await p.waitForTimeout(1500);};
 const go=async idx=>{
   await nav(true);await p.locator('[data-stop="'+idx+'"]').tap();
   await wait(i=>{const s=__tinyPlanetBench.journey();return s.selected===i&&s.reached&&!s.sky&&!s.diving;},idx);
   await nav(false);
 };
 const fly=async()=>{
   if((await state()).j.flying)return;
   await go(3);await nav(true);await next.tap();await wait(()=>__tinyPlanetBench.journey().flying);await nav(false);
 };
 const pinch=async(x,y,delta=38)=>{
  const send=(type,spread)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-spread,y,id:0},{x:x+spread,y,id:1}]});
  await send('touchStart',32);for(let k=1;k<=5;k++)await send('touchMove',32+delta*k/5);await send('touchEnd');
 };
 async function drag(x,y){
  const send=(type,u,v)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:u,y:v,id:0}]});
  await send('touchStart',x,y);await send('touchMove',x+25,y-16);await send('touchMove',x+44,y-20);await send('touchEnd');
 }
 const target=id=>p.evaluate(id=>{const {subjects}=__tinyPlanetBench.ride(),v=subjects.find(o=>o.id===id);
   return v?{...v,element:document.elementFromPoint(v.x,v.y)?.tagName}:null},id);
 const clearModal=async()=>{
  const q=p.locator('#sky-letter');
  if(await q.evaluate(m=>m.open)){
    if(await p.locator('#letter-skip').isVisible())await p.locator('#letter-skip').tap();
    else await p.locator('#letter-close').tap();
    await wait(()=>!document.querySelector('#sky-letter').open);
  }
 };
 const rootShot=async name=>p.screenshot({path:path.join(path.dirname(out),name+'.jpg'),type:'jpeg',quality:88,timeout:45000});
 // A diagnostic provides a coordinate only. If any on-screen point is
 // occluded by real UI, we never dispatch an off-canvas “success” touch.
 async function trigger(id,change=[]){
   const before=await state(),initial=await target(id);
   const tried=[];
   if(!initial?.visible||initial.r<(id==='reef'?3:1.5))return {ok:false,reason:'not visible/small',point:initial,tried};
   const r=Math.min(13,Math.max(4,initial.r*.43));
   const offsets=change.length?change:[[0,0],[-r,0],[r,0],[0,-r],[0,r],[-r,-r],[r,r]];
   for(const [dx,dy] of offsets){
     const q=await target(id);if(!q?.visible)continue;
     const x=q.x+dx,y=q.y+dy;
     if(!await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName==='CANVAS',{x,y}))continue;
     await tap(x,y);
     await p.waitForTimeout(210);
     const a=await state();
     tried.push({x:Math.round(x),y:Math.round(y),active:a.r.active,modal:a.modal,ride:a.r.id});
     if((id==='skymail'||id==='skymail-flight')&&a.modal || a.r.active===id && a.r.active!==before.r.active)
       return {ok:true,point:q,tried};
     if(a.r.id) {
       await p.locator('#ride-exit').tap();
       await wait(()=>__tinyPlanetBench.ride().phase==='free');
     }
     if(a.modal)await clearModal();
   }
   return {ok:false,point:initial,reason:'no matching effect after real touch',tried};
 }
 const add=(name,ok,observations)=>{summary.crossings.push({name,ok,observations});console.log('CROSSING',name,ok);set();};
 async function readLetter(){
   await wait(()=>document.querySelector('#sky-letter[open][data-phase=reading]'));
   const line=await p.locator('#sky-letter p').textContent(),sig=await p.locator('#sky-letter footer').textContent();
   return {line,sig,expected:line===text&&sig==='潮汐邮港 · 守灯人'};
 }
 try{
  await p.route(origin+'**',r=>{
    const u=new URL(r.request().url()).pathname;
    const f=path.resolve(dir,'.'+(u==='/'?'/index.html':u));
    return f.startsWith(dir+path.sep)&&fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:mime[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404});});
  await p.goto(origin+(process.env.QUERY||''));
  await wait(()=>document.body.dataset.ready==='true',null,45000);
  summary.backend=(await state()).backend;
  let guide=-1;
  const selected=process.env.ONLY?.split(',');
  for(const [id,idx,where] of ground){
   if(selected&&!selected.includes(id))continue;
   const row={id,guide:idx,result:'unexecuted',attempts:[]};
   try{
    if(id==='reef'||(idx!==null&&guide!==idx)){
     await go(idx);guide=idx;
     if(id==='sky')await fly();
    }
    if(idx===null){
      guide=-1;await focus(...where,3.2);
      row.attempts.push({kind:'assisted',...await trigger(id)});
    }else row.attempts.push({kind:'normal-route',...await trigger(id)});
    if(!row.attempts.some(x=>x.ok)&&id!=='sky'&&id!=='skymail'){
     guide=-1;
     for(const [ox,oy,zoom] of [[0,0,3.4],[-7,-4,3.9],[8,-9,4.25],[0,8,4.12]]){
       await focus(where[0]+ox,where[1]+oy,zoom);
       const a={kind:'assisted',look:[where[0]+ox,where[1]+oy,zoom],...await trigger(id)};
       row.attempts.push(a);if(a.ok)break;
     }
    }
    row.result=row.attempts.some(x=>x.ok)?'touched-verified':'failed';
    if(row.result==='touched-verified'&&id==='skymail'){
     row.letter=await readLetter();if(!row.letter.expected)row.result='failed-text';
     await rootShot('letter-'+view.width);
     await clearModal();
     const after=await state();row.restored=after.j.flying&&after.r.phase==='free'&&after.modal===null;
     if(!row.restored)row.result='failed-return';
    }
   }catch(e){row.result='error';row.error=String(e.message);await clearModal().catch(()=>{});}
   summary.targets.push(row);set();console.log('POINT',id,row.result,row.attempts.at(-1)?.kind);
  }
  if(!process.env.PICKPOINTS_ONLY){
   try{
    await fly();await go(2);
    const old=await state();
    const mark=await target('reef');
    await rootShot('reef-surface-'+view.width);
    await pinch(view.width*.5,view.height*.48);
    await p.waitForTimeout(610);
    const after=await state();const afterMark=await target('reef');
    add('sky-to-reef / normal pinch remains on surface',!after.j.diving && !!mark?.visible,{old:old.j,after:after.j,point:mark,afterPoint:afterMark});
    await go(2);await nav(true);
    const n=await next.textContent();
    if(n.includes('潜')){
      await next.tap();await wait(()=>__tinyPlanetBench.journey().inside);
      await nav(false);
      const deep=await trigger('reef');
      add('explicit old depth and deep bell',deep.ok,{...deep,view});
      await rootShot('reef-depth-'+view.width);
      await nav(true);await next.tap();await wait(()=>!__tinyPlanetBench.journey().diving);await nav(false);
      add('depth exit returns to free camera',!(await state()).j.diving,{state:(await state()).j});
    }else add('shoal variant has no independent depth',n.includes('天空港'),{label:n});
   }catch(e){add('sky–reef transitions',false,{error:e.message});}
   try{
    await go(3);await wait(()=>__tinyPlanetBench.ride().subjects.some(x=>x.id==='skymail-flight'&&x.visible&&x.r>5),null,18000);
    const m=await target('skymail-flight');
    await drag(m.x,m.y);
    const a=await state();
    add('drag across flying letter does not open reader',!a.modal,{point:m,after:a.modal});
    await go(3);await wait(()=>__tinyPlanetBench.ride().subjects.some(x=>x.id==='skymail-flight'&&x.visible&&x.r>5),null,17000);
    const flight=await trigger('skymail-flight');
    const words=flight.ok?await readLetter():null;
    await clearModal();
    add('flying letter tap before ascent',flight.ok&&words?.expected,{flight,words,state:(await state()).j});
   }catch(e){add('flying letter',false,{error:e.message});}
  }
  summary.completed=true;set();
  if(summary.targets.some(r=>!r.result.startsWith('touched-verified'))||summary.crossings.some(r=>!r.ok)||summary.errors.length)process.exitCode=1;
 }catch(e){set({fatal:String(e.stack||e)});throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
