/* Night Line is a finite, manually turned 2D comic for the existing Skills course. */
const spaceComic = (() => {
  const soundPreference = 'ai_learning_space_muted';
  const ink = (name, classes = '') => `<img class="${classes}" data-art="${name}" alt="" draggable="false">`;
  const envelope = `
    <div class="comic-envelope-back"></div>
    <div class="comic-envelope-face"></div>
    <div class="comic-envelope-flap"></div>
    <div class="comic-envelope-seal"></div>`;
  const pages = [
    {
      title: '楼顶登场', description: '银发信使站在楼顶俯瞰城市，红围巾在风中扬起。',
      cues: [['wind', 75, .52]],
      art: `
        <div class="comic-roof-city">${ink('roofs')}</div>
        <div class="comic-roof-paper"></div>
        <div class="comic-cover">
          <span class="comic-cover-rule"></span>
          <h2>夜线</h2>
          <span class="comic-cover-en" lang="en">NIGHT<br>LINE</span>
          <p>风从楼群间穿过。</p>
        </div>
        <div class="comic-roof-figure">
          ${ink('rooftop-courier')}
          <canvas class="comic-roof-pose" width="810" height="900" hidden></canvas>
        </div>
        <div class="comic-wind-lines"></div>`
    },
    {
      title: '突然回头', description: '信使猛地回头。远处的楼群和眼神特写各占一个斜切分镜。',
      cues: [['turn', 38, .72]],
      art: `
        <div class="comic-turn-panel">
          ${ink('roofs', 'comic-turn-city')}
          <div class="comic-turn-shade"></div>
          <div class="comic-turn-portrait">
            ${ink('profile', 'comic-profile')}
            ${ink('turn-quarter')}
            ${ink('turn-center')}
            ${ink('alert', 'comic-alert')}
            <canvas class="comic-turn-ink" width="960" height="800" hidden></canvas>
          </div>
        </div>
        <div class="comic-manga-gutter"></div>
        <div class="comic-eye-panel"><div>${ink('eyes')}</div></div>
        <div class="comic-skyline-panel"><div>${ink('skyline')}</div></div>
        <div class="comic-turn-slice"></div>
        <p class="comic-balloon">谁？</p>`
    },
    {
      title: '跃出楼顶', description: '信使屈膝跃出楼沿，她的身形和红色速度线冲破城市分镜。',
      cues: [['jump', 210, .86]],
      art: `
        <div class="comic-dive-panel">${ink('drop')}</div>
        <div class="comic-roof-edge"></div>
        <div class="comic-jump-rush"></div>
        <div class="comic-jump-position">
          <div class="comic-jump-stand">${ink('rooftop-courier')}</div>
          <div class="comic-jump-coil">${ink('coiled')}</div>
        </div>
        ${ink('airborne', 'comic-jump-air')}
        <span class="comic-onomatopoeia comic-jump-sfx">唰</span>`
    },
    {
      title: '落地', description: '信使从上方落进街道分镜，一手撑地，屈膝缓冲。',
      cues: [['land', 286, 1]],
      art: `
        <div class="comic-impact-scene">
          <div class="comic-street-panel">${ink('street')}</div>
          <div class="comic-street-detail">${ink('street')}</div>
          <div class="comic-impact-shadow"></div>
          <div class="comic-impact-rays"></div>
          <div class="comic-fall">${ink('descending')}<div class="comic-impact-scarf"></div></div>
          <div class="comic-crouch">${ink('landing')}<div class="comic-impact-scarf"></div></div>
          <span class="comic-onomatopoeia comic-land-sfx">砰！</span>
        </div>`
    },
    {
      title: '收到信封', description: '一只红色信封从右侧飞来，被信使伸手接住。',
      cues: [['catch', 355, .94]],
      art: `
        <div class="comic-catch-panel">${ink('street')}</div>
        <div class="comic-catch-lines"></div>
        <div class="comic-catch-portrait">
          <div class="comic-reach">
            ${ink('reach', 'comic-reach-hand')}
            ${ink('reach', 'comic-reach-body')}
          </div>
          ${ink('received', 'comic-received')}
          <div class="comic-envelope-flight">${envelope}</div>
        </div>
        <p class="comic-catch-caption">给你的。</p>`
    },
    {
      title: '信封与课程文件', description: '红色信封开启，里面的课程文件被快速抽出，移到画面前方。',
      cues: [['open', 22, .76], ['pull', 128, .98]],
      art: `
        <div class="comic-file-background">${ink('skyline')}</div>
        <div class="comic-file-rays"></div>
        <div class="comic-delivery comic-delivery-back">
          <div class="comic-envelope-back"></div>
          <div class="comic-envelope-flap"></div>
        </div>
        <div class="comic-delivery comic-delivery-front">
          <div class="comic-envelope-face"></div>
          <div class="comic-envelope-seal"></div>
          <span class="comic-address">亲启</span>
        </div>`
    }
  ];

  function freezePage(sheet) {
    const animations = sheet.getAnimations({subtree:true});
    const snapshots = animations.map(({effect}) => {
      const properties = new Set(effect.getKeyframes().flatMap(({offset,computedOffset,easing,composite,...values})=>Object.keys(values)));
      const style = getComputedStyle(effect.target);
      const values = [...properties].filter(key => key in effect.target.style).map(key => [key, style[key]]);
      return {target:effect.target, values};
    });
    for (const {target, values} of snapshots) for (const [key, value] of values) target.style[key] = value;
    sheet.classList.remove('comic-acting');
    animations.forEach(animation => animation.cancel());
    sheet.dataset.frozen = '';
  }

  function turnPaper(surface, artwork, backwards, reduced) {
    const leaf = document.createElement('div');
    leaf.className = 'comic-turn-leaf';
    leaf.inert = true;
    leaf.setAttribute('aria-hidden', 'true');
    leaf.innerHTML = '<div class="comic-paper-face"><i class="comic-paper-sheen"></i></div><div class="comic-paper-reverse"></div>';
    leaf.firstElementChild.prepend(artwork);
    surface.append(leaf);

    const dir = backwards ? -1 : 1;
    const lens = Math.max(620, surface.clientWidth * 2.36);
    leaf.style.transformOrigin = backwards ? '100% 82%' : '0 82%';
    // The original painted page is the recto of this leaf, including its Canvas.
    const arc = [
      [0, 0, 0, 0, 0], [.18, -.071, -.015, -28, -2.8], [.39, .012, -.033, -67, -6.1],
      [.53, .174, -.043, -99, -8.1], [.68, .151, -.027, -126, -7],
      [.87, .044, -.014, -157, -4], [1, -.032, 0, -172, -2]
    ];
    const frames = arc.map(([offset, x, y, yaw, roll]) => ({
      offset,
      transform: `perspective(${lens}px) translate3d(${x * dir * 100}%,${y * 100}%,0) rotateZ(${roll * dir}deg) rotateY(${yaw * dir}deg)`
    }));
    const time = reduced ? 1 : surface.matches('dialog') ? 770 : 660;
    const timing = {duration: time, easing: 'cubic-bezier(.39,.10,.34,1)', fill: 'both'};
    const fold = leaf.animate(frames, timing);
    const shine = leaf.querySelector('.comic-paper-sheen').animate(
      [{opacity:0}, {opacity:.48, offset:.49}, {opacity:.68}], timing);
    return {leaf, animations: [fold, shine]};
  }

  function pullFile(paper, reduced) {
    const duration = reduced ? 1 : 880;
    const lift = 115 / 880;
    const crest = 418 / 880;
    const scale = Number(getComputedStyle(paper).getPropertyValue('--comic-file-small'));
    const motion = [
      [[1.2,13,0,-9], [1.4,8,0,-9], [-3.7,-29.5,.013,-9.3], [-5.2,-29.5,.082,-8.2]],
      [[-5.2,-29.5,.082,-8.2], [-7.47,-29.5,.187,-6.53], [-.42,0,.85,-.30], [0,0,1,0]]
    ];
    function sample(points, t) {
      const v = 1 - t;
      return points[0].map((first, i) =>
        first * v**3 + 3 * points[1][i] * v**2 * t + 3 * points[2][i] * v * t**2 + points[3][i] * t**3);
    }
    function transform([x,y,depth,angle]) {
      return `translate(${x.toFixed(4)}cqw,${y.toFixed(4)}cqh) rotate(${angle.toFixed(3)}deg) scale(${scale + (1 - scale) * depth})`;
    }
    const start = transform(motion[0][0]);
    const frames = [{offset:0, transform:start, visibility:'hidden'}, {offset:lift - .002, transform:start, visibility:'hidden'}];
    for (const [index, points] of motion.entries()) {
      const from = index ? crest : lift;
      const to = index ? 1 : crest;
      for (let step = index ? 1 : 0; step <= 18; step++) {
        const t = step / 18;
        frames.push({offset:from+(to-from)*t, transform:transform(sample(points,t)), visibility:'visible'});
      }
    }
    // The transform keeps moving across the frame where the pocket stops occluding it.
    paper.animate(frames, {id:'comic-file-flight', duration, fill:'both'});
    paper.animate([{zIndex:4},{zIndex:8}], {
      id:'comic-file-depth', duration:duration*crest, easing:'steps(1,end)', fill:'both'
    });
  }

  function phoneDesktop(parent, reader, wallpaper) {
    const apps = [
      ['journal','手记','book'], ['notes','记录','note'], ['routes','地图','path'], ['files','文件','archive'],
      ['gallery','图册','grid'], ['highlights','收藏','spark'], ['routine','习惯','check'], ['quiet','专注','lock']
    ];
    const icon = (symbol) => `<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${symbol}"/></svg>`;
    const shell = document.createElement('div');
    shell.className = 'comic-phone-bridge';
    shell.dataset.offering = '';
    shell.setAttribute('aria-hidden','true');
    shell.innerHTML = `
      <div class="comic-phone-home">
        <img class="comic-home-wallpaper" alt="" draggable="false">
        <header class="comic-phone-status">
          <time>22:48</time>
          <div><i class="comic-cell-bars"></i><i class="comic-phone-battery"></i><span>82%</span></div>
        </header>
        <div class="comic-home-content">
          <p class="comic-home-calendar">12月1日<span>星期二</span></p>
          <div class="comic-app-grid">
            ${apps.map(([id,label,symbol])=>`<div><span class="comic-app-icon" data-app="${id}">${icon(symbol)}</span><span>${label}</span></div>`).join('')}
          </div>
        </div>
        <div class="comic-home-dock">
          <span class="comic-app-icon" data-app="library">${icon('book')}</span>
          <span class="comic-app-icon" data-app="tasks">${icon('check')}</span>
          <span class="comic-app-icon" data-app="settings">${icon('grid')}</span>
        </div>
        <i class="comic-home-gesture"></i>
      </div>
      <div class="comic-phone-app"><div class="comic-phone-app-content"></div></div>`;
    const home = shell.firstElementChild;
    home.querySelector('img').src = wallpaper.src;
    const target = home.querySelector('[data-app="journal"]');
    const app = shell.lastElementChild;
    const content = app.firstElementChild;
    const badge = target.cloneNode(true);
    badge.classList.add('comic-app-badge');
    content.append(reader);
    app.append(badge);
    parent.append(shell);
    let animations;

    function exit(duration) {
      delete shell.dataset.offering;
      const field = home.getBoundingClientRect();
      const spot = target.getBoundingClientRect();
      const x = spot.left + spot.width/2 - field.left - field.width/2;
      const y = spot.top + spot.height/2 - field.top - field.height/2;
      const sx = spot.width/field.width;
      const sy = spot.height/field.height;
      const shape = [
        {transform:'translate3d(0,0,0) scale(1,1)'},
        {transform:`translate3d(${x}px,${y}px,0) scale(${sx},${sy})`}
      ];
      // Resize the window to the icon's shape while keeping the course text proportional.
      const aspect = Array.from({length:19}, (_, i) => {
        const t = i/18;
        const w = 1 + (sx-1)*t;
        const h = 1 + (sy-1)*t;
        const scale = Math.max(w,h);
        return {transform:`scale(${scale/w},${scale/h})`};
      });
      const timing = {duration, fill:'both', easing:'cubic-bezier(.19,.09,.24,1)'};
      target.style.visibility = 'hidden';
      animations = [app.animate(shape,timing),content.animate(aspect,timing),
        content.animate([{opacity:1},{offset:.75,opacity:1},{opacity:0}],timing),
        badge.animate([{opacity:0},{offset:.75,opacity:0},{opacity:1}],timing)];
    }
    return {
      shell,home,exit,
      get ended() { return animations[0].playState === 'finished'; },
      settle() { app.hidden = true; target.style.removeProperty('visibility'); },
      pause() { if (!app.hidden) animations?.forEach(animation => animation.pause()); },
      resume() { if (!app.hidden) animations?.forEach(animation => animation.play()); }
    };
  }

  function rooftopPose(sheet) {
    const canvas = sheet.querySelector('.comic-roof-pose');
    const context = canvas.getContext('2d');
    if (!context) return null;
    const hero = canvas.previousElementSibling;
    hero.hidden = true;
    canvas.hidden = false;
    const bodyX = 472, bodyY = 19, bodyHeight = 858;
    const {width, height} = canvas;
    const bodyWidth = hero.naturalWidth * bodyHeight / hero.naturalHeight;

    return progress => {
      context.clearRect(0, 0, width, height);
      // Flatten the shadows into the roof plane at the soles of the original inked boots.
      for (const x of [.132,.878]) {
        const boot = bodyX + bodyWidth * x;
        const floor = bodyY + bodyHeight * .989;
        const shadow = context.createRadialGradient(0,0,2,0,0,34);
        shadow.addColorStop(0,'#160f13c9');
        shadow.addColorStop(.56,'#160f1378');
        shadow.addColorStop(1,'#160f1300');
        context.save();
        context.translate(boot+2,floor+4);
        context.rotate(.08);
        context.scale(1,.27);
        context.fillStyle = shadow;
        context.fillRect(-34,-34,68,68);
        context.restore();
      }
      const gust = Math.sin(Math.PI * .5 * Math.min(1, progress * 2.1));
      const settle = 1 - progress;
      const knots = [];
      for (let point = 0; point <= 24; point++) {
        const t = point / 24;
        const x = 650 - (112 + 421 * gust) * t;
        const flutter = 46 * gust * Math.sin(9 * t - 13 * progress) * Math.sin(Math.PI * t * .86) * settle;
        const y = 140 + (270 - 322 * gust) * t + 27 * gust * Math.sin(7.2 * t) * t + flutter;
        const breadth = 10 + (13 + 11 * gust) * Math.sin(Math.PI * t * .84);
        knots.push([x, y, breadth]);
      }
      function cloth(top, bottom, fill, outline = false) {
        context.beginPath();
        knots.forEach(([x, y, r], i) => i ? context.lineTo(x, y + top * r) : context.moveTo(x, y + top * r));
        for (let i = knots.length - 1; i >= 0; i--) {
          const [x, y, r] = knots[i];
          context.lineTo(x + (i === knots.length - 1 ? 13 : 0), y + bottom * r);
        }
        context.closePath();
        context.fillStyle = fill;
        context.fill();
        if (outline) {
          context.strokeStyle = '#160e0f';
          context.lineJoin = 'round';
          context.lineWidth = 4;
          context.stroke();
        }
      }
      cloth(-1, 1, '#e7193f', true);
      cloth(.24, .93, '#a30828');
      cloth(-.83, -.58, '#ff655e');

      // Deform the original coat from the belt down and keep the boots planted.
      if (!progress) {
        context.drawImage(hero, bodyX, bodyY, bodyWidth, bodyHeight);
        return;
      }
      for (let top = 0; top < hero.naturalHeight; top += 4) {
        const step = Math.min(4, hero.naturalHeight - top);
        const t = top / hero.naturalHeight;
        const fold = t > .32 && t < .74 ? Math.sin(Math.PI * (t - .32) / .42) ** 2 : 0;
        const sway = fold * gust * (10 + Math.sin(t * 18 - progress * 16) * 8 * settle);
        const y = bodyY + t * bodyHeight;
        context.drawImage(hero, 0, top, hero.naturalWidth, step,
          bodyX - sway, y, bodyWidth, step * bodyHeight / hero.naturalHeight + .35);
      }
    };
  }

  function turnPose(sheet) {
    const canvas = sheet.querySelector('.comic-turn-ink');
    const context = canvas.getContext('2d');
    const cels = [...canvas.parentElement.querySelectorAll('img')];
    const celEnds = [.17,.275,.42,1];
    const celWidthScale = [1,1.085,1.025,1];
    const celAt = t => celEnds.findIndex(end => t <= end);
    if (!context) return t => cels.forEach((cel,i) => { cel.hidden = i !== celAt(t); });
    cels.forEach(cel => { cel.hidden = true; });
    canvas.hidden = false;
    const {width, height} = canvas;
    // Drive the head first. The collar follows and the upper hair settles last.
    const motion = [
      [0,0,1,0,0], [.10,9,1,-1,6], [.19,-5,.962,-2,16], [.30,-30,.947,-6,15],
      [.40,-35,.986,-10,-7], [.62,5,1.013,-5,-8], [1,0,1,0,0]
    ];
    const brush = (from,to,t) => {
      const x = Math.min(1,Math.max(0,(t-from)/(to-from)));
      return x*x*(3-2*x);
    };

    return t => {
      const index = celAt(t);
      const cel = cels[index];
      const upper = motion.findIndex(key => key[0] >= t && key[0] > 0);
      const a = motion[upper-1], b = motion[upper];
      const blend = brush(a[0],b[0],t);
      const [turn,squeeze,shoulder,lag] = a.slice(1).map((value,i) => value+(b[i+1]-value)*blend);
      const celWidth = cel.naturalWidth * height / cel.naturalHeight * celWidthScale[index];
      const anchor = (width-celWidth)/2;
      context.clearRect(0,0,width,height);
      if (t === 0 || t === 1) {
        context.drawImage(cel,anchor,0,celWidth,height);
        return;
      }
      for (let row=0; row<cel.naturalHeight; row+=4) {
        const y = row/cel.naturalHeight;
        const rows = Math.min(4,cel.naturalHeight-row);
        const head = 1-brush(.46,.69,y);
        const hair = 1-brush(.10,.36,y);
        const widthScale = 1+(squeeze-1)*head;
        // The thin overlaps close subpixel seams inside a single opaque drawing.
        context.drawImage(cel,0,row,cel.naturalWidth,rows,
          anchor+shoulder+turn*head+lag*hair+celWidth*(1-widthScale)*.60,
          y*height,celWidth*widthScale,rows*height/cel.naturalHeight+.37);
      }
    };
  }

  function create(config, asset, courseId, nextWorld) {
    const dialog = document.createElement('dialog');
    dialog.className = 'comic-world';
    dialog.setAttribute('aria-labelledby', 'comic-title');
    dialog.innerHTML = `
      <div class="comic-frame">
        <header class="comic-header">
          <div class="comic-identity">
            <span class="comic-masthead" id="comic-title" lang="en">NIGHT<span>LINE</span></span>
            <span class="comic-edition">第三课 · 动态漫画</span>
          </div>
          <div class="comic-toolbar">
            <button type="button" class="comic-sound" aria-pressed="false"><i aria-hidden="true"></i><span>开启声音</span></button>
            <button type="button" class="comic-exit" aria-label="返回航线"><i aria-hidden="true">×</i><span>返回航线</span></button>
          </div>
        </header>
        <div class="comic-stage" aria-busy="true">
          <p class="comic-loading" role="status" hidden>正在装载分镜…</p>
          <div class="comic-error" hidden>
            <p>这一页暂时无法加载。</p>
            <button type="button">重新加载</button>
          </div>
        </div>
        <footer class="comic-footer">
          <button type="button" class="comic-prev"><i aria-hidden="true">←</i><span>上一页</span></button>
          <div class="comic-place">
            <div class="comic-place-text">
              <span class="comic-count" aria-hidden="true"></span>
              <span class="comic-page-title" aria-live="polite"></span>
            </div>
            <div class="comic-track" aria-hidden="true">${pages.map(() => '<i></i>').join('')}</div>
          </div>
          <button type="button" class="comic-next"><span>下一页</span><i aria-hidden="true">→</i></button>
        </footer>
      </div>`;
    document.body.append(dialog);
    const find = name => dialog.querySelector('.comic-' + name);
    const stage = find('stage');
    const loading = find('loading');
    const error = find('error');
    const retry = error.querySelector('button');
    const previous = find('prev');
    const next = find('next');
    const sound = find('sound');
    const exit = find('exit');
    const bars = [...find('track').children];
    const images = new Map();
    const requests = new Map();
    const buffers = new Map();
    const sources = new Set();
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const audioClass = window.AudioContext || window.webkitAudioContext;
    const course = config.course(courseId);
    let session, gesture, audio, preparedCover;
    let muted = false;
    try { muted = localStorage.getItem(soundPreference) === 'true'; } catch { /* Session preference remains available. */ }

    function refreshSound() {
      const audible = !muted && audio?.state === 'running';
      sound.setAttribute('aria-pressed', String(audible));
      sound.querySelector('span').textContent = audible ? '静音' : '开启声音';
      sound.hidden = !audioClass;
    }

    function requestCue(name) {
      if (!requests.has(name)) {
        const path = asset('comic-assets/audio/' + name + '.mp3');
        requests.set(name, fetch(path).then(response => {
          if (!response.ok) throw Error('Cannot load comic sound');
          return response.arrayBuffer();
        }).catch(() => { requests.delete(name); }));
      }
      return requests.get(name);
    }

    function loadCue(name) {
      const request = requestCue(name);
      if (audio && !buffers.has(name)) {
        buffers.set(name, null);
        request.then(bytes => bytes ? audio.decodeAudioData(bytes.slice(0)) : null)
          .then(buffer => {
            if (buffer) buffers.set(name, buffer);
            else buffers.delete(name);
          }).catch(() => buffers.delete(name));
      }
    }

    function unlockSound(force = false) {
      if (!audioClass || muted || (!audio && !force && !navigator.userActivation?.isActive)) return;
      audio ??= new audioClass();
      audio.resume().then(refreshSound).catch(() => {});
      for (const name of requests.keys()) loadCue(name);
    }

    function playCue(name, delay, volume) {
      const buffer = buffers.get(name);
      if (muted || document.hidden || audio?.state !== 'running' || !buffer) return;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(audio.destination);
      sources.add(source);
      source.onended = () => {
        sources.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.start(audio.currentTime + delay / 1000);
    }

    function stopSound() {
      for (const source of sources) source.stop();
      sources.clear();
    }

    // Also called if the preceding lesson abandons an unlocked handoff.
    function parkSound() {
      if (!session && audio) audio.suspend().catch(() => {});
    }

    function image(name) {
      if (!images.has(name)) {
        const image = new Image();
        image.decoding = 'async';
        image.src = asset('comic-assets/art/' + name + '.webp');
        images.set(name, image.decode().then(() => image).catch(cause => {
          images.delete(name);
          throw cause;
        }));
      }
      return images.get(name);
    }

    async function makeSheet(index) {
      const {title, description, art} = pages[index];
      const sheet = document.createElement('section');
      sheet.className = 'comic-sheet';
      sheet.dataset.page = String(index + 1);
      sheet.setAttribute('aria-label', title);
      sheet.innerHTML = `<div class="comic-art" role="img" aria-label="${description}">${art}</div>`;
      await Promise.all([...sheet.querySelectorAll('[data-art]')].map(async node => {
        node.src = (await image(node.dataset.art)).src;
        await node.decode();
      }));
      return sheet;
    }

    function loadSounds(index) {
      loadCue('page');
      for (const [name] of pages[index].cues) loadCue(name);
    }

    function prewarm() {
      loadSounds(0);
      preparedCover ??= makeSheet(0).catch(cause => {
        preparedCover = null;
        throw cause;
      });
      return Promise.all([preparedCover, image('phone-wallpaper')]);
    }

    function rerenderStatus() {
      const button = stage.querySelector('.comic-complete');
      if (!button) return;
      const done = config.status(courseId) === 'done';
      button.setAttribute('aria-pressed', String(done));
      button.textContent = done ? '撤销完成' : '标记完成';
      stage.querySelector('.comic-study-status').textContent = done ? '已完成' : '待学习';
    }

    function file() {
      const article = document.createElement('article');
      article.className = 'comic-file';
      article.setAttribute('aria-labelledby', 'comic-course-title');
      article.setAttribute('aria-hidden', 'true');
      article.inert = true;
      article.innerHTML = `
        <div class="comic-file-scroll">
          <header class="comic-file-top"><span>第三课 / 课程文件</span><span class="comic-study-status" role="status"></span></header>
          <h2 id="comic-course-title" tabindex="-1"></h2>
          <p class="comic-course-source"></p>
          <p class="comic-course-summary"></p>
          <p class="comic-course-note"></p>
          <details class="comic-exercise" open>
            <summary>动手练习 · 测试一个 Skill</summary>
            <ol>
              <li>选一项重复任务，例如从会议纪要提取待办。写下它何时触发、需要什么输入、应输出什么。</li>
              <li>把步骤写入 <code>SKILL.md</code>，在 Codex 中调用 Skill，用一份样本检查结果。</li>
              <li>换一份输入复测，再试一条无关请求，确认 Skill 在该用时才被调用。</li>
            </ol>
          </details>
        </div>
        <div class="comic-file-actions">
          <a class="comic-course-link" target="_blank" rel="noopener noreferrer">打开课程 <span aria-hidden="true">↗</span></a>
          <button class="comic-complete" type="button"></button>
          <p class="comic-save-message" role="status" hidden>进度未能保存到本机。</p>
        </div>`;
      for (const [selector, value] of Object.entries({
        '#comic-course-title': course.title, '.comic-course-source': course.source,
        '.comic-course-summary': course.desc, '.comic-course-note': course.note
      })) article.querySelector(selector).textContent = value;
      const link = article.querySelector('.comic-course-link');
      link.href = course.url;
      link.setAttribute('aria-label', '打开课程：' + course.title + '（新标签页）');
      article.querySelector('.comic-complete').addEventListener('click', () => {
        article.querySelector('.comic-save-message').hidden = config.toggle(courseId);
        rerenderStatus();
      });
      return article;
    }

    function setPhase(phase) {
      dialog.dataset.phase = phase;
      const ready = phase === 'settled' || phase === 'reading';
      stage.setAttribute('aria-busy', String(!ready && phase !== 'error'));
      previous.setAttribute('aria-disabled', String(!ready || session.index === 0));
      const followingCourse = phase === 'reading' && config.hasCourse(courseId) && config.adjacent(courseId, 1);
      next.setAttribute('aria-disabled', String(!ready));
      next.querySelector('span').textContent = phase === 'bridge-loading' ? '准备绘本…' :
        phase === 'reading' ? (followingCourse ? '下一课' : '返回航线') : '下一页';
      loading.hidden = phase !== 'loading';
      error.hidden = phase !== 'error';
    }

    async function waitFor(animations, current) {
      current.animations = animations;
      if (document.hidden) animations.forEach(animation => animation.pause());
      await Promise.all(animations.map(animation => animation.finished));
      current.animations = [];
    }

    function announce(index) {
      dialog.dataset.page = String(index + 1);
      find('count').textContent = `0${index + 1} / 06`;
      find('page-title').innerHTML = `<span class="comic-sr-only">第 ${index + 1} 页，共 6 页。 </span>${pages[index].title}`;
      bars.forEach((bar, position) => {
        bar.classList.toggle('comic-past', position < index);
        bar.classList.toggle('comic-current', position === index);
      });
    }

    async function present(index) {
      const current = session;
      const oldSheet = stage.querySelector('.comic-sheet');
      current.requested = index;
      if (!current.cover) setPhase('loading');
      loadSounds(index);
      try {
        const prepared = index === 0 && !oldSheet && preparedCover ? preparedCover :
          current.preload?.index === index ? current.preload.ready : makeSheet(index);
        current.preload = null;
        if (prepared === preparedCover) preparedCover = null;
        const sheet = await prepared;
        if (session !== current) return;
        const paint = index === 0 ? rooftopPose(sheet) : index === 1 ? turnPose(sheet) : null;
        const paper = index === pages.length - 1 ? file() : null;
        if (paper) sheet.append(paper);
        paint?.(0);
        stage.insertBefore(sheet, loading);
        rerenderStatus();
        setPhase('turning');
        if (oldSheet) freezePage(oldSheet);
        const outgoing = current.cover || oldSheet || document.createElement('div');
        if (!oldSheet && !current.cover) outgoing.className = 'comic-opening-paper';
        const {leaf, animations:turn} = turnPaper(current.cover ? dialog : stage, outgoing,
          index < current.index, motion.matches);
        playCue('page', 0, .7);
        await waitFor(turn, current);
        if (session !== current) return;
        leaf.remove();
        current.cover = null;
        delete dialog.dataset.coverTurn;
        // Commit the intact incoming page on the next paint boundary before timing its rest.
        await new Promise(resolve => requestAnimationFrame(resolve));
        if (session !== current) return;
        current.index = index;
        announce(index);
        setPhase('holding');
        const hold = sheet.animate([], 500);
        hold.startTime = performance.now();
        if (pages[index + 1]) {
          loadSounds(index + 1);
          // Decode only the facing page so a turn never waits on a distant spread.
          const preload = {index: index + 1, ready: makeSheet(index + 1)};
          current.preload = preload;
          preload.ready.catch(() => {
            if (current.preload === preload) current.preload = null;
          });
        }
        await waitFor([hold], current);
        if (session !== current) return;

        setPhase('acting');
        sheet.classList.add('comic-acting');
        if (paper) pullFile(paper, motion.matches);
        const animations = sheet.getAnimations({subtree: true});
        if (paint && !motion.matches) {
          const duration = index === 0 ? 1290 : 510;
          const clock = sheet.animate([], duration);
          animations.push(clock);
          const draw = () => {
            if (session !== current) return;
            paint(Math.min(1, Number(clock.currentTime) / duration));
            if (clock.playState !== 'finished') current.frame = requestAnimationFrame(draw);
          };
          current.frame = requestAnimationFrame(draw);
        }
        for (const cue of pages[index].cues) playCue(...cue);
        await waitFor(animations, current);
        if (session !== current) return;
        cancelAnimationFrame(current.frame);
        paint?.(1);
        if (paper) {
          paper.inert = false;
          paper.removeAttribute('aria-hidden');
          setPhase('reading');
          paper.querySelector('h2').focus({preventScroll: true});
          if (nextWorld && config.adjacent(courseId,1)===nextWorld.target) {
            // Decode during reading so it cannot delay the file's upward stroke.
            nextWorld.warm?.().catch(() => {});
          }
        } else {
          setPhase('settled');
          if (document.activeElement === retry || document.activeElement === dialog) next.focus({preventScroll: true});
        }
      } catch {
        if (session !== current) return;
        setPhase('error');
        retry.focus({preventScroll: true});
      }
    }

    function open(origin = document.activeElement, cover = null) {
      session = {index: -1, animations: [], frame: 0, origin, cover};
      document.documentElement.setAttribute('data-comic-world', '');
      config.freeze();
      config.park();
      announce(0);
      setPhase(cover ? 'cover' : 'loading');
      if (cover) {
        dialog.dataset.coverTurn = 'phone';
        dialog.append(cover);
      }
      if (!dialog.open) dialog.showModal();
      exit.focus({preventScroll: true});
      unlockSound();
      refreshSound();
      return present(0);
    }

    function close(target = courseId, navigate = true) {
      if (!session) return;
      const {origin, animations, frame, cover} = session;
      session = null;
      gesture = null;
      cancelAnimationFrame(frame);
      animations.forEach(animation => animation.cancel());
      stopSound();
      parkSound();
      nextWorld?.release?.();
      cover?.remove();
      delete dialog.dataset.coverTurn;
      for (const sheet of dialog.querySelectorAll('.comic-sheet, .comic-turn-leaf, .comic-dragon-move')) sheet.remove();
      dialog.close();
      document.documentElement.removeAttribute('data-comic-world');
      if (!navigate) return;
      config.unpark();
      config.leave(target);
      if (target !== courseId) return;
      const restored = origin?.isConnected && origin.getClientRects().length ? origin :
        config.card(courseId)?.querySelector('.comic-entry');
      restored?.focus({preventScroll: true});
    }

    async function carryEnvelope() {
      const current=session;
      setPhase('bridge-loading');
      try {
        const prepared=nextWorld.prepare();
        prepared.catch(() => {});
        let door, canvas;
        if(!motion.matches) {
          const sheet=stage.querySelector('.comic-sheet');
          const paper=sheet.querySelector('.comic-file');
          const flight=paper.getAnimations().find(animation=>animation.id==='comic-file-flight');
          const track=flight.effect.getKeyframes().map(({offset,transform,visibility})=>({offset,transform,visibility}));
          const rear=sheet.querySelector('.comic-delivery-back');
          const front=sheet.querySelector('.comic-delivery-front');
          const flap=rear.querySelector('.comic-envelope-flap');
          paper.inert=true;
          paper.setAttribute('aria-hidden','true');
          setPhase('envelope-tuck');
          freezePage(sheet);
          const tuck=paper.animate(track,{duration:745,direction:'reverse',fill:'both'});
          const depth=paper.animate([{zIndex:8},{zIndex:4}],{duration:390,easing:'steps(1,end)',fill:'both'});
          playCue('pull',175,.73);
          await waitFor([tuck,depth],current);
          if(session!==current) return;
          front.append(flap);
          const fold=flap.animate([{transform:'scaleY(-1)'},{transform:'scaleY(1)'}],
            {duration:190,fill:'both',easing:'ease-in-out'});
          await waitFor([fold],current);
          door=await prepared;
          if(session!==current) return;
          const box=front.getBoundingClientRect();
          const width=front.offsetWidth,height=front.offsetHeight;
          const screenWidth=innerWidth,screenHeight=innerHeight;
          const matrix=new DOMMatrixReadOnly(getComputedStyle(front).transform);
          const angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
          const scale=Math.hypot(matrix.a,matrix.b);
          const shell=document.createElement('div');
          shell.className='comic-dragon-move';
          shell.setAttribute('aria-hidden','true');
          shell.innerHTML='<div class="comic-dragon-envelope"><div class="comic-dragon-face"></div><div class="comic-dragon-reverse"><span class="comic-dragon-seams"></span></div></div>';
          const envelope=shell.firstElementChild;
          envelope.style.width=width+'px';
          envelope.style.height=height+'px';
          canvas=document.createElement('canvas');
          door.paint(canvas,screenWidth,screenHeight);
          const sheetBack=envelope.lastElementChild;
          sheetBack.prepend(canvas);
          envelope.firstElementChild.append(rear,front);
          dialog.append(shell);
          const x=box.x+box.width/2, y=box.y+box.height/2;
          const cx=screenWidth/2,cy=screenHeight/2;
          const coverX=screenWidth/width, coverY=screenHeight/height;
          const pose=(left,top,roll,yaw,horizontal,vertical=horizontal)=>
            `translate3d(${left-width/2}px,${top-height/2}px,0) rotateZ(${roll}deg) rotateY(${yaw}deg) scale(${horizontal}, ${vertical})`;
          setPhase('envelope-flip');
          playCue('page',118,.58);
          const turn=envelope.animate([
            {transform:pose(x,y,angle,0,scale)},
            {offset:.27,transform:pose((x+cx)/2,(y+cy)/2,-9,-68,1.11)},
            {offset:.51,transform:pose(cx,cy,-6,-142,coverX*.58,coverY*.56)},
            {offset:.75,transform:pose(cx,cy,-1.6,-171,coverX*.85,coverY*.86)},
            {transform:pose(cx,cy,0,-180,coverX,coverY)}
          ],{duration:1140,fill:'both',easing:'cubic-bezier(.34,.05,.36,1)'});
          const seams=sheetBack.lastElementChild.animate([
            {opacity:1},{opacity:.85,offset:.44},{opacity:0,offset:.92},{opacity:0}
          ],{duration:1140,fill:'both',easing:'cubic-bezier(.34,.05,.36,1)'});
          await waitFor([turn,seams],current);
          // Resize once, immediately before reparenting, if the device rotated mid-turn.
          if(session===current && (screenWidth!==innerWidth || screenHeight!==innerHeight)) {
            door.paint(canvas,innerWidth,innerHeight);
          }
        } else {
          door=await prepared;
        }
        if(session!==current) return;
        door.enter(canvas);
        close(courseId,false);
      } catch {
        if(session!==current) return;
        if(dialog.dataset.phase==='bridge-loading') setPhase('reading');
        else {
          dialog.querySelector('.comic-dragon-move')?.remove();
          await present(5);
        }
        config.notice('绘本暂时无法打开，请重试。');
      }
    }

    function turn(step) {
      if (!session || !['settled', 'reading'].includes(dialog.dataset.phase)) return;
      gesture = null;
      const index = session.index + step;
      if (index < 0) return;
      if (index >= pages.length) {
        if (dialog.dataset.phase === 'reading') {
          const following = config.hasCourse(courseId) && config.adjacent(courseId, 1);
          if (nextWorld && following===nextWorld.target) carryEnvelope();
          else close(following || courseId);
        }
        return;
      }
      unlockSound();
      present(index);
    }

    previous.addEventListener('click', () => turn(-1));
    next.addEventListener('click', () => turn(1));
    exit.addEventListener('click', () => close());
    retry.addEventListener('click', () => {
      unlockSound();
      present(session.requested);
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.target.closest('.comic-file')) return;
      event.preventDefault();
      if (!event.repeat && !(event.key === 'ArrowRight' && dialog.dataset.phase === 'reading')) {
        turn(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    // A second contact can land on a margin or the toolbar. Cancel the
    // pending swipe before dispatch, without preventing native pinch zoom.
    dialog.addEventListener('pointerdown', () => { gesture = null; }, true);
    stage.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || event.target.closest('.comic-file')) {
        return;
      }
      if (dialog.dataset.phase !== 'settled') return;
      gesture = {pointer: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp};
    });
    stage.addEventListener('pointercancel', () => { gesture = null; });
    stage.addEventListener('pointerup', event => {
      if (event.pointerId !== gesture?.pointer) return;
      const x = event.clientX - gesture.x;
      const y = event.clientY - gesture.y;
      const elapsed = event.timeStamp - gesture.time;
      gesture = null;
      const threshold = Math.max(44, Math.min(82, stage.clientWidth * .11));
      if (elapsed < 1100 && Math.abs(x) > Math.max(threshold, Math.abs(y) * 1.5)) turn(x < 0 ? 1 : -1);
    });
    sound.addEventListener('click', () => {
      muted = !muted && audio?.state === 'running';
      try { localStorage.setItem(soundPreference, String(muted)); } catch { /* Session preference remains available. */ }
      dispatchEvent(new CustomEvent('spaceaudiochange', {detail: muted}));
      if (!muted) unlockSound(true);
    });
    addEventListener('spaceaudiochange', event => {
      muted = event.detail;
      if (muted) stopSound();
      refreshSound();
    });
    document.addEventListener('visibilitychange', () => {
      if (!session) return;
      if (document.hidden) gesture = null;
      session.animations.forEach(animation => {
        if (document.hidden && animation.playState === 'running') animation.pause();
        else if (!document.hidden && animation.playState === 'paused') animation.play();
      });
      if (document.hidden && audio?.state === 'running') audio.suspend().catch(() => {});
      if (!document.hidden) unlockSound();
    });
    document.addEventListener('visualthemechange', event => {
      if (event.detail !== 'space') close(courseId, false);
    });
    new MutationObserver(rerenderStatus).observe(config.courses, {childList: true});

    return {open, prewarm, unlockSound, parkSound, phoneDesktop, get active() { return !!session; }};
  }

  return {create};
})();
