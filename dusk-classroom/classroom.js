import { opening, replies, closing } from './story.js';
import { createStaging } from './staging.js?v=staging-1';
import { createRoom } from './room.js';
import { classroomSound } from './sound.js?v=staging-1';
import { voiceLines } from './voice.js';

const get = id => document.getElementById(id);
const stage = get('classroom');
const introduction = get('opening');
const start = get('start');
const dialogue = get('dialogue');
const speaker = get('speaker');
const line = get('line');
const advance = get('advance');
const replay = get('replay');
const choices = get('choices');
const cue = get('cue');
const soundButton = get('sound');
const log = get('log');
const logButton = get('show-log');
const logLines = get('log-lines');
const announcement = get('announcement');
const roomArt = get('room-art');
const whiteout = get('whiteout');
const hud = stage.querySelector('.hud');
const embedded = window.parent !== window &&
  (location.hash === '#handoff' || document.documentElement.hasAttribute('data-classroom-handoff'));

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = classroomSound();
const drawRoom = createRoom();
const performanceStage = createStaging(stage);
const punctuation = /[，。！？…、『』「」]/;

let frame = 0;
let arrival = 0;
let pausedAt = 0;
let nextSound;
let advanceAfter = 0;
let queue = [];
let history = [];
let branchChosen = false;
let visitor;
let writer;
let crossing = false;

function signalParent(type, detail) {
  window.parent.postMessage({ type: `dusk:${type}`, detail }, window.origin === 'null' ? '*' : window.origin);
}

function inClassroom() {
  return !embedded || stage.dataset.passage === 'classroom';
}

function schedule() {
  if (!inClassroom() && !writer) return;
  if (!frame && !document.hidden && !pausedAt) frame = requestAnimationFrame(tick);
}

function tick(now) {
  frame = 0;
  if (arrival && now >= arrival) {
    arrival = 0;
    showNext(now);
  }
  if (nextSound && now >= nextSound.at) {
    sound.effect(nextSound.name);
    nextSound = null;
  }
  if (writer && now >= writer.at) write(now);
  if (inClassroom() && !crossing) {
    drawRoom(now, motion.matches || !performanceStage.showsRoom());
    if (stage.dataset.scene !== 'opening') performanceStage.draw(now, motion.matches, sound.mouth());
  }
  if ((!motion.matches && inClassroom() && !crossing) || arrival || writer || nextSound) schedule();
}

function write(now) {
  let lastSpoken;
  while (writer.count < writer.characters.length && now >= writer.at) {
    const character = writer.characters[writer.count++];
    if (!punctuation.test(character)) lastSpoken = character;
    const pause = /[。！？]/.test(character) ? 180 : /[，、…]/.test(character) ? 77 : 0;
    writer.at += (visitor.acting === 'laugh' ? 46 : 53) + pause;
  }
  line.textContent = writer.characters.slice(0, writer.count).join('');
  if (lastSpoken && visitor.speaker === '许栀') performanceStage.syllable(lastSpoken, now);
  if (writer.count === writer.characters.length) finishLine(now);
}

function rememberLine() {
  history.push(visitor);
  announcement.textContent = `${visitor.speaker}，${visitor.text}`;
}

function finishLine(now) {
  writer = null;
  line.textContent = visitor.text;
  dialogue.dataset.writing = 'false';
  advance.setAttribute('aria-label', '继续对白');
  advanceAfter = now + 110;
  rememberLine();
  if (queue.length) return;
  if (!branchChosen) {
    showChoices();
  } else {
    stage.dataset.scene = 'close';
    advance.hidden = cue.hidden = true;
    replay.hidden = false;
    if (document.activeElement === document.body) replay.focus({ preventScroll: true });
  }
}

function showNext(now) {
  visitor = queue.shift();
  stage.dataset.scene = 'dialogue';
  dialogue.hidden = false;
  choices.hidden = true;
  advance.hidden = cue.hidden = false;
  replay.hidden = true;
  speaker.textContent = visitor.speaker;
  speaker.dataset.player = String(visitor.speaker === '你');
  line.textContent = '';
  dialogue.dataset.writing = 'true';
  advance.setAttribute('aria-label', '显示整句');
  advanceAfter = now + 145;
  performanceStage.quiet();
  performanceStage.act(visitor.acting, now, motion.matches);
  if (inClassroom()) performanceStage.warm(queue.slice(0, 2).map(beat => beat.acting));
  sound.speak(voiceLines[visitor.voice]);
  const nextVoice = queue.find(beat => beat.voice);
  if (nextVoice) sound.prefetchVoice(voiceLines[nextVoice.voice]);
  nextSound = visitor.sound ? { name: visitor.sound, at: now + 420 } : null;
  writer = { characters: [...visitor.text], count: 0, at: now + 88 };
  if (motion.matches) finishLine(now);
  schedule();
}

