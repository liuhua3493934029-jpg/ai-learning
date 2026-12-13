// Run in the checkout with Playwright and CHROMIUM_PATH. See lesson1-orbit-ab.md.
// Fixed-camera WebGL work (including readPixels), NOT a page FPS measurement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const source=path.resolve(__dirname,'..');
const [output,view='phone',test='timed']=process.argv.slice(2);
const devices={
  phone:[390,844,2,257],wide:[844,390,2,557],desktop:[1440,900,1,576]
};
const [width,height,deviceScaleFactor,bufferWidth]=devices[view];
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',webp:'image/webp',mp4:'video/mp4',mp3:'audio/mpeg',glb:'model/gltf-binary',gz:'application/octet-stream',woff2:'font/woff2'};
function instrument(text){
  const replace=(needle,change)=>{assert(text.includes(needle),needle);text=text.replace(needle,()=>change)};
  const insert=(needle,prefix)=>replace(needle,prefix+needle);
  insert('    if (active && !frame && !document.hidden','    if (window.__shot?.hold) return;\n');
  insert('  choices.forEach(button => button.addEventListener',`
  window.__shot={
    hold:false,
    state:()=>({ready:graphics?.kingdom?.ready,anchors:entries.map(e=>e.anchor),docked:currentCard?.dataset.courseId}),
    setup:width=>{
      __shot.hold=true;
      cancelAnimationFrame(frame);clearTimeout(ambientTimer);clearTimeout(detailTimer);
      useQuality(width/(nativeScale()*viewWidth));
      __shot.gl=gl;
      if (!graphics.ice) throw Error('Missing notebook material');
      return {width:canvas.width,height:canvas.height,
        renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)};
    },
    pose:({a,x,y,direction,speed},choice)=>{
      const t=a*1000/throneFlightDuration, v=1+villageTravel(t), dt=.00001;
      cameraVelocity=direction*(villageTravel(t+dt)-villageTravel(t-dt))/(2*dt*throneFlightDuration/1000);
      flightTier=6;ambience=a+5;lookX=x;lookY=y;
      placeCamera(1+villageTravel(t-direction*.0008),speed);
      __shot.choice=choice;
      __shot.covered=false;
      // The sentinel prevents culls from inheriting the control's pixels.
      if (choice!=='scan'){gl.clearColor(1,0,1,1);gl.clear(gl.COLOR_BUFFER_BIT);}
      paintSky(v,speed,window.scrollY);
      return __shot.covered;
    }
  };
`);
  replace('const ice = mode===0', "const ice = !['base','coverage'].includes(__shot.choice) && mode===0");
  replace('const covered=planets.length===1 && notebookCoversSky(planets[0]);',
    "const covered=__shot.covered=!['base','material'].includes(__shot.choice) && planets.length===1 && notebookCoversSky(planets[0]); if (__shot.choice==='scan') return;");
  return text;
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor,isMobile:view!=='desktop',hasTouch:view!=='desktop',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),key=url.pathname.slice(1)||'index.html',file=path.resolve(source,key);
    if(url.hostname!=='localhost'||!file.startsWith(source+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
    const body=key==='space.js'?instrument(fs.readFileSync(file,'utf8')):fs.readFileSync(file);
    return route.fulfill({contentType:types[key.split('.').pop()]||'application/octet-stream',body});
  });
  await page.goto('http://localhost/?theme=space');
  await page.waitForFunction(()=>window.__shot?.state().anchors.length>1&&document.documentElement.dataset.spaceReady);
  await page.evaluate(()=>scrollTo({top:__shot.state().anchors[1],behavior:'instant'}));
  await page.waitForFunction(()=>__shot.state().docked==='old-2'&&__shot.state().ready);
  const data=await page.evaluate(({bufferWidth,test})=>{
    const meta=__shot.setup(bufferWidth),gl=__shot.gl;
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const timings=test==='timed';
    const variants=timings?['base','material','coverage','candidate']:['base','candidate'];
    const samples=[],edges=[];
    if (timings) {
      for (const a of [1.60,1.74,1.87,2.01,2.12,2.23,2.32,2.57,2.85,3.05,3.24,3.34,3.45,3.55,3.66,3.74,3.8,3.87,3.92,4.01])
        samples.push({a,x:0,y:0,direction:1,speed:.72});
    } else {
      // Scan the *actual* frustum guard for every extreme; then compare real
      // readbacks on either side of each transition and in both directions.
      for(const [x,y,direction,speed] of [[.5,.5,1,1],[-.5,-.5,-1,1],[.5,-.5,-1,0],[-.5,.5,1,0]]) {
        const item=a=>({a,x,y,direction,speed});
        const scan=a=>__shot.pose(item(a),'scan');
        const points=[1.6,2.12,2.32,2.85,3.34,3.55,3.8,3.92,4.09];
        let previous=scan(1.3);
        for(let i=131;i<=420;i++){
          const state=scan(i/100);
          if(previous!==state){
            let a=(i-1)/100,b=i/100;
            for(let k=0;k<10;k++){const m=(a+b)/2;if(scan(m)===state)b=m;else a=m;}
            points.push(a-.016,a,b,b+.016);edges.push(item(b));
          }
          previous=state;
        }
        samples.push(...points.sort((a,b)=>direction*(a-b)).map(item));
      }
    }
    const records=[],b=variants.map(()=>new Uint8Array(w*h*4));
    for(let r=0;r<(timings?5:1);r++)for(let i=0;i<samples.length;i++){
      const sample=samples[i],timesMs=[],diff=[],covered=[];
      for(const j of variants.map((_,k)=>(k+r+i)%variants.length)) {
        const start=performance.now();
        covered[j]=__shot.pose(sample,variants[j]);
        if(gl.drawingBufferWidth!==bufferWidth||gl.drawingBufferHeight!==h)throw Error('Buffer changed');
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b[j]);
        timesMs[j]=performance.now()-start;
        const err=gl.getError();if(err)throw Error(err+' at '+sample.a+' '+variants[j]);
      }
      for(let j=1;j<variants.length;j++){
        let max=0,total=0;
        for(let k=0;k<b[0].length;k++){
          const d=Math.abs(b[0][k]-b[j][k]);
          if(d){max=Math.max(max,d);total++;}
        }
        diff.push({max,total});
      }
      records.push({...sample,r,timesMs,diff,covered});
    }
    return {meta,variants,edges,records};
  },{bufferWidth,test});
  const {meta,variants,edges,records}=data;
  const channelDiff=records.reduce((n,row)=>n+row.diff.reduce((m,d)=>m+d.total,0),0);
  const covered=records.filter(row=>row.covered.at(-1)).length;
  console.log(view,meta,records.length+' poses',edges.length+' guard edges',covered+' covered',channelDiff+' changed RGBA components');
  if(output)fs.writeFileSync(output,JSON.stringify({...data,view,test,version:browser.version(),errors},null,2));
  assert.deepEqual(errors,[]);assert.equal(channelDiff,0);
  if(test==='timed'){
    for(let i=0;i<variants.length;i++){
      const t=records.filter(row=>row.r>0).map(row=>row.timesMs[i]).sort((a,b)=>a-b);
      console.log(variants[i],t.length,'samples, mean',(t.reduce((a,b)=>a+b,0)/t.length).toFixed(2),'P95',t[Math.ceil(.95*t.length)-1].toFixed(1));
    }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
