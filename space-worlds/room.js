/* The room, its first-person controls and the real course share one fullscreen surface. */
const spaceRoom = (() => {
  const clearKey='ai_learning_space_room_v1';
  const soundKey='ai_learning_space_muted';
  const playPhases=['explore','rotated'];
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
  let clearedHere=false;

  function hasCleared() {
    try {return clearedHere || localStorage.getItem(clearKey)==='cleared';}
    catch {return clearedHere;}
  }

  function courseTransform(points,width,height,viewportWidth,viewportHeight) {
    if(points?.length!==4 || !points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))) return null;
    const [a,b,c,d]=points.map(({x,y})=>({x:x*viewportWidth,y:y*viewportHeight}));
    const x1=b.x-c.x,y1=b.y-c.y,x2=d.x-c.x,y2=d.y-c.y;
    const x3=a.x-b.x+c.x-d.x,y3=a.y-b.y+c.y-d.y;
    const determinant=x1*y2-x2*y1;
    if(Math.abs(determinant)<1) return null;
    const u=(x3*y2-x2*y3)/determinant, v=(x1*y3-x3*y1)/determinant;
    return 'matrix3d('+[
      (b.x-a.x+u*b.x)/width,(b.y-a.y+u*b.y)/width,0,u/width,
      (d.x-a.x+v*d.x)/height,(d.y-a.y+v*d.y)/height,0,v/height,
      0,0,1,0,a.x,a.y,0,1
    ].join(',')+')';
  }

  function create(config,asset,courseId,resources,onClose,preparedAudio,openDuskStudy) {
    const course=config.course(courseId);
    const dialog=document.createElement('dialog');
    dialog.className='room-world';
    dialog.setAttribute('aria-labelledby','room-title');
    dialog.innerHTML=`
      <div class="room-stage">
        <canvas class="room-view" tabindex="-1" aria-label="可自由观察的三维房间"></canvas>
        <div class="room-look" aria-hidden="true"></div>
        <div class="room-reticle" aria-hidden="true"></div>
        <div class="room-helm-drag" role="slider" tabindex="0" aria-label="轮盘转角"
          aria-valuemin="0" aria-valuemax="90" aria-valuenow="0" aria-describedby="room-helm-instruction" hidden></div>
        <div class="room-interface">
          <header class="room-header">
            <h2 class="room-sr" id="room-title">不可能的房间</h2>
            <button type="button" class="room-settings" aria-label="房间设置" aria-expanded="false" aria-controls="room-settings-controls">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
                <path d="M9 5.5v3m6 2v3m-5 2v3" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"/>
              </svg>
            </button>
            <nav class="room-tools" id="room-settings-controls" aria-label="房间设置" hidden>
              <button type="button" class="room-lock">锁定视角</button>
              <button type="button" class="room-reset">重置</button>
              <button type="button" class="room-skip">跳过解谜</button>
              <button type="button" class="room-sound" aria-pressed="false">静音</button>
              <button type="button" class="room-exit">返回航线</button>
            </nav>
          </header>
          <div class="room-controls">
            <div class="room-stick" aria-hidden="true"><i></i></div>
            <p class="room-keys"></p>
            <i class="room-marker" aria-hidden="true"></i>
            <p class="room-hint" role="status"></p>
            <button type="button" class="room-use" aria-disabled="true" aria-keyshortcuts="E"><kbd aria-hidden="true">E</kbd><span>交互</span></button>
          </div>
          <p class="room-helm-guide" hidden>
            <span id="room-helm-instruction"></span>
            <span class="room-helm-angle" aria-hidden="true">0° / 90°</span>
          </p>
        </div>
        <div class="room-reader" hidden>
          <article class="room-course" aria-labelledby="room-study-title">
            <div class="room-study-scroll">
              <div class="room-study-head">
                <span>星空 · 第五课</span>
                <span class="room-study-status" role="status"></span>
              </div>
              <h3 class="room-study-title" id="room-study-title" tabindex="-1"></h3>
              <p class="room-course-source"></p>
              <p class="room-course-summary"></p>
              <p class="room-course-note"></p>
              <details class="room-exercise" open>
                <summary>练习 · 交接一次编码任务</summary>
                <ol>
                  <li>在项目中写下目标、边界和验收条件，挑一项小任务交给编码助手。</li>
                  <li>给协作者留下当前分支、已验证行为和待解决问题，试着从新会话继续。</li>
                  <li>对照课程里的共享上下文和协作方法，检查哪些信息能帮助下一次交接。</li>
                </ol>
              </details>
              <div class="room-study-actions">
                <a class="room-course-link" target="_blank" rel="noopener noreferrer">打开课程 <span aria-hidden="true">↗</span></a>
                <button type="button" class="room-complete" aria-pressed="false"></button>
                <button type="button" class="room-replay">重新探索</button>
                <button type="button" class="room-next">进入第六课</button>
              </div>
              <p class="room-save-message" role="status" hidden>此浏览器未能保存学习进度。</p>
              <p class="room-graphics-message" role="status" hidden>三维画面暂时无法运行，课程仍可继续阅读。</p>
              <p class="room-dusk-message" role="status" hidden>教室暂时无法打开，请重试。</p>
            </div>
          </article>
        </div>
      </div>`;
    const root=document.documentElement;
    const find=name=>dialog.querySelector('.room-'+name);
    const stage=find('stage'), view=find('view'), look=find('look');
    const stick=find('stick'), use=find('use'), useLabel=use.querySelector('span'), hint=find('hint');
    const lock=find('lock'), sound=find('sound'), reader=find('reader'), title=find('study-title');
    const settings=find('settings'), tools=find('tools'), study=find('course');
    const helmDrag=find('helm-drag'), helmGuide=find('helm-guide'), helmAngle=find('helm-angle');
    const helmInstruction=helmGuide.firstElementChild;
    const complete=find('complete'), reset=find('reset'), skip=find('skip');
    const audio=preparedAudio||spaceRoomAudio.create(asset);
    const abort=new AbortController();
    const listen=(node,name,handler,options={})=>node.addEventListener(name,handler,{...options,signal:abort.signal});
    const touch=matchMedia('(pointer:coarse)');
    const reduced=config.reduce();
    const compact=touch.matches || Math.min(innerWidth,innerHeight)<530;
    const keys=new Set();
    const input={moveX:0,moveY:0,lookX:0,lookY:0,turn:0};
    let scene, logic, origin, phase='', frame=0, last, closed=false, unavailable=false;
    let painted, welcomeUntil=0, promptX, promptY;
    let muted=false, touchId=null, lookPointer=null, helmPointer=null, mounted=false;
    let axisX=0, axisY=0, touchUse=-Infinity;

    try {muted=localStorage.getItem(soundKey)==='true';} catch { /* Allow a session-only preference. */ }
    title.textContent=course.title;
    find('course-source').textContent=course.source;
    find('course-summary').textContent=course.desc;
    find('course-note').textContent=course.note;
    find('course-link').href=course.url;
    dialog.toggleAttribute('data-touch',touch.matches);
    find('keys').textContent=touch.matches?'左侧移动 · 右侧滑动观察':'WASD 移动 · 拖动或锁定鼠标观察';
    view.width=Math.max(1,Math.floor(innerWidth));
    view.height=Math.max(1,Math.floor(innerHeight));

    function refreshSound() {
      audio.setMuted(muted);
      sound.textContent=muted?'开启声音':'静音';
      sound.setAttribute('aria-pressed',String(muted));
    }

    function setSoundMuted(value) {
      muted=value;
      try {localStorage.setItem(soundKey,String(muted));} catch { /* Session preference still works. */ }
      dispatchEvent(new CustomEvent('spaceaudiochange',{detail:muted}));
    }

    function refreshStudy() {
      const done=config.status(courseId)==='done';
      find('study-status').textContent=done?'已完成学习':'待学习';
      complete.textContent=done?'撤销学习完成':'标记学习完成';
      complete.setAttribute('aria-pressed',String(done));
    }

    function grabAudio() {
      if (!muted) audio.unlock();
    }

    function releaseHelm() {
      const pointer=helmPointer?.id;
      helmPointer=null;
      if(pointer!=null&&helmDrag.hasPointerCapture(pointer)) helmDrag.releasePointerCapture(pointer);
    }

    function clearInput() {
      keys.clear();
      input.moveX=input.moveY=input.lookX=input.lookY=input.turn=0;
      axisX=axisY=0;
      const joystick=touchId, pointer=lookPointer?.id;
      touchId=null;
      lookPointer=null;
      stick.style.removeProperty('--stick-x');
      stick.style.removeProperty('--stick-y');
      if(joystick!==null&&stick.hasPointerCapture(joystick)) stick.releasePointerCapture(joystick);
      if(pointer!=null&&look.hasPointerCapture(pointer)) look.releasePointerCapture(pointer);
      releaseHelm();
      audio.setWheelMotion(0);
    }

    const playable=()=>playPhases.includes(phase);
    const locked=()=>document.pointerLockElement===look;
    const changed=(a,b)=>Math.abs(a-b)>.0001;
    const moved=(a,b)=>a.some((value,i)=>changed(value,b[i]));

    function projectStudy(picture) {
      if(!['reveal','reading'].includes(picture.phase)||dialog.hasAttribute('data-reader-fallback')) return;
      const projection=scene.projectCourse?.();
      if(!projection || projection.opacity<=.007) {
        reader.removeAttribute('data-projected');
        reader.hidden=picture.phase==='reveal';
        return;
      }
      const w=stage.clientWidth, h=stage.clientHeight;
      const portrait=w/Math.max(h,1)<.92;
      const width=Math.max(1,w*(portrait?.90:.55)), height=Math.max(1,h*(portrait?.66:.56));
      const transform=courseTransform(projection.points,width,height,w,h);
      if(!transform) return;
      study.style.setProperty('--room-carrier-width',width+'px');
      study.style.setProperty('--room-carrier-height',height+'px');
      study.style.setProperty('--room-carrier-transform',transform);
      study.style.setProperty('--room-carrier-opacity',String(projection.opacity));
      reader.dataset.projected='';
      reader.toggleAttribute('data-projecting',picture.phase!=='reading');
      reader.inert=picture.phase!=='reading';
      reader.hidden=false;
    }

    function paint(picture,force=false) {
      const key=picture.key;
      const earlier=painted?.key;
      if (force || !painted || picture.phase!==painted.phase || picture.phase==='reveal' ||
          moved(picture.eye,painted.eye) || moved(picture.forward,painted.forward) ||
          moved(picture.up,painted.up) || changed(picture.angle,painted.angle) ||
          changed(picture.smallDoor,painted.smallDoor) || changed(picture.exitDoor,painted.exitDoor) ||
          moved(key.position,earlier.position) || moved(key.direction,earlier.direction) ||
          changed(key.length,earlier.length) || key.held!==earlier.held) {
        scene.render(picture);
        projectStudy(picture);
        painted=picture;
      }
    }

    function releaseLook() {
      if(locked()) document.exitPointerLock?.();
    }

    function setSteering(enabled) {
      if(helmDrag.hidden===!enabled) return;
      const hadFocus=document.activeElement===helmDrag;
      helmDrag.hidden=!enabled;
      if(enabled) helmDrag.focus({preventScroll:true});
      else {
        releaseHelm();
        audio.setWheelMotion(0);
        if(hadFocus) view.focus({preventScroll:true});
      }
    }

    function showSteering(picture) {
      const turning=picture.phase==='turn';
      const active=turning&&!picture.wheel.latched;
      setSteering(active);
      helmGuide.hidden=!turning;
      if(!turning) return;
      const label=active?(touch.matches?'向右滑动轮盘':'向右拖动轮盘'):'轮盘已锁定';
      if(helmInstruction.textContent!==label) helmInstruction.textContent=label;
      helmGuide.toggleAttribute('data-latched',!active);
      const degrees=String(Math.round(picture.wheel.angle*180/Math.PI));
      if(helmDrag.getAttribute('aria-valuenow')!==degrees) {
        helmDrag.setAttribute('aria-valuenow',degrees);
        helmAngle.textContent=degrees+'° / 90°';
      }
      audio.setWheelMotion(tools.hidden?picture.wheel.motion:0);
    }

    function toggleTools(open,{focus=false}={}) {
      const wasOpen=!tools.hidden;
      tools.hidden=!open;
      settings.setAttribute('aria-expanded',String(open));
      if(open) {
        clearInput();
        releaseLook();
        if(focus) tools.querySelector('button:not([hidden]):not(:disabled)')?.focus();
      } else if(wasOpen&&focus) settings.focus({preventScroll:true});
    }

    function phaseTo(next) {
      if(phase===next) return;
      phase=next;
      dialog.dataset.phase=phase;
      if(!playable()) clearInput();
      const reading=phase==='reading';
      reset.hidden=skip.hidden=reading;
      reset.disabled=phase==='rise';
      lock.hidden=!playable() || touch.matches;
      if(next==='turn') releaseLook();
      else {
        setSteering(false);
        helmGuide.hidden=true;
      }
      if(reading) {
        releaseLook();
        toggleTools(false);
      }
      if(next==='explore' && welcomeUntil===0) welcomeUntil=performance.now()+4300;
    }

    function cue(name,data) {
      audio.cue(name,data);
    }

    function build() {
      if(scene || unavailable) return;
      let rendered;
      try {
        if (!resources || typeof SpaceWorld3D==='undefined') throw new Error('Room assets unavailable');
        rendered=spaceRoomScene.create(SpaceWorld3D,view,resources,{compact,title:course.title});
        logic=spaceRoomLogic.create({emit:cue,reduced});
        rendered.render(logic.frame());
        scene=rendered;
      } catch(error) {
        rendered?.dispose?.();
        console.warn('Room 3D unavailable',error);
        unavailable=true;
        find('graphics-message').hidden=false;
      } finally {
        resources=null;
      }
    }

    function rememberClear() {
      clearedHere=true;
      try {localStorage.setItem(clearKey,'cleared');} catch { /* Unlock for this session. */ }
    }

    function showReader(solved=false,{direct=false}={}) {
      if(solved) rememberClear();
      phaseTo('reading');
      const fallback=direct || unavailable || !reader.hasAttribute('data-projected');
      dialog.toggleAttribute('data-reader-fallback',fallback);
      if(fallback) reader.removeAttribute('data-projected');
      reader.removeAttribute('data-projecting');
      reader.inert=false;
      reader.hidden=false;
      find('replay').hidden=unavailable;
      refreshStudy();
      title.focus({preventScroll:true});
      dusk.prepare();
    }

    function showPrompt() {
      const text=logic.prompt();
      if(useLabel.textContent!==text.label) useLabel.textContent=text.label||'交互';
      const enabled=String(!text.possible);
      if(use.getAttribute('aria-disabled')!==enabled) use.setAttribute('aria-disabled',enabled);
      dialog.toggleAttribute('data-target',!!text.possible);
      const contextual=text.kind==='lock' || text.kind==='place' || text.kind==='door' || text.kind==='helm';
      const anchor=text.point;
      const labelAt=anchor&&text.kind==='helm'?[anchor[0],anchor[1]-.236,anchor[2]]:anchor;
      const point=labelAt && scene.projectPoint?.(labelAt);
      const x=point?Math.min(85,Math.max(15,point.x*100)).toFixed(2)+'%':'';
      const y=point?Math.min(72,Math.max(20,point.y*100)).toFixed(2)+'%':'';
      if(x!==promptX) stage.style.setProperty('--room-target-x',promptX=x);
      if(y!==promptY) stage.style.setProperty('--room-target-y',promptY=y);
      dialog.toggleAttribute('data-context',contextual);
      dialog.toggleAttribute('data-marker',!!point && text.kind!=='helm' && (text.possible || contextual));
      const message=contextual?text.hint || '':'';
      if(hint.textContent!==message) hint.textContent=message;
      dialog.toggleAttribute('data-welcome',performance.now()<welcomeUntil && !text.possible && !contextual && !locked());
    }

    function draw(now) {
      frame=0;
      if(closed || !scene || document.hidden || phase==='reading') return;
      const dt=last===undefined?0:(now-last)*.001;
      last=now;
      input.moveX=Math.max(-1,Math.min(1,axisX+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))));
      input.moveY=Math.max(-1,Math.min(1,axisY+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))));
      logic.update(dt,input);
      input.lookX=input.lookY=input.turn=0;
      const picture=logic.frame();
      paint(picture);
      if(picture.phase==='reading') {
        showReader(true);
        return;
      }
      phaseTo(picture.phase);
      showSteering(picture);
      if(playable()) showPrompt();
      schedule();
    }

    function schedule() {
      if(!frame && scene && mounted && !closed && !document.hidden && phase!=='reading') frame=requestAnimationFrame(draw);
    }

    function start(rise=false) {
      dusk.discard();
      find('dusk-message').hidden=true;
      build();
      if(!scene) {
        audio.cue('read');
        showReader(false,{direct:true});
        return;
      }
      reader.hidden=true;
      reader.inert=true;
      reader.removeAttribute('data-projected');
      reader.removeAttribute('data-projecting');
      dialog.removeAttribute('data-reader-fallback');
      toggleTools(false);
      clearInput();
      if(phase==='explore') welcomeUntil=performance.now()+4300;
      else welcomeUntil=0;
      if(!rise) audio.cue('ready');
      logic.reset({rise});
      const picture=logic.frame();
      phaseTo(picture.phase);
      last=undefined;
      scene.resize();
      paint(picture,true);
      if(playable()) showPrompt();
      view.focus({preventScroll:true});
      schedule();
    }

    function prepare() {
      build();
    }

    function open(from,{rise=false,overlay}={}) {
      if(closed || mounted) return;
      mounted=true;
      origin=from;
      config.freeze();
      config.park();
      root.setAttribute('data-room-world','');
      if(overlay) dialog.append(overlay);
      document.body.append(dialog);
      dialog.showModal();
      refreshSound();
      if(navigator.userActivation?.hasBeenActive) grabAudio();
      if(hasCleared()&&!rise) {
        audio.cue('read');
        showReader(false,{direct:true});
      } else start(rise&&!reduced);
    }

    function close(navigate=true) {
      if(closed) return;
      closed=true;
      cancelAnimationFrame(frame);
      clearInput();
      releaseLook();
      abort.abort();
      audio.close();
      scene?.dispose();
      dialog.remove();
      if(mounted) root.removeAttribute('data-room-world');
      onClose();
      if(navigate && mounted) {
        config.unpark();
        config.leave(courseId);
        const focus=origin?.isConnected&&origin.getClientRects().length?origin:
          config.card(courseId)?.querySelector('.room-entry');
        focus?.focus({preventScroll:true});
      }
    }

    function interact() {
      if(!playable()||!tools.hidden) return;
      grabAudio();
      if(logic.interact()) {
        const picture=logic.frame();
        if(picture.phase!==phase) {
          phaseTo(picture.phase);
          paint(picture);
          showSteering(picture);
        }
      }
      if(playable()) showPrompt();
    }

    function requestLook() {
      if(!playable()||!tools.hidden||touch.matches||locked()||!look.requestPointerLock) return;
      grabAudio();
      try {look.requestPointerLock()?.catch(()=>{});} catch { /* Drag look remains available. */ }
    }

    function angle(dx,dy,touchInput) {
      if(!playable()) return;
      input.lookX+=Math.max(-.55,Math.min(.55,dx*(touchInput ? .0057 : .0032)));
      input.lookY+=Math.max(-.55,Math.min(.55,dy*(touchInput ? .0054 : .003)));
    }

    listen(look,'pointerdown',event=>{
      if(!playable()||event.button!==0) return;
      if(!tools.hidden) {
        toggleTools(false);
        view.focus({preventScroll:true});
        return;
      }
      grabAudio();
      if(locked()) {
        interact();
        return;
      }
      if(lookPointer) return;
      event.preventDefault();
      lookPointer={id:event.pointerId,x:event.clientX,y:event.clientY,travel:0,touch:event.pointerType==='touch'};
      look.setPointerCapture(event.pointerId);
      view.focus({preventScroll:true});
    });
    listen(look,'pointermove',event=>{
      if(lookPointer?.id!==event.pointerId) return;
      const dx=event.clientX-lookPointer.x,dy=event.clientY-lookPointer.y;
      lookPointer.travel+=Math.hypot(dx,dy);
      lookPointer.x=event.clientX;
      lookPointer.y=event.clientY;
      angle(dx,dy,lookPointer.touch);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']) {
      listen(look,type,event=>{
        if(event.pointerId!==lookPointer?.id) return;
        if(type==='pointerup'&&!lookPointer.touch&&lookPointer.travel<5) {
          if(logic.prompt().possible) interact();
          else requestLook();
        }
        lookPointer=null;
      });
    }
    listen(document,'mousemove',event=>{
      if(locked()) angle(event.movementX,event.movementY,false);
    });
    listen(document,'pointerlockchange',()=>{
      dialog.toggleAttribute('data-locked',locked());
      if(locked()) view.focus({preventScroll:true});
      else keys.clear();
    });
    listen(settings,'click',event=>toggleTools(tools.hidden,{focus:event.detail===0}));
    listen(lock,'click',()=>{
      toggleTools(false);
      requestLook();
    });

    function steerPointer(event) {
      if(event.pointerId!==helmPointer?.id) return;
      const advance=event.clientX-helmPointer.x;
      if(advance<=0) return;
      input.turn+=advance/helmPointer.span;
      helmPointer.x=event.clientX;
    }

    listen(helmDrag,'pointerdown',event=>{
      if(helmDrag.hidden||!tools.hidden||helmPointer||event.button!==0) return;
      event.preventDefault();
      helmPointer={id:event.pointerId,x:event.clientX,span:Math.max(126,Math.min(285,stage.clientWidth*.53))};
      helmDrag.setPointerCapture(event.pointerId);
      helmDrag.focus({preventScroll:true});
      grabAudio();
    });
    listen(helmDrag,'pointermove',steerPointer);
    for(const type of ['pointerup','pointercancel','lostpointercapture']) {
      listen(helmDrag,type,event=>{
        if(event.pointerId!==helmPointer?.id) return;
        if(type==='pointerup') steerPointer(event);
        releaseHelm();
      });
    }

    function axis(event) {
      if(touchId!==event.pointerId) return;
      const rect=stick.getBoundingClientRect();
      const x=(event.clientX-rect.x-rect.width/2)/(rect.width*.36);
      const y=(event.clientY-rect.y-rect.height/2)/(rect.height*.36);
      const magnitude=Math.hypot(x,y), safe=Math.max(magnitude,1);
      axisX=magnitude>.12?x/safe:0;
      axisY=magnitude>.12?-y/safe:0;
      stick.style.setProperty('--stick-x',(axisX*22)+'px');
      stick.style.setProperty('--stick-y',(-axisY*22)+'px');
    }

    listen(stick,'pointerdown',event=>{
      if(!playable()||!tools.hidden||touchId!==null||event.button!==0) return;
      event.preventDefault();
      touchId=event.pointerId;
      stick.setPointerCapture(touchId);
      grabAudio();
      axis(event);
    });
    listen(stick,'pointermove',axis);
    for(const type of ['pointerup','pointercancel','lostpointercapture']) {
      listen(stick,type,event=>{
        if(event.pointerId!==touchId) return;
        touchId=null;
        axisX=axisY=0;
        stick.style.removeProperty('--stick-x');
        stick.style.removeProperty('--stick-y');
      });
    }

    listen(dialog,'keydown',event=>{
      if(!tools.hidden) {
        if(event.code==='Escape') {
          event.preventDefault();
          toggleTools(false,{focus:true});
        }
        return;
      }
      if(event.ctrlKey||event.altKey||event.metaKey) return;
      if(!helmDrag.hidden && ['ArrowRight','ArrowUp'].includes(event.code)) {
        input.turn+=.125;
        grabAudio();
        event.preventDefault();
        return;
      }
      if(!playable()) return;
      if(event.code==='Escape'&&locked()) {
        event.preventDefault();
        releaseLook();
      } else if(event.code==='KeyE') {
        if(!event.repeat) interact();
        event.preventDefault();
      } else if(movement.includes(event.code)) {
        keys.add(event.code);
        grabAudio();
        event.preventDefault();
      }
    });
    listen(window,'keyup',event=>keys.delete(event.code));
    listen(window,'blur',clearInput);
    listen(dialog,'cancel',event=>{
      event.preventDefault();
      if(!tools.hidden) toggleTools(false,{focus:true});
      releaseLook();
    });
    listen(use,'pointerdown',event=>{
      if(event.pointerType!=='touch') return;
      event.preventDefault();
      touchUse=performance.now();
      interact();
    });
    listen(use,'click',event=>{
      if(event.detail===0 || (event.pointerType!=='touch'&&performance.now()-touchUse>450)) interact();
    });
    listen(reset,'click',()=>{grabAudio();start();});
    listen(find('replay'),'click',()=>{grabAudio();start();});
    listen(skip,'click',()=>{
      grabAudio();
      cancelAnimationFrame(frame);
      frame=0;
      audio.cue('read');
      showReader(false,{direct:true});
    });
    listen(find('exit'),'click',()=>close());
    listen(complete,'click',()=>{
      find('save-message').hidden=config.toggle(courseId);
      refreshStudy();
    });
    listen(sound,'click',()=>{
      setSoundMuted(!muted);
      if(!muted) grabAudio();
    });
    listen(window,'spaceaudiochange',event=>{muted=!!event.detail;refreshSound();});
    listen(document,'visualthemechange',event=>{if(event.detail!=='space') close(false);});
    listen(document,'visibilitychange',()=>{
      audio.pause(document.hidden);
      if(document.hidden) {
        cancelAnimationFrame(frame);
        frame=0;
        clearInput();
      }
      last=undefined;
      schedule();
    });
    listen(window,'resize',()=>{
      if(!scene) return;
      scene.resize();
      paint(logic.frame(),true);
    },{passive:true});
    listen(view,'webglcontextlost',event=>{
      event.preventDefault();
      if(closed||!mounted) return;
      unavailable=true;
      find('graphics-message').hidden=false;
      showReader(false,{direct:true});
    });

    const observer=new MutationObserver(refreshStudy);
    observer.observe(config.courses,{childList:true});
    abort.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
    const roomInterface=find('interface');
    const dusk=spaceRoomDusk.create({
      dialog,url:asset('dusk-classroom/index.html?v=five-minutes-1'),button:find('next'),message:find('dusk-message'),
      canOpen:()=>phase==='reading'&&!closed,isMuted:()=>muted,signal:abort.signal,
      onOpen(){reader.inert=roomInterface.inert=true;},
      onFade:duration=>audio.fadeOut(duration),
      onCover(){
        cancelAnimationFrame(frame);
        frame=0;
        audio.close();
        scene?.dispose();
        scene=null;
        stage.hidden=true;
        phaseTo('classroom');
        dialog.removeAttribute('aria-labelledby');
        dialog.setAttribute('aria-label','黄昏教室');
      },
      onCancel(){
        reader.inert=roomInterface.inert=false;
        audio.restore();
        find('next').focus({preventScroll:true});
      },
      onMute:setSoundMuted,onLeave:close,
      onStudy(){if(phase==='classroom') openDuskStudy();},
    });
    refreshSound();
    return {prepare,open,close,get active(){return dialog.open&&!closed;}};
  }

  return {create};
})();
