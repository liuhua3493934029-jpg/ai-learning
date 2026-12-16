// Run from lesson07-world-lab after build.sh. Optional CHROMIUM_PATH, OUT.
// Browser controls and ray taps, not a human test of natural discovery.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.OUT||'/tmp/sea-ab',dist=path.resolve(__dirname,'../dist');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader']});
  const results=[];
  try{
    for(const [width,height] of (process.env.SHORT?[[390,844]]:[[390,844],[320,568],[844,390]])){
      for(const mode of (process.env.SHORT?['shoal','dive']:['legacy','shoal','dive'])){
        const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
        await p.route('**/*',async r=>{
          const pathname=new URL(r.request().url()).pathname;
          const file=path.join(dist,pathname==='/'?'index.html':pathname);
          if(!file.startsWith(dist+path.sep)||!fs.existsSync(file))return r.fulfill({status:404});
          return r.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]});
        });
        await p.goto('http://127.0.0.1/?ocean='+mode);
        await p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:35000});
        const name=width+'-'+mode,shot=k=>p.screenshot({path:path.join(out,name+'-'+k+'.png')});
        const ready=id=>p.waitForFunction(id=>{let s=__tinyPlanetBench.journey();return s.reached&&s.selected===id},id);
        const report=()=>p.evaluate(()=>{const x=__tinyPlanetBench,s=x.stats(),r=x.ride();return {calls:s.calls,tris:s.triangles,backend:s.backend,geometries:s.geometries,point:r.subjects.find(t=>t.id==='reef'),active:r.active,inside:x.journey().inside,diving:x.journey().diving};});
        const next=p.locator('#route-next'), label=p.locator('#dive-label');
        await p.locator('#route-toggle').tap();
        await p.locator('[data-stop="2"]').tap();await ready(2);await p.evaluate(async()=>{for(let i=0;i<27;i++)await new Promise(requestAnimationFrame)});
        const record={width,height,mode,before:await report(),next:await next.textContent()};
        await shot('surface');
        if(mode!=='legacy'){
          assert(record.before.point?.visible,'surface bell not visible: '+JSON.stringify(record));
          assert(!await label.isVisible());
          const a=record.before.point;
          await p.touchscreen.tap(a.x+2.8*a.r,a.y-.3*a.r);
          assert.notEqual((await report()).active,'reef');
          const cursor=(await report()).point;
          await p.touchscreen.tap(cursor.x,cursor.y);
          await p.waitForTimeout(260);
          record.tapped=await report();
          assert.equal(record.tapped.active,'reef',JSON.stringify(record));
          await shot('tap');
          const c=await p.context().newCDPSession(p),pair=(type,r)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:width/2-r,y:height/2,id:0},{x:width/2+r,y:height/2,id:1}]:[]});
          await pair('touchStart',40);
          for(let r=46;r<=81;r+=6){await pair('touchMove',r);await p.waitForTimeout(28);}
          await pair('touchEnd');await p.waitForTimeout(700);
          record.pinch=await report();assert(!record.pinch.diving);
          if(width<height)assert(record.pinch.point.r>record.before.point.r*1.1,'normal zoom unexpectedly blocked');
          await shot('close');
        }
        await next.tap();
        if(mode==='shoal'){
          await ready(3);assert(!await label.isVisible());assert.equal(record.next,'转向天空港');
        }else{
          await p.waitForFunction(()=>__tinyPlanetBench.journey().inside);
          await p.waitForTimeout(600);
          record.deep=await report();assert(record.deep.point?.visible);assert(await label.isVisible());
          await shot('deep');
          // Collapse the panel for the touch itself, especially in landscape.
          await p.locator('#route-toggle').tap();
          const d=(await report()).point;await p.touchscreen.tap(d.x,d.y);
          await p.waitForTimeout(100);record.deepTap=await report();
          assert.equal(record.deepTap.active,'reef',JSON.stringify(record));
          await p.locator('#route-toggle').tap();
          await next.tap();await p.waitForFunction(()=>!__tinyPlanetBench.journey().diving);
          await p.locator('[data-stop="3"]').tap();await ready(3);
        }
        assert(!await label.isVisible());
        await p.locator('[data-stop="2"]').tap();await ready(2);await p.waitForTimeout(600);
        record.again=await report();assert(!record.again.diving);
        assert.deepEqual(errors,[]);
        results.push(record);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log(name,record.before.calls,record.before.tris,record.deep?.calls,record.deep?.tris);
        await p.close();
      }
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