function showChoices() {
  stage.dataset.scene = 'choice';
  advance.hidden = cue.hidden = true;
  choices.hidden = false;
  performanceStage.warm(replies.flatMap(reply => reply.lines.map(beat => beat.acting)));
  if (!log.open) choices.firstElementChild.focus({ preventScroll: true });
}

function choose(index) {
  if (stage.dataset.scene !== 'choice' || log.open) return;
  branchChosen = true;
  queue = [...replies[index].lines, ...closing];
  sound.effect('choice');
  showNext(performance.now());
  advance.focus({ preventScroll: true });
}

for (const [index, reply] of replies.entries()) {
  const option = document.createElement('button');
  const key = document.createElement('span');
  option.type = 'button';
  option.className = 'choice';
  key.textContent = index + 1;
  key.setAttribute('aria-hidden', 'true');
  option.append(key, reply.label);
  option.addEventListener('click', () => choose(index));
  choices.append(option);
}

function begin(prelude = false, keyboard = false) {
  if (stage.dataset.scene !== 'opening') return;
  const now = performance.now();
  queue = [...opening];
  history = [];
  branchChosen = false;
  stage.dataset.scene = 'arrival';
  start.blur();
  introduction.hidden = true;
  logButton.hidden = false;
  performanceStage.reset(now);
  sound.prefetchVoice(voiceLines['opening-0']);
  if (prelude) {
    stage.dataset.passage = 'prelude';
    performanceStage.warm([]);
    showNext(now);
    if (keyboard) advance.focus({ preventScroll: true });
    return;
  }
  performanceStage.warm(opening.slice(0, 3).map(beat => beat.acting));
  sound.begin();
  sound.effect('entrance');
  if (motion.matches) showNext(now);
  else arrival = now + 660;
  schedule();
}

async function enterClassroom() {
  const reduced = motion.matches;
  const keyboard = advance.matches(':focus-visible');
  const coverTime = reduced ? 240 : 875;
  const revealTime = reduced ? 300 : 1125;
  crossing = true;
  dialogue.inert = hud.inert = true;
  whiteout.hidden = false;
  sound.begin({ delay: coverTime / 1000 * .62, fade: (revealTime + coverTime * .38) / 1000 });
  signalParent('fading', coverTime);

  // Keep the same text and controls mounted while white covers both scenes.
  const cover = whiteout.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: coverTime, easing: 'ease-in-out', fill: 'forwards',
  });
  try {
    await Promise.all([cover.finished, roomArt.decode()]);
  } catch {
    sound.rewind();
    signalParent('failed');
    return;
  }
  whiteout.style.opacity = '1';
  cover.cancel();
  stage.dataset.passage = 'classroom';
  const now = performance.now();
  performanceStage.reset(now);
  performanceStage.act(visitor.acting, now + revealTime * .44, motion.matches);
  drawRoom(now, reduced);
  performanceStage.draw(now, reduced, sound.mouth());
  schedule();
  signalParent('covered');
  await new Promise(resolve => setTimeout(resolve, reduced ? 30 : 115));

  const reveal = whiteout.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: revealTime, easing: 'ease-in-out', fill: 'forwards',
  });
  await reveal.finished;
  whiteout.hidden = true;
  whiteout.style.opacity = '';
  reveal.cancel();
  crossing = false;
  dialogue.inert = hud.inert = false;
  performanceStage.warm([visitor.acting, ...queue.slice(0, 2).map(beat => beat.acting)]);
  schedule();
  if (keyboard) advance.focus({ preventScroll: true });
}

