import { createStaging } from './staging.js?v=polish-1';

const stage = document.querySelector('#classroom');
const viewer = createStaging(stage);
const play = document.querySelector('#cel-play');
const next = document.querySelector('#cel-next');
const slider = document.querySelector('#cel-timeline');
const label = document.querySelector('#cel-label');
const guides = document.querySelector('#cel-guides');

const expressions = [
  ['rest', 'smile', '自然微笑'],
  ['rest', 'proud', '得意 · 向你打趣'],
  ['rest', 'pique', '故作生气 · 不许笑'],
  ['rest', 'flustered', '尴尬 · 别看了'],
  ['rest', 'puzzled', '疑惑 · 在等回应'],
  ['rest', 'earnest', '认真 · 说出秘密'],
  ['rest', 'relieved', '释然 · 收回手'],
  ['rest', 'tender', '温柔 · 难得有人陪我'],
  ['rest', 'hopeful', '期待 · 下次再来'],
];

const poses = [
  ['rest', '', '放松 · 正面'],
  ['rest', 'smile', '微笑 · 正面'],
  ['rest', 'side', '侧视 · 正面'],
  ['rest', 'surprise', '惊讶 · 正面'],
  ['rest', 'closed-smile', '闭眼笑 · 正面'],
  ['greet', 'smile', '举手招呼'],
  ['hip', 'side', '叉腰打趣'],
  ['board', '', '侧身指黑板'],
  ['keys', 'down', '低看钥匙'],
  ['ask', 'smile', '摊掌接粉笔'],
  ['rest', '', '放松 · 正面'],
];
const examples = new URLSearchParams(location.search).has('expressions') ? expressions : poses;
const hold = 1.8;
const duration = hold * examples.length;
slider.max = String(duration);
let cursor = 0;
let previous = -1;
let since;
let frame;

function show(time) {
  cursor = Math.max(0, Math.min(duration, time));
  slider.value = String(cursor);
  const step = Math.min(examples.length - 1, Math.floor(cursor / hold));
  if (step === previous) return;
  previous = step;
  const [pose, mood, title] = examples[step];
  const now = performance.now();
  viewer.inspect(pose, mood, now).then(() => {
    if (step !== previous) return;
    viewer.draw(now, true, 0);
    label.value = title;
    stage.dataset.sample = String(step);
  });
}

function pause() {
  cancelAnimationFrame(frame);
  frame = undefined;
  play.textContent = cursor >= duration ? '重播' : '播放';
}

function tick(now) {
  since ??= now - cursor * 1000;
  show((now - since) / 1000);
  if (cursor >= duration) pause();
  else frame = requestAnimationFrame(tick);
}

play.addEventListener('click', () => {
  if (frame) { pause(); return; }
  if (cursor >= duration) show(0);
  since = undefined;
  play.textContent = '暂停';
  frame = requestAnimationFrame(tick);
});

slider.addEventListener('input', event => {
  show(Number(event.currentTarget.value));
  pause();
});

next.addEventListener('click', () => {
  show(((previous + 1) % examples.length) * hold + .001);
  pause();
});

guides.addEventListener('click', () => {
  const active = guides.getAttribute('aria-pressed') !== 'true';
  guides.setAttribute('aria-pressed', String(active));
  stage.dataset.guides = String(active);
});

document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

Promise.all([viewer.ready, viewer.prepareCels(), document.querySelector('#room-art').decode()]).then(([, ready]) => {
  if (!ready) throw new Error('One or more cels could not be loaded');
  show(0);
  stage.dataset.ready = 'true';
  play.disabled = slider.disabled = next.disabled = false;
}).catch(() => { label.value = '差分暂时无法载入'; });
