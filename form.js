/* FIELDWORK. Shared learning state, independent presentation; no idle animation. */
(() => {
  let initialized=false;
  function initialize(){
    if(initialized)return;
    initialized=true;
  'use strict';
  const root = document.documentElement;
  const hero = document.querySelector('.form-hero');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = () => root.dataset.theme === 'form';
  const coverToggle = document.getElementById('form-cover-toggle');
  const quickLink = document.getElementById('form-quick');
  function syncCover() {
    const compact = root.dataset.formCover === 'compact';
    coverToggle.setAttribute('aria-expanded', String(!compact));
    coverToggle.textContent = compact ? '展开封面 ↗' : '收起封面 ↓';
    document.getElementById('form-poster').inert = compact;
    document.getElementById('form-colophon').inert = compact;
    document.getElementById('form-performance').inert = compact;
    document.dispatchEvent(new CustomEvent('formcoverchange'));
  }
  coverToggle.addEventListener('click', () => {
    root.dataset.formCover = root.dataset.formCover === 'compact' ? 'expanded' : 'compact';
    syncCover();
    try {
      localStorage.setItem('ai_learning_form_cover', root.dataset.formCover);
      document.querySelector('.form-cover-note').textContent='封面已收起，下次打开直接学习。随时可以展开。';
    } catch {
      document.querySelector('.form-cover-note').textContent='本次已收起封面；浏览器未能保存此偏好。';
    }
  });
  // Read the existing course model; all writes still go through the original controls.
  const core = courses.filter(course=>course.group==='core');
  const route = document.getElementById('form-route-steps');
  const detail = document.getElementById('form-route-detail');
  const findNext = document.getElementById('form-find-next');
  const library = document.getElementById('courses');
  let lastToggle = null, feedbackTimer, pendingFeedback=null;
  const feedbackMarks=new Set();
  function clearFeedback(){
    clearTimeout(feedbackTimer);pendingFeedback=null;
    for(const element of feedbackMarks){element.classList.remove('form-changed');for(const key of ['formFeedback','formFeedbackKind','formFeedbackCount'])delete element.dataset[key];}
    feedbackMarks.clear();
  }
  function nextCourse() { return core.find(course=>state[course.id]!=='done'&&state[course.id]!=='skip'); }
  function routeSummary() {
    const next=nextCourse();
    detail.textContent=next?`下一课 / ${next.title}`:'主线已走过，把学到的带进下一个项目。';
  }
  function locate(id) {
    document.querySelector('[data-tab=core]').click();
    document.dispatchEvent(new CustomEvent('formcourselocate',{detail:{id}}));
    const course=library.querySelector(`[data-course-id="${id}"]`);
    if (!course) return;
    const inset=parseFloat(getComputedStyle(root).scrollPaddingTop)||0;
    window.scrollTo({top:shortReading()?readingTop(course):course.getBoundingClientRect().top+scrollY-inset,behavior:motion.matches||shortReading()?'instant':'smooth'});
    const title=course.querySelector('h3');title.tabIndex=-1;title.focus({preventScroll:true});
    course.classList.add('form-located');
    setTimeout(()=>course.classList.remove('form-located'),5500);
  }
  const foldNames = {
    'old-1':'Codex 实战', 'old-2':'视频制作', 'old-3':'AI 日报', 'old-5':'Agent Skills',
    'old-6':'Skills 实操', 'new-spec':'规范开发', 'old-11':'团队工作流',
    'new-review':'AI 代码审查', 'new-mcp':'MCP 应用', 'new-eval':'Agent 评估'
  };
  core.forEach((course,index)=>{
    const button=document.createElement('button');button.type='button';button.dataset.formCourse=course.id;
    const number=document.createElement('span');number.className='form-fold-number';number.textContent=String(index+1).padStart(2,'0');
    const status=document.createElement('span');status.className='form-fold-status';
    const name=document.createElement('span');name.className='form-fold-name';name.textContent=foldNames[course.id]||course.title;
    button.title=course.title;
    button.append(number,name,status);button.addEventListener('click',()=>locate(course.id));
    const describe=()=>detail.textContent=`${String(index+1).padStart(2,'0')} / ${course.title}`;
    button.addEventListener('pointerenter',describe);button.addEventListener('focus',describe);
    button.addEventListener('pointerleave',()=>{if(!route.contains(document.activeElement))routeSummary();});
    button.addEventListener('blur',routeSummary);route.append(button);
  });
  // Frame the next fold on first view. User browsing then owns the strip;
  // layout/theme restoration preserves its horizontal position independently.
  let routeFrame=0,routeRevealKey='',routeOwned=false,routeRatio=0,routeIntentUntil=0,routeRestore=false;
  function queueRoute(reflow=false){
    routeRestore=routeRestore||reflow;
    if(!routeFrame)routeFrame=requestAnimationFrame(()=>{
      routeFrame=0;if(!active()||document.hidden||!route.clientWidth)return;
      const width=route.clientWidth,range=Math.max(0,route.scrollWidth-width),rect=route.getBoundingClientRect();
      if(range<1){routeRevealKey='';return;}
      if(routeOwned){if(routeRestore)route.scrollTo({left:routeRatio*range,behavior:'instant'});routeRestore=false;return;}
      if(rect.bottom<=0||rect.top>=innerHeight-(innerWidth<=700?62:0))return;
      const next=nextCourse(),button=next&&route.querySelector(`[data-form-course="${next.id}"]`),key=next?.id+':'+width;
      if(!button||key===routeRevealKey)return;
      const box=button.getBoundingClientRect(),left=route.scrollLeft+box.left-rect.left-(width-box.width)/2;
      route.scrollTo({left:Math.max(0,Math.min(range,left)),behavior:'instant'});routeRevealKey=key;routeRestore=false;
    });
  }
  function ownRoute(){
    routeOwned=true;routeRestore=false;routeIntentUntil=performance.now()+1600;
    const range=route.scrollWidth-route.clientWidth;if(range>0)routeRatio=route.scrollLeft/range;
  }
  route.addEventListener('pointerdown',ownRoute,{passive:true});
  route.addEventListener('pointermove',event=>{if(event.buttons)routeIntentUntil=performance.now()+1600;},{passive:true});
  route.addEventListener('focusin',ownRoute);
  route.addEventListener('wheel',event=>{if(event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))ownRoute();},{passive:true});
  route.addEventListener('scroll',()=>{
    const range=route.scrollWidth-route.clientWidth;
    if(active()&&routeOwned&&range>0&&performance.now()<routeIntentUntil)routeRatio=route.scrollLeft/range;
  },{passive:true});
  new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))queueRoute();},{threshold:.15}).observe(route);
  let routeWidth=0;
  new ResizeObserver(()=>{if(route.clientWidth!==routeWidth){routeWidth=route.clientWidth;routeIntentUntil=0;queueRoute(true);}}).observe(route);
  findNext.addEventListener('click',()=>{const next=nextCourse();if(next)locate(next.id);});
  function updateLearning() {
    const next=nextCourse();
    quickLink.textContent=next?'继续学习 ↗':'浏览课程 ↓';
    quickLink.href=next?next.url:'#learning-library';
    if(next){
      quickLink.target='_blank';quickLink.rel='noopener noreferrer';
      quickLink.setAttribute('aria-label',`继续学习：${next.title}（新标签页）`);
    }else{
      quickLink.removeAttribute('target');quickLink.removeAttribute('rel');
      quickLink.setAttribute('aria-label','主线已走过，浏览课程目录');
    }
    for (const button of route.children) {
      const course=core.find(c=>c.id===button.dataset.formCourse), done=state[course.id]==='done', skipped=state[course.id]==='skip';
      button.dataset.state=done?'done':skipped?'skip':next?.id===course.id?'next':'todo';
      const label=done?'已完成':skipped?'已跳过':next?.id===course.id?'下一课':'待学习';
      button.querySelector('.form-fold-status').textContent=done?'✓':skipped?'—':next?.id===course.id?'↗':'·';
      button.setAttribute('aria-label',`${button.querySelector('.form-fold-number').textContent} ${course.title}，${label}，定位课程`);
    }
    findNext.disabled=!next;
    findNext.textContent=next?'定位下一课 ↗':'主线已走过 ✓';
    routeSummary();
    queueRoute();
    clearFeedback();
    if(lastToggle&&active()) {
      const course=courses.find(c=>c.id===lastToggle),card=library.querySelector(`[data-course-id="${lastToggle}"]`);
      if(card&&course){
        const items=courses.filter(c=>c.group===course.group),done=items.filter(c=>state[c.id]==='done').length;
        const kind=state[lastToggle]==='done'?'done':'undo';
        card.classList.add('form-changed');
        card.dataset.formFeedback=kind==='done'?(course.group==='core'&&done===items.length?'这一程，已成形。':'又一折，已成形。'):'留待下一次实践。';
        card.dataset.formFeedbackCount=`${String(done).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}`;
        card.dataset.formFeedbackKind=kind;feedbackMarks.add(card);
        const actions=card.querySelector('.card-actions');
        actions.dataset.formFeedback=card.dataset.formFeedback;actions.dataset.formFeedbackCount=card.dataset.formFeedbackCount;feedbackMarks.add(actions);
        const fold=route.querySelector(`[data-form-course="${lastToggle}"]`);
        if(fold){fold.dataset.formFeedbackKind=kind;feedbackMarks.add(fold);}
        pendingFeedback={id:lastToggle,kind};
        feedbackTimer=setTimeout(clearFeedback,1600);
      }
    }
    lastToggle=null;
  }
  library.addEventListener('click',event=>{
    const button=event.target.closest('[data-action=toggle]');
    if(active()&&button)lastToggle=button.closest('[data-course-id]').dataset.courseId;
  },true);
  new MutationObserver(updateLearning).observe(library,{childList:true});
  let presentationActive=null;
  function sync() {
    const next=active();
    if(presentationActive===next)return;
    presentationActive=next;
    routeIntentUntil=0;queueRoute(true);
    hero.inert=!active();
    syncCover();
    document.querySelector('.form-route').inert=!active();
    if(active())updateLearning();
  }
  document.addEventListener('visualthemechange',sync);
  updateLearning();sync();

  // The original articles become pages of a horizontally scrubbed course book.
  // No cloned course controls or second progress model: render() still owns both.
  const selectedPages = new Map();
  let galleries = [], galleryFrame = 0,themeReadingId=null,galleryThemeActive=active();
  const palette = [[235,228,216],[226,231,217],[234,222,223],[225,225,237],[230,234,210]];
  const limit = (value,min,max)=>Math.max(min,Math.min(max,value));
  const spectacle=phase=>{const f=limit(phase,0,1),x=limit(Math.min(f,1-f)/.28,0,1);return x*x*(3-2*x);};
  const ramp=(a,b,x)=>{const t=limit((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  // Give the open sculpture and its title a longer passage, with a little
  // breathing room at either page. The clock follows the actual stage phase,
  // so reversing or changing destination keeps the same visible trajectory.
  const stageClock=phase=>phase+1.8*ramp(.18,.82,phase)+.18*(ramp(0,.18,phase)+ramp(.82,1,phase));
  const shortReading=()=>innerHeight<=500&&innerWidth/innerHeight>=4/3;
  let readingCamera=null;
  const readingTop=card=>limit(card.getBoundingClientRect().top+scrollY+card.querySelector('h3').offsetTop-70,0,Math.max(0,document.documentElement.scrollHeight-innerHeight));
  function syncGalleryTabStops(gallery,index){
    const page=active()?index:'all';if(gallery.keyboardPage===page)return;
    gallery.keyboardPage=page;
    gallery.tabStops.forEach((stops,i)=>stops.forEach(([control,original])=>{
      const value=page!=='all'&&i!==page?'-1':original;
      if(value===null)control.removeAttribute('tabindex');else control.setAttribute('tabindex',value);
    }));
  }
  function stopReadingCamera(gallery,suppressed=false){
    gallery.camera=null;gallery.cameraSuppressed=suppressed;delete gallery.grid.parentElement.dataset.courseCamera;
    if(readingCamera===gallery)readingCamera=null;
  }
  function settleReadingCamera(anchor='title'){
    const gallery=readingCamera;if(!gallery)return;
    const index=limit(Math.round(gallery.grid.scrollLeft/gallery.grid.clientWidth),0,gallery.cards.length-1);
    gallery.cancelDrag();gallery.cancelTurn(true);gallery.grid.scrollTo({left:index*gallery.grid.clientWidth,behavior:'instant'});
    selectedPages.set(gallery.group,gallery.cards[index].dataset.courseId);gallery.index=index;gallery.grid.dataset.currentCourse=gallery.cards[index].dataset.courseId;
    const card=gallery.cards[index],top=anchor==='card'?limit(card.getBoundingClientRect().top+scrollY-70,0,Math.max(0,document.documentElement.scrollHeight-innerHeight)):readingTop(card);
    scrollTo({top,behavior:'instant'});scheduleGallery();
  }
  function followReadingCamera(gallery,phase,index){
    if(!shortReading()||motion.matches){stopReadingCamera(gallery);return;}
    if(phase<.002||phase>.998){
      if(gallery.camera){const camera=gallery.camera;scrollTo({top:index===camera.origin?camera.from:readingTop(gallery.cards[index]),behavior:'instant'});stopReadingCamera(gallery);}
      gallery.cameraSuppressed=false;return;
    }
    if(gallery.cameraSuppressed)return;
    const book=gallery.grid.parentElement;
    if(!gallery.camera){
      if(readingCamera&&readingCamera!==gallery)stopReadingCamera(readingCamera,true);
      gallery.camera={from:scrollY,scroll:scrollY,origin:gallery.score?.origin??gallery.announcedIndex??index,opened:false,last:performance.now()};readingCamera=gallery;
    }
    book.dataset.courseCamera='true';
    const rect=book.getBoundingClientRect(),middle=rect.top+scrollY+book.clientHeight*(book.clientWidth<701?.41:.43)-innerHeight*(innerWidth<=700?.31:.34);
    const camera=gallery.camera,destination=gallery.score?.destination??index,show=spectacle(phase),now=performance.now();
    if(show>.95)camera.opened=true;
    if(camera.destination!==destination){camera.destination=destination;camera.last=now;}
    const arrival=destination===camera.origin?camera.from:readingTop(gallery.cards[destination]);
    const reading=camera.opened?arrival:camera.from,to=reading+(middle-reading)*ramp(0,.95,show);
    const gain=1-Math.exp(-Math.min(80,Math.max(0,now-camera.last))/30);camera.last=now;camera.scroll+=(to-camera.scroll)*gain;
    scrollTo({top:limit(camera.scroll,0,Math.max(0,document.documentElement.scrollHeight-innerHeight)),behavior:'instant'});
    book.style.setProperty('--course-screen-left',rect.left+'px');book.style.setProperty('--course-screen-width',rect.width+'px');
  }
  function drawGalleries() {
    galleryFrame=0;
    if(!active()||document.hidden)return;
    for(const gallery of galleries){
      const {grid,cards,group,previous,next,count,bar,announcement,art}=gallery, width=grid.clientWidth;
      if(!width)continue;
      // A resize can reach rAF before ResizeObserver. Do not interpret the old
      // pixel offset using the new page width and accidentally select a new page.
      if(width!==gallery.width){gallery.restore();continue;}
      const position=limit(grid.scrollLeft/width,0,cards.length-1), index=Math.round(position);
      selectedPages.set(group,cards[index].dataset.courseId);
      gallery.index=index;
      syncGalleryTabStops(gallery,index);
      // A multi-course journey is one selection. Announce its settled course,
      // rather than queueing every hidden intermediate title for screen readers.
      if(!gallery.score&&Math.abs(position-index)<.002&&gallery.announcedIndex!==index){
        if(gallery.announcedIndex!==undefined)announcement.textContent=`第 ${index+1} 课，${cards[index].querySelector('h3').textContent}`;
        gallery.announcedIndex=index;
      }
      if(gallery.target!==null&&Math.abs(position-gallery.target)<.002)gallery.target=null;
      const destination=gallery.target??index;
      previous.disabled=destination===0;next.disabled=destination===cards.length-1;
      const pageNumber=`${String(index+1).padStart(2,'0')} / ${String(cards.length).padStart(2,'0')}`;
      if(count.textContent!==pageNumber)count.textContent=pageNumber;
      bar.style.transform=`scaleX(${(position+1)/cards.length})`;
      const a=palette[Math.floor(position)%palette.length], b=palette[Math.min(Math.floor(position)+1,cards.length-1)%palette.length], t=position-Math.floor(position);
      grid.parentElement.style.setProperty('--course-paper',`rgb(${a.map((value,i)=>Math.round(value+(b[i]-value)*t)).join(' ')})`);
      const phase=motion.matches?0:gallery.phase(position),show=spectacle(phase),book=grid.parentElement;
      followReadingCamera(gallery,phase,index);
      book.style.setProperty('--course-show',String(show));book.dataset.stageActive=String(show>.45);
      book.style.setProperty('--course-title',String(1-ramp(0,.16,phase)*(1-ramp(.86,1,phase))));
      book.style.setProperty('--course-detail',String(1-ramp(.04,.25,phase)*(1-ramp(.9,1,phase))));
      book.style.setProperty('--course-actions',String(1-ramp(.07,.28,phase)*(1-ramp(.93,1,phase))));
      book.style.setProperty('--stage-label',String(ramp(.12,.28,phase)*(1-ramp(.74,.86,phase))));
      book.dataset.performancePhase=phase.toFixed(4);book.dataset.journey=String(!!gallery.score);
      if(gallery.lastPosition!==undefined&&Math.abs(position-gallery.lastPosition)>.001)gallery.direction=Math.sign(position-gallery.lastPosition);
      gallery.lastPosition=position;
      const stageDestination=gallery.score?.destination??limit(gallery.direction<0?Math.floor(position):Math.ceil(position),0,cards.length-1);
      const origin=gallery.score?.origin??limit(gallery.direction<0?Math.ceil(position):Math.floor(position),0,cards.length-1);
      const routeLabel=`${String(origin+1).padStart(2,'0')} — ${String(stageDestination+1).padStart(2,'0')}`;
      const courseTitle=cards[stageDestination].querySelector('h3').textContent;
      if(gallery.stage.textContent!==routeLabel)gallery.stage.textContent=routeLabel;
      if(gallery.stageTitle.textContent!==courseTitle)gallery.stageTitle.textContent=courseTitle;
      const label=`正在前往 / ${String(stageDestination+1).padStart(2,'0')}`;if(gallery.stageLabel.textContent!==label)gallery.stageLabel.textContent=label;
      const confirmation=gallery.confirmedId===cards[index].dataset.courseId?gallery.confirmation*(1-show):0;
      art.draw(motion.matches?index:position,phase,confirmation);
      gallery.paintedConfirmation=confirmation;
      gallery.paintedPhase=phase;
      cards.forEach((card,i)=>{
        const phase=motion.matches?0:limit(position-i,-1,1), distance=Math.abs(phase);
        card.style.setProperty('--course-pan',`${phase*170}px`);
        card.style.setProperty('--course-rise',`${distance*110}px`);
        card.style.setProperty('--course-turn',`${phase*-76}deg`);
        card.style.setProperty('--course-scale',String(1-distance*.14));
        card.style.setProperty('--course-fade',String(1-distance*.65));
        card.style.setProperty('--course-fold',String(distance*.65));
        card.style.setProperty('--course-number-opacity',String(1-Math.min(distance*2.5,1)));
        card.dataset.galleryCurrent=String(i===index);
      });
      grid.dataset.coursePosition=position.toFixed(3);
      grid.dataset.currentCourse=cards[index].dataset.courseId;
    }
  }
  function scheduleGallery(){if(active()&&!document.hidden&&!galleryFrame)galleryFrame=requestAnimationFrame(drawGalleries);}
  let ribbonSurface;
  function createRibbonSurface(){
    const buffer=document.createElement('canvas');buffer.className='course-ribbon-buffer';let gl;
    try{gl=buffer.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});}catch{return null;}
    if(!gl)return null;
    const renderer={lost:false};
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('ribbon shader');}return s;};
    try{
      const vertex=shader(gl.VERTEX_SHADER,`attribute vec3 aPosition;attribute vec3 aNormal;attribute float aEdge;uniform float uLift;uniform float uFraming;varying vec3 vPosition;varying vec3 vNormal;varying float vEdge;
        void main(){float p=uFraming*640.0/(640.0-aPosition.z);gl_Position=vec4(aPosition.x*p/200.0,.05-aPosition.y*p/200.0+uLift,-aPosition.z/500.0,1.0);vPosition=aPosition;vNormal=aNormal;vEdge=aEdge;}`);
      const fragment=shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform float uShow;varying vec3 vPosition;varying vec3 vNormal;varying float vEdge;
        void main(){vec3 view=normalize(vec3(0.,0.,640.)-vPosition),n=normalize(vNormal);bool back=dot(n,view)<0.;if(back)n=-n;
          vec3 key=normalize(vec3(-.65,-.8,1.15)),fill=normalize(vec3(.8,.3,.6));vec3 halfVector=normalize(key+view);
          float facing=max(dot(n,view),0.),diffuse=.4+.5*max(dot(n,key),0.)+.17*max(dot(n,fill),0.);
          vec3 base=back?vec3(.36,.19,.27):vec3(.76,.63,.52);base=mix(base,back?vec3(.52,.23,.34):vec3(.88,.70,.47),uShow*.65);
          vec3 reflection=reflect(-view,n);float softbox=exp(-pow((reflection.y+.22+reflection.x*.28)/.24,2.));
          float secondBox=exp(-pow((reflection.x+reflection.y*.4+.2)/.22,2.))*.2,edgeBox=exp(-pow((reflection.x-.62)/.14,2.))*.15;
          float shine=pow(max(dot(n,halfVector),0.),48.)*.2,rim=pow(1.-facing,3.);
          vec3 color=base*diffuse+vec3(1.,.93,.79)*(softbox*.3+secondBox+shine)+vec3(.72,.81,.82)*edgeBox;
          color+=rim*vec3(.16,.10,.13);color=mix(color,vec3(.32,.18,.22)*(.6+.4*max(dot(n,key),0.)),vEdge);
          gl_FragColor=vec4(clamp(color,0.,1.),1.);}`);
      const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('ribbon program');
      gl.useProgram(program);const geometry=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
      for(const [name,count,offset] of [['aPosition',3,0],['aNormal',3,12],['aEdge',1,24]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,count,gl.FLOAT,false,28,offset);}
      const lift=gl.getUniformLocation(program,'uLift'),framing=gl.getUniformLocation(program,'uFraming'),showLight=gl.getUniformLocation(program,'uShow');gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
      buffer.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.lost=true;scheduleGallery();});
      renderer.draw=(canvas,data,size,energy,show)=>{
        if(renderer.lost||gl.isContextLost())return false;
        const ctx=canvas.getContext('2d');if(!ctx)return false;
        if(buffer.width!==size){buffer.width=buffer.height=size;}
        if(canvas.width!==size){canvas.width=canvas.height=size;}
        gl.viewport(0,0,size,size);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(lift,0);gl.uniform1f(framing,1/(1+energy*.35));gl.uniform1f(showLight,show);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/7);
        ctx.clearRect(0,0,size,size);ctx.drawImage(buffer,0,0);return true;
      };
      return renderer;
    }catch{gl.getExtension('WEBGL_lose_context')?.loseContext();return null;}
  }
  function courseArtwork(total){
    const figure=document.createElement('div');figure.className='course-art';figure.setAttribute('aria-hidden','true');
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 400 400');
    const shadow=document.createElementNS(ns,'ellipse');shadow.setAttribute('cx','206');shadow.setAttribute('cy','342');shadow.setAttribute('rx','92');shadow.setAttribute('ry','12');shadow.setAttribute('fill','#493039');shadow.setAttribute('class','course-art-shadow');svg.append(shadow);
    const canvas=document.createElement('canvas');canvas.className='course-art-canvas';figure.append(canvas);
    const surface=document.createElementNS(ns,'g');surface.setAttribute('class','course-art-surface');svg.append(surface);
    // A finite ribbon, not a looping video: the scroll position is its complete
    // pose. Shared vertices, normals and painter depth give it an actual front,
    // underside and cut edge. Every gesture is reversible at the same position.
    const segments=128,lanes=10,sectorSize=segments/8,faces=[];
    for(let u=0;u<segments;u++){
      for(let v=0;v<lanes;v++)faces.push({u,v,edge:0});
      faces.push({u,v:0,edge:-1},{u,v:lanes,edge:1});
    }
    for(let sector=0;sector<8;sector++)for(const cap of [-1,1])for(let v=0;v<lanes;v++)faces.push({u:(sector+(cap>0?1:0))*sectorSize,v,edge:2,cap,sector});
    let paths;const fallbackPaths=()=>paths||(paths=faces.map(()=>{const path=document.createElementNS(ns,'path');path.setAttribute('stroke-width','.55');path.setAttribute('stroke-linejoin','round');surface.append(path);return path;}));
    figure.prepend(svg);let last=-1,lastPhase=-1,lastConfirmation=0,lastSize=0,lastLost=false;
    const geometry=new Float32Array(faces.length*6*7);
    const unit=([x,y,z])=>{const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n];};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const difference=(a,b)=>a.map((n,i)=>n-b[i]);
    const light=unit([-.45,-.75,1]),half=unit([light[0],light[1],light[2]+1]);
    const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
    function draw(position,phase=position-Math.floor(position),confirmation=0){
      const left=Math.floor(position),fraction=position-left,t=fraction*fraction*(3-2*fraction),show=spectacle(phase),pose=Math.min((left+t)*(1-show)+position*show,total-1),energy=Math.sin(phase*Math.PI)**2;
      const completed=Math.max(0,confirmation),undone=Math.max(0,-confirmation),shapeEnergy=Math.max(energy,completed*.95);
      const opening=Math.max(ramp(.06,.32,phase)*(1-ramp(.55,.76,phase)),completed*.55,undone*.35);
      const book=figure.parentElement,w=figure.clientWidth,bw=book.clientWidth,bh=book.clientHeight;
      const camera=book.dataset.courseCamera==='true',span=camera?Math.min(bw*.56,innerHeight*(innerWidth<=700?.75:.65)):Math.min(Math.max(bw*.84,bh*.95),bh*1.28,bw*1.65),zoom=(1+show*(span/w-1))*(1+completed*.04+undone*.02);
      const size=Math.min(1200,Math.max(180,Math.ceil(w*zoom*Math.min(devicePixelRatio||1,1.5)))),lost=!!ribbonSurface?.lost;
      if(Math.abs(last-position)<.0001&&Math.abs(lastPhase-phase)<.00001&&Math.abs(lastConfirmation-confirmation)<.00001&&size===lastSize&&lost===lastLost)return;last=position;lastPhase=phase;lastConfirmation=confirmation;lastSize=size;lastLost=lost;
      if(ribbonSurface===undefined)ribbonSurface=createRibbonSurface();
      const yaw=.32+Math.sin(pose*.61)*.28+phase*Math.PI*2-completed*.28+undone*.16,tilt=.58+Math.sin(pose*.42)*.14-energy*.9-completed*.22+undone*.2,roll=-.32+pose*.34+energy*1.7+completed*1.2-undone*.55;
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(tilt),sx=Math.sin(tilt),cz=Math.cos(roll),sz=Math.sin(roll);
      const rotate=([x,y,z])=>{const a=x*cy+z*sy,b=z*cy-x*sy,c=y*cx-b*sx,d=y*sx+b*cx;return [a*cz-c*sz,a*sz+c*cz,d];};
      const vertices=Array.from({length:segments+1},(_,u)=>Array.from({length:lanes+1},(_,v)=>{
        const angle=u/segments*Math.PI*2+opening*.58*(v/lanes)**1.4,s=Math.sin(angle),c=Math.cos(angle),across=v/lanes*2-1;
        const radius=113-23*completed+12*undone+9*Math.cos(3*angle+pose*.36)*(1-shapeEnergy*.85),width=34+energy*8+30*completed-5*undone;
        const twist=(.74*Math.sin(2*angle+pose*.53)+pose*.19)*(1-shapeEnergy)+shapeEnergy*(.34+.12*Math.sin(angle*8));
        const radial=width*across*Math.cos(twist),height=width*across*Math.sin(twist)+opening*10*Math.sin(v/lanes*Math.PI);
        return rotate([(radius+radial)*c,(radius+radial)*s,28*Math.sin(2*angle+pose*.48)*(1-shapeEnergy*.8)+height]);
      }));
      const project=([x,y,z])=>{const perspective=640/(640-z)/(1+energy*.35);return [200+x*perspective,190+y*perspective];};
      const normals=vertices.map((row,u)=>row.map((p,v)=>unit(cross(difference(row[Math.min(lanes,v+1)],row[Math.max(0,v-1)]),difference(vertices[(u+1)%segments][v],vertices[(u+segments-1)%segments][v])))));
      // Each blade transforms its shared vertices once. Higher surface detail
      // should not repeat the same spatial rotation for every adjoining face.
      const sections=Array.from({length:8},(_,sector)=>{
        const angle=(sector+.5)/8*Math.PI*2,pivot=79-53*completed+17*undone,center=rotate([Math.cos(angle)*pivot,Math.sin(angle)*pivot,0]);
        const axis=unit(rotate([-Math.sin(angle),Math.cos(angle),0])),swing=opening*.72,co=Math.cos(swing),si=Math.sin(swing);
        const spin=p=>{const c=cross(axis,p),d=dot(axis,p);return p.map((n,i)=>n*co+c[i]*si+axis[i]*d*(1-co));};
        const travel=rotate([Math.cos(angle)*opening*9,Math.sin(angle)*opening*9,opening*8*Math.sin(angle)]);
        const transform=p=>spin(difference(p,center)).map((n,i)=>n+center[i]+travel[i]);
        const start=sector*sectorSize;
        return {spin,transform,points:vertices.slice(start,start+sectorSize+1).map(row=>row.map(transform)),normals:normals.slice(start,start+sectorSize+1).map(row=>row.map(spin))};
      });
      let offset=0;
      const drawn=faces.map(face=>{
        const {u,v,edge,cap}=face,sector=face.sector??Math.floor(u/sectorSize),section=sections[sector],local=u-sector*sectorSize;let points,smooth,normal;
        if(cap){const a=vertices[u][v],b=vertices[u][v+1],offset=rotate([0,0,-3.2*opening]);points=[a,b,b.map((n,i)=>n+offset[i]),a.map((n,i)=>n+offset[i])];}
        else if(edge){const a=vertices[u][v],b=vertices[u+1][v],offset=rotate([0,0,-3.2]);points=[a,b,b.map((n,i)=>n+offset[i]),a.map((n,i)=>n+offset[i])];}
        if(edge){normal=section.spin(unit(cross(difference(points[3],points[0]),difference(points[1],points[0]))));points=points.map(section.transform);smooth=[normal,normal,normal,normal];}
        else{points=[section.points[local][v],section.points[local+1][v],section.points[local+1][v+1],section.points[local][v+1]];smooth=[section.normals[local][v],section.normals[local+1][v],section.normals[local+1][v+1],section.normals[local][v+1]];}
        for(const j of [0,1,2,0,2,3]){const p=points[j],n=smooth[j];geometry[offset++]=p[0];geometry[offset++]=p[1];geometry[offset++]=p[2];geometry[offset++]=n[0];geometry[offset++]=n[1];geometry[offset++]=n[2];geometry[offset++]=edge?1:0;}
        return {points,normal,edge,v,cap};
      });
      let accelerated=false;try{accelerated=!!ribbonSurface?.draw(canvas,geometry,size,energy,Math.max(show,completed*.92,undone*.3));}catch{ribbonSurface.lost=true;}
      canvas.hidden=!accelerated;surface.style.display=accelerated?'none':'';figure.dataset.courseSurface=accelerated?'ribbon-webgl':'ribbon-svg';
      if(!accelerated){
        // Project, shade and sort only the compatibility path. GPU depth testing
        // and interpolated normals handle these operations on the primary path.
        drawn.forEach(face=>{face.depth=face.points.reduce((sum,p)=>sum+p[2],0)/4;if(!face.normal)face.normal=unit(cross(difference(face.points[3],face.points[0]),difference(face.points[1],face.points[0])));face.back=face.normal[2]<0;});
        drawn.sort((a,b)=>a.depth-b.depth).forEach((face,i)=>{
          const {normal,back,edge,v}=face,facing=back?normal.map(n=>-n):normal;
          const diffuse=Math.max(0,dot(facing,light)),shine=Math.pow(Math.max(0,dot(facing,half)),24);
          const resting=back?[111,68,82]:[208,177,151],lit=back?[163,74,102]:[242,201,148];
          const base=edge?[112,71,77]:resting.map((n,i)=>n+(lit[i]-n)*Math.max(show,completed*.92,undone*.3)*.8),shade=.48+.52*diffuse;
          const tint=edge?0:Math.sin(v/lanes*Math.PI)*6;
          const color=`rgb(${base.map((n,i)=>Math.round(limit(n*shade+tint+shine*(i===2?34:43),0,255))).join(' ')})`;
          const path=fallbackPaths()[i];if(face.cap&&opening<.001){path.setAttribute('d','');path.removeAttribute('fill');path.removeAttribute('stroke');return;}path.setAttribute('d',face.points.map(project).map(([x,y],j)=>`${j?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')+'Z');path.setAttribute('fill',color);path.setAttribute('stroke',color);
        });
      }
      shadow.setAttribute('opacity',String(.19*(1-show)*(1+completed*.4)));shadow.setAttribute('rx',String(92-energy*19-completed*22+undone*8));
      figure.style.setProperty('--stage-x',`${(bw*(camera?.72:.5)-figure.offsetLeft-w/2)*show}px`);
      figure.style.setProperty('--stage-y',`${(bh*(bw<701?.41:.43)-figure.offsetTop-w/2)*show}px`);
      figure.style.setProperty('--stage-scale',String(zoom));
      figure.dataset.confirmation=confirmation.toFixed(4);figure.dataset.stagePhase=phase.toFixed(4);figure.dataset.stageScale=zoom.toFixed(3);figure.dataset.stageEnergy=energy.toFixed(4);
      figure.dataset.morphPosition=position.toFixed(4);
    }
    return {element:figure,draw};
  }
  function setupGalleries(){
    if(!active())return;
    if(galleries.length&&galleries.every(g=>g.grid.isConnected)&&library.querySelectorAll('.course-grid').length===galleries.length)return;
    const continuing=new Map(galleries.filter(g=>g.confirmedId).map(g=>[g.confirmedId,g.paintedConfirmation]));
    for(const gallery of galleries){gallery.cancelConfirmation?.();gallery.cancelDrag?.();gallery.cancelTurn?.(true);gallery.resize.disconnect();}
    galleries=[];
    for(const section of library.querySelectorAll('.course-section')){
      const grid=section.querySelector('.course-grid'), cards=[...grid.children], group=section.getAttribute('aria-labelledby');
      const focused=grid.contains(document.activeElement)?document.activeElement:null;
      const book=document.createElement('div');book.className='course-book';section.insertBefore(book,grid);book.append(grid);
      // Reparenting a focused original control blurs it. Keep render()'s focus
      // restoration intact, including when the selected page is still moving.
      focused?.focus({preventScroll:true});
      const stage=document.createElement('div');stage.className='course-stage';stage.setAttribute('aria-hidden','true');const stageNumber=document.createElement('span');stageNumber.className='course-stage-number';const caption=document.createElement('div');caption.className='course-stage-caption';const stageLabel=document.createElement('span');stageLabel.className='course-stage-label';const stageTitle=document.createElement('p');stageTitle.className='course-stage-title';caption.append(stageLabel,stageTitle);stage.append(stageNumber,caption);book.append(stage);
      const art=courseArtwork(cards.length);book.append(art.element);
      const nav=document.createElement('nav');nav.className='course-pager';nav.setAttribute('aria-label',`${section.querySelector('h2').textContent}翻页`);
      const hint=document.createElement('span');hint.className='course-swipe-hint';hint.textContent='拖动或滑动，翻到下一课';
      const previous=document.createElement('button');previous.type='button';previous.textContent='←';previous.setAttribute('aria-label','上一课');
      const next=document.createElement('button');next.type='button';next.textContent='→';next.setAttribute('aria-label','下一课');
      const count=document.createElement('span');count.className='course-page-count';count.setAttribute('aria-live','off');
      const announcement=document.createElement('span');announcement.className='course-page-announcement';announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');announcement.setAttribute('aria-atomic','true');
      const progress=document.createElement('span');progress.className='course-page-progress';progress.setAttribute('aria-hidden','true');const bar=document.createElement('span');progress.append(bar);
      nav.append(hint,progress,previous,count,next,announcement);section.append(nav);
      grid.dataset.courseGallery='';
      cards.forEach((card,index)=>{const fold=document.createElement('div');fold.className='course-page-fold';fold.setAttribute('aria-hidden','true');card.append(fold);card.style.setProperty('--course-ordinal',`"${String(index+1).padStart(2,'0')}"`);});
      const tabStops=cards.map(card=>[...card.querySelectorAll('a,button')].map(control=>[control,control.getAttribute('tabindex')]));
      const gallery={grid,cards,group,previous,next,count,bar,announcement,art,stage:stageNumber,stageTitle,stageLabel,index:-1,target:null,resize:null,tabStops};
      gallery.semantics=()=>{if(active()){grid.tabIndex=0;grid.setAttribute('role','region');grid.setAttribute('aria-label',`${section.querySelector('h2').textContent}，左右滑动或使用方向键翻页`);}else{grid.removeAttribute('tabindex');grid.removeAttribute('role');grid.removeAttribute('aria-label');}syncGalleryTabStops(gallery,limit(Math.round(grid.scrollLeft/grid.clientWidth)||0,0,cards.length-1));};
      gallery.semantics();
      let turnFrame=0,closeFrame=0,settleTimer=0,closing=null,touching=false,drag=null;
      gallery.score=null;
      gallery.phase=position=>closing?closing.phase:gallery.score?limit(gallery.score.phase+(position-gallery.score.anchor)*gallery.score.slope,0,1):position-Math.floor(position);
      const cancelTurn=(clearScore=false)=>{
        if(clearScore===true)stopReadingCamera(gallery);
        if(clearScore!==true&&gallery.score&&(turnFrame||closeFrame)){
          gallery.score.anchor=grid.scrollLeft/grid.clientWidth;
          gallery.score.phase=gallery.paintedPhase??gallery.phase(gallery.score.anchor);
        }
        cancelAnimationFrame(turnFrame);cancelAnimationFrame(closeFrame);clearTimeout(settleTimer);turnFrame=closeFrame=settleTimer=0;
        closing=null;gallery.target=null;delete grid.dataset.settling;
        if(clearScore===true){gallery.score=null;touching=false;}
        delete grid.dataset.performing;grid.style.removeProperty('scroll-snap-type');
      };
      gallery.cancelTurn=cancelTurn;
      const finishGesture=()=>{
        if(!active()||motion.matches||turnFrame||closeFrame||drag||touching||!gallery.score)return;
        const p=grid.scrollLeft/grid.clientWidth;if(Math.abs(p-Math.round(p))>.002)return;
        const phase=gallery.phase(p);
        if(phase<.002||phase>.998){gallery.score=null;scheduleGallery();return;}
        gallery.score.destination=Math.round(p);closing={phase,from:phase,to:phase<.5?0:1,start:performance.now()};grid.dataset.settling='true';
        const frame=now=>{
          const t=limit((now-closing.start)/520,0,1),ease=t*t*(3-2*t);closing.phase=closing.from+(closing.to-closing.from)*ease;scheduleGallery();
          if(t<1)closeFrame=requestAnimationFrame(frame);
          else{closeFrame=0;closing=null;gallery.score=null;delete grid.dataset.settling;scheduleGallery();}
        };
        closeFrame=requestAnimationFrame(frame);
      };
      const settleLater=()=>{clearTimeout(settleTimer);settleTimer=setTimeout(finishGesture,140);};
      const navigate=index=>{
        const from=grid.scrollLeft,to=index*grid.clientWidth,distance=Math.abs(to-from)/grid.clientWidth,p=from/grid.clientWidth;
        const previousScore=gallery.score,origin=previousScore?.origin??Math.round(p);let phase=gallery.paintedPhase??gallery.phase(p);
        cancelTurn();gallery.target=index;
        previous.disabled=index===0;next.disabled=index===cards.length-1;
        if(motion.matches||distance<.002){cancelTurn(true);grid.scrollTo({left:to,behavior:'instant'});syncGalleryTabStops(gallery,index);if(shortReading()&&distance>=.002)scrollTo({top:readingTop(cards[index]),behavior:'instant'});scheduleGallery();return;}
        const direction=Math.sign(index-p);
        let end=previousScore?(direction===previousScore.direction?previousScore.endPhase:1-previousScore.endPhase):direction>0?1:0;
        // A new destination arriving during the exit can carry the orbit back
        // through its open pose. It must not consume a whole trip in the last
        // few percent of an already-closing envelope.
        if(previousScore&&direction===previousScore.direction&&Math.abs(end-phase)<.22)end=1-end;
        if(end===1&&phase>.998)phase=0;if(end===0&&phase<.002)phase=1;
        // Re-target from the exact current phase. Multiple page boundaries share
        // one stage envelope, so adding a destination never restarts the show.
        gallery.score={anchor:p,phase,slope:(end-phase)/(index-p),origin,destination:index,direction,endPhase:end};
        grid.style.scrollSnapType='none';grid.dataset.performing='true';
        const titleLength=cards[index].querySelector('h3').textContent.length;
        const duration=1650+Math.min(260,Math.max(0,titleLength-20)*12)+320*Math.log2(Math.max(1,distance));
        const firstClock=stageClock(phase),lastClock=stageClock(end);
        let start;
        const frame=now=>{
          if(start===undefined)start=now;
          const t=limit((now-start)/duration,0,1);let progress=t;
          if(t>0&&t<1){
            const time=firstClock+(lastClock-firstClock)*t*t*(3-2*t);
            let low=Math.min(phase,end),high=Math.max(phase,end);
            for(let step=0;step<20;step++){const mid=(low+high)/2;if(stageClock(mid)<time)low=mid;else high=mid;}
            progress=limit(((low+high)/2-phase)/(end-phase),0,1);
          }
          grid.scrollTo({left:from+(to-from)*progress,behavior:'instant'});scheduleGallery();
          if(t<1)turnFrame=requestAnimationFrame(frame);
          else{turnFrame=0;gallery.target=null;gallery.score=null;delete grid.dataset.performing;grid.style.removeProperty('scroll-snap-type');}
        };
        turnFrame=requestAnimationFrame(frame);
      };
      gallery.navigate=navigate;
      const turn=delta=>navigate(limit((gallery.target??Math.round(grid.scrollLeft/grid.clientWidth))+delta,0,cards.length-1));
      previous.addEventListener('click',()=>turn(-1));next.addEventListener('click',()=>turn(1));
      grid.addEventListener('scroll',()=>{scheduleGallery();settleLater();},{passive:true});
      grid.addEventListener('focusin',event=>{
        if(!active()||!event.target.closest('a,button'))return;
        const position=grid.scrollLeft/grid.clientWidth;
        if(!gallery.score&&!drag&&!touching&&Math.abs(position-Math.round(position))<.002)return;
        const index=cards.indexOf(event.target.closest('[data-course-id]'));if(index<0)return;
        // Keyboard access to a real course control takes priority over the show.
        // Leave that course fully readable rather than focused behind the stage.
        gallery.cancelDrag();cancelTurn(true);grid.scrollTo({left:index*grid.clientWidth,behavior:'instant'});
        selectedPages.set(group,cards[index].dataset.courseId);syncGalleryTabStops(gallery,index);scheduleGallery();
      });
      grid.addEventListener('wheel',()=>{cancelTurn();settleLater();},{passive:true});
      grid.addEventListener('touchstart',()=>{touching=true;cancelTurn();},{passive:true});
      for(const type of ['touchend','touchcancel'])grid.addEventListener(type,()=>{touching=false;settleLater();},{passive:true});
      grid.addEventListener('pointerdown',event=>{
        if(!active()||event.pointerType!=='mouse'||event.button!==0||event.target.closest('a,button,input,select,textarea,h3,p'))return;
        cancelTurn();grid.style.scrollSnapType='none';drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:grid.scrollLeft,moved:false};
        grid.setPointerCapture(event.pointerId);
      });
      grid.addEventListener('pointermove',event=>{
        if(!drag||event.pointerId!==drag.id)return;
        const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
        if(!drag.moved&&Math.abs(dx)<6)return;
        if(!drag.moved&&Math.abs(dy)>Math.abs(dx))return;
        drag.moved=true;grid.dataset.dragging='true';grid.style.scrollSnapType='none';event.preventDefault();
        grid.scrollTo({left:drag.left-dx,behavior:'instant'});
      });
      const endDrag=(settle=true)=>{
        if(!drag)return;
        const {id,moved}=drag;drag=null;delete grid.dataset.dragging;grid.style.removeProperty('scroll-snap-type');
        if(grid.hasPointerCapture(id))grid.releasePointerCapture(id);
        if(moved&&settle&&active()){gallery.target=Math.round(grid.scrollLeft/grid.clientWidth);grid.scrollTo({left:gallery.target*grid.clientWidth,behavior:motion.matches?'instant':'smooth'});}
        settleLater();scheduleGallery();
      };
      for(const type of ['pointerup','pointercancel','lostpointercapture'])grid.addEventListener(type,()=>endDrag());
      gallery.cancelDrag=()=>endDrag(false);
      grid.addEventListener('keydown',event=>{
        if(event.target!==grid||event.altKey||event.ctrlKey||event.metaKey)return;
        if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();turn(event.key==='ArrowRight'?1:-1);}
      });
      const restore=()=>{
        if(!active())return;
        gallery.cancelConfirmation?.();gallery.cancelDrag();gallery.cancelTurn(true);
        gallery.width=grid.clientWidth;
        const focused=document.activeElement?.closest('[data-course-id]')?.dataset.courseId;
        const id=focused&&cards.some(c=>c.dataset.courseId===focused)?focused:selectedPages.get(group);
        const index=Math.max(0,cards.findIndex(c=>c.dataset.courseId===id));
        grid.scrollTo({left:index*grid.clientWidth,behavior:'instant'});syncGalleryTabStops(gallery,index);scheduleGallery();
      };
      let confirmationFrame=0;
      gallery.confirmation=0;gallery.paintedConfirmation=0;gallery.confirmedId=null;
      gallery.cancelConfirmation=()=>{
        cancelAnimationFrame(confirmationFrame);confirmationFrame=0;
        gallery.confirmation=0;gallery.confirmedId=null;delete grid.dataset.confirming;scheduleGallery();
      };
      gallery.confirm=(id,kind,from=0)=>{
        gallery.cancelConfirmation();
        if(motion.matches||document.hidden)return;
        gallery.confirmedId=id;gallery.confirmation=from;grid.dataset.confirming=kind;
        let start;const target=kind==='done'?1:-1;
        const frame=now=>{
          if(start===undefined)start=now;
          const t=limit((now-start)/1100,0,1);
          gallery.confirmation=t<.42?from+(target-from)*ramp(0,.42,t):target*(1-ramp(.42,1,t));
          scheduleGallery();
          if(t<1)confirmationFrame=requestAnimationFrame(frame);
          else{confirmationFrame=0;gallery.confirmation=0;gallery.confirmedId=null;delete grid.dataset.confirming;scheduleGallery();}
        };
        confirmationFrame=requestAnimationFrame(frame);scheduleGallery();
      };
      gallery.restore=restore;gallery.resize=new ResizeObserver(()=>{if(grid.clientWidth!==gallery.width)restore();else scheduleGallery();});gallery.resize.observe(grid);
      galleries.push(gallery);restore();
      if(pendingFeedback&&cards.some(c=>c.dataset.courseId===pendingFeedback.id)){
        const {id,kind}=pendingFeedback;gallery.confirm(id,kind,continuing.get(id)||0);pendingFeedback=null;
      }
    }
    scheduleGallery();
  }
  new MutationObserver(setupGalleries).observe(library,{childList:true});
  document.addEventListener('formcourselocate',({detail:{id}})=>{
    if(!library.querySelector('[data-course-gallery]'))setupGalleries();
    for(const gallery of galleries){const index=gallery.cards.findIndex(c=>c.dataset.courseId===id);if(index<0)continue;gallery.cancelDrag();gallery.cancelTurn(true);selectedPages.set(gallery.group,id);gallery.navigate(index);}
  });
  document.addEventListener('formcoursereadinganchor',({detail:{id}})=>{
    setupGalleries();
    themeReadingId=id;
    for(const gallery of galleries){const index=gallery.cards.findIndex(c=>c.dataset.courseId===id);if(index<0)continue;gallery.cancelDrag();gallery.cancelTurn(true);selectedPages.set(gallery.group,id);gallery.grid.scrollTo({left:index*gallery.grid.clientWidth,behavior:'instant'});syncGalleryTabStops(gallery,index);}
  });
  document.addEventListener('visualthemechange',()=>{
    const next=active();
    if(galleryThemeActive===next&&!themeReadingId)return;
    galleryThemeActive=next;
    if(next)setupGalleries();
    const readingId=themeReadingId;themeReadingId=null;
    clearFeedback();
    cancelAnimationFrame(galleryFrame);galleryFrame=0;
    for(const gallery of galleries){gallery.cancelConfirmation();gallery.cancelDrag();gallery.cancelTurn(true);gallery.semantics();if(active())gallery.restore();}
    if(readingId&&active()&&shortReading())requestAnimationFrame(()=>{
      if(!active()||!shortReading())return;
      const card=library.querySelector(`[data-course-id="${readingId}"]`);if(!card)return;
      const rect=card.getBoundingClientRect();if(rect.top<innerHeight*.6&&rect.bottom>innerHeight*.2)scrollTo({top:readingTop(card),behavior:'instant'});
    });
    scheduleGallery();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearFeedback();cancelAnimationFrame(galleryFrame);galleryFrame=0;for(const gallery of galleries){gallery.cancelConfirmation();gallery.cancelDrag();gallery.cancelTurn(true);}}else scheduleGallery();});
  motion.addEventListener('change',()=>{
    if(active()&&motion.matches)settleReadingCamera();
    if(active()&&motion.matches)for(const gallery of galleries){gallery.cancelConfirmation();gallery.cancelDrag();gallery.cancelTurn(true);gallery.grid.scrollTo({left:Math.round(gallery.grid.scrollLeft/gallery.grid.clientWidth)*gallery.grid.clientWidth,behavior:'instant'});}
    scheduleGallery();
  });
  setupGalleries();
  const interruptReadingCamera=()=>{if(readingCamera)stopReadingCamera(readingCamera,true);};
  addEventListener('click',event=>{
    const choice=event.target.closest?.('[data-theme-choice]');if(!choice||choice.dataset.themeChoice===root.dataset.theme)return;
    if(readingCamera){settleReadingCamera('card');return;}
    if(!active()||!shortReading())return;
    for(const gallery of galleries){
      const index=limit(Math.round(gallery.grid.scrollLeft/gallery.grid.clientWidth),0,gallery.cards.length-1),card=gallery.cards[index],rect=card.getBoundingClientRect();
      if(rect.top<innerHeight*.6&&rect.bottom>innerHeight*.2){scrollTo({top:limit(rect.top+scrollY-70,0,Math.max(0,document.documentElement.scrollHeight-innerHeight)),behavior:'instant'});break;}
    }
  },true);
  addEventListener('scroll',()=>{if(active()&&shortReading())scheduleGallery();},{passive:true});
  addEventListener('resize',()=>{if(active())scheduleGallery();},{passive:true});
  addEventListener('wheel',event=>{if(!event.shiftKey&&Math.abs(event.deltaY)>Math.abs(event.deltaX))interruptReadingCamera();},{passive:true});
  let readingTouch;
  addEventListener('touchstart',event=>{const p=event.touches[0];readingTouch=p?{x:p.clientX,y:p.clientY}:null;},{passive:true});
  addEventListener('touchmove',event=>{const p=event.touches[0];if(p&&readingTouch&&Math.abs(p.clientY-readingTouch.y)>Math.abs(p.clientX-readingTouch.x)+5)interruptReadingCamera();},{passive:true});
  addEventListener('keydown',event=>{if(['Escape','Tab','PageDown','PageUp','Home','End','ArrowUp','ArrowDown'].includes(event.key)||(event.key===' '&&!event.target.closest('button,input,select,textarea')))interruptReadingCamera();});

  // The cover's current pixels pass through a shared aperture into a real
  // course. Only normal clicks are enhanced; native link modifiers still work.
  let entry=null;
  function coverSnapshot(){
    try{
      const source=document.getElementById('form-canvas'),box=source.getBoundingClientRect();
      if(!source.width||!source.height||box.bottom<=0||box.top>=innerHeight||getComputedStyle(source).visibility==='hidden')return null;
      const raw=document.createElement('canvas');raw.width=source.width;raw.height=source.height;
      const ctx=raw.getContext('2d');if(!ctx)return null;ctx.drawImage(source,0,0);
      const pixels=ctx.getImageData(0,0,raw.width,raw.height).data;let left=raw.width,top=raw.height,right=0,bottom=0;
      for(let y=0;y<raw.height;y+=2)for(let x=0;x<raw.width;x+=2)if(pixels[(y*raw.width+x)*4+3]>120){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      if(right<=left||bottom<=top)return null;
      const centerX=(left+right)/2,centerY=(top+bottom)/2,square=Math.max(right-left,bottom-top)*1.25,scale=box.width/raw.width;
      const copy=document.createElement('canvas');copy.width=copy.height=Math.min(1600,Math.ceil(square));
      copy.getContext('2d').drawImage(raw,centerX-square/2,centerY-square/2,square,square,0,0,copy.width,copy.height);
      return {canvas:copy,x:box.left+centerX*scale,y:box.top+centerY*scale,size:square*scale};
    }catch{return null;}
  }
  function finishEntry(completed=false){
    if(!entry)return;
    const current=entry;entry=null;cancelAnimationFrame(current.frame);
    current.destination.gallery.art.element.style.removeProperty('visibility');
    const focused=document.activeElement;
    current.dockParent.insertBefore(current.dock,current.dockNext);
    if(current.dockZ)current.dock.style.zIndex=current.dockZ;else current.dock.style.removeProperty('z-index');
    if(current.dock.contains(focused))focused.focus({preventScroll:true});
    current.layer.remove();delete root.dataset.formEntry;
    document.dispatchEvent(new CustomEvent('formentryend'));
    if(completed){current.destination.heading.tabIndex=-1;current.destination.heading.focus({preventScroll:true});}
  }
  function prepareEntry(link){
    const course=link.getAttribute('href')==='#learning-library'?null:nextCourse();
    if(course){document.querySelector('[data-tab=core]').click();setupGalleries();document.dispatchEvent(new CustomEvent('formcoursereadinganchor',{detail:{id:course.id}}));}
    else setupGalleries();
    const gallery=course?galleries.find(g=>g.cards.some(c=>c.dataset.courseId===course.id)):galleries[0];
    gallery.cancelConfirmation();gallery.cancelDrag();gallery.cancelTurn(true);clearFeedback();
    const index=course?gallery.cards.findIndex(c=>c.dataset.courseId===course.id):Math.max(0,gallery.index);
    const element=course?gallery.cards[index]:document.querySelector('.form-library-opening');
    const heading=element.querySelector(course?'h3':'h2'),from=scrollY;
    const to=course&&shortReading()?readingTop(element):limit(element.getBoundingClientRect().top+from-90,0,Math.max(0,document.documentElement.scrollHeight-innerHeight));
    const box=gallery.art.element.getBoundingClientRect();
    return {gallery,index,heading,from,to,directory:!course,title:course?course.title:'我的学习目录',target:{x:box.x+box.width/2,y:box.y+box.height/2+from-to,size:box.width}};
  }
  function beginEntry(link){
    if(entry){finishEntry();return;}
    const snapshot=motion.matches?null:coverSnapshot(),destination=prepareEntry(link);
    try{if(location.hash!==link.getAttribute('href'))history.pushState(null,'',link.getAttribute('href'));}catch{}
    if(motion.matches||root.dataset.formCover==='compact'){
      scrollTo({top:destination.to,behavior:'instant'});destination.heading.tabIndex=-1;destination.heading.focus({preventScroll:true});return;
    }
    const layer=document.createElement('div');layer.className='form-entry-overlay';layer.setAttribute('aria-hidden','true');
    const backdrop=document.createElement('div');backdrop.className='form-entry-backdrop';
    const plane=document.createElement('div');plane.className='form-entry-sculpture';
    const art=courseArtwork(destination.gallery.cards.length);plane.append(art.element);
    if(snapshot){snapshot.canvas.className='form-entry-copy';plane.append(snapshot.canvas);}
    const caption=document.createElement('div');caption.className='form-entry-caption';
    const kicker=document.createElement('span');kicker.textContent=destination.directory?'学习目录 / FIELDWORK':`开始实践 / ${String(destination.index+1).padStart(2,'0')}`;
    const title=document.createElement('p');title.textContent=destination.title;caption.append(kicker,title);
    layer.append(backdrop,plane,caption);document.body.append(layer);
    const portraitPhone=innerWidth<=700&&innerHeight>500,landscape=innerHeight<=500&&innerWidth/innerHeight>=4/3;
    const middle={x:innerWidth*(landscape?.73:.5),y:innerHeight*(innerHeight<=500?.38:.4),size:Math.min(innerWidth*(landscape?.52:portraitPhone?1.4:.9),innerHeight*(landscape?.82:.85))};
    const origin=snapshot||{x:middle.x,y:middle.y,size:middle.size*.7};
    const dock=document.querySelector('.theme-switch'),dockParent=dock.parentNode,dockNext=dock.nextSibling,dockZ=dock.style.zIndex;
    document.body.append(dock);dock.style.zIndex='90';
    entry={layer,frame:0,destination,trigger:link,dock,dockParent,dockNext,dockZ,width:innerWidth,height:innerHeight};destination.gallery.art.element.style.visibility='hidden';
    root.dataset.formEntry='running';document.dispatchEvent(new CustomEvent('formentrystart'));
    let start,jumped=false;
    const frame=now=>{
      if(!entry||entry.layer!==layer)return;
      if(start===undefined)start=now;
      const t=limit((now-start)/1800,0,1),gather=ramp(0,.4,t),land=ramp(.58,1,t),shade=ramp(0,.2,t)*(1-ramp(.76,1,t));
      const mix=(a,b,p)=>a+(b-a)*p;
      const x=mix(mix(origin.x,middle.x,gather),destination.target.x,land),y=mix(mix(origin.y,middle.y,gather),destination.target.y,land);
      const size=mix(mix(origin.size,middle.size,gather),destination.target.size,land);
      Object.assign(plane.style,{left:(x-size/2)+'px',top:(y-size/2)+'px',width:size+'px',height:size+'px'});
      backdrop.style.opacity=String(shade);caption.style.opacity=String(ramp(.18,.36,t)*(1-ramp(.7,.88,t)));
      caption.style.transform=`translateY(${(1-ramp(.18,.36,t))*22}px)`;
      if(snapshot){snapshot.canvas.style.opacity=String(1-ramp(.12,.38,t));snapshot.canvas.style.transform=`perspective(900px) rotateY(${ramp(0,.38,t)*65}deg)`;}
      art.element.style.opacity=String(ramp(snapshot ? .12 : 0,snapshot ? .4 : .18,t));
      art.draw(destination.index,t<.55?.18+(.5-.18)*ramp(.04,.55,t):.5+.5*ramp(.55,.96,t));
      if(t>=.28&&!jumped){scrollTo({top:destination.to,behavior:'instant'});jumped=true;}
      if(t<1)entry.frame=requestAnimationFrame(frame);
      else{scrollTo({top:destination.to,behavior:'instant'});finishEntry(true);}
    };
    entry.frame=requestAnimationFrame(frame);
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('.form-enter,.performance-learn,.form-colophon a');
    if(!link||!active()||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();beginEntry(link);
  });
  addEventListener('wheel',()=>finishEntry(),{passive:true});
  addEventListener('touchmove',()=>finishEntry(),{passive:true});
  // Removing the stage on pointerdown can retarget the following native click
  // onto a newly exposed lesson button. Consume only that pointer's click.
  const entryPointers=new Set();let lastEntryPointerUp;
  addEventListener('pointerdown',event=>{
    entryPointers.delete(event.pointerId);
    if(entry&&!entry.trigger.contains(event.target)&&!event.target.closest('.theme-switch')){entryPointers.add(event.pointerId);finishEntry();}
  },{capture:true,passive:true});
  addEventListener('pointerup',event=>{lastEntryPointerUp=event.pointerId;},{capture:true,passive:true});
  addEventListener('pointercancel',event=>entryPointers.delete(event.pointerId),{capture:true,passive:true});
  addEventListener('click',event=>{
    // WebKit can identify a touch's compatibility click as mouse pointer 1.
    const id=entryPointers.has(event.pointerId)?event.pointerId:lastEntryPointerUp;
    if(event.detail>0&&entryPointers.has(id)){entryPointers.delete(id);event.preventDefault();event.stopImmediatePropagation();}
  },true);
  addEventListener('keydown',event=>{if(['Escape','Tab','PageDown','PageUp','Home','End','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(event.key)||(event.key===' '&&!event.target.closest('button,input,select,textarea')))finishEntry();});
  addEventListener('resize',()=>{if(entry&&(Math.abs(innerWidth-entry.width)>1||Math.abs(innerHeight-entry.height)>120))finishEntry();});
  for(const name of ['popstate','pagehide'])addEventListener(name,()=>finishEntry());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishEntry();});
  for(const name of ['visualthemechange','formcoverchange'])document.addEventListener(name,()=>finishEntry());
  motion.addEventListener('change',()=>finishEntry());
  }
  document.addEventListener('formthemeinit',initialize);
  if(document.documentElement.dataset.theme==='form')initialize();
})();
