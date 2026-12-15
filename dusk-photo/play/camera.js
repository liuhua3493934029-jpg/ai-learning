// 《照片里没有你》 / S05–08, S17 and S21. Camera art & world calibration: v8.
// The owner of a returned photo URL revokes it after the story/album is finished.
const assetRoot = new URL('../assets/', import.meta.url);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const poses = { // [eye X, eye Y, calibration height, acting rise, file]
  pout:     [507, 373, 1390,  0, 'pout'],
  guide:    [507, 373, 1390,  0, 'guide-v8'],
  smile:    [516, 394, 1615, 16, 'smile-v8'],
  invite:   [512, 352, 1475,  0, 'invite-v8'],
  surprise: [512, 352, 1475,  0, 'surprise-v8'],
  wink:     [559, 393, 1570,  0, 'wink']
};
const lines = {low:'等等，这个角度显得我好矮！',up:'往上面一点啦！',good:'嗯嗯，就是那里！',last:'这次，你来拍。'};

async function load(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
function encode(canvas) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (!blob) return reject(new Error('照片保存失败'));
    resolve(URL.createObjectURL(blob));
  }, 'image/png'));
}
// The caller must pass exactly the unadorned S16 "1" image/canvas, not a separate S17 file.
export async function captureFixed(source) {
  const image = typeof source === 'string' || source instanceof URL ? await load(source) : source;
  if (image.decode && !image.naturalWidth) await image.decode();
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  if (!(w>0 && h>0)) throw new Error('定时照片尚未就绪');
  const copy = document.createElement('canvas');
  copy.width=w; copy.height=h;
  copy.getContext('2d',{alpha:false}).drawImage(image,0,0);
  try {return await encode(copy)}
  finally {copy.width=copy.height=0}
}

