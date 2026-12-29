/* Fullscreen course worlds own their clock, inputs and reading surface. */
const spaceWorlds = (() => {
  const routes = {
    'old-5': {from:'old-3', name:'未知囚室', scene:'cell', renderer:'space-worlds/cell.js?v=entry-audio-2'}
  };
  const comicCourse='old-6';
  const dragonCourse='new-spec';
  const roomCourse='old-11';
  const flipEnd=1.40, pushStart=flipEnd+1.02, portalEnd=pushStart+1.56;
  const scriptCache = new Map();
  let comicLibrary, dragonLibrary, roomLibrary;
  const asset = path => globalThis.spaceEmbeddedAssets?.[path.split('?')[0]] ?? path;
  const clamp = (value, lo=0, hi=1) => Math.min(hi,Math.max(lo,value));
  const smooth = (a,b,value) => {
    const t=clamp((value-a)/(b-a));
    return t*t*(3-2*t);
  };
  const point = (from,to,t) => from.map((v,i)=>v+(to[i]-v)*t);

  // Protect the paper push during a short compile hiccup without stretching
  // its entire duration on slow devices. Lost time is capped across all frames;
  // after 2.04s of visible time, the next callback always plays the scene.
  function advanceDive(session,now) {
    session.diveStart ??= now;
    const step=clamp(now-(session.lastDive??now),0,64);
    session.diveTime=Math.max((session.diveTime??0)+step,now-session.diveStart-480);
    session.lastDive=now;
  }

  function loadScript(path) {
    if (!scriptCache.has(path)) {
      scriptCache.set(path,new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=asset(path);
        script.onload=resolve;
        script.onerror=()=>reject(new Error('Cannot load '+path));
        document.head.append(script);
      }).catch(error=>{
        scriptCache.delete(path);
        throw error;
      }));
    }
    return scriptCache.get(path);
  }

  function loadComic() {
    if (!comicLibrary) {
      const style=document.createElement('link');
      style.rel='stylesheet';
      style.href=asset('space-worlds/comic.css?v=night-polish-20261225');
      const styled=new Promise((resolve,reject)=>{
        style.onload=resolve;
        style.onerror=reject;
        document.head.append(style);
      });
      comicLibrary=Promise.all([loadScript('space-worlds/comic.js?v=journey-2'),styled]).catch(error=>{
        style.remove();
        comicLibrary=null;
        throw error;
      });
    }
    return comicLibrary;
  }

  function loadDragon() {
    if (!dragonLibrary) {
      const sheet=document.createElement('link');
      sheet.rel='stylesheet';
      sheet.href=asset('space-worlds/dragon.css?v=5');
      const styled=new Promise((resolve,reject)=>{
        sheet.onload=resolve;
        sheet.onerror=reject;
        document.head.append(sheet);
      });
      const font=new FontFace('Notebook Hand',`url(${JSON.stringify(asset('dragon-assets/notebook/lettering.woff2'))})`);
      const lettering=font.load().then(loaded=>document.fonts.add(loaded)).catch(()=>{});
      const scripts=['dragon-game','dragon-pencil','dragon-scene','dragon-film','dragon-audio','dragon'];
      dragonLibrary=Promise.all([styled,lettering,scripts.reduce((ready,name)=>
        ready.then(()=>loadScript('space-worlds/'+name+'.js?v='+(['dragon','dragon-film','dragon-pencil'].includes(name)?'journey-2':name==='dragon-scene'?'night-polish-20261225':9))),Promise.resolve())]).catch(error=>{
        sheet.remove();
        dragonLibrary=null;
        throw error;
      });
    }
    return dragonLibrary.then(()=>spaceDragonScene.load(asset));
  }

  function loadRoom() {
    if (!roomLibrary) {
      const sheets=['room','room-handoff'].map(name=>{
        const sheet=document.createElement('link');
        sheet.rel='stylesheet';
        sheet.href=asset('space-worlds/'+name+'.css?v='+(name==='room'?'journey-2':'4'));
        return sheet;
      });
      const styled=sheets.map(sheet=>new Promise((resolve,reject)=>{
        sheet.onload=resolve;
        sheet.onerror=reject;
        document.head.append(sheet);
      }));
      const scripts=['room-rendering','room-celestial','room-scene','room-logic','room-audio','room-handoff','room'];
      const modules=loadScript('space-worlds/vendor/three-gltf.min.js').catch(()=>{}).then(()=>
        Promise.all(scripts.map(name=>loadScript('space-worlds/'+name+'.js?v='+(name==='room'?'journey-2':'4')))));
      roomLibrary=Promise.all([...styled,modules]).catch(error=>{
        sheets.forEach(sheet=>sheet.remove());
        roomLibrary=null;
        throw error;
      });
    }
    return roomLibrary;
  }

  function bookPortal(canvas, sheet) {
    const context=canvas.getContext('2d');
    let width, height, ratio, lastPose;
    function paint(time) {
      const resized=innerWidth!==width || innerHeight!==height || !ratio;
      const pose=time>=flipEnd && time<=pushStart ? flipEnd : time;
      if (!resized && pose===lastPose) return null;
      if (resized) {
        width=innerWidth;
        height=innerHeight;
        ratio=Math.min(devicePixelRatio||1,1.5);
        canvas.width=Math.ceil(width*ratio);
        canvas.height=Math.ceil(height*ratio);
        context.setTransform(ratio,0,0,ratio,0,0);
      }
      lastPose=pose;
      context.clearRect(0,0,width,height);
      const angle=Math.PI*smooth(.08,flipEnd,time);
      const zoom=1+10*smooth(pushStart,portalEnd,time);
      const center=point(point(sheet.left[0],sheet.hinge[0],.5),point(sheet.left[1],sheet.hinge[1],.5),.5);
      const pivot=point(center,[.5,.5],1-1/zoom);
      const map=([x,y])=>[(pivot[0]+(x-center[0])*zoom)*width,(pivot[1]+(y-center[1])*zoom)*height];
      const dark=angle>Math.PI*.499;
      const edge=dark ? sheet.left : sheet.right;
      const turn=Math.abs(Math.cos(angle)), rise=Math.sin(angle);
      const vertex=(row,u)=>{
        const origin=sheet.hinge[row];
        const reach=Math.abs(edge[row][0]-origin[0]);
        const curl=rise*Math.sin(u*Math.PI)*reach*.17;
        const x=origin[0]+(edge[row][0]-origin[0])*turn*u-curl;
        const y=origin[1]+(edge[row][1]-origin[1])*turn*u+(row ? 1 : -1)*rise*u*.091;
        return map([x,y]);
      };
      const fill=vertices=>{
        context.beginPath();
        vertices.forEach(([x,y],i)=>i ? context.lineTo(x,y) : context.moveTo(x,y));
        context.closePath();
        context.fill();
        context.stroke();
      };
      context.globalAlpha=smooth(.06,.22,time);
      if (!dark) {
        const shadow=map(sheet.hinge[1]);
        const top=map(sheet.hinge[0]);
        const shade=context.createLinearGradient(top[0]-width*.37,0,top[0]+2,0);
        shade.addColorStop(0,'transparent');
        shade.addColorStop(1,'rgba(40,23,23,'+(.28*rise)+')');
        context.fillStyle=shade;
        context.fillRect(top[0]-width*.37,top[1],width*.37,shadow[1]-top[1]);
      }
      for (let i=0;i<24;i++) {
        const a=i/24,b=(i+1)/24;
        const sheen=1-rise*(.19+.26*Math.sin(a*Math.PI));
        const palette=dark ? [13,16,18] : [238,218,187];
        context.fillStyle=context.strokeStyle='rgb('+palette.map(v=>Math.round(v*sheen)).join(',')+')';
        context.lineWidth=.8;
        fill([vertex(0,a),vertex(0,b),vertex(1,b),vertex(1,a)]);
      }
      if (!dark) return null;
      const frame=[vertex(0,1),vertex(0,0),vertex(1,0),vertex(1,1)];
      context.globalAlpha=1;
      context.strokeStyle='rgba(227,196,151,.56)';
      context.lineWidth=1.7*zoom;
      context.beginPath();
      frame.forEach(([x,y],i)=>i ? context.lineTo(x,y) : context.moveTo(x,y));
      context.closePath();
      context.stroke();
      return {
        clip:'polygon('+frame.map(([x,y])=>x.toFixed(2)+'px '+y.toFixed(2)+'px').join(',')+')',
        zoom, center:[center[0]*width,center[1]*height], translation:[(pivot[0]-center[0])*width,(pivot[1]-center[1])*height]
      };
    }
    return paint;
  }

  function quadMatrix(width,height,[a,b,c,d]) {
    // Solve the planar projection from four glass corners in viewport pixels.
    const dx=b[0]-c[0], ex=d[0]-c[0], dy=b[1]-c[1], ey=d[1]-c[1];
    const sx=a[0]-b[0]+c[0]-d[0], sy=a[1]-b[1]+c[1]-d[1];
    const determinant=dx*ey-ex*dy;
    const g=(sx*ey-ex*sy)/determinant, h=(dx*sy-sx*dy)/determinant;
    return 'matrix3d('+[
      (b[0]-a[0]+g*b[0])/width,(b[1]-a[1]+g*b[1])/width,0,g/width,
      (d[0]-a[0]+h*d[0])/height,(d[1]-a[1]+h*d[1])/height,0,h/height,
      0,0,1,0,a[0],a[1],0,1
    ].join(',')+')';
  }

  function playHandset(dialog,picture,shot,rect) {
    const {video,width,height,fps,corners}=shot;
    const [left,top,right]=corners[0];
    const startScale=rect.width/(right-left);
    const startX=rect.left-left*startScale, startY=rect.top-top*startScale;
    const last=corners.length-1;
    const film=document.createElement('div');
    film.className='space-world-handoff-shot';
    film.setAttribute('aria-hidden','true');
    film.style.width=width+'px';
    film.style.height=height+'px';
    if (video.currentTime) video.currentTime=0;
    film.append(video);
    dialog.insertBefore(film,picture.nextSibling);
    let callback=0, filmTime=0;
    function sampleFrame(_,metadata) {
      filmTime=metadata.mediaTime;
      callback=video.requestVideoFrameCallback(sampleFrame);
    }
    if (video.requestVideoFrameCallback) callback=video.requestVideoFrameCallback(sampleFrame);

    function draw() {
      const index=Math.min(last,video.ended?last:Math.round((callback?filmTime:video.currentTime)*fps));
      const p=index/last, resize=smooth(0,1,p);
      const cover=Math.max(innerWidth/width,innerHeight/height);
      const scale=startScale+(cover-startScale)*resize;
      const x=startX+((innerWidth-cover*width)/2-startX)*resize;
      const y=startY+((innerHeight-cover*height)/2-startY)*resize;
      film.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
      film.style.opacity=String(smooth(0,.12,p));
      const glass=corners[index];
      return {p, corners:[0,2,4,6].map(i=>[x+glass[i]*scale,y+glass[i+1]*scale])};
    }
    draw();
    return {
      draw, start:()=>video.play(), pause:()=>video.pause(),
      stop(){
        if (callback) video.cancelVideoFrameCallback(callback);
        video.pause();
        film.remove();
      }
    };
  }

  function create(config) {
    const root=document.documentElement;
    const dialog=document.createElement('dialog');
    dialog.className='space-world';
    dialog.setAttribute('aria-label','课程世界');
    dialog.innerHTML=`
      <canvas class="space-world-page" aria-hidden="true"></canvas>
      <canvas class="space-world-picture" aria-hidden="true"></canvas>
      <div class="space-world-vignette" aria-hidden="true"></div>
      <header class="space-world-hud">
        <button type="button" class="space-world-skip" aria-label="跳过剧情">ESC</button>
        <span class="space-world-record" aria-label="录像中"></span>
        <button type="button" class="space-world-sound" aria-pressed="false">开启声音</button>
        <button type="button" class="space-world-replay" hidden>重看剧情</button>
      </header>
      <section class="space-world-phone" aria-label="手机课程" hidden>
        <div class="space-world-lesson">
          <h2 class="space-world-title" tabindex="-1"></h2>
          <p class="space-world-source"></p>
          <p class="space-world-summary"></p>
          <p class="space-world-note"></p>
        </div>
        <div class="space-world-actions"></div>
      </section>
      <nav class="space-world-links" aria-label="切换课程" hidden>
        <button type="button" data-turn="-1">上一页</button>
        <button type="button" data-turn="1">下一课</button>
      </nav>`;
    document.body.append(dialog);
    journeyNav.mount(dialog,2,{cleanup:()=>close(0,false)});
    const page=dialog.querySelector('.space-world-page'), picture=dialog.querySelector('.space-world-picture');
    const skip=dialog.querySelector('.space-world-skip'), soundButton=dialog.querySelector('.space-world-sound');
    const replay=dialog.querySelector('.space-world-replay');
    const phone=dialog.querySelector('.space-world-phone'), title=dialog.querySelector('.space-world-title');
    const lesson=dialog.querySelector('.space-world-lesson');
    const actions=dialog.querySelector('.space-world-actions'), links=dialog.querySelector('.space-world-links');
    const nextPage=document.createElement('button');
    nextPage.type='button';
    nextPage.className='space-book-next';
    nextPage.textContent='下一页';
    nextPage.setAttribute('aria-label','翻到下一页');
    nextPage.hidden=true;
    config.mount.append(nextPage);

    const libraries=new Map();
    let state=null, frame=0, readerFrame=0, preparedBook=null, preloadTicket=0, gesture=null, cancelClick=false;
    let wheel=0, wheelAt=-Infinity, wheelHandled=false, audio;
    let muted=false, authorized=false, sleepTimer=0;
    try { muted=localStorage.getItem('ai_learning_space_muted')==='true'; } catch { /* Session preference still works. */ }
    let comic, openingComic=false, dragon, openingDragon=false, stagedDragon, handsetShots;
    let room, openingRoom=false, stagedRoom;
    const shotCache=new Map();

    function warmHandset() {
      const path='comic-assets/bridge/';
      handsetShots ??= fetch(asset(path+'phone-offer.json?v=roll-1')).then(response=>{
        if (!response.ok) throw new Error('Cannot read handset shots');
        return response.json();
      }).catch(error=>{handsetShots=null;throw error;});
      return handsetShots.then(({fps,shots})=>{
        const aspect=innerWidth/innerHeight;
        const shot=shots.reduce((a,b)=>Math.abs(Math.log(a.width/a.height/aspect))<
          Math.abs(Math.log(b.width/b.height/aspect))?a:b);
        if (!shotCache.has(shot.name)) {
          const video=document.createElement('video');
          video.muted=true;
          video.playsInline=true;
          video.preload='auto';
          const ready=new Promise((resolve,reject)=>{
            video.addEventListener('loadeddata',()=>resolve({...shot,fps,video}),{once:true});
            video.addEventListener('error',reject,{once:true});
          }).catch(error=>{shotCache.delete(shot.name);throw error;});
          shotCache.set(shot.name,ready);
          video.src=asset(path+'phone-'+shot.name+'.mp4?v=roll-1');
        }
        return shotCache.get(shot.name);
      });
    }

    function prepare(route) {
      if (!libraries.has(route.scene)) {
        libraries.set(route.scene,Promise.all([
          loadScript('space-worlds/vendor/three-gltf.min.js'),
          loadScript(route.renderer),
          fetch(asset('space-world-assets/catalog.json?v=cell-perf-1')).then(response=>{
            if (!response.ok) throw new Error('Cannot read world assets');
            return response.json();
          })
        ]).then(([, , catalogue])=>spaceWorldScenes[route.scene].load(catalogue.worlds[route.scene],asset))
          .catch(error=>{libraries.delete(route.scene);throw error;}));
      }
      return libraries.get(route.scene);
    }

    function refreshSound() {
      const playing=authorized&&!muted;
      soundButton.textContent=playing?'静音':'开启声音';
      soundButton.setAttribute('aria-pressed',String(playing));
    }

    function syncSound() {
      const phase=state?.mode==='turning'?'page':state?.mode==='playing'?'world':null;
      const elapsed=phase==='world'?(performance.now()-state.playStart)/1000:0;
      const enabled=!!phase&&authorized&&!muted&&!document.hidden;
      const sound=state?.scene?.sound ?? state?.pending?.sound ?? state?.pageSound?.set;
      sound?.(audio,enabled,phase,elapsed);
      if (!audio) return;
      clearTimeout(sleepTimer);
      // Use the same unlocked context and decoded bank for replay, but do not
      // keep processing two silent ambient loops in the reader or on the route.
      if (enabled) {
        if (audio.state==='suspended') audio.resume().catch(()=>{});
      } else if (audio.state!=='suspended') {
        if (!state || document.hidden) audio.suspend().catch(()=>{});
        else sleepTimer=setTimeout(()=>audio.suspend().catch(()=>{}),210);
      }
    }

    function unlock(explicit=false) {
      if (muted&&!explicit) return;
      if (!navigator.userActivation?.isActive && !explicit) return;
      const Context=window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      clearTimeout(sleepTimer);
      audio ??= new Context();
      audio.resume().then(()=>{
        authorized=audio.state==='running';
        refreshSound();
        syncSound();
      }).catch(()=>{});
    }

    const phonePlacement={x:'left',y:'top',w:'width',h:'height',radius:'radius','selfie-x':'selfieX','selfie-size':'selfieSize'};
    function placePhone(screen) {
      for (const [key,prop] of Object.entries(phonePlacement)) {
        if (screen[prop]!==state.phoneBounds?.[prop]) phone.style.setProperty('--world-phone-'+key,screen[prop]+'px');
      }
      state.phoneBounds=screen;
      state.phonePlaced=true;
      dialog.classList.remove('space-world-flat');
    }

    function resizePhone() {
      if (!state?.scene || state.mode!=='reading') return;
      try {
        placePhone(state.scene.draw(state.scene.duration));
      } catch {
        state.scene.dispose();
        state.scene=null;
        for (const key of Object.keys(phonePlacement)) phone.style.removeProperty('--world-phone-'+key);
        picture.style.opacity='0';
        dialog.classList.add('space-world-flat');
      }
      replay.hidden=!state.scene;
    }

    function queuePhone() {
      if (readerFrame || !state?.scene || state.mode!=='reading') return;
      // Paint the accessible controls before asking WebGL for a sharper still.
      readerFrame=requestAnimationFrame(()=>{
        readerFrame=requestAnimationFrame(()=>{
          readerFrame=0;
          resizePhone();
        });
      });
    }

    function syncAction() {
      if (!state) return;
      const course=config.card(state.id);
      const link=course?.querySelector('.link'), original=course?.querySelector('.toggle');
      const old=actions.querySelector('.toggle');
      if (original && old?.getAttribute('aria-pressed')===original.getAttribute('aria-pressed') &&
          actions.querySelector('.link')) return;
      const focused=old===document.activeElement;
      actions.replaceChildren();
      if (link) actions.append(link.cloneNode(true));
      if (original) {
        const toggle=original.cloneNode(true);
        toggle.addEventListener('click',()=>config.card(state.id)?.querySelector('.toggle')?.click());
        actions.append(toggle);
        if (focused) toggle.focus({preventScroll:true});
      }
    }

    function destination(step) {
      if (!step) return state.origin.id;
      if (step<0 && config.hasCourse(state.route.from)) return state.route.from;
      return config.adjacent(state.id,step);
    }

    function prepareComic() {
      return loadComic().then(()=>{
        comic ??= spaceComic.create(config,asset,comicCourse,{
          target:dragonCourse,
          warm:warmDragon,
          release:()=>{stagedDragon=null;},
          prepare:()=>warmDragon().then(resources=>({
            paint:(canvas,width,height)=>spaceDragon.cover(canvas,resources,width,height),
            enter:canvas=>startDragon(resources,canvas)
          }))
        });
        return comic;
      });
    }

    function warmDragon() {
      if (!stagedDragon) {
        const pending=loadDragon();
        stagedDragon=pending;
        pending.catch(()=>{if(stagedDragon===pending) stagedDragon=null;});
      }
      return stagedDragon;
    }

    function startDragon(resources,canvas,origin=config.card(dragonCourse)?.querySelector('.dragon-entry')) {
      stagedDragon=null;
      dragon=spaceDragon.create(config,asset,resources,dragonCourse,()=>{
        dragon=null;
        stagedRoom=null;
      },canvas,{warm:warmRoom,advance:advanceRoom});
      dragon.open(origin);
    }

    function warmRoom() {
      if (!stagedRoom) {
        const pending=loadRoom().then(async()=>{
          if(typeof SpaceWorld3D==='undefined') return null;
          let timer;
          try {
            return await Promise.race([spaceRoomScene.load(asset),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),12000);})]);
          } catch {return null;}
          finally {clearTimeout(timer);}
        });
        stagedRoom=pending;
        pending.catch(()=>{if(stagedRoom===pending) stagedRoom=null;});
      }
      return stagedRoom;
    }

    function makeRoom(resources,preparedAudio,afterClose) {
      const player=spaceRoom.create(config,asset,roomCourse,resources,()=>{
        if(room===player) room=null;
        afterClose?.();
      },preparedAudio);
      return player;
    }

    async function advanceRoom({dialog:oldDialog,slab,signal,begin}) {
      if (!config.active() || !dragon?.active || room?.active || openingRoom) return;
      const from=dragon;
      const transition=new AbortController();
      const cancel=()=>transition.abort();
      signal.addEventListener('abort',cancel,{once:true});
      let sound, context, player;
      try {
        if(typeof spaceRoomAudio!=='undefined') {
          sound=spaceRoomAudio.create(asset);
          sound.setMuted(muted);
          if(!muted) sound.unlock();
        } else if(!muted) {
          const Audio=window.AudioContext||window.webkitAudioContext;
          if(Audio) {
            context=new Audio();
            context.resume().catch(()=>{});
          }
        }
        const resources=await warmRoom();
        if(transition.signal.aborted || !config.active() || !from.active) return;
        sound ??= spaceRoomAudio.create(asset,{context});
        sound.setMuted(muted);
        player=makeRoom(resources,sound,cancel);
        player.prepare();
        begin();
        await spaceRoomHandoff.run({
          dialog:oldDialog,slab,reduced:config.reduce(),signal:transition.signal,
          cue:(name,data)=>sound.cue(name,data),
          onCovered:overlay=>{
            signal.removeEventListener('abort',cancel);
            room=player;
            player.open(config.card(roomCourse)?.querySelector('.room-entry'),{rise:true,overlay});
            from.close(false);
          }
        });
      } finally {
        signal.removeEventListener('abort',cancel);
        if (!player?.active) {
          if(player) player.close(false);
          else if(sound) sound.close();
          else context?.close().catch(()=>{});
        }
      }
    }

    function parkSurface(surface) {
      if (surface.width!==1 || surface.height!==1) surface.width=surface.height=1;
    }

    function endTurn(session) {
      // Skip, navigation away and failed setup must also unblock this promise.
      session.covered?.();
      session.covered=null;
    }

    function read(refresh=true) {
      if (!state || state.mode==='reading') return;
      cancelAnimationFrame(frame);
      frame=0;
      state.mode='reading';
      endTurn(state);
      parkSurface(page);
      syncSound();
      root.dataset.spaceWorld='reading';
      dialog.dataset.beat='reading';
      page.hidden=true;
      picture.style.removeProperty('clip-path');
      picture.style.opacity='1';
      config.park();
      dialog.classList.toggle('space-world-flat',!state.scene||!state.phonePlaced);
      phone.hidden=links.hidden=false;
      phone.inert=false;
      phone.style.opacity='1';
      lesson.scrollTop=0;
      skip.hidden=true;
      soundButton.hidden=true;
      replay.textContent=state.played?'重看剧情':'播放剧情';
      replay.hidden=!state.scene;
      syncAction();
      for(const button of links.querySelectorAll('button')) {
        button.disabled=!destination(Number(button.dataset.turn));
      }
      title.focus({preventScroll:true});
      if (refresh) queuePhone();
      if (destination(1)===comicCourse) {
        prepareComic().then(player=>player.prewarm()).catch(()=>{});
        warmHandset().catch(()=>{});
      }
    }

    function clearPageCamera() {
      root.style.removeProperty('--space-page-scale');
      root.style.removeProperty('--space-page-origin');
      root.style.removeProperty('--space-page-move');
    }

    function close(step, navigate=true, entrance=null) {
      if (!state) return;
      const target=navigate ? destination(step) : null;
      if (navigate && !target) return;
      const {route,scene,pending,origin}=state;
      cancelAnimationFrame(frame);
      frame=0;
      cancelAnimationFrame(readerFrame);
      readerFrame=0;
      clearHandoff();
      endTurn(state);
      state.pageSound?.dispose();
      if (scene && entrance) {
        // Do not tear down a WebGL renderer on the first paint of the paper turn.
        entrance.then(()=>setTimeout(()=>scene.dispose(),0));
      } else scene?.dispose();
      pending?.dispose();
      dialog.close();
      state=null;
      syncSound();
      parkSurface(page);
      parkSurface(picture);
      delete root.dataset.spaceWorld;
      clearPageCamera();
      if (!comic?.active) config.unpark();
      if (target) config.leave(target);
      let focus=target===route.from && !nextPage.hidden ? nextPage : origin.focus;
      if (target===origin.id && focus?.matches('.space-world-launch') && !focus.isConnected) {
        focus=config.card(target)?.querySelector('.space-world-launch');
      }
      if (focus instanceof HTMLElement &&
          (!target || !focus.closest('.card') || target===origin.id) &&
          (focus!==nextPage || target===route.from) &&
          focus.getClientRects().length) focus.focus({preventScroll:true});
    }

    function clearHandoff() {
      if (!state?.handoff) return;
      const {desktop,film}=state.handoff;
      comic?.parkSound?.();
      film?.stop();
      if (desktop) {
        dialog.insertBefore(phone,links);
        desktop.shell.remove();
      }
      state.handoff=null;
      phone.removeAttribute('data-projective');
      phone.removeAttribute('data-upright');
      phone.style.removeProperty('transform');
      phone.style.removeProperty('--phone-read-width');
      phone.style.removeProperty('--phone-read-height');
      phone.style.removeProperty('--phone-copy-opacity');
      picture.style.removeProperty('visibility');
      delete dialog.dataset.handoff;
      delete dialog.dataset.handset;
      dialog.removeAttribute('aria-busy');
    }

    function cancelHandoff() {
      const {scroll,width,height}=state.handoff;
      const redraw=dialog.dataset.handset==='live' || (state.scene && !state.phonePlaced) || innerWidth!==width || innerHeight!==height;
      cancelAnimationFrame(frame);
      frame=0;
      clearHandoff();
      read(redraw);
      lesson.scrollTop=scroll;
    }

    function fillHandset(rect,t) {
      const closer=smooth(.465,1,t);
      const bank=smooth(.015,.49,t)*Math.PI/2;
      const cover=Math.max(innerWidth/rect.height,innerHeight/rect.width)*1.18;
      const scale=1+(cover-1)*closer;
      const x=(rect.left+rect.width/2)*(1-closer)+innerWidth*closer/2;
      const y=(rect.top+rect.height/2)*(1-closer)+innerHeight*closer/2;
      const w=rect.width*scale/2, h=rect.height*scale/2;
      const c=Math.cos(bank), s=Math.sin(bank);
      return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[x+c*u-s*v,y+s*u+c*v]);
    }

    function projectHandset(rect,corners,t) {
      const upright=t>=.375;
      const width=upright?rect.height:rect.width;
      const height=upright?rect.width:rect.height;
      if (!phone.hasAttribute('data-projective') || phone.hasAttribute('data-upright')!==upright) {
        phone.toggleAttribute('data-upright',upright);
        phone.style.setProperty('--phone-read-width',width+'px');
        phone.style.setProperty('--phone-read-height',height+'px');
      }
      // A single live reader reflows on the same glass as the camera crosses to portrait.
      phone.style.setProperty('--phone-copy-opacity',String(
        1-smooth(.315,.368,t)+smooth(.379,.44,t)));
      const face=upright?[corners[3],...corners.slice(0,3)]:corners;
      phone.style.transform=quadMatrix(width,height,face);
    }

    function advanceHandoff(now) {
      const handoff=state?.handoff;
      if (!handoff || state.mode!=='handoff') return;
      // Even a slow software renderer gets enough sampled poses to convey a physical offer.
      handoff.elapsed+=Math.min(64,Math.max(0,now-(handoff.last??now)));
      handoff.last=now;
      if (handoff.phase==='approach') {
        let t=clamp(handoff.elapsed/handoff.approachMs);
        let corners;
        if (handoff.film) {
          ({p:t,corners}=handoff.film.draw());
        } else {
          try { corners=handoff.liveScene?.offerPhone(t)?.corners; }
          catch {
            handoff.liveScene?.dispose();
            if (state.scene===handoff.liveScene) state.scene=null;
            handoff.liveScene=null;
            dialog.classList.add('space-world-flat');
          }
        }
        projectHandset(handoff.rect,corners??fillHandset(handoff.rect,t),t);
        if (t===1) {
          handoff.phase='covered';
          dialog.dataset.beat='phone-covered';
        }
      } else if (handoff.phase==='covered') {
        if (handoff.film) handoff.film.stop();
        handoff.film=null;
        picture.style.visibility='hidden';
        handoff.phase='app';
        handoff.desktop.exit(handoff.exitMs);
        dialog.dataset.beat='app-exit';
      } else if (handoff.phase==='app') {
        if (handoff.desktop.ended) {
          handoff.desktop.settle();
          handoff.phase='desktop';
          handoff.elapsed=0;
          dialog.dataset.beat='phone-desktop';
        }
      } else if (handoff.elapsed>=handoff.desktopMs) {
        const entrance=comic.open(config.card(comicCourse)?.querySelector('.comic-entry'),handoff.desktop.home);
        close(0,false,entrance);
        return;
      }
      frame=requestAnimationFrame(advanceHandoff);
    }

    function handoffToComic() {
      if (state.handoff) return;
      const session=state;
      const handoff={phase:'approach', elapsed:0, scroll:lesson.scrollTop};
      session.handoff=handoff;
      comic?.unlockSound();
      dialog.setAttribute('aria-busy','true');
      // A slow optional scene gets the same short grace period as the film;
      // only the incoming comic itself must be ready before leaving this reader.
      const grace=new Promise(resolve=>setTimeout(()=>resolve(null),650));
      const shot=Promise.race([warmHandset().catch(()=>null),grace]);
      const camera=Promise.race([session.ready,grace]);
      Promise.all([prepareComic().then(player=>player.prewarm()),camera,shot]).then(([[,wallpaper],,rig])=>{
        if (state!==session || session.handoff!==handoff) return;
        if (session.scene && !session.phonePlaced) resizePhone();
        handoff.liveScene=session.scene; // do not jump to a new angle mid-handoff
        cancelAnimationFrame(readerFrame);
        readerFrame=0;
        const rect=phone.getBoundingClientRect();
        const reduced=config.reduce();
        Object.assign(handoff,{rect,width:innerWidth,height:innerHeight,approachMs:reduced?1:1500,
          exitMs:reduced?1:535,desktopMs:reduced?150:390});
        projectHandset(rect,fillHandset(rect,0),0);
        phone.setAttribute('data-projective','');
        phone.inert=true;
        handoff.desktop=comic.phoneDesktop(dialog,phone,wallpaper);
        links.hidden=true;
        session.mode='handoff';
        dialog.dataset.handoff='';
        dialog.dataset.handset=session.scene?'live':'flat';
        dialog.dataset.beat='phone-approach';
        root.dataset.spaceWorld='handoff';
        if (!reduced && rig) {
          const film=playHandset(dialog,picture,rig,rect);
          handoff.film=film;
          dialog.dataset.handset='rig-shot';
          film.start().catch(()=>{
            if (state!==session || session.handoff!==handoff) return;
            film.stop();
            handoff.film=null;
            handoff.elapsed=0;
            dialog.dataset.handset=handoff.liveScene?'live':'flat';
          });
        }
        frame=requestAnimationFrame(advanceHandoff);
      }).catch(()=>{
        if (state!==session || session.handoff!==handoff) return;
        clearHandoff();
        config.notice('漫画暂时无法加载，请重试。');
      });
    }

    function draw(now) {
      if (!state || state.mode==='reading') return;
      state.start ??= now;
      // Both card and book entrances get the same visible-time escape hatch.
      const waitingSince=state.mode==='loading'?state.start:
        state.mode==='turning'?state.holdStart:undefined;
      if (!state.scene && waitingSince!==undefined && now-waitingSince>12000) {
        read();
        config.notice('场景还没准备好，先看课程。加载完成后可以重播。');
        return;
      }
      let pageTime=portalEnd;
      if (state.sheet && state.mode==='turning') {
        pageTime=(now-state.start)/1000;
        if (pageTime>=flipEnd) {
          if (state.holdStart===undefined) {
            state.holdStart=now;
            // The page now covers the view. Start GL setup inside the static
            // hold, not behind lesson one or during the moving sheet.
            const session=state;
            setTimeout(()=>endTurn(session),0);
          }
          if (state.scene && (now-state.holdStart)/1000>=pushStart-flipEnd) {
            advanceDive(state,now);
          }
          pageTime=state.diveTime===undefined?flipEnd:pushStart+state.diveTime/1000;
          const beat=state.diveTime===undefined?'black-page':'page-dive';
          if (dialog.dataset.beat!==beat) dialog.dataset.beat=beat;
        }
      }
      if (pageTime<portalEnd) {
        const portal=state.sheet(pageTime);
        if (portal && pageTime>=pushStart) {
          root.style.setProperty('--space-page-scale',portal.zoom);
          root.style.setProperty('--space-page-origin',portal.center.map(v=>v+'px').join(' '));
          root.style.setProperty('--space-page-move',portal.translation.map(v=>v+'px').join(','));
          picture.style.clipPath=portal.clip;
          picture.style.opacity=String(smooth(pushStart+.15,pushStart+1,pageTime));
        }
      } else if (state.scene) {
        if (state.mode!=='playing') {
          state.mode='playing';
          root.dataset.spaceWorld='playing';
          page.hidden=true;
          parkSurface(page);
          picture.style.removeProperty('clip-path');
          picture.style.opacity='1';
          config.park();
          state.playStart=performance.now();
          syncSound();
        }
        const time=Math.max(0,(now-state.playStart)/1000);
        const beat=state.scene.beat(time);
        if (dialog.dataset.beat!==beat) dialog.dataset.beat=beat;
        if (time>=state.scene.duration) {
          read();
          return;
        }
        const screen=state.scene.draw(time);
        if (screen) {
          placePhone(screen);
          phone.hidden=false;
          phone.style.opacity=String(smooth(state.scene.readerAt,state.scene.readerAt+.53,time));
        }
      }
      frame=requestAnimationFrame(tick);
    }

    function tick(now) {
      try { draw(now); }
      catch {
        if (!state) return;
        state.scene?.dispose();
        state.scene=null;
        read();
      }
    }

    function open(id, instant=false) {
      const route=routes[id];
      if (!route || !config.active()) return false;
      if (state) return true;
      const book=!instant&&!config.reduce()?config.book():null;
      launch(id,route,book?.id===route.from?book:null);
      return true;
    }

    function attachScene(session,scene,ready) {
      session.pending=scene;
      return ready.then(()=>{
        if (session!==state) return;
        session.pending=null;
        session.scene=scene;
        if (session.mode==='reading') queuePhone();
        else syncSound();
      }).catch(()=>{
        scene.dispose();
        if (session!==state) return;
        session.pending=null;
        read();
      });
    }

    function launch(id,route,book=null,play=!!book) {
      const origin=state?.origin ?? {id:book?.id??id,focus:document.activeElement};
      cancelAnimationFrame(readerFrame);
      readerFrame=0;
      const reused=state?.id===id?state.scene:null;
      if (reused) reused.reset();
      else state?.scene?.dispose();
      state?.pending?.dispose();
      if (!state) config.freeze();
      const session={id,route,origin,played:play||state?.played,mode:book?'turning':'loading',
        sheet:book?bookPortal(page,book.sheet):null};
      state=session;
      clearPageCamera();
      phone.hidden=links.hidden=true;
      phone.inert=true;
      replay.hidden=true;
      picture.style.removeProperty('clip-path');
      for (const key of Object.keys(phonePlacement)) phone.style.removeProperty('--world-phone-'+key);
      const course=config.course(id);
      title.textContent=course.title;
      phone.querySelector('.space-world-source').textContent=course.source;
      phone.querySelector('.space-world-summary').textContent=course.desc;
      phone.querySelector('.space-world-note').textContent=course.note;
      syncAction();
      page.hidden=!book;
      skip.hidden=false;
      skip.textContent='跳过剧情';
      skip.setAttribute('aria-label','跳过剧情');
      soundButton.hidden=false;
      picture.style.opacity='0';
      delete dialog.dataset.beat;
      dialog.classList.remove('space-world-flat');
      dialog.toggleAttribute('data-space-direct-play',play&&!book);
      dialog.setAttribute('aria-label',route.name);
      root.dataset.spaceWorld=session.mode;
      if (!dialog.open) dialog.showModal();
      skip.focus({preventScroll:true});
      refreshSound();
      if (play) {
        unlock();
        frame=requestAnimationFrame(tick);
      } else read();
      if (reused) {
        session.ready=attachScene(session,reused,play?reused.prime(false):Promise.resolve());
        return;
      }
      session.ready=prepare(route).then(async media=>{
        if (session!==state) return;
        const module=spaceWorldScenes[route.scene];
        if (book && session.mode==='turning' && session.holdStart===undefined) {
          // Keep the page-turn cue on the user's gesture, independently of GL.
          session.pageSound=module.makeSound?.(media.audio);
          syncSound();
          await new Promise(resolve=>{session.covered=resolve;});
          if (session!==state) return;
        }
        const scene=module.create(picture,media,session.pageSound);
        session.pageSound=null; // the scene now owns this audio graph
        return attachScene(session,scene,session.mode==='reading'?Promise.resolve():scene.prime(!!book));
      }).catch(()=>{
        session.pageSound?.dispose();
        session.pageSound=null;
        if (session===state) read();
      });
    }

    function openComic() {
      if (!config.active() || state || openingComic || comic?.active || dragon?.active || openingDragon || room?.active || openingRoom) return;
      if (comic) {
        comic.open();
        return;
      }
      const origin=document.activeElement;
      const button=origin?.closest('.comic-entry');
      openingComic=true;
      button?.setAttribute('aria-busy','true');
      prepareComic().then(player=>{
        if (config.active() && !state) player.open(origin);
      }).catch(()=>{
        if (config.active()) config.notice('漫画暂时无法加载，请重试。');
      }).finally(()=>{
        button?.removeAttribute('aria-busy');
        openingComic=false;
        if (!comic?.active) config.refresh();
      });
    }

    function openDragon() {
      if (!config.active() || state || openingComic || comic?.active || dragon?.active || openingDragon || room?.active || openingRoom) return;
      const origin=document.activeElement;
      const button=origin?.closest('.dragon-entry');
      openingDragon=true;
      button?.setAttribute('aria-busy','true');
      warmDragon().then(resources=>{
        if (config.active() && !state && !comic?.active) startDragon(resources,null,origin);
      }).catch(()=>{
        if(config.active()) config.notice('绘本暂时无法打开，请重试。');
      }).finally(()=>{
        button?.removeAttribute('aria-busy');
        openingDragon=false;
        if(!dragon?.active) config.refresh();
      });
    }

    function openRoom() {
      if(!config.active() || state || openingComic || comic?.active || openingDragon || dragon?.active || openingRoom || room?.active) return;
      const origin=document.activeElement?.closest('.room-entry')||config.card(roomCourse)?.querySelector('.room-entry');
      openingRoom=true;
      origin?.setAttribute('aria-busy','true');
      warmRoom().then(resources=>{
        if(!config.active() || state || dragon?.active || comic?.active) return;
        stagedRoom=null;
        room=makeRoom(resources);
        room.open(origin);
      }).catch(()=>{
        if(config.active()) {
          config.leave(roomCourse);
          config.notice('房间暂时无法打开，可以从课程卡继续学习。');
        }
      }).finally(()=>{
        origin?.removeAttribute('aria-busy');
        openingRoom=false;
        if(!room?.active) config.refresh();
      });
    }

    function mountEntry(card) {
      const id=card.dataset.courseId;
      const route=routes[id];
      if (!route && id!==comicCourse && id!==dragonCourse && id!==roomCourse) return;
      const button=document.createElement('button');
      button.className='space-world-launch';
      button.type='button';
      if (id===comicCourse) {
        button.classList.add('comic-entry');
        button.textContent='阅读动态漫画';
        button.addEventListener('click',openComic);
      } else if (id===dragonCourse) {
        button.classList.add('dragon-entry');
        button.textContent='打开绘本冒险';
        button.addEventListener('click',openDragon);
      } else if (id===roomCourse) {
        button.classList.add('room-entry');
        button.textContent='探索不可能的房间';
        button.addEventListener('click',openRoom);
      } else {
        button.textContent='播放剧情';
        button.addEventListener('click',()=>{
          if (!state && config.active()) launch(id,route,null,true);
        });
      }
      card.querySelector('.card-actions').prepend(button);
    }

    function updateBook(from,next) {
      const ready=from&&routes[next]?.from===from?next:null;
      if (ready===preparedBook) return;
      preparedBook=ready;
      nextPage.hidden=!ready;
      root.toggleAttribute('data-space-book-turn',!!ready);
      const ticket=++preloadTicket;
      if (ready && !navigator.connection?.saveData) {
        const route=routes[ready];
        // Only cache the static library and shared model/texture/audio data.
        // No renderer, framebuffer, live scene, shader prime or sound graph.
        const preload=()=>{
          if (ticket!==preloadTicket || preparedBook!==ready || state ||
              document.hidden || !config.active() || libraries.has(route.scene)) return;
          prepare(route).catch(()=>{});
        };
        setTimeout(()=>{
          if (ticket!==preloadTicket) return;
          if ('requestIdleCallback' in window) requestIdleCallback(preload,{timeout:1000});
          else preload();
        },450);
      }
    }

    function turnPage() {
      if (preparedBook) open(preparedBook);
    }

    nextPage.addEventListener('click',turnPage);
    skip.addEventListener('click',()=>state?.mode==='reading'?close(0):read());
    replay.addEventListener('click',()=>{
      if (state?.mode==='reading' && state.scene) launch(state.id,state.route,null,true);
    });
    dialog.addEventListener('cancel',event=>event.preventDefault());
    soundButton.addEventListener('click',()=>{
      muted=authorized&&!muted;
      try { localStorage.setItem('ai_learning_space_muted',String(muted)); } catch { /* Session preference still works. */ }
      if (!muted) unlock(true);
      dispatchEvent(new CustomEvent('spaceaudiochange',{detail:muted}));
      syncSound();
      refreshSound();
    });
    addEventListener('spaceaudiochange',event=>{
      muted=event.detail;
      syncSound();
      refreshSound();
    });
    links.addEventListener('click',event=>{
      const button=event.target.closest('[data-turn]');
      if (button) turn(Number(button.dataset.turn));
    });
    phone.addEventListener('click',event=>{
      if (state?.mode==='reading' && destination(1)===comicCourse &&
          !event.target.closest('a,button,input,summary') && getSelection()?.type!=='Range') turn(1);
    });
    new MutationObserver(syncAction).observe(config.courses,{childList:true});

    addEventListener('keydown',event=>{
      if (comic?.active || dragon?.active || room?.active) return;
      if (state) {
        if (event.key==='Escape') {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (!event.repeat) {
            if (state.mode==='handoff') cancelHandoff();
            else if(state.mode==='reading'){close(0,false);journeyNav.home();}
            else read();
          }
        } else if (state.mode==='reading' && event.key==='ArrowRight' && !event.repeat &&
            !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey &&
            !event.target.closest('a,button,input,textarea')) {
          event.preventDefault();
          turn(1);
        } else if (state.mode!=='reading' && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key) && event.target===dialog) {
          event.preventDefault();
        }
      } else if (preparedBook && event.key==='ArrowRight' && !event.target.closest('input,textarea')) {
        event.preventDefault();
        turnPage();
      }
    },true);
    addEventListener('pointerdown',event=>{
      // A pinch is never a book turn. Do not replace the first touch with
      // the second, or let its compatibility click advance the phone.
      if (event.pointerType==='touch' && !event.isPrimary) {
        if (gesture) { gesture=null; cancelClick=true; }
        return;
      }
      cancelClick=false;
      gesture=null;
      if (comic?.active || dragon?.active || room?.active) return;
      const navigation=event.target.closest('input,textarea,.space-course-nav,.space-world-hud,.space-world-links,.space-book-next,.journey-corners,#kingdom-perf');
      if (event.button!==0 || navigation || !(preparedBook&&!state || state?.mode==='reading')) return;
      gesture={id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp};
    },true);
    addEventListener('pointercancel',event=>{
      if (gesture?.id===event.pointerId) gesture=null;
    });
    addEventListener('pointerup',event=>{
      if (gesture?.id!==event.pointerId) return;
      const dx=event.clientX-gesture.x, dy=event.clientY-gesture.y;
      const horizontal=Math.abs(dx)>Math.max(39,innerWidth*.075) && Math.abs(dx)>Math.abs(dy)*1.35;
      const quick=event.timeStamp-gesture.time<1600;
      gesture=null;
      if (!horizontal||!quick) {
        if (state?.mode==='reading' && Math.hypot(dx,dy)>14 && event.target.closest('.space-world-phone')) cancelClick=true;
        return;
      }
      event.preventDefault();
      cancelClick=true;
      if (event.pointerType==='mouse') getSelection()?.removeAllRanges();
      turn(dx<0?1:-1);
    },true);
    addEventListener('click',event=>{
      if (!cancelClick || event.detail===0) return;
      cancelClick=false;
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
    function turn(step) {
      if (state?.mode==='reading') {
        if (step>0 && destination(1)===comicCourse) handoffToComic();
        else close(step);
      }
      else if (preparedBook && step>0) turnPage();
      else if (preparedBook) config.previous();
    }

    addEventListener('wheel',event=>{
      if (event.ctrlKey || comic?.active || dragon?.active || room?.active) return;
      const reading=state?.mode==='reading';
      const horizontal=event.shiftKey || Math.abs(event.deltaX)>1.35*Math.abs(event.deltaY);
      if (event.timeStamp-wheelAt>320) {wheel=0;wheelHandled=false;}
      if ((!state && !preparedBook && !(horizontal&&wheelHandled)) || (reading&&!horizontal)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!horizontal) return;
      wheelAt=event.timeStamp;
      if (wheelHandled || (state&&!reading)) return;
      wheel+=(event.deltaX||event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?innerWidth:1);
      if (Math.abs(wheel)>45) {
        wheelHandled=true;
        turn(Math.sign(wheel));
      }
    },{passive:false,capture:true});
    addEventListener('resize',queuePhone,{passive:true});
    document.addEventListener('visibilitychange',()=>{
      if (!state || state.mode==='reading') return;
      if (state.mode==='handoff') {
        cancelAnimationFrame(frame);
        if (document.hidden) {
          state.handoff.film?.pause();
          state.handoff.desktop?.pause();
        } else {
          state.handoff.film?.start().catch(()=>{});
          state.handoff.desktop?.resume();
          state.handoff.last=undefined;
          frame=requestAnimationFrame(advanceHandoff);
        }
        return;
      }
      if (document.hidden) {
        state.hiddenAt=performance.now();
        syncSound();
        cancelAnimationFrame(frame);
      } else if (state.hiddenAt!==undefined) {
        const delay=performance.now()-state.hiddenAt;
        for (const key of ['start','holdStart','diveStart','lastDive','playStart']) {
          if (state[key]!==undefined) state[key]+=delay;
        }
        delete state.hiddenAt;
        syncSound();
        frame=requestAnimationFrame(tick);
      }
    });
    document.addEventListener('visualthemechange',event=>{
      if (event.detail!=='space') {
        close(0,false);
        updateBook();
      }
    });
    // Keep the live page on history restore. Otherwise retire the room's
    // context, listeners and audio before loading the classroom document.
    addEventListener('pagehide',event=>{
      if(!event.persisted && room?.active)room.close(false);
    });
    return {open,mountEntry,updateBook,openComic,openDragon,openRoom,
      get active(){return Boolean(state||openingComic||comic?.active||openingDragon||dragon?.active||openingRoom||room?.active);}};
  }

  return {create};
})();
const spaceWorldScenes = {};