function continueDialogue() {
  if (stage.dataset.scene !== 'dialogue' || log.open || crossing) return;
  const now = performance.now();
  if (now < advanceAfter) return;
  sound.effect('advance');
  if (writer) {
    performanceStage.quiet();
    finishLine(now);
  } else if (stage.dataset.passage === 'prelude') {
    enterClassroom();
  } else {
    showNext(now);
  }
}

function reset() {
  sound.rewind();
  performanceStage.reset(performance.now());
  stage.dataset.scene = 'opening';
  logButton.hidden = dialogue.hidden = choices.hidden = true;
  introduction.hidden = false;
  announcement.textContent = '';
  writer = null;
  nextSound = null;
  start.focus({ preventScroll: true });
  schedule();
}

function showLog() {
  const entries = history.map(({ speaker: name, text }) => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    const content = document.createElement('p');
    label.textContent = name;
    content.textContent = text;
    row.append(label, content);
    return row;
  });
  logLines.replaceChildren(...entries);
  log.showModal();
  log.scrollTop = log.scrollHeight;
}

function suspend() {
  if (pausedAt) return;
  pausedAt = performance.now();
  cancelAnimationFrame(frame);
  frame = 0;
  sound.pause();
}

function resume() {
  if (document.hidden) return;
  if (pausedAt) {
    const pause = performance.now() - pausedAt;
    if (writer) writer.at += pause;
    if (arrival) arrival += pause;
    if (nextSound) nextSound.at += pause;
    advanceAfter += pause;
    performanceStage.shift(pause);
    pausedAt = 0;
  }
  sound.resume();
  schedule();
}

start.addEventListener('click', () => begin());
advance.addEventListener('click', continueDialogue);
replay.addEventListener('click', reset);
logButton.addEventListener('click', showLog);
get('close-log').addEventListener('click', () => log.close());
soundButton.addEventListener('click', () => {
  const enabled = sound.toggle();
  soundButton.setAttribute('aria-pressed', String(enabled));
  if (embedded) signalParent('muted', !enabled);
});
motion.addEventListener('change', () => {
  if (motion.matches && writer) finishLine(performance.now());
  schedule();
});
window.addEventListener('pagehide', event => {
  suspend();
  if (!event.persisted) sound.close();
});
window.addEventListener('pageshow', resume);
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());

document.addEventListener('keydown', event => {
  if (log.open || event.altKey || event.ctrlKey || event.metaKey) return;
  if (crossing) {
    event.preventDefault();
    return;
  }
  if (embedded && event.key === 'Escape') {
    event.preventDefault();
    signalParent(inClassroom() ? 'leave' : 'cancel');
    return;
  }
  const scene = stage.dataset.scene;
  if (scene === 'choice' && /^[12]$/.test(event.key) && !event.repeat) {
    event.preventDefault();
    choose(Number(event.key) - 1);
  } else if (scene === 'choice' && /^(ArrowUp|ArrowDown)$/.test(event.key)) {
    event.preventDefault();
    const options = [...choices.children];
    const focused = options.indexOf(document.activeElement);
    options[focused === 0 ? 1 : 0].focus();
  } else if (event.key === ' ' || event.key === 'Enter') {
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    if (event.target.closest('button, a')) return;
    event.preventDefault();
    if (scene === 'opening') begin();
    if (scene === 'dialogue') continueDialogue();
  }
});

if (embedded) {
  document.documentElement.classList.add('classroom-handoff');
  stage.dataset.passage = 'waiting';
  introduction.hidden = true;
  hud.querySelector('.return-link').addEventListener('click', event => {
    event.preventDefault();
    signalParent('leave');
  });
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== window.origin) return;
    if (event.data?.type === 'dusk:begin' && stage.dataset.passage === 'waiting') {
      const { muted, keyboard } = event.data.detail ?? {};
      const enabled = !muted;
      sound.setEnabled(enabled);
      soundButton.setAttribute('aria-pressed', String(enabled));
      if (enabled) sound.prepare();
      begin(true, keyboard);
    }
  });
  const font = document.fonts.load('17px "Classroom Song"', '许栀').catch(() => {});
  const ornament = new Image();
  ornament.src = new URL('assets/bow-ornament.webp', import.meta.url);
  Promise.all([roomArt.decode(), performanceStage.ready, font, ornament.decode().catch(() => {})])
    .then(() => signalParent('ready'), () => signalParent('failed'));
} else {
  performanceStage.ready.catch(() => {});
}

schedule();