const markup = `
<style>
.dusk-camera{height:100%;width:100%;display:grid;grid-template-rows:clamp(56px,9dvh,80px) minmax(0,1fr) clamp(104px,18dvh,145px);user-select:none;-webkit-user-select:none;touch-action:none;overscroll-behavior:none;color:#fff3de;font:14px system-ui,sans-serif;background:radial-gradient(ellipse at center,#413533,#211e24 72%,#191820);padding:0 max(10px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));overflow:hidden}
.dusk-camera *{box-sizing:border-box}
.dusk-camera svg{width:25px;height:24px;stroke:currentColor;stroke-width:1.6;fill:none;stroke-linejoin:round;stroke-linecap:round}
#cam-title{display:flex;align-items:center;justify-content:center;gap:12px;letter-spacing:.14em;font:500 clamp(14px,2vw,18px) var(--font,serif);color:#ffefd5}
#cam-title svg{color:#ffd498}
#cam-count,#cam-zoom,#cam-lens{font:500 13px ui-monospace,monospace;letter-spacing:.03em;color:#ecd7b7}
#cam-stage{display:grid;place-items:center;min-width:0;min-height:0}
#cam-finder{position:relative;isolation:isolate;box-shadow:0 12px 38px #09091266;border-radius:4px;overflow:hidden;width:var(--fw);height:var(--fh)}
#cam-view,#cam-display,#cam-flash{position:absolute;display:block;inset:0;width:100%;height:100%}
#cam-view{touch-action:none;cursor:grab}
#cam-view:active{cursor:grabbing}
#cam-display,#cam-flash{pointer-events:none}
#cam-display{color:#fffef6;text-shadow:0 1px 4px #1a111380;background:linear-gradient(to top,#1c0e1357,transparent 20%,transparent 90%,#56260719)}
#cam-corners{position:absolute;inset:14px;filter:drop-shadow(0 1px 2px #41322b40)}
#cam-corners i,#cam-focus:after,#cam-focus:before{position:absolute;width:20px;height:20px;border:solid currentColor;border-width:2px 0 0 2px}
#cam-corners i:nth-child(2),#cam-focus:after{right:0;transform:rotate(90deg)}
#cam-corners i:nth-child(3){left:0;bottom:0;transform:rotate(270deg)}
#cam-corners i:nth-child(4){bottom:0;right:0;transform:rotate(180deg)}
#cam-lens{position:absolute;top:26px;left:28px;font-size:12px;font-weight:600;padding:4px 8px;color:#fffef6;background:#2a212458;border-radius:4px}
#cam-focus{position:absolute;left:50%;top:40%;width:52px;height:32px;transform:translate(-50%,-50%);opacity:.5;filter:drop-shadow(0 1px 1px #17070a50)}
#cam-focus:before,#cam-focus:after{content:'';width:8px;height:8px;top:12px;transform:rotate(-45deg);border-width:1.5px 0 0 1.5px}
#cam-focus:after{transform:rotate(135deg)}
#cam-focus.lock{opacity:0}
#cam-hint{position:absolute;bottom:7%;left:50%;transform:translateX(-50%);width:max-content;max-width:94%;margin:0;padding:9px 14px;line-height:1.4;letter-spacing:.05em;font-family:var(--font,serif);font-size:clamp(15px,2.3vw,21px);text-align:center;background:#291821bd;box-shadow:0 2px 16px #3115291c;border-radius:4px;transition:opacity .32s ease}
#cam-hint:empty{display:none}#cam-hint.quiet{opacity:0}
#cam-deck{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.dusk-camera button{font-family:inherit;border:0;cursor:pointer;background:none;color:inherit;min-width:44px;min-height:44px;padding:0;touch-action:manipulation}
.dusk-camera button:focus-visible,#cam-view:focus-visible{outline:3px solid #ffcf80;outline-offset:-3px}
.dusk-camera button:disabled{opacity:.45;cursor:default}
.dusk-camera button:active:not(:disabled){transform:scale(.96)}
#cam-controls{width:min(94%,365px);padding:0 10px;display:flex;align-items:center;justify-content:space-between}
#cam-center,#cam-zoom{width:72px;color:#ffebc8}
#cam-center{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px}
#cam-snap{width:74px;height:74px;border-radius:50%;border:2px solid #ffe9c7;background:#fff2db;box-shadow:inset 0 0 0 5px #292126,0 3px 18px #0002}
#cam-snap:active{background:#ffce89}#cam-zoom{font-size:15px}
#cam-help{margin:0;text-align:center;color:#d0c0b5;font-size:12px;letter-spacing:.05em}
#cam-flash{background:#fff;opacity:0}
.dusk-camera[data-mode="still"] #cam-flash{animation:dusk-shutter .27s ease-out}
.dusk-camera[data-mode="still"] #cam-display{visibility:hidden}
@keyframes dusk-shutter{0%{opacity:.78}100%{opacity:0}}
@media(max-height:700px){#cam-snap{width:62px;height:62px}}
.dusk-camera.compact{grid-template-columns:minmax(0,1fr) 112px;grid-template-rows:42px minmax(0,1fr);padding-inline:6px}
.compact #cam-deck{grid-area:1/2/3/3;padding-top:54px;gap:6px}
.compact #cam-controls{flex-direction:column;gap:6px}
.compact #cam-help{max-width:100px;line-height:1.5}
.compact #cam-stage{grid-area:2/1}
.compact #cam-hint{font-size:14px;padding:6px 10px}
.compact #cam-lens{top:19px;left:20px}
@media(max-width:359px){#cam-title svg{display:none}#cam-title{justify-content:flex-start;gap:8px}}
@media(max-height:310px){.compact #cam-help{display:none}}
@media(prefers-reduced-motion:reduce){.dusk-camera[data-mode="still"] #cam-flash{animation:none}#cam-hint{transition:none}}
</style>
<div id="cam-title"><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M3 6h5l2-3h8l2 3h5v15H3z"/><circle cx="14" cy="13" r="5"/><path d="M6 9h2"/></svg>照片里没有你 <span id="cam-count"></span></div>
<section id="cam-stage"><div id="cam-finder">
 <canvas id="cam-view" tabindex="0" aria-label="取景画面，拖动取景、滚轮或双指调整焦距，也可使用方向键和加减号"></canvas>
 <div id="cam-display"><div id="cam-corners"><i></i><i></i><i></i><i></i></div><span id="cam-lens"></span><div id="cam-focus"></div><p id="cam-hint" aria-live="polite"></p></div>
 <div id="cam-flash"></div></div></section>
<div id="cam-deck">
 <div id="cam-controls">
  <button type="button" id="cam-center" aria-label="自动构图" disabled><svg viewBox="0 0 26 26"><path d="M3 10V4h6m8 0h6v6m0 6v6h-6m-8 0H3v-6"/><circle cx="13" cy="13" r="4"/></svg>自动构图</button>
  <button type="button" id="cam-snap" aria-label="按下快门" disabled></button>
  <button type="button" id="cam-zoom" aria-label="切换变焦倍率" disabled>1.20×</button>
 </div>
 <p id="cam-help">正在准备画面…</p>
</div>`;

