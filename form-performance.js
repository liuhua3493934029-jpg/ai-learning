/* A scroll-scrubbed stage: continuous surface → exploded sections → ascending helix.
   A bounded mesh uses GPU satin where available, with a Canvas fallback. No external assets or perpetual idle loop. */
(() => {
  const workerURL=new URL("form-render-worker.js?v=three-theme-2026-12",document.currentScript.src);
  let initialized=false;
  function initialize(){
    if(initialized)return;
    initialized=true;
  'use strict';
  const root=document.documentElement, section=document.getElementById('form-performance');
  const stage=document.getElementById('form-poster');
  let canvas=document.getElementById('form-canvas');
  const slider=document.getElementById('form-angle'), angleLabel=document.getElementById('form-angle-value');
  const play=document.getElementById('performance-play'), motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pulseButton=document.getElementById('performance-pulse');
  const chapters=[...document.querySelectorAll('[data-performance-chapter]')];
  const acts=[document.querySelector('.form-type'),...document.querySelectorAll('.performance-act')];
  const objectLabel=document.querySelector('.form-object-label');
  const progressTrack=document.querySelector('.performance-track span');
  const transition=document.querySelector('.performance-transition');
  const transitionLetters=[...transition.querySelectorAll('.transition-letter')];
  const transitionCaption=transition.querySelector('small');
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  let frame=0,last=0,progress=0,target=0,angle=0,visible=false,playing=false,manual=null,drag=null;
  let pulseTime=-1,pulseEnergy=0,staticPulse=false,pulseHeld=false,geometryRevision=0;
  const pointer={x:0,y:0,tx:0,ty:0,strength:0,target:0};
  let lastScroll=scrollY,chapter=-1;

  const active=()=>root.dataset.theme==='form'&&root.dataset.formCover!=='compact'&&!root.dataset.formEntry;
  const colors=[[243,240,232],[40,31,37],[227,229,213]];
  const inks=[[48,39,43],[245,239,227],[48,39,43]];
  const accents=[[99,56,70],[220,231,171],[99,56,70]];
  const rgb=c=>`rgb(${c.map(Math.round).join(' ')})`;
  const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function readableInk(bg){
    const luminance=c=>c.map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
    const light=[247,243,233],dark=inks[0],l=luminance(bg);
    const contrast=c=>{const ink=luminance(c);return (Math.max(l,ink)+.05)/(Math.min(l,ink)+.05);};
    const chosen=contrast(dark)>contrast(light)?dark:light;
    if(contrast(chosen)>=4.5)return chosen;
    // At middle luminances, the softer editorial inks need a full-contrast substitute.
    return (l+.05)/.05>1.05/(l+.05)?[0,0,0]:[255,255,255];
  }
  let transitionAct=-1,playState='';
  function palette(stops,p){const t=smooth(.15,.85,p<1?p:p-1);return stops[p<1?0:1].map((v,i)=>mix(v,stops[p<1?1:2][i],t));}
  function framing(w,h){
    const landscape=h<=500&&w/h>=4/3,mobile=w<=700&&!landscape,gutter=w<=700?20:w<=1050?32:Math.max(56,(w-1320)/2);
    let cy=h*(mobile?(h<700?.31:.275):h<=500?(w<=700?.42:.44):.49),maxSpan=h*(mobile?(h<700?.23:.25):h<=500?(w<=700?.34:.38):.57);
    if(landscape){const bottom=h-(h<=360||w<=700?145:159)-12,top=h<=360?78:96;maxSpan=Math.max(24,Math.min(maxSpan,bottom-top));cy=Math.min(cy,bottom-maxSpan/2);}
    return {mobile,cx:mobile?w*.53:(w*.49+w-gutter)/2,cy,maxSpan};
  }
  function framePalette(p){
    const bg=p<1?blend(colors[0],colors[1],smooth(.10,.46,p)):blend(colors[1],colors[2],smooth(1.18,1.82,p));
    const ink=readableInk(bg),accent=p<1?blend(accents[0],accents[1],smooth(.12,.46,p)):palette(accents,p);
    return {bg,ink,accent};
  }
  let typeProgress=-1,typeMotion=null,typePalette;
  function updateType(p){
    if(p===typeProgress&&motion.matches===typeMotion)return typePalette;
    typeProgress=p;typeMotion=motion.matches;
    // Enter the dark space before the first interlude. Contrast is selected from
    // the actual background, so opposing ink/background fades never meet in gray.
    const {bg,ink,accent}=framePalette(p);
    stage.style.setProperty('--stage-bg',rgb(bg));stage.style.setProperty('--stage-ink',rgb(ink));root.style.setProperty('--cover-ink',rgb(ink));stage.style.setProperty('--stage-accent',rgb(accent));
    progressTrack.style.transform=`scaleX(${p/2})`;
    const selected=Math.round(p);
    const fraction=p-Math.floor(p),interlude=motion.matches?0:Math.sin(fraction*Math.PI)**8;
    const interludeOpacity=smooth(.25,.85,interlude);
    transition.style.opacity=String(interludeOpacity);
    transition.style.visibility=interludeOpacity>.01?'visible':'hidden';
    const next=p<1?1:2;
    if(transitionAct!==next){
      transitionAct=next;
      transitionLetters.forEach((letter,i)=>letter.textContent=(next===1?'拆解':'重构')[i]);
      transitionCaption.textContent=next===1?'02 / UNFOLD THE FAMILIAR':'03 / MAKE IT YOUR OWN';
    }
    transitionLetters.forEach((letter,i)=>{
      const travel=(fraction-.5)*(i?1:-1);
      letter.style.transform=motion.matches?'none':`translate3d(${travel*80}px,${travel*110}px,0) rotate(${travel*12}deg)`;
    });
    acts.forEach((act,i)=>{
      const distance=p-i, opacity=(1-smooth(.12,.64,Math.abs(distance)))*(1-smooth(0,.25,interlude));
      act.style.opacity=String(opacity);act.style.visibility=opacity>.01?'visible':'hidden';
      act.style.transform=motion.matches?'none':`translate3d(${distance*-24}px,${distance*-65}px,0) rotate(${distance*-2}deg)`;
      act.inert=i!==selected;
    });
    if(chapter!==selected){
      chapter=selected;stage.dataset.performanceAct=String(chapter);
      chapters.forEach((button,i)=>{if(i===chapter)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
      objectLabel.replaceChildren(document.createTextNode(['OBJECT 01 / CONTINUITY','OBJECT 02 / DISASSEMBLY','OBJECT 03 / BECOMING'][chapter]));
    }
    return typePalette={bg,ink,accent};
  }
  // The worker owns the visible canvas. Keep one render in flight and one latest state.
  // Replacing only the canvas makes transfer failures reversible without touching learning UI.
  let backend='new',worker=null,mainRenderer=null,workerBusy=false,pendingState=null;
  let generation=0,startupTimer=0,renderTimer=0,transferred=false;
  let rendererStartedAt=0;
  const workerFailureReasons=new Set(['worker-bootstrap-error','worker-init-error','worker-render-error','gpu-context-lost','gpu-shader-compile','gpu-shader-link']);
  function recordFallback(reason){
    // Keep only bounded diagnostic codes, never course data or arbitrary errors.
    stage.dataset.formFallbackReason=reason;stage.dataset.formFallbackPhase=backend;
    stage.dispatchEvent(new CustomEvent('formrendererfallback',{bubbles:true,detail:{reason,phase:backend,elapsedMs:Math.round(performance.now()-rendererStartedAt)}}));
  }
  function notifyFrame(state,renderMs,renderer,presentationMs=renderMs){
    canvas.dispatchEvent(new CustomEvent('formrender',{detail:{renderer,renderMs,presentationMs,requestedAngle:state.requestedAngle,angle:state.angle}}));
  }
  function replaceTransferredCanvas(){
    if(!transferred)return;
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);canvas=replacement;transferred=false;bindCanvasEvents();
  }
  function endWorker(){
    clearTimeout(startupTimer);clearTimeout(renderTimer);
    const instance=worker;worker=null;instance?.terminate();
    workerBusy=false;pendingState=null;replaceTransferredCanvas();
  }
  function discardPresentation(){
    generation++;pendingState=null;
    // Keep the sleeping worker and its mesh warm. Hide the placeholder until a
    // current-generation frame arrives, so an old in-flight draw cannot flash.
    if(worker)canvas.style.visibility='hidden';
  }
  function useMainRenderer(reason='worker-error'){
    recordFallback(reason);
    endWorker();mainRenderer=null;backend='main';stage.dataset.formRenderer='main';schedule();
  }
  function applyCanvasViewport(viewport){
    const key=viewport?`${viewport.x},${viewport.y},${viewport.width},${viewport.height}`:'';
    if(canvas.dataset.viewport===key)return;
    canvas.dataset.viewport=key;
    for(const [property,value] of Object.entries(viewport?{left:viewport.x+'px',top:viewport.y+'px',width:viewport.width+'px',height:viewport.height+'px'}:{left:'0px',top:'0px',width:'100%',height:'100%'}))canvas.style[property]=value;
  }
  function paintSync(state){
    applyCanvasViewport(null);mainRenderer??=FormSurface.create(canvas);
    const started=performance.now();mainRenderer.render(state);stage.dataset.formSurface=mainRenderer.kind;
    canvas.style.removeProperty('visibility');
    updateType(state.progress);notifyFrame(state,performance.now()-started,'main');
  }
  function sendLatest(){
    if(backend!=='worker'||workerBusy||!pendingState||!active()||!visible||document.hidden)return;
    const state=pendingState;pendingState=null;workerBusy=true;
    renderTimer=setTimeout(()=>useMainRenderer('worker-render-timeout'),2000);
    try{worker.postMessage({type:'render',state});}catch{useMainRenderer('worker-send-error');}
  }
  function initializeRenderer(){
    rendererStartedAt=performance.now();
    let supported=false;try{supported=!!document.createElement('canvas').getContext('2d');}catch{}
    if(!supported||!globalThis.FormSurface){
      recordFallback(!supported?'canvas-unavailable':'renderer-unavailable');
      backend='none';stage.dataset.formRenderer='none';canvas.closest('figure').classList.add('no-canvas');
      pulseButton.disabled=true;pulseButton.title='当前浏览器使用静态图形';pulseTime=-1;staticPulse=false;updatePulseControl();return;
    }
    if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||!canvas.transferControlToOffscreen){recordFallback('worker-unsupported');backend='main';stage.dataset.formRenderer='main';return;}
    try{
      const instance=new Worker(workerURL);worker=instance;backend='starting';stage.dataset.formRenderer='starting';
      startupTimer=setTimeout(()=>useMainRenderer('worker-startup-timeout'),1500);
      worker.onerror=event=>{event.preventDefault();if(worker===instance)useMainRenderer('worker-script-error');};
      worker.onmessageerror=()=>{if(worker===instance)useMainRenderer('worker-message-error');};
      worker.onmessage=({data})=>{
        if(worker!==instance)return;
        if(data.type==='ready'){
          try{const surface=canvas.transferControlToOffscreen();transferred=true;worker.postMessage({type:'init',canvas:surface},[surface]);}catch{useMainRenderer('worker-transfer-error');}
          return;
        }
        if(data.type==='initialized'){clearTimeout(startupTimer);backend='worker';sendLatest();return;}
        if(data.type==='error'){useMainRenderer(workerFailureReasons.has(data.reason)?data.reason:'worker-error');return;}
        if(data.type!=='frame')return;
        clearTimeout(renderTimer);workerBusy=false;
        if(data.state.generation===generation&&data.state.geometryRevision===geometryRevision&&active()&&visible&&!document.hidden){
          const started=performance.now();applyCanvasViewport(data.viewport);updateType(data.state.progress);stage.dataset.formRenderer='worker';stage.dataset.formSurface=data.surface;
          canvas.style.removeProperty('visibility');
          notifyFrame(data.state,data.renderMs,'worker',performance.now()-started);
        }
        sendLatest();
      };
    }catch{useMainRenderer('worker-constructor-error');}
  }
  function renderSurface(state){
    if(backend==='new')initializeRenderer();
    if(backend==='none'){updateType(state.progress);return;}
    if(backend==='main'){paintSync(state);return;}
    pendingState=state;sendLatest();
  }
  function draw(now){
    frame=0;if(!active()||!visible||document.hidden)return;
    // Read layout before writing animation styles, avoiding a synchronous style flush.
    const w=stage.clientWidth,h=stage.clientHeight;
    const elapsed=last?Math.min((now-last)/1000,.25):.016;last=now;
    if(pulseTime>=0&&!pulseHeld){pulseTime+=elapsed;if(pulseTime>=2.8){pulseTime=-1;updatePulseControl();}}
    pulseEnergy=staticPulse?.85:pulseTime<0?0:Math.sin(Math.PI*pulseTime/2.8)**1.4;
    const pointerEase=motion.matches?1:1-Math.exp(-elapsed*12);
    for(const [key,targetKey] of [['x','tx'],['y','ty'],['strength','target']]){
      pointer[key]=mix(pointer[key],pointer[targetKey],pointerEase);
      if(Math.abs(pointer[key]-pointer[targetKey])<.001)pointer[key]=pointer[targetKey];
    }
    if(playing){target=Math.min(2,target+elapsed/9);manual=target;if(target>=2)setPlaying(false);}
    setPlaying(playing);
    const easing=motion.matches?1:1-Math.exp(-elapsed*15);
    progress=mix(progress,target,easing);if(Math.abs(progress-target)<.001)progress=target;
    angle=mix(angle,Number(slider.value),motion.matches?1:1-Math.exp(-elapsed*20));if(Math.abs(angle-Number(slider.value))<.025)angle=Number(slider.value);
    const {ink,accent}=framePalette(progress);
    const state={w,h,dpr:Math.min(devicePixelRatio||1,1.5),progress,angle,pulseTime,pulseEnergy,
      pointer:{x:pointer.x,y:pointer.y,strength:pointer.strength},ink,accent,geometryRevision,
      requestedAngle:Number(slider.value),generation};
    renderSurface(state);
    if(playing||(pulseTime>=0&&!pulseHeld)||Math.abs(progress-target)>.001||angle!==Number(slider.value)||pointer.x!==pointer.tx||pointer.y!==pointer.ty||pointer.strength!==pointer.target)schedule();
  }
  function schedule(){if(active()&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
  function setPlaying(value){
    playing=value;
    const state=motion.matches?'next':value?'pause':target>=1.99?'replay':'play';
    if(state===playState)return;
    playState=state;play.setAttribute('aria-pressed',String(value));
    play.innerHTML={next:'下一幕 <span aria-hidden="true">→</span>',pause:'暂停表演 <span aria-hidden="true">Ⅱ</span>',replay:'重播表演 <span aria-hidden="true">↺</span>',play:'播放表演 <span aria-hidden="true">▷</span>'}[state];
  }
  function updatePulseControl(){
    const activated=pulseTime>=0||staticPulse;
    stage.dataset.pulseState=staticPulse?'static':pulseTime>=0?'running':'idle';
    pulseButton.setAttribute('aria-pressed',String(activated));
    pulseButton.setAttribute('aria-label',activated?'复原形体':motion.matches?'查看静态解构形态':'触发解构脉冲');
    pulseButton.innerHTML=`<span class="performance-pulse-label">${activated?'复原形体':'解构脉冲'}</span><span class="performance-pulse-short" aria-hidden="true">${activated?'复原':'脉冲'}</span><span aria-hidden="true">${activated?'↙':'＋'}</span>`;
  }
  function resetField(){pointer.tx=pointer.ty=pointer.target=0;}
  function stop(){discardPresentation();cancelAnimationFrame(frame);frame=0;last=0;drag=null;pulseTime=-1;pulseHeld=false;staticPulse=false;pulseEnergy=0;resetField();pointer.x=pointer.y=pointer.strength=0;setPlaying(false);updatePulseControl();}
  function measure(){
    root.dataset.formStageVisible=String(active()&&visible);
    if(!active())return;
    const range=Math.max(1,section.offsetHeight-stage.offsetHeight);
    if(manual===null&&!motion.matches)target=clamp(-section.getBoundingClientRect().top/range)*2;
    schedule();
  }
  // WebKit may scroll a focused control back to its unstuck layout position.
  // Preserve mouse focus without moving the stage. Cancelling touch pointerdown
  // suppresses the synthesized click in WebKit; touch and keyboard stay native.
  [play,pulseButton,...chapters].forEach(button=>button.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.pointerType!=='mouse')return;
    event.preventDefault();button.focus({preventScroll:true});
  }));
  pulseButton.addEventListener('click',()=>{
    pulseHeld=false;
    if(pulseTime>=0||staticPulse){pulseTime=-1;staticPulse=false;}
    else if(motion.matches)staticPulse=true;
    else pulseTime=0;
    last=0;updatePulseControl();schedule();
  });
  play.addEventListener('click',()=>{
    if(motion.matches){manual=target>=1.99?0:Math.min(2,Math.floor(target)+1);target=manual;setPlaying(false);}
    else if(playing){target=manual=progress;pulseHeld=true;setPlaying(false);}
    else{if(target>=1.99)target=0;manual=target;pulseHeld=false;setPlaying(true);}
    schedule();
  });
  chapters.forEach(button=>button.addEventListener('click',()=>{manual=Number(button.dataset.performanceChapter);target=manual;setPlaying(false);schedule();}));
  slider.addEventListener('input',()=>{angleLabel.value=slider.value+'°';schedule();});
  function bindCanvasEvents(){
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,angle:Number(slider.value)};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{
      if(drag){slider.value=String(clamp(drag.angle+(e.clientX-drag.x)*.55,-180,180));angleLabel.value=slider.value+'°';schedule();return;}
      if(e.pointerType!=='mouse'||motion.matches||!active())return;
      const box=stage.getBoundingClientRect(),{cx,cy}=framing(box.width,box.height);
      pointer.tx=clamp((e.clientX-box.left-cx)/box.width,-.5,.5)*2;
      pointer.ty=clamp((e.clientY-box.top-cy)/box.height,-.5,.5)*2;
      pointer.target=1;schedule();
    });
    canvas.addEventListener('pointerleave',()=>{resetField();schedule();});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>drag=null);
  }
  bindCanvasEvents();
  // Focus/scrollIntoView can move the page while a control is clicked. Only an
  // intentional scroll gesture interrupts playback; no native scroll is prevented.
  function interruptPlayback(){if(active()&&visible){manual=null;if(playing)setPlaying(false);}}
  addEventListener('wheel',interruptPlayback,{passive:true});
  let touchStart=null;
  addEventListener('touchstart',e=>{const t=e.touches[0];touchStart=t?{x:t.clientX,y:t.clientY}:null;},{passive:true});
  addEventListener('touchmove',e=>{const t=e.touches[0];if(t&&touchStart&&Math.abs(t.clientY-touchStart.y)>Math.abs(t.clientX-touchStart.x)+5)interruptPlayback();},{passive:true});
  addEventListener('keydown',e=>{if(!e.target.closest('input,textarea,select')&&(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(e.key)||(e.key===' '&&!e.target.closest('button,a'))))interruptPlayback();});
  addEventListener('pointerdown',e=>{if(e.clientX>=document.documentElement.clientWidth)interruptPlayback();},{passive:true});
  addEventListener('scroll',()=>{if(Math.abs(scrollY-lastScroll)>1&&!playing)manual=null;lastScroll=scrollY;measure();},{passive:true});
  new ResizeObserver(()=>{
    geometryRevision++;
    if(stage.dataset.formSurface==='satin-webgl2'&&globalThis.FormSurface)applyCanvasViewport(FormSurface.viewport(stage.clientWidth,stage.clientHeight,Math.min(devicePixelRatio||1,1.5)));
    measure();
  }).observe(stage);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;root.dataset.formStageVisible=String(active()&&visible);if(visible){last=0;measure();}else stop();},{threshold:0}).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else measure();});
  addEventListener('pagehide',()=>{stop();if(worker){endWorker();mainRenderer=null;backend='new';stage.dataset.formRenderer='new';}});
  addEventListener('pageshow',measure);
  let surfaceThemeActive=root.dataset.theme==='form';
  document.addEventListener('visualthemechange',()=>{
    const next=root.dataset.theme==='form';if(next===surfaceThemeActive)return;surfaceThemeActive=next;
    root.dataset.formStageVisible=String(active()&&visible);if(!active())stop();else{last=0;measure();}
  });
  document.addEventListener('formentrystart',()=>{stop();measure();});
  document.addEventListener('formentryend',()=>{last=0;measure();});
  document.addEventListener('formcoverchange',()=>{root.dataset.formStageVisible=String(active()&&visible);if(!active())stop();else measure();});
  motion.addEventListener('change',()=>{stop();manual=target=Math.round(progress);measure();});
  setPlaying(false);updatePulseControl();updateType(0);measure();
  }
  document.addEventListener('formthemeinit',initialize);
  if(document.documentElement.dataset.theme==='form')initialize();
})();
