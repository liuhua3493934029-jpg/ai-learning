// Opt-in Lesson 1 diagnostic. Sample existing paint calls, never schedule new frames.
// An interval belongs to the shot painted at its start. This measures rAF cadence,
// NOT GPU time, presented frames, screen refresh rate, or total loading time.
const LIMIT = 8192;
const LONG_MS = 50;

function stats(frames) {
  const times = [];
  let sum = 0, long = 0, streak = 0, worstStreak = 0;
  for (const frame of frames) {
    times.push(frame.ms);
    sum += frame.ms;
    if (frame.cut) streak = 0;
    if (frame.ms > LONG_MS) {
      long++;
      worstStreak = Math.max(worstStreak, ++streak);
    } else streak = 0;
  }
  times.sort((a, b) => a - b);
  const n = times.length;
  const round = x => Math.round(x * 100) / 100;
  const percentile = p => n ? round(times[Math.ceil(n * p) - 1]) : null;
  return {
    intervals: n, activeMs: round(sum), fps: n ? round(1000 * n / sum) : null,
    meanMs: n ? round(sum / n) : null, p95Ms: percentile(.95), p99Ms: percentile(.99),
    maxMs: percentile(1), over50ms: long, longestStreakOver50ms: worstStreak
  };
}

export function createKingdomProfiler() {
  const query = new URLSearchParams(location.search);
  if (query.get('kingdomPerf') !== '1') return null;
  const canvas = document.getElementById('space-canvas');
  const host = document.createElement('aside');
  host.id = 'kingdom-perf';
  host.setAttribute('aria-label', '第一课性能诊断');
  const ui = host.attachShadow({mode: 'open'});
  ui.innerHTML = `
    <style>
      :host {position:fixed;z-index:60;right:max(8px,env(safe-area-inset-right));top:50%;
        transform:translateY(-50%);color:#f4f7ff;font:13px/1.6 system-ui,sans-serif;
        letter-spacing:normal;font-variant-numeric:tabular-nums;contain:layout style}
      :host([hidden]), [hidden]{display:none!important}
      button{font:inherit;cursor:pointer;color:inherit;border:1px solid #59627a;
        min-height:44px;min-width:44px;background:#151d34;border-radius:10px;touch-action:manipulation}
      button:focus-visible{outline:2px solid #f5d68d}
      #open{color:#ffe2a1;background:#101833eb;font-size:12px}
      section{width:min(322px,88vw);max-height:80vh;max-height:80dvh;overflow:auto;
        overscroll-behavior:contain;box-sizing:border-box;padding:12px;border-radius:14px;
        background:#0c142af5;border:1px solid #59627a}
      header,footer{display:flex;gap:5px;align-items:center}
      header{justify-content:space-between;color:#ffe2a1}
      footer button{flex:1}
      #metrics{white-space:pre-line;margin:8px 0;min-height:4.8em}
      small{display:block;color:#b9c9e3;font-size:12px;margin-top:7px}
      #note{color:#9fe1cd}
    </style>
    <button id="open" aria-label="展开第一课性能诊断">帧率</button>
    <section hidden>
      <header><strong>第一课 · 飞行采样</strong><button id="close">收起</button></header>
      <div id="shot"></div>
      <div id="metrics"></div>
      <footer>
        <button id="toggle">暂停</button><button id="clear">重测</button>
        <button id="copy">复制</button><button id="save">导出</button>
      </footer>
      <small id="note" role="status"></small>
      <small>只计连续运动绘制的 rAF 间隔，不是屏幕或 GPU 帧率。长帧 &gt;50 ms。复制含分镜统计，导出含逐帧数据，均仅在本机处理。</small>
    </section>`;
  // HUD gestures must not cancel auto-navigation or steer the scene.
  for (const type of ['pointerdown','pointermove','touchmove','keydown','wheel']) {
    host.addEventListener(type, event => event.stopPropagation(), {passive:true});
  }
  document.body.append(host);
  const el = selector => ui.querySelector(selector);
  const panel = el('section');
  const ring = new Array(LIMIT);
  let total = 0, previous = null, shot = '', running = true, destroyed = false;
  let started = new Date().toISOString(), timer = 0;

  function snapshot(withFrames = false) {
    const frames = [], buckets = new Map();
    let previousStage;
    for (let i = Math.max(0, total - LIMIT); i < total; i++) {
      const f = ring[i % LIMIT];
      frames.push(f);
      if (!buckets.has(f.stage)) buckets.set(f.stage, []);
      // Never count two visits to the same shot as a single uninterrupted streak.
      buckets.get(f.stage).push(f.stage === previousStage ? f : {...f, cut:true});
      previousStage = f.stage;
    }
    const report = {
      lesson: 1, started, captured:new Date().toISOString(),
      method:'Consecutive moving paint rAF intervals; starting shot; nearest-rank percentiles; long >50ms; not GPU/display FPS.',
      userAgent:navigator.userAgent, viewport:[innerWidth, innerHeight], dpr:devicePixelRatio,
      options:Object.fromEntries([...query].filter(([k]) => /^kingdom[A-Z]/.test(k))),
      droppedOldest:total - frames.length, overall:stats(frames),
      shots:[...buckets].map(([name, values]) => ({name, ...stats(values)}))
    };
    if (withFrames) report.frames = frames;
    return report;
  }

  function refresh() {
    clearTimeout(timer);
    timer = 0;
    if (panel.hidden || host.hidden || destroyed) return;
    const {overall:s, droppedOldest} = snapshot();
    el('#shot').textContent = (!running ? '已暂停' : previous ? '采集中' : '等待移动') +
      (shot ? ' · ' + shot : '');
    el('#metrics').textContent = s.intervals ? [
      (droppedOldest ? '最近 ' : '') + s.intervals + ' 个间隔 · 均值 ' + s.fps + ' FPS',
      'P95 ' + s.p95Ms + ' ms　P99 ' + s.p99Ms + ' ms',
      '长帧 ' + s.over50ms + ' 次 · 最长连续 ' + s.longestStreakOver50ms + ' 帧'
    ].join('\n') : '开始飞行后显示本轮统计';
  }

  // At most two updates/s, only while expanded. No polling or per-frame layout.
  function queueRefresh() {
    if (!panel.hidden && !host.hidden && !timer && !destroyed) timer = setTimeout(refresh, 500);
  }

  function pause() {
    if (previous) {
      previous = null;
      queueRefresh();
    }
  }

  function sample(now, stage, moving) {
    if (destroyed || !running || host.hidden || document.hidden || !moving || !Number.isFinite(now)) {
      pause();
      return;
    }
    shot = stage || '未标记';
    const connected = previous && now > previous.t;
    if (connected) {
      previous.ms = now - previous.t;
      ring[total++ % LIMIT] = previous;
    }
    previous = {t:now, stage:shot, cut:!connected, w:canvas?.width, h:canvas?.height};
    queueRefresh();
  }

  function setVisible(value) {
    if (destroyed || host.hidden === !value) return;
    host.hidden = !value;
    if (!value) pause();
    refresh();
  }

  function expand(value) {
    panel.hidden = !value;
    el('#open').hidden = value;
    refresh();
    el(value ? '#close' : '#open').focus({preventScroll:true});
  }

  el('#open').onclick = () => expand(true);
  el('#close').onclick = () => expand(false);
  ui.addEventListener('keydown', e => { if (e.key === 'Escape') expand(false); });
  el('#toggle').onclick = () => {
    pause();
    running = !running;
    el('#toggle').textContent = running ? '暂停' : '继续';
    refresh();
  };
  el('#clear').onclick = () => {
    pause();
    ring.fill(undefined);
    total = 0;
    shot = '';
    started = new Date().toISOString();
    running = true;
    el('#toggle').textContent = '暂停';
    el('#note').textContent = '';
    refresh();
  };
  el('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot(), null, 2));
      el('#note').textContent = '分镜统计已复制';
    } catch {
      el('#note').textContent = '浏览器未允许复制，请点「导出」保存 JSON';
    }
  };
  el('#save').onclick = () => {
    const data = new Blob([JSON.stringify(snapshot(true))], {type:'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data);
    link.download = 'kingdom-' + Date.now() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  document.addEventListener('visibilitychange', pause);
  window.addEventListener('pagehide', pause);
  return {
    sample, pause, setVisible, snapshot,
    destroy() {
      destroyed = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', pause);
      window.removeEventListener('pagehide', pause);
      host.remove();
    }
  };
}