export function createCamera(container,{
  shot='first', onCapture, onFeedback, onShutter, onError, captions=true,
  portrait=matchMedia('(max-width:560px) and (orientation:portrait)').matches
}={}) {
  if (!['first','final'].includes(shot)) throw new Error('Unknown camera shot');
  const cam=document.createElement('div');
  cam.className='dusk-camera';
  cam.dataset.mode='load';
  cam.innerHTML=markup;
  container.append(cam);
  const $=id=>cam.querySelector('#cam-'+id);
  const stage=$('stage'), view=$('view'), snap=$('snap'), zoom=$('zoom'), center=$('center'), hint=$('hint'), help=$('help');
  const ctx=view.getContext('2d',{alpha:false});
  const aspect=portrait ? .75 : 1.5, images={}, points=new Map();
  const touch=matchMedia('(pointer:coarse)').matches;
  const state={mode:'load',shot,round:shot==='final'?3:1,x:0,y:0,z:1,pose:'pout',cue:'',serial:0};
  const abort=new AbortController();
  const listen=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal:abort.signal});
  let scene,lastPaint=null,drawId=0,feedbackId=0,guideAt=0,beatId=0,captionId=0,pending='',disposed=false;
  function mode(name){state.mode=cam.dataset.mode=name}
  function layout(){
    if(disposed)return;
    cam.classList.toggle('compact',cam.clientHeight<496&&cam.clientWidth>cam.clientHeight);
    const w=Math.max(1,Math.floor(Math.min(stage.clientWidth,stage.clientHeight*aspect)));
    cam.style.setProperty('--fw',w+'px');cam.style.setProperty('--fh',w/aspect+'px');
  }
  const observer=new ResizeObserver(layout);
  observer.observe(cam);observer.observe(stage);layout();
  function roundLayout(){
   const r=state.round, bg=images.bg, w=bg.naturalWidth,h=bg.naturalHeight;
   const fw=Math.min(w,h*aspect),fh=fw/aspect;
   const z0=r===3?1.29:1.20;
   const vh=fh/z0,vw=fw/z0,top=(h-vh)*.21;
   const ah=vh*(r===3?(portrait?1.27:1.48):1.36),aw=ah*2/3;
   const ax=w/2,ay=top+(r===3?.151:.093)*vh;
   scene={w,h,fw,fh,z0,vw,vh,top,ax,ay,aw,ah,eye:ay+.216*ah,lo:r===3?1.21:1.10,hi:r===3?1.37:1.57};
   state.z=z0;state.x=w/2;state.y=top+vh*(r===1?.665:.5);
   state.pose=r===1?'pout':'wink';
   state.cue=r===1?'low':'last';
   constrain();
  }
  function bounds(){const {fw,fh}=scene,w=fw/state.z,h=fh/state.z;return{sx:state.x-w/2,sy:state.y-h/2,w,h}}
  function constrain(){
   const {w,h,ax,ay,eye}=scene, b=bounds();
   let x0=b.w/2,x1=w-x0,y0=b.h/2,y1=h-y0;
   {
     const span=state.round===3?(portrait?.048:.075):.236;
     x0=Math.max(x0,ax-span*b.w);x1=Math.min(x1,ax+span*b.w);
     y0=Math.max(y0,eye+(state.round===3?.036:.001)*b.h);
     y1=Math.min(y1,state.round===3?eye+.485*b.h-.286*scene.ah:eye+.328*b.h);
   }
   if(state.round===1)y1=Math.min(y1,eye+.615*scene.ah-.5*b.h);
   state.x=clamp(state.x,x0,x1);state.y=clamp(state.y,y0,y1);
  }
  function drawActor(cx,ey,height){
   const [px,py,base,rise]=poses[state.pose],k=height/base,img=images[state.pose];

   ctx.drawImage(img,cx-px*k,ey-(py+rise)*k,img.naturalWidth*k,img.naturalHeight*k);
  }

  function draw(){
   cancelAnimationFrame(drawId);drawId=0;
   if(!scene||state.mode!=='aim')return;
   const {sx,sy,w,h}=bounds(), {ax,ay,aw,ah}=scene;
   const W=view.width,H=view.height,scale=W/w;
   ctx.setTransform(1,0,0,1,0,0);
   ctx.drawImage(images.bg,sx,sy,w,h,0,0,W,H);
   drawActor((ax-sx)*scale,(scene.eye-sy)*H/h,ah*H/h);
   state.serial++;lastPaint={...state,...bounds()};
   zoom.textContent=state.z.toFixed(2)+'×';
   $('lens').textContent=Math.round(34*state.z)+' mm';
  }
  // Measure the subject against a *fixed* portrait mark. Pose changes must
  // not change the thresholds that caused them.
  function evalCue(){
   const b=bounds(),head=(scene.ay-b.sy)/b.h,eyes=(scene.eye-b.sy)/b.h,dx=Math.abs((scene.ax-b.sx)/b.w-.5);
   const prev=state.cue;
   if(eyes<(prev==='low'?.266:.247)&&state.z<=(prev==='close'?1.36:1.412))return 'low';
   if(state.z>(prev==='close'?1.36:1.412))return 'close';
   if(head<(prev==='good'?.023:prev==='up'?.052:.043))return 'up';
   if(dx>(portrait?(prev==='recompose'?.059:.082):(prev==='recompose'?.128:.155))||eyes>(prev==='recompose'?.456:.482))return 'recompose';
   return 'good';
  }
  function showCue(cue=state.cue){
   clearTimeout(captionId);
   hint.textContent=captions ? lines[cue]||'' : '';
   hint.classList.remove('quiet');
   if(hint.textContent)captionId=setTimeout(()=>hint.classList.add('quiet'),cue==='low'?3200:2350);
   $('focus').classList.toggle('lock',cue==='good'||cue==='last');
   if(shot==='first'&&lines[cue])onFeedback?.(cue,{...lastPaint,cue,text:lines[cue]});
  }
  function play(pose) {
   if (state.pose===pose)return;
   state.pose=pose;draw();
  }
  function settle(){
   feedbackId=0;
   if(state.round!==1||state.mode!=='aim')return;
   const cue=evalCue(),t=performance.now();
   if(cue===state.cue){pending='';return}
   if(pending!==cue){pending=cue;feedbackId=setTimeout(settle,100);return}
   if(t<guideAt){feedbackId=setTimeout(settle,guideAt-t+3);return}
   clearTimeout(beatId);pending='';
   const previous=state.cue;
   state.cue=cue;guideAt=t+325;

   const pose={low:'pout',up:'guide',recompose:'invite',close:'surprise',good:'smile'}[cue];
   // Preserve the beat of a small upward cue on a quick reframe. There is
   // never a cross-fade/double exposure, even when the shutter interrupts.
   if(cue==='good'&&previous==='low'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     play('guide');showCue('up');
     function finishGuide(){
       if(state.mode!=='aim'||state.cue!=='good')return;
       // A second drag is in its debounce window. Don't flash the smile for
       // one frame while the previous cue is still visible.
       if(pending){beatId=setTimeout(finishGuide,32);return}
       play('smile');showCue();
     }
     beatId=setTimeout(finishGuide,310);
   }else {play(pose);showCue()}
  }
  function redraw(){
   constrain();if(!drawId)drawId=requestAnimationFrame(draw);
   if(state.round===1){
    const next=evalCue();
    if(next===state.cue){clearTimeout(feedbackId);feedbackId=0;pending=''}
    else if(next!==pending){clearTimeout(feedbackId);pending=next;feedbackId=setTimeout(settle,98)}
   }
  }

  function move(dx,dy,ratio=1,fx=.5,fy=.5){
   if(state.mode!=='aim')return;
   const b=bounds();state.z=clamp(state.z*ratio,scene.lo,scene.hi);const after=bounds();
   state.x+=(fx-.5)*(b.w-after.w)-dx*after.w;
   state.y+=(fy-.5)*(b.h-after.h)-dy*after.h;
   redraw();
  }
  function fit(){
   if(state.mode!=='aim')return;
   state.x=scene.w/2;state.y=scene.top+scene.vh/2;state.z=scene.z0;redraw();
  }
  function summary(){
   const a=[...points.values()],b=a[1]||a[0];return{x:(a[0].x+b.x)/2,y:(a[0].y+b.y)/2,r:Math.max(12,Math.hypot(a[0].x-b.x,a[0].y-b.y))};
  }
  function drop(e){points.delete(e.pointerId)}
  listen(view,'pointerdown',e=>{
   if(e.button!==0||state.mode!=='aim'||points.size>=2)return;
   view.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  listen(view,'pointermove',e=>{
   if(!points.has(e.pointerId))return;
   const base=summary(),r=view.getBoundingClientRect();points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const cur=summary();
   move((cur.x-base.x)/r.width,(cur.y-base.y)/r.height,cur.r/base.r,(base.x-r.left)/r.width,(base.y-r.top)/r.height);
  });
  for(const ev of ['pointercancel','pointerup','lostpointercapture'])listen(view,ev,drop);
  listen(view,'wheel',e=>{
   e.preventDefault();e.stopPropagation();
   const r=view.getBoundingClientRect();
   move(0,0,Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?r.height:1),-240,240)*.0012),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  },{passive:false});
  listen(view,'keydown',e=>{
   const v={ArrowUp:[0,.04],ArrowDown:[0,-.04],ArrowLeft:[.04,0],ArrowRight:[-.04,0],'+':[0,0,1.05],'=':[0,0,1.05],'-':[0,0,1/1.05]}[e.key];
   if(v){e.preventDefault();move(...v)}
   else if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();snap.click()}
  });
  listen(center,'click',fit);listen(zoom,'click',()=>move(0,0,state.z>scene.hi-.07?scene.lo/state.z:(state.z+.08)/state.z));
  function releasePoints(){
    for(const id of points.keys())if(view.hasPointerCapture(id))view.releasePointerCapture(id);
    points.clear();
  }
  function stopInput(){
    clearTimeout(beatId);clearTimeout(captionId);clearTimeout(feedbackId);
    pending='';cancelAnimationFrame(drawId);drawId=0;releasePoints();
  }
  function enable(yes){snap.disabled=center.disabled=zoom.disabled=!yes}
  function destroy(){
    if(disposed)return;
    disposed=true;mode('done');abort.abort();observer.disconnect();stopInput();
    cam.remove();view.width=view.height=0;
    for(const name in images)delete images[name];
  }
  function getStage(){return {...state,lastPaint,activePointers:points.size}}
  async function capture(){
    if(state.mode!=='aim'||points.size||disposed)return;
    stopInput();mode('still');enable(false);
    // No added render, even when hit during a pending drag or a timed cue.
    // toBlob snapshots this canvas immediately; the UI only lives in sibling elements.
    const meta=Object.freeze({...lastPaint,width:view.width,height:view.height});
    const png=encode(view);
    onShutter?.(meta);
    let url;
    try {
      [url]=await Promise.all([png,new Promise(r=>setTimeout(r,275))]);
    } catch(error){
      if(!disposed){mode('aim');enable(true);help.textContent='未能保存照片，请再拍一次';onError?.(error)}
      return;
    }
    if(disposed){URL.revokeObjectURL(url);return}
    onCapture?.(url,meta);
    return url;
  }
  listen(snap,'click',capture);
  for (const evt of ['click','pointerdown','pointermove','pointerup','keydown','keyup','wheel'])
    listen(cam,evt,e=>e.stopPropagation());
  listen(window,'blur',releasePoints);listen(window,'pagehide',releasePoints);
  listen(document,'visibilitychange',()=>{if(document.hidden)releasePoints()});
  const ready=(async()=>{
    const files={bg:portrait?'classroom-golden-portrait':'classroom-golden-wide'};
    for(const name of shot==='first'?['pout','guide','smile','invite','surprise']:['wink'])files[name]=poses[name][4];
    const names=Object.keys(files);
    const loaded=await Promise.all(names.map(name=>load(new URL(files[name]+'.webp',name==='wink'?new URL('./clean/',import.meta.url):assetRoot).href)));
    if(disposed)return;
    names.forEach((name,index)=>images[name]=loaded[index]);
    const unit=portrait?320:464;
    view.width=unit*3;view.height=portrait?unit*4:unit*2;
    $('count').textContent=shot==='first'?'01 / 03':'03 / 03';
    help.textContent=touch?'拖动画面取景 · 双指缩放':'拖动画面取景 · 滚轮缩放';
    mode('aim');roundLayout();draw();enable(true);showCue();
  })();
  ready.catch(error=>{
    if(!disposed){help.textContent='画面加载失败，请刷新重试';onError?.(error)}
  });
  return {ready,destroy,getStage,capture};
}
