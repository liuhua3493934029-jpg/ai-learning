/* Play, picturebook and the real course reader share one fullscreen paper stage. */
const spaceDragon = (() => {
  const saveKey='ai_learning_space_dragon_v1';
  const soundKey='ai_learning_space_muted';
  const sections=['城堡','山坡','山脊','龙窟','石板'];
  const storyPhases=['intro','drawing'];
  const drawingCues=[['pencil',.045],['pencil',.43],['pencil',.82],['pencil',1.21],['pencil',1.60]];
  let clearedHere=false;

  function cleared() {
    try {return clearedHere||localStorage.getItem(saveKey)==='cleared';}
    catch {return clearedHere;}
  }

  function poseAtTablet(game) {
    game.hero.x=spaceDragonGame.princess-69;
    game.hero.y=spaceDragonGame.ground(game.hero.x);
    Object.assign(game.dragon,{phase:'down',hp:0,age:4,cleared:true});
    for (const moss of game.mosses) Object.assign(moss,{hp:0,age:2,phase:'down'});
  }

  function cover(canvas,resources,width,height) {
    if (!cleared()) {
      spaceDragonFilm.cover(canvas,resources,width,height);
      return;
    }
    const {game}=spaceDragonGame.create(()=>{});
    poseAtTablet(game);
    const scene=spaceDragonScene.create(canvas,resources,false);
    if (scene.viewport(width,height)) scene.world(game,0,{ending:4,time:0,snap:true});
  }

  function create(config,asset,resources,courseId,onClose,preparedCanvas,handoff) {
    const course=config.course(courseId);
    const dialog=document.createElement('dialog');
    dialog.className='dragon-world';
    dialog.setAttribute('aria-labelledby','dragon-title');
    dialog.innerHTML=`
      <div class="dragon-book">
        <header class="dragon-header">
          <div class="dragon-title"><small>星空 · 第四课</small><h2 id="dragon-title">勇者与恶龙</h2></div>
          <div class="dragon-status" aria-label="生命值">
            <div class="dragon-hearts" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
            <span class="dragon-health dragon-sr" aria-live="polite"></span>
          </div>
          <nav class="dragon-tools" aria-label="冒险设置">
            <button class="dragon-skip" type="button">跳过剧情 <kbd>Esc</kbd></button>
            <button class="dragon-sound" type="button" aria-pressed="false">声音</button>
            <button class="dragon-exit" type="button" aria-label="返回空间站"><span>返回空间站</span><b aria-hidden="true">×</b></button>
          </nav>
        </header>
        <div class="dragon-stage">
          <canvas class="dragon-canvas" tabindex="-1" aria-label="城堡到龙窟的冒险画面"></canvas>
          <div class="dragon-battle" hidden>
            <span></span><div class="dragon-battle-marks" aria-hidden="true"></div>
          </div>
          <div class="dragon-cue" aria-live="polite"></div>
          <div class="dragon-retry" hidden>
            <article>
              <h3>勇者，请再试一次。</h3>
              <button type="button" class="dragon-restart">回到城堡起点</button>
            </article>
          </div>
          <div class="dragon-reading" hidden>
            <article class="dragon-tablet" aria-labelledby="dragon-course-title" inert>
              <div class="dragon-tablet-scroll">
                <div class="dragon-stone-header"><span>第四课 · 龙窟石刻</span><span class="dragon-study-state" role="status"></span></div>
                <h3 id="dragon-course-title" tabindex="-1"></h3>
                <p class="dragon-course-source"></p>
                <p class="dragon-course-summary"></p>
                <p class="dragon-course-note"></p>
                <details class="dragon-exercise" open>
                  <summary>试炼 · 写下你的第一份需求</summary>
                  <ol>
                    <li>为一个小功能写下目标、使用情境和边界，让编码助手先复述需求。</li>
                    <li>把验收条件写成可以验证的例子，包含正常路径和一个边界情况。</li>
                    <li>请助手先按规范列出实施步骤，再核对实现与测试是否符合这些例子。</li>
                  </ol>
                </details>
                <div class="dragon-study-actions">
                  <a class="dragon-course-link" target="_blank" rel="noopener noreferrer">打开课程 <span aria-hidden="true">↗</span></a>
                  <button class="dragon-complete" type="button"></button>
                  <button class="dragon-replay" type="button">重新挑战</button>
                  ${handoff?'<button class="dragon-next" type="button">进入第五课 <span aria-hidden="true">→</span></button>':''}
                </div>
                <p class="dragon-save-message" role="status" hidden>此浏览器未能保存学习进度。</p>
              </div>
            </article>
          </div>
        </div>
        <footer class="dragon-footer">
          <div class="dragon-path" aria-label="冒险路线">${sections.map(section=>`<span>${section}</span>`).join('')}</div>
          <p class="dragon-keys"><kbd>←</kbd> <kbd>→</kbd> 或 <kbd>A</kbd> <kbd>D</kbd> 移动 <span>·</span> <kbd>空格</kbd> 跳跃 <span>·</span> <kbd>J</kbd> 攻击</p>
          <div class="dragon-touch" aria-label="触屏操作">
            <div class="dragon-stick" aria-label="左右移动"><b aria-hidden="true">‹</b><i aria-hidden="true"></i><b aria-hidden="true">›</b></div>
            <div class="dragon-touch-actions">
              <button class="dragon-jump" type="button"><b aria-hidden="true">↟</b>跳跃</button>
              <button class="dragon-strike" type="button"><b aria-hidden="true">⚔</b>攻击</button>
            </div>
          </div>
        </footer>
      </div>`;
    const root=document.documentElement;
    const find=name=>dialog.querySelector('.dragon-'+name);
    const placeholder=find('canvas'), stage=find('stage');
    const canvas=preparedCanvas||placeholder;
    if (preparedCanvas) {
      for (const attribute of placeholder.attributes) canvas.setAttribute(attribute.name,attribute.value);
      canvas.removeAttribute('style');
      placeholder.replaceWith(canvas);
    }
    const reader=find('reading'), slab=find('tablet');
    const skipButton=find('skip'), soundButton=find('sound');
    const status=find('health'), hearts=[...find('hearts').children];
    const route=[...find('path').children];
    const joystick=find('stick');
    const cue=find('cue'), battle=find('battle'), marks=find('battle-marks');
    const complete=find('complete');
    const next=find('next');
    if(next){next.classList.add('journey-next');next.textContent='下一课';dialog.append(next);}
    journeyNav.mount(dialog,4,{noHome:true,cleanup:()=>close(false)});
    const audio=spaceDragonAudio.create(asset);
    const scene=spaceDragonScene.create(canvas,resources,config.reduce());
    const film=spaceDragonFilm.create(canvas,resources,scene,config.reduce());
    const abort=new AbortController();
    const listen=(target,event,handler,options={})=>
      target.addEventListener(event,handler,{...options,signal:abort.signal});

    const illustration=name=>`url("${new URL(asset('dragon-assets/notebook/'+name+'.webp'),document.baseURI).href}")`;
    slab.style.setProperty('--dragon-slate',illustration('slate'));
    dialog.style.setProperty('--dragon-heart',illustration('heart'));
    for (const [name,text] of Object.entries({
      'course-title':course.title,'course-source':course.source,'course-summary':course.desc,'course-note':course.note
    })) {
      const node=name==='course-title'?slab.querySelector('h3'):find(name);
      node.textContent=text;
    }
    find('course-link').href=course.url;
    const keys=new Set();
    const input={move:0,jump:false,attack:false};
    let joystickId=null, touchAxis=0, phase='', origin, muted=false, disabled=false, advancing=false;
    let state, frame=0, last, elapsed=0, clock=0, accum=0, panel=0, introSound=0, announced;

    try {muted=localStorage.getItem(soundKey)==='true';} catch { /* preference is optional */ }

    function refreshSound() {
      audio.setMuted(muted);
      soundButton.textContent=muted?'开启声音':'静音';
      soundButton.setAttribute('aria-pressed',String(muted));
    }

    function refreshStudy() {
      const done=config.status(courseId)==='done';
      find('study-state').textContent=done?'已完成学习':'待学习';
      complete.textContent=done?'撤销学习完成':'标记学习完成';
      complete.setAttribute('aria-pressed',String(done));
    }

    function clearInput() {
      keys.clear();
      input.jump=input.attack=false;
      if (joystickId!==null && joystick.hasPointerCapture(joystickId)) joystick.releasePointerCapture(joystickId);
      joystickId=null;
      touchAxis=0;
      joystick.style.removeProperty('--dragon-axis');
    }

    function setPhase(next) {
      phase=next;
      elapsed=0;
      dialog.dataset.phase=next;
      if(next!=='intro') delete dialog.dataset.act;
      skipButton.hidden=!storyPhases.includes(next);
      find('retry').hidden=next!=='dead';
      if (next!=='play') clearInput();
    }

    function hint(dragon,moss,section) {
      if (dragon.cleared) return '沿着火光寻找公主';
      if (dragon.phase==='arrival') {
        const {drawEnd,roar}=spaceDragonGame.bossEntrance;
        return dragon.age<drawEnd?'沙沙声从纸上响起':dragon.age<roar?'恶龙抬头展翼':'龙吼震动洞窟';
      }
      if (dragon.phase==='front-tell') return '恶龙抬爪 · 后退躲正面火焰';
      if (dragon.phase==='front-fire') return '正面喷火 · 与火舌拉开距离';
      if (dragon.phase==='sky-tell') return '恶龙仰头 · 准备躲落火';
      if (dragon.phase==='sky-fire') return '火焰冲上天空 · 留意脚下';
      if (dragon.phase==='rain') return spaceDragonGame.canCounter(dragon)?'避开火圈 · 可趁隙挥剑':'脚下落点已锁定 · 移出火圈';
      if (dragon.phase==='exposed') return '恶龙低头 · 靠近反击';
      if (dragon.phase==='down') return '石门正在打开';
      if (section===3) return '沿火把深入洞穴';
      if (moss) return moss.phase==='windup'?'苔石兽压低身体 · 退开或跳过':'靠近挥剑 · 留心苔石兽的前摇';
      if (section===2) return '越过山丘，往洞口去';
      return section===0?'往右出发':'沿小径向右';
    }

    function hud() {
      const game=state.game;
      const {hero,mosses,dragon}=game;
      if (announced!==hero.hp) {
        const before=announced??hero.hp;
        announced=hero.hp;
        status.textContent=`生命 ${hero.hp} / 5`;
        hearts.forEach((heart,index)=>{
          heart.toggleAttribute('data-empty',index>=hero.hp);
          heart.toggleAttribute('data-loss',index>=hero.hp&&index<before);
        });
      }
      const section=spaceDragonGame.region(game);
      if (dialog.dataset.section!==String(section)) {
        dialog.dataset.section=String(section);
        route.forEach((stop,i)=>{
          stop.toggleAttribute('data-visited',i<section);
          if (i===section) stop.setAttribute('aria-current','step');
          else stop.removeAttribute('aria-current');
        });
      }
      let moss,nearest=340;
      for (const other of mosses) {
        const distance=Math.abs(other.x-hero.x);
        if (!other.hp || distance>=nearest) continue;
        moss=other;
        nearest=distance;
      }
      const instruction=hint(dragon,moss,section);
      if(cue.textContent!==instruction) cue.textContent=instruction;
      const bossActive=!dragon.cleared&&dragon.phase!=='sleeping'&&dragon.phase!=='arrival';
      const {enemyHealth}=spaceDragonGame;
      const max=bossActive?enemyHealth.dragon:moss?enemyHealth.moss:0;
      const life=bossActive?dragon.hp:moss?.hp;
      const hideBattle=!max||phase!=='play';
      if(battle.hidden!==hideBattle) battle.hidden=hideBattle;
      if (max && (marks.dataset.life!==String(life) || marks.dataset.max!==String(max))) {
        battle.firstElementChild.textContent=bossActive?'洞窟恶龙':'苔石兽';
        battle.setAttribute('aria-label',battle.firstElementChild.textContent+'，生命 '+life+' / '+max);
        marks.innerHTML=Array.from({length:max},(_,i)=>i<life?'<i></i>':'<i data-spent></i>').join('');
        marks.dataset.life=life;
        marks.dataset.max=max;
      }
      audio.score(hero.x>=spaceDragonGame.cave?'cave':'meadow');
    }

    function onCue(name,data) {
      scene.cue(name,data,clock);
      audio.cue(name,data);
      if (name==='defeat') setPhase('fall');
      if (name==='rescue') {
        clearedHere=true;
        setPhase('ending');
        audio.score('rescue');
        try {localStorage.setItem(saveKey,'cleared');} catch { /* this tab keeps the unlocked reader */ }
      }
    }

    function newRun() {
      state=spaceDragonGame.create(onCue);
      announced=undefined;
      accum=0;
      clock=0;
      panel=0;
      introSound=0;
      reader.hidden=true;
      slab.inert=true;
      scene.reset();
      hud();
    }

    function play() {
      if (phase==='play') return;
      const continueShot=phase==='drawing'&&elapsed>=film.spreadTime;
      film.release();
      audio.unlock();
      setPhase('play');
      canvas.focus({preventScroll:true});
      hud();
      if(!continueShot) scene.render(state.game,0,{time:clock,snap:true});
      schedule();
    }

    function showSlate(fromWorld) {
      if (disabled) return;
      const source=fromWorld?scene.tabletBox:null;
      reader.hidden=false;
      slab.inert=true;
      refreshStudy();
      setPhase('slate');
      scene.render(state.game,0,{ending:4,time:clock,hideSlate:true,snap:!fromWorld});
      const done=()=>{
        if(disabled||phase!=='slate') return;
        slab.inert=false;
        setPhase('reading');
        slab.querySelector('[tabindex]').focus({preventScroll:true});
        handoff?.warm().catch(()=>{});
      };
      if (!source || config.reduce()) {
        done();
        return;
      }
      const box=slab.getBoundingClientRect(), frame=stage.getBoundingClientRect();
      const dx=frame.x+source.left+source.width/2-(box.x+box.width/2);
      const dy=frame.y+source.top+source.height/2-(box.y+box.height/2);
      const start=`translate(${dx}px,${dy}px) scale(${source.width/box.width},${source.height/box.height})`;
      slab.animate([{transform:start},{transform:'none'}],{duration:995,easing:'cubic-bezier(.19,.62,.24,1)'}).finished.then(done,done);
      find('tablet-scroll').animate([{opacity:0},{opacity:0,offset:.39},{opacity:1}],{duration:980,fill:'backwards'});
      audio.cue('slate');
    }

    function schedule() {
      if (!frame && !document.hidden && !disabled && ['intro','drawing','play','fall','ending'].includes(phase)) {
        frame=requestAnimationFrame(draw);
      }
    }

    function playStoryCues(cues) {
      while(introSound<cues.length&&elapsed>=cues[introSound][1]) {
        audio.cue(cues[introSound++][0]);
      }
    }

    function draw(now) {
      frame=0;
      // A missed paint should not lengthen the paper reveal. Physics keeps
      // the original 52 ms bound and hidden tabs still pause both clocks.
      const dt=last===undefined?0:Math.min(phase==='drawing'?.095:.052,(now-last)/1000);
      last=now;
      elapsed+=dt;
      clock+=dt;
      if (phase==='intro') {
        if (elapsed>=film.times[panel]) {
          if (panel===2) {
            film.render(state.game,dt,panel,film.times[panel]);
            setPhase('drawing');
            introSound=0;
            film.spread(state.game,0,0,clock);
            schedule();
            return;
          }
          panel++;
          elapsed=0;
          introSound=0;
          dialog.dataset.act=String(panel+1);
        }
        playStoryCues(film.cues[panel]);
        film.render(state.game,dt,panel,elapsed);
      } else if(phase==='drawing') {
        playStoryCues(drawingCues);
        film.spread(state.game,dt,Math.min(elapsed,film.spreadTime),clock);
        if (elapsed>=film.spreadTime) {play();return;}
      } else if(phase==='play') {
        const left=keys.has('ArrowLeft')||keys.has('KeyA');
        const right=keys.has('ArrowRight')||keys.has('KeyD');
        input.move=touchAxis || Number(right)-Number(left);
        accum+=dt;
        const step=1/120;
        while (accum>=step && phase==='play') {
          state.tick(step,input);
          input.jump=input.attack=false;
          accum-=step;
        }
        if (phase==='play') {
          hud();
          scene.render(state.game,dt,{time:clock});
        }
      } else if (phase==='fall') {
        state.fall(dt);
        hud();
        scene.render(state.game,dt,{dead:elapsed,time:clock});
        if (elapsed>.78) {
          setPhase('dead');
          find('restart').focus({preventScroll:true});
        }
      } else if (phase==='ending') {
        const hero=state.game.hero;
        if (elapsed<.42) hero.x+=dt*27;
        hero.face=1;
        scene.render(state.game,dt,{ending:elapsed,time:clock});
        if (elapsed>3.55) showSlate(true);
      }
      schedule();
    }

    function replay() {
      newRun();
      audio.score('meadow');
      play();
    }

    async function advance() {
      if (!handoff || advancing || phase!=='reading') return;
      advancing=true;
      next.setAttribute('aria-busy','true');
      try {
        await handoff.advance({
          dialog,slab,signal:abort.signal,
          begin:()=>{
            audio.pause(true);
            slab.inert=true;
            setPhase('handoff');
          }
        });
      } catch(error) {
        if (!disabled && error.name!=='AbortError') {
          setPhase('reading');
          slab.inert=false;
          audio.pause(false);
          config.notice('第五课暂时无法打开，请重试。');
        }
      } finally {
        advancing=false;
        next.removeAttribute('aria-busy');
      }
    }

    function open(from) {
      origin=from;
      root.setAttribute('data-dragon-world','');
      config.freeze();
      config.park();
      document.body.append(dialog);
      dialog.showModal();
      refreshSound();
      if (navigator.userActivation?.hasBeenActive) audio.unlock();
      newRun();
      if (cleared()) {
        const game=state.game;
        poseAtTablet(game);
        hud();
        audio.score('rescue');
        if(preparedCanvas) scene.render(game,0,{ending:4,time:clock,snap:true});
        showSlate(Boolean(preparedCanvas));
      } else {
        setPhase('intro');
        dialog.dataset.act='1';
        if (config.reduce()) play();
        else {
          if(!preparedCanvas) film.render(state.game,0,0,0);
          dialog.focus({preventScroll:true});
          schedule();
        }
      }
    }

    function close(navigate=true) {
      if (disabled) return;
      disabled=true;
      film.release();
      cancelAnimationFrame(frame);
      clearInput();
      abort.abort();
      audio.close();
      dialog.remove();
      canvas.width=canvas.height=1;
      root.removeAttribute('data-dragon-world');
      onClose();
      if (navigate) {
        config.unpark();
        config.leave(courseId);
        const restored=origin?.isConnected&&origin.getClientRects().length?origin:
          config.card(courseId)?.querySelector('.dragon-entry');
        restored?.focus({preventScroll:true});
      }
    }

    const movement=['ArrowLeft','ArrowRight','KeyA','KeyD'];
    const jumping=['Space','ArrowUp','KeyW'];
    const striking=['KeyJ','KeyX'];
    listen(dialog,'keydown',event=>{
      if (event.code==='Escape') {
        event.preventDefault();
        if (!event.repeat) {
          if (storyPhases.includes(phase)) play();
          else close();
        }
        return;
      }
      if(phase!=='play'||event.ctrlKey||event.altKey||event.metaKey) return;
      const code=event.code;
      if (code==='Space' && event.target.closest('button')) return;
      if(!movement.includes(code)&&!jumping.includes(code)&&!striking.includes(code)) return;
      event.preventDefault();
      audio.unlock();
      keys.add(code);
      if(!event.repeat) {
        if(jumping.includes(code)) input.jump=true;
        if(striking.includes(code)) input.attack=true;
      }
    });
    listen(window,'keyup',event=>keys.delete(event.code));
    listen(window,'blur',clearInput);
    listen(dialog,'cancel',event=>{
      event.preventDefault();
      if(storyPhases.includes(phase)) play(); else close();
    });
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
    listen(document,'visualthemechange',event=>{if(event.detail!=='space') close(false);});
    listen(window,'spaceaudiochange',event=>{muted=!!event.detail;refreshSound();});
    listen(soundButton,'click',()=>{
      muted=!muted;
      try{localStorage.setItem(soundKey,String(muted));}catch{ /* use this session */ }
      dispatchEvent(new CustomEvent('spaceaudiochange',{detail:muted}));
      if(!muted) audio.unlock();
    });
    listen(skipButton,'click',play);
    listen(find('exit'),'click',()=>{close(false);journeyNav.home();});
    listen(find('restart'),'click',replay);
    listen(find('replay'),'click',replay);
    if(next) listen(next,'click',advance);
    listen(complete,'click',()=>{
      find('save-message').hidden=config.toggle(courseId);
      refreshStudy();
    });
    function axis(event) {
      if (event.pointerId!==joystickId) return;
      const rect=joystick.getBoundingClientRect();
      touchAxis=spaceDragonGame.clamp((event.clientX-rect.left-rect.width/2)/(rect.width*.34),-1,1);
      if(Math.abs(touchAxis)<.12) touchAxis=0;
      joystick.style.setProperty('--dragon-axis',(touchAxis*21)+'px');
    }
    function release(event) {
      if (event.pointerId!==joystickId) return;
      joystickId=null;
      touchAxis=0;
      joystick.style.removeProperty('--dragon-axis');
    }
    listen(joystick,'pointerdown',event=>{
      if(phase!=='play'||joystickId!==null||event.button!==0) return;
      event.preventDefault();
      joystickId=event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      axis(event);
      audio.unlock();
    });
    listen(joystick,'pointermove',axis);
    for(const type of ['pointerup','pointercancel','lostpointercapture']) listen(joystick,type,release);
    for(const [button,action] of [['jump','jump'],['strike','attack']]) {
      const control=find(button);
      function press(event) {
        if(phase!=='play') return;
        event.preventDefault();
        audio.unlock();
        input[action]=true;
      }
      listen(control,'pointerdown',press);
      listen(control,'click',event=>{if(!event.detail) press(event);});
    }
    const observer=new MutationObserver(refreshStudy);
    observer.observe(config.courses,{childList:true});
    abort.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
    listen(window,'resize',()=>{
      if(phase==='reading') scene.render(state.game,.15,{ending:4,hideSlate:true,time:clock});
      if(phase==='dead') scene.render(state.game,.15,{dead:1,time:clock});
    },{passive:true});
    return {open,close,get active(){return dialog.open&&!disabled;}};
  }

  return {cleared,cover,create};
})();
