/* CHROMIUM_PATH=/path/to/chromium node tests/lesson1-lifecycle.cjs . ./evidence.json [mob|desk]
   Compare unmodified phase 1 with phase 2. All browser requests are fulfilled from this checkout
   with fresh isolated storage. This probe counts calls, not GPU durations, VRAM or phone FPS.
   FULL=1: use the full first route instead of seeking to a low flight sample.
   ENTRY=1: stop on the first actual Cell frame. REENTER=1: play the page turn a second time.
   OTHER=1: check entrance/exit and audio for 3,3,4,5 via route controls.
   HANG=1: simulate an unresponsive chapter script and verify the reader fallback.
   VERIFY=1: assert the new isolation behavior (omit when collecting original measurements).
   Requests here are local, not a network benchmark. Forced GC and instrumentation perturb timing. */
const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const source=path.resolve(process.argv[2]||'.'), out=process.argv[3], mobile=process.argv[4]!=='desk';
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',webp:'image/webp',mp4:'video/mp4',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',glb:'model/gltf-binary',gz:'application/octet-stream',woff2:'font/woff2',png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg'};
function hooks(){
  const gls={}, audio=[], rAFs={}, events=[], audioNodes=[], videos=[], timeline=[], resources=[];
  let phase='entry', serial=0;
  performance.setResourceTimingBufferSize(2000);
  const name=c=>c.id||c.className||'other';
  const inc=(o,k,n=1)=>o[k]=(o[k]||0)+n;
  const mark=(event,details)=>events.push({phase,event,ms:Math.round(performance.now()),details});
  const glName=gl=>name(gl.canvas);
  const group=gl=>gls[glName(gl)]??={};
  const wrap=(p,k,f)=>{const native=p[k];if(!native)return;p[k]=function(...a){const v=native.apply(this,a);f.call(this,a,v);return v}};
  const seen=new WeakSet();
  wrap(HTMLCanvasElement.prototype,'getContext',function([mode],v){
    if(!v||!mode.startsWith('webgl')||seen.has(v))return;
    seen.add(v); inc(group(v),'contexts');mark('context',glName(v));
    if(!window.glId)window.glId=v.getParameter(v.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??v.RENDERER);
  });
  for(const p of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const k of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced'])wrap(p,k,function(){inc(group(this),'draws')});
    for(const k of ['Buffer','Texture','Program','Framebuffer','Renderbuffer','VertexArray']){
      wrap(p,'create'+k,function(_,v){if(v){inc(group(this),'create'+k);if(glName(this)==='space-world-picture')resources.push({ref:new WeakRef(v),k})}});
      wrap(p,'delete'+k,function([v]){if(v)inc(group(this),'delete'+k)});
    }
    wrap(p,'scissor',function([x,y,w,h]){if(w===24&&h===24){inc(group(this),'probeScissors');mark('primeScissor',glName(this))}});
  }
  const countRetained=()=>{const count={};for(const {ref,k} of resources)if(ref.deref())inc(count,k);return count};
  const ticks=[];const nativeRAF=requestAnimationFrame;
  window.requestAnimationFrame=fn=>nativeRAF.call(window,t=>{inc(rAFs,fn.name||'unnamed');if(fn.name==='tick'&&phase.startsWith('to-cell'))ticks.push([Math.round(performance.now()),document.querySelector('.space-world')?.dataset?.beat||'-',phase,Math.round(t)]);fn(t)});
  window.AudioContext=class extends AudioContext{
    constructor(...args){super(...args);const i=audio.length;audio.push(new WeakRef(this));audioNodes[i]={};mark('audio+'+i,this.state);
      this.addEventListener('statechange',()=>mark('audio'+i,this.state))}
  };
  const index=ctx=>audio.findIndex(v=>v.deref()===ctx);
  for(const p of [AudioBufferSourceNode.prototype,OscillatorNode.prototype]){
    wrap(p,'start',function(){const record=audioNodes[index(this.context)];if(record){if(!record.started)mark('firstSound',index(this.context));if(this.buffer&&!this.loop&&!record.clip){record.clip=true;mark('firstClip',index(this.context))}inc(record,'started');this.addEventListener('ended',()=>inc(record,'ended'),{once:true})}});
  }
  wrap(HTMLMediaElement.prototype,'play',function(){if(!videos.some(v=>v.deref()===this))videos.push(new WeakRef(this));mark('media play',this.currentSrc)});
  if(window.Worker)window.Worker=class extends Worker{constructor(...a){super(...a);mark('worker',String(a[0]))}};
  new MutationObserver(ms=>{for(const {target} of ms)if(target.matches?.('.space-world'))mark('cellBeat',target.dataset.beat);}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-beat']});
  const zero=()=>{for(const k in rAFs)delete rAFs[k];for(const k in gls)delete gls[k]};
  window.lc=(next)=>{
    const row=structuredClone({phase,to:next,at:Math.round(performance.now()),gls,rAFs,retained:countRetained(),
      dialogs:[...document.querySelectorAll('dialog[open]')].map(name),
      doc:document.documentElement.dataset.spaceWorld||'route',dock:document.querySelector('[data-space-docked]')?.dataset.courseId||null,
      audio:audio.map((v,i)=>[v.deref()?.state||'GC',audioNodes[i]]),playing:videos.filter(v=>v.deref()&&!v.deref().paused).length,
      animations:document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||a.effect?.target?.className),
      canvases:[...document.querySelectorAll('canvas')].map(c=>[name(c),c.width,c.height]),
      requests:performance.getEntriesByType('resource').slice(serial).map(a=>new URL(a.name).pathname)});
    serial=performance.getEntriesByType('resource').length;timeline.push(row);phase=next;zero();return row;
  };
  window.readTrace=()=>({timeline,events,ticks,glId:window.glId});
}
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  let report={mobile,version:browser.version(),errors:[]};
  try{
    const p=await browser.newPage(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
    p.on('pageerror',e=>report.errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)report.errors.push([r.status(),r.url()])});
    await p.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url()),name=decodeURIComponent(u.pathname.slice(1))||'index.html',file=path.resolve(source,name);
      if(process.env.HANG && name==='space-worlds/cell.js')return; // Leave the request pending.
      if(u.origin!=='https://audit.test'||!file.startsWith(source+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:'Not found'});
      const body=fs.readFileSync(file),contentType=mime[name.split('.').pop()]||'application/octet-stream',range=/bytes=(\d+)-(\d*)/.exec(req.headers().range||'');
      if(!range)return route.fulfill({contentType,body});
      const start=Number(range[1]),end=range[2]?Number(range[2]):body.length-1;
      return route.fulfill({contentType,status:206,body:body.subarray(start,end+1),headers:{'Content-Range':'bytes '+start+'-'+end+'/'+body.length,'Accept-Ranges':'bytes'}});
    });
    await p.addInitScript(hooks);
    const cdp=await p.context().newCDPSession(p);
    const metrics=async()=>{const {usedSize,embedderHeapUsedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage');return {usedSize,embedderHeapUsedSize,backingStorageSize}};
    const step=async(next,ms=0,gc=false)=>{
      if(ms)await p.waitForTimeout(ms);
      if(gc)await cdp.send('HeapProfiler.collectGarbage');
      const spec=await p.evaluate(next=>lc(next),next);
      report.windows??=[];report.windows.push({...spec,...(gc&&{postGC:await metrics()})});
      console.log(spec.phase,spec.doc,spec.dock,spec.gls['space-canvas']?.draws||0,spec.gls['space-world-picture']?.draws||0,spec.gls['space-world-picture']?.probeScissors||0,spec.requests.length,spec.audio.map(x=>x[0]).join('/'),spec.animations);
      if(out)fs.writeFileSync(out,JSON.stringify(report,null,2));
    };
    const slider=async id=>p.locator('#space-route').evaluate((slider,id)=>{
      slider.value=[...document.querySelectorAll('#courses [data-course-id]')].findIndex(c=>c.dataset.courseId===id);
      slider.dispatchEvent(new Event('input',{bubbles:true}));
    },id);
    const dock=async id=>p.waitForSelector('[data-course-id="'+id+'"][data-space-docked]',{state:'attached',timeout:60000});
    const press=async selector=>p.locator(selector)[mobile?'tap':'click']({timeout:15000});
    const read=async()=>{await p.waitForFunction(()=>document.documentElement.dataset.spaceWorld==='reading'&&!!document.querySelector('.space-world-phone').style.getPropertyValue('--world-phone-w'),null,{polling:70,timeout:28000})};
    const finish=async()=>{
      const {events,ticks,glId}=await p.evaluate(()=>readTrace());
      const handoffs=[];
      for(const phase of ['to-cell','to-cell-repeat']){
        const handoff=events.filter(e=>e.event==='cellBeat'&&e.phase===phase);
        const beat=name=>handoff.find(x=>x.details===name)?.ms;
        const black=beat('black-page'), dive=beat('page-dive'), dark=beat('dark');
        if(black===undefined)continue;
        const t=ticks.filter(r=>r[2]===phase && r[1]==='page-dive');
        handoffs.push({phase,blackMs:dive===undefined?null:dive-black,
          diveMs:dark===undefined?null:dark-dive,diveCallbacks:t.length,
          worstCallbackGapMs:t.length>1?Math.max(...t.slice(1).map(([x],i)=>x-t[i][0])):null});
      }
      Object.assign(report,{events,ticks,glId,handoffs});
      if(out)fs.writeFileSync(out,JSON.stringify(report,null,2));
      console.log('handoffs',handoffs);
      assert.deepEqual(report.errors,[]);
      if(process.env.VERIFY && !process.env.HANG && !process.env.OTHER){
        const first=report.windows.find(r=>r.phase==='to-cell');
        assert.equal(first.doc,'playing');
        const black=events.find(e=>e.event==='cellBeat'&&e.details==='black-page');
        const context=events.find(e=>e.event==='context'&&e.details==='space-world-picture');
        assert.ok(black && context && context.ms>=black.ms,'hidden renderer created before cover');
        assert.ok(events.some(e=>e.event==='firstClip'&&e.details===1&&e.ms<=black.ms),'missing page sound');
        assert.equal(handoffs.length,process.env.REENTER?2:1);
        assert.ok(handoffs.every(h=>h.blackMs!=null&&h.diveMs!=null&&h.diveCallbacks>0));
      }
    };
    await p.goto('https://audit.test/?theme=space'+(process.env.PARAMS?'&'+process.env.PARAMS:''));
    await p.waitForSelector('html[data-space-ready=true]');await slider('old-2');await dock('old-2');
    if(process.env.OTHER){
      await step('enter-comic',700);
      for(const [id,kind] of [['old-6','comic'],['old-6','comic'],['new-spec','dragon'],['old-11','room']]){
        await slider(id);await dock(id);
        await press('.'+kind+'-entry');await p.waitForSelector('.'+kind+'-world[open]');
        await step('active-'+kind,800);
        await step('exit-'+kind,700);
        if(kind==='room')await press('.room-settings');
        await press('.'+kind+'-exit');
        await slider('old-3');await dock('old-3');
        await step('after-'+kind,1300,true);
        await step('next-'+kind,800);
      }
      await finish();
      if(process.env.VERIFY){
        const passes=report.windows.filter(r=>r.phase==='active-comic');
        assert.equal(passes.length,2);
        assert.ok(passes.every(t=>t.audio[0][0]==='running'));
        assert.ok(passes[1].audio[0][1].started>passes[0].audio[0][1].started);
      }
      if(process.env.VERIFY)for(const r of report.windows.filter(r=>r.phase.startsWith('after-'))){
        assert.equal(r.playing,0);assert.ok(r.audio.every(([s])=>s!=='running'));
        assert.equal(r.gls['space-world-picture']?.draws||0,0);
      }
      return;
    }
    await step('flight',1400);
    if(process.env.FULL){await press('#space-next')}else{
      const y=await p.evaluate(()=>{const cards=[...document.querySelectorAll('#courses [data-course-id]')];const [a,b]=cards.slice(1,3).map(c=>c.getBoundingClientRect().top+scrollY);return a+(b-a)*.86});
      await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(1300);await slider('old-3');
    }
    await dock('old-3');await step('book-settle');
    await step('book-idle',3400,true);await step('first-audio',1050);
    await press('#space-kingdom-audio'); await step('to-cell',500);
    const turn=async()=>{
      await press('.space-book-next');
      await p.waitForSelector('html[data-space-world=playing]',{state:'attached',timeout:30000});
      await step('cell-playing');
    };
    if(process.env.HANG){
      await press('.space-book-next');
      await p.waitForSelector('html[data-space-world=reading]',{state:'attached',timeout:22000});
      await p.waitForSelector('.space-world-phone',{state:'visible',timeout:2000});
      await step('fallback',500);
      await press('.space-world [data-turn="-1"]');await dock('old-3');
      await step('returned',800);
      await finish();
      assert.equal(report.windows.at(-1).doc,'route');
      return;
    }
    await turn();
    if(process.env.REENTER){
      await press('.space-world-skip');await read();await step('return-before-repeat',650);
      await press('.space-world [data-turn="-1"]');await dock('old-3');
      await step('book-repeat-idle',900,true);await step('to-cell-repeat',600);
      await turn();
    }
    if(process.env.ENTRY){
      await finish();return;
    }
    await step('cell-skip',850);
    await press('.space-world-skip');await read();await step('cell-idle',1400);
    await step('to-book',800);await press('.space-world [data-turn="-1"]');await dock('old-3');
    await step('book-return-idle',1250,true);await step('direct-enter-1',850);
    for(let i=1;i<=3;i++){
      await slider('old-5');await read();await step('back-'+i,150);
      await press('.space-world [data-turn="-1"]');await dock('old-3');await step(i===3?'leave-book':'direct-enter-'+(i+1),850,true);
    }
    await slider('old-2'); await dock('old-2');await step('revisit-book',600);
    await slider('old-3'); await dock('old-3');await step('revisit-idle',2150,true);
    await step('done',900);
    await finish();
    if(process.env.VERIFY){
      const rows=report.windows, get=k=>rows.find(r=>r.phase===k);
      for(const r of rows.filter(r=>/^(flight|book|first-|revisit|back-|leave-)/.test(r.phase))){
        assert.equal(r.gls['space-world-picture']?.draws||0,0,'hidden cell drew at '+r.phase);
      }
      for(const r of [get('cell-playing'),get('cell-idle')])assert.equal(r.gls['space-canvas']?.draws||0,0,'flight drew behind cell');
      assert.ok(get('cell-playing').gls['space-world-picture']?.draws>0);
      for(const r of rows.filter(r=>/^back-|^book-return-idle/.test(r.phase))){
        assert.equal(r.audio[1][0],'suspended');
        assert.equal(r.audio[0][0],'running');
        assert.ok(r.canvases.filter(c=>/^space-world-(picture|page)$/.test(c[0])).every(c=>c[1]===1&&c[2]===1));
      }
      assert.equal(get('revisit-idle').playing,0);
      assert.ok(get('cell-playing').audio[0][0]==='suspended');
      assert.ok(get('revisit-idle').audio[1][0]==='suspended');
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
