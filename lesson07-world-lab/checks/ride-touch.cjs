// Run after build.sh: CHROMIUM_PATH=... node checks/ride-touch.cjs [evidence-directory]
// CDP sends genuine pointer-producing single-touch swipes to the shipped page.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const dist=path.resolve(__dirname,'../dist'),out=path.resolve(process.argv[2]??'ride-touch-proof');
fs.mkdirSync(out,{recursive:true});
const labels=[];
const args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--enable-webgl'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args});
 try{
  for(const [w,h] of [[390,844],[844,390]]){
   const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const c=await p.context().newCDPSession(p);
   const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.route('https://rides.test/**',r=>{
    const name=new URL(r.request().url()).pathname.replace(/\/$/,'/index.html'),file=path.resolve(dist,'.'+name);
    return file.startsWith(dist+path.sep)&&fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404,body:''});
   });
   await p.goto('https://rides.test/?bench=1');await p.waitForFunction(()=>document.body.dataset.ready==='true');
   const state=()=>p.evaluate(()=>__tinyPlanetBench.ride());
   const tap=sel=>p.locator(sel).tap();
   const shot=(name)=>p.screenshot({path:path.join(out,w+'-'+name+'.png')});
   const drive=(seat)=>p.waitForFunction(s=>{const d=__tinyPlanetBench.ride();return d.phase==='seated'&&d.view===s},seat);
   const swipe=async(dx,dy)=>{
    const x=Math.round(w*.48-dx/2), y=Math.round(h*.51-dy/2);
    const e=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await e('touchStart',x,y);
    await e('touchMove',x+dx*.52,y+dy*.52);await e('touchMove',x+dx,y+dy);
    await e('touchEnd');
   };
   const board=async(mode)=>{
    for(let attempt=0;attempt<3;attempt++){
     await tap('[data-locate="'+mode+'"]');
     await p.waitForFunction(()=>!document.querySelector('#find-pin').hidden,null,{timeout:18000});
     await p.waitForTimeout(670);
     const spot=await p.evaluate(mode=>{
      const q=document.querySelector('#find-pin'),r=q.getBoundingClientRect();
      const t=__tinyPlanetBench.ride(true).subjects.filter(s=>s.visible&&s.mode===mode)
       .sort((a,b)=>Math.hypot(a.x-r.x-r.width/2,a.y-r.y-r.height)-Math.hypot(b.x-r.x-r.width/2,b.y-r.y-r.height))[0];
      return !q.hidden?{x:r.x+r.width/2,y:r.y+r.height/2}:t;
     },mode);
     if(spot)await p.touchscreen.tap(spot.x,spot.y);
     try{await p.waitForFunction(mode=>__tinyPlanetBench.ride().mode===mode,mode,{timeout:1600});break;}
     catch(err){if(attempt===2)throw err}
    }
    await drive(0);assert.equal((await state()).mode,mode);
    console.log(w,'boarded',mode);
    await p.evaluate(()=>{const b=document.querySelector('#motion');if(b.getAttribute('aria-pressed')==='false')b.click()});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   const pitch=async(value)=>p.waitForFunction(v=>Math.abs(__tinyPlanetBench.ride().pitch-v)<.012,value);
   const yaw=async(value)=>p.waitForFunction(v=>Math.abs(__tinyPlanetBench.ride().yaw-v)<.016,value);
   // At a frozen world time the measured change of actual camera quaternion
   // can be compared in its initial cabin/seat coordinates, not just an input flag.
   const axes=(start,now)=>p.evaluate(async ([start,now])=>{
     const {Vector3,Quaternion}=await import('/phase1/vendor/three.module.js');
     const base=new Quaternion().fromArray(start), q=new Quaternion().fromArray(now);
     const f=new Vector3(0,0,-1).applyQuaternion(q).applyQuaternion(base.invert());
     return f.toArray();
   },[start,now]);
   const other=w===390?['boat','air']:[];
   for(const mode of ['rail',...other]){
    await board(mode);
    const seats=mode==='rail'?[0,1,2]:[0,2];
    for(const s of seats){
     if(s){await tap('[data-seat="'+s+'"]');await drive(s)}
     const id=mode+'-seat'+s;
     const base=(await state()).camera.quaternion;
     await swipe(0,-36);await pitch(.162);
     const up=await axes(base,(await state()).camera.quaternion);assert(up[1]>.138,id+' up follows swipe');
     await swipe(0,72);await pitch(-.162);
     const down=await axes(base,(await state()).camera.quaternion);assert(down[1]<-.138,id+' down follows swipe');
     labels.push({w,h,id,up:up[1],down:down[1]});console.log(w,id,'up/down',up[1].toFixed(3),down[1].toFixed(3));
     if(mode==='rail'&&s===2){
      await swipe(0,-36);await pitch(0);await shot('rail-cabin-center');
      const fixed=(await state()).camera;
      const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
      const close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-8);
      let expected=0;
      const move=async(dx)=>{
       expected-=dx*.005;
       await swipe(dx,0);
       await p.waitForFunction(v=>{const d=__tinyPlanetBench.ride().yaw-v;
        return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.022;
       },expected);
       return (await state());
      };
      await p.evaluate(()=>{
       window.rideFrames=[];
       const step=()=>{
        if(!window.rideFrames)return;
        // Sample after the browser renderer's frame, including across ±π.
        window.rideFrames.push(__tinyPlanetBench.ride().camera);
        requestAnimationFrame(step);
       };requestAnimationFrame(step);
      });
      const dx=w===390?190:230;
      let horizontal=0,snaps=[];
      for(let i=0;i<(w===390?15:7);i++){
       const before=(await state()).yaw,d=await move(dx);
       assert(close(d.camera.position,fixed.position),'eye must stay fixed at the seat');
       assert.equal(d.camera.fov,fixed.fov,'turn must not zoom');
       const delta=wrap(d.yaw-before);
       assert(delta<-.84&&delta>-(dx*.005+.04),'advance every swipe across the angular seam');
       horizontal+=delta;
       if(i===1||i===2||i===5){
        const snap='rail-360-step'+(i+1);
        await shot(snap);snaps.push(snap);
       }
      }
      assert(horizontal<(w===390?-4:-2)*Math.PI,'uninterrupted full turns');
      console.log(w,'forward turns',(-horizontal/(2*Math.PI)).toFixed(2));
      for(let i=0;i<6;i++){
       const before=(await state()).yaw,d=await move(-dx);
       assert(close(d.camera.position,fixed.position),'reverse turn must not orbit');
       assert(wrap(d.yaw-before)>.84,'reverse turns keep turning');
      }
      const frames=await p.evaluate(()=>{const f=window.rideFrames;window.rideFrames=null;return f;});
      assert(frames.length>20,'sample camera continuity during horizontal input');
      const shifted=frames.find(f=>!close(f.position,fixed.position)||f.fov!==fixed.fov);
      assert(!shifted,'no shift or zoom during interpolation: '+JSON.stringify({fixed,shifted}));
      const steps=frames.slice(1).map((f,i)=>2*Math.acos(Math.min(1,Math.abs(f.quaternion.reduce((sum,v,k)=>sum+v*frames[i].quaternion[k],0)))));
      assert(Math.max(...steps)<.62,'no discontinuity at ±π / yaw rebase');
      await swipe(0,-36);await pitch(.162);await swipe(0,72);await pitch(-.162);
      labels.push({w,h,id:'window-360',horizontal,steps:steps.length,peakRadians:Math.max(...steps),distance:0,fov:fixed.fov,snaps});
      console.log(w,'window radians',horizontal.toFixed(2),'max step',Math.max(...steps).toFixed(3),'FOV',fixed.fov);
      await tap('[data-seat="2"]');await drive(2);await pitch(0);await yaw(0);assert.equal((await state()).side,-1);
      await shot('rail-cabin-other-side');
     }
    }
    await tap('#ride-exit');await p.waitForFunction(()=>__tinyPlanetBench.ride().phase==='free');
   }
   const start=(await state()).camera.quaternion;
   await swipe(0,-70);
   await p.waitForFunction(q=>{const now=__tinyPlanetBench.ride().camera.quaternion;
    return __tinyPlanetBench.ride().phase==='free'&&Math.abs(now.reduce((sum,v,i)=>sum+v*q[i],0))<.997;
   },start);
   assert.deepEqual(errors,[]);
   await p.close();
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(labels,null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
