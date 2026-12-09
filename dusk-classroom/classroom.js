import { prologue, opening, replies, closing } from './story.js?v=polish-1';
import { createStaging } from './staging.js?v=polish-1';
import { createRoom } from './room.js';
import { classroomSound } from './sound.js?v=polish-1';
import { voiceLines } from './voice.js?v=five-1';
import { createMeta } from './meta.js?v=polish-1';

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
const autoplayButton = get('autoplay');
const soundButton = get('sound');
const log = get('log');
const logButton = get('show-log');
const logLines = get('log-lines');
const announcement = get('announcement');
const roomArt = get('room-art');
const whiteout = get('whiteout');
const studyCard = get('lesson-card');
const hud = stage.querySelector('.hud');
const embedded = window.parent !== window &&
  (location.hash === '#handoff' || document.documentElement.hasAttribute('data-classroom-handoff'));
const rehearsalName = new URLSearchParams(location.search).get('rehearsal');
const rehearsal = !embedded && ['meta', 'direction'].includes(rehearsalName);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = classroomSound();
const drawRoom = createRoom();
const performanceStage = createStaging(stage);
const metaStage = createMeta(stage, name => {
  sound.effect(name);
  if (name === 'paper-offer') sound.lateCue();
}, performanceStage.gesture);
const punctuation = /[，。！？…、『』「」——]/;

let frame = 0;
let pausedAt = 0;
let advanceAfter = 0;
let readyAt = 0;
let queue = [];
let history = [];
let visitor;
let writer;
let action;
let autoplay = false;
let crossing = false;
let resolvedLine = false;

function signalParent(type, detail) {
  window.parent.postMessage({ type: 'dusk:' + type, detail }, window.origin === 'null' ? '*' : window.origin);
}

function inClassroom() {
  return stage.dataset.passage === 'classroom';
}

function schedule() {
  if (!frame && !document.hidden && !pausedAt) frame = requestAnimationFrame(tick);
}

function later(now, duration, run) {
  action = { at: now + duration, run };
  schedule();
}

function tick(now) {
  frame = 0;
  if (action && now >= action.at) {
    const event = action;
    action = null;
    event.run(now);
  }
  if (writer && now >= writer.at) write(now);
  if (inClassroom()) {
    const moving = !motion.matches && performanceStage.showsRoom();
    const mouth = sound.mouth();
    drawRoom(now, !moving);
    performanceStage.draw(now, motion.matches, mouth);
    metaStage.draw(now);
    metaStage.lip(mouth);
  }

  if (visitor && !writer && !action && !crossing &&
      stage.dataset.scene === 'dialogue' && !sound.speaking() && now >= readyAt) {
    if (!resolvedLine) {
      resolvedLine = true;
      if (visitor.tail) runTail(now, visitor.tail);
      else if (!queue.length && !stage.dataset.meta) showChoices();
      else stage.dataset.readyLine = 'true';
    }
    if (autoplay && stage.dataset.readyLine === 'true') proceed(now);
  }

  const scene = stage.dataset.scene;
  if (action || writer || scene === 'dialogue' || scene === 'waiting' ||
      (inClassroom() && !motion.matches && scene === 'choice')) schedule();
}

function write(now) {
  let lastSpoken;
  while (writer.count < writer.characters.length && now >= writer.at) {
    const character = writer.characters[writer.count++];
    if (!punctuation.test(character)) lastSpoken = character;
    const pause = /[。！？]/.test(character) ? 105 : /[，、…]/.test(character) ? 56 : 0;
    writer.at += writer.speed + pause;
  }
  line.textContent = writer.characters.slice(0, writer.count).join('');
  if (lastSpoken) performanceStage.syllable(lastSpoken, now);
  if (writer.count === writer.characters.length) finishLine(now);
}

function finishLine(now) {
  if (!writer) return;
  writer = null;
  line.textContent = visitor.text;
  dialogue.dataset.writing = 'false';
  advance.setAttribute('aria-label', '继续对白');
  advanceAfter = now + 115;
  history.push(visitor);
  announcement.textContent = visitor.speaker + '，' + visitor.text;
}

function present(beat, now) {
  visitor = beat;
  resolvedLine = false;
  stage.dataset.scene = 'dialogue';
  stage.dataset.line = beat.voice;
  stage.dataset.readyLine = 'false';
  dialogue.hidden = false;
  if (!choices.dataset.prop) choices.hidden = true;
  advance.hidden = cue.hidden = false;
  replay.hidden = true;
  speaker.textContent = beat.speaker;
  line.textContent = '';
  dialogue.dataset.writing = 'true';
  advance.setAttribute('aria-label', '显示整句');
  advanceAfter = now + 165;
  performanceStage.quiet();
  performanceStage.act(beat.acting, now, motion.matches);
  if (inClassroom()) performanceStage.warm(queue.slice(0, 2).map(next => next.acting));
  if (beat.voice === 'likeness') {
    performanceStage.warm(replies.map(reply => reply.line.acting));
    for (const reply of replies) sound.prefetchVoice(voiceLines[reply.line.voice]);
  }
  if (beat.voice === 'pride') performanceStage.warm(['chalk-drop', 'reach']);
  if (beat.voice === 'chalk') performanceStage.warm(['beside', 'wait', 'draw-back', 'withdraw']);
  if (beat.voice === 'friends' || beat.voice === 'curious') metaStage.warm();
  if (beat.voice === 'cant-reach') sound.fadeScore();
  const clip = voiceLines[beat.voice];
  sound.speak(clip);
  for (const next of queue.slice(0, 2)) sound.prefetchVoice(voiceLines[next.voice]);
  const speed = clip ? Math.min(73, Math.max(42, clip.duration * 560 / beat.text.length)) : 56;
  readyAt = now + (clip ? clip.duration * 1000 : beat.text.length * speed) + (beat.hold ?? 375);
  writer = { characters: [...beat.text], count: 0, at: now + 75, speed };
  if (motion.matches) finishLine(now);
  schedule();
}

function hideAdvance() {
  advance.hidden = cue.hidden = true;
  stage.dataset.readyLine = 'false';
}

function showNext(now) {
  const beat = queue.shift();
  if (!beat) return;
  const entrance = beat.meta ? metaStage.openAt(beat.meta, now) : 0;
  if (!entrance) {
    present(beat, now);
    return;
  }
  hideAdvance();
  later(now, entrance, time => present(beat, time));
}

function showChoices() {
  stage.dataset.scene = 'choice';
  hideAdvance();
  choices.hidden = false;
  if (!log.open) choices.firstElementChild.focus({ preventScroll: true });
}

function choose(index) {
  if (stage.dataset.scene !== 'choice' || log.open) return;
  const reply = replies[index];
  history.push({ speaker: '你', text: reply.label });
  stage.dataset.branch = index === 0 ? 'a' : 'b';
  queue = [reply.line, ...closing];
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

function setAutoplay(value) {
  autoplay = value;
  autoplayButton.setAttribute('aria-pressed', String(value));
  schedule();
}

function begin() {
  if (stage.dataset.scene !== 'opening') return;
  const now = performance.now();
  queue = rehearsal ? closing.slice(rehearsalName === 'meta' ? closing.findIndex(beat => beat.voice === 'curious') : 0) : [...prologue, ...opening];
  history = [];
  stage.dataset.scene = 'arrival';
  stage.dataset.passage = rehearsal ? 'classroom' : 'prelude';
  introduction.hidden = true;
  autoplayButton.hidden = logButton.hidden = false;
  start.blur();
  performanceStage.reset(now);
  performanceStage.warm(['turn-back', 'arrival-smile', 'easy']);
  sound.prefetchVoice(voiceLines[queue[0].voice]);
  if (rehearsal) {
    metaStage.warm();
    setAutoplay(true);
  }
  showNext(now);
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
  if (embedded) signalParent('fading', coverTime);

  // The same dialogue node stays mounted across the cut.
  const cover = whiteout.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: coverTime, easing: 'ease-in-out', fill: 'forwards',
  });
  try {
    await Promise.all([cover.finished, roomArt.decode()]);
  } catch {
    sound.rewind();
    if (embedded) signalParent('failed');
    else reset();
    return;
  }
  whiteout.style.opacity = '1';
  cover.cancel();
  stage.dataset.passage = 'classroom';
  const now = performance.now();
  performanceStage.act('turn-back', now + revealTime * .46, reduced);
  drawRoom(now, reduced);
  performanceStage.draw(now, reduced, 0);
  if (embedded) signalParent('covered');
  await new Promise(resolve => setTimeout(resolve, reduced ? 30 : 115));

  schedule();
  const reveal = whiteout.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: revealTime, easing: 'ease-in-out', fill: 'forwards',
  });
  await reveal.finished;
  whiteout.hidden = true;
  whiteout.style.opacity = '';
  reveal.cancel();
  crossing = false;
  dialogue.inert = hud.inert = false;
  readyAt = performance.now() + (reduced ? 0 : 140);
  schedule();
  if (keyboard) advance.focus({ preventScroll: true });
}

function runTail(now, tail) {
  hideAdvance();
  if (tail === 'chalk') {
    performanceStage.act('chalk-drop', now, motion.matches);
    sound.effect('chalk-snap');
    later(now, 615, showNext);
  } else if (tail === 'silence') {
    stage.dataset.scene = 'waiting';
    stage.dataset.silence = 'still';
    performanceStage.act('wait', now, motion.matches);
    dialogue.hidden = choices.hidden = true;
    hud.inert = true;
    announcement.textContent = '';
    later(now, 2000, time => {
      stage.dataset.silence = 'withdraw';
      performanceStage.act('draw-back', time, motion.matches);
      later(time, 655, next => {
        delete stage.dataset.silence;
        hud.inert = false;
        showNext(next);
      });
    });
  } else if (tail === 'handover') {
    hud.inert = true;
    later(now, metaStage.openAt('handover', now), time => {
      metaStage.draw(time);
      stage.dataset.scene = 'close';
      if (rehearsal) {
        later(time, 480, () => {
          hud.inert = false;
          metaStage.reset();
          dialogue.hidden = true;
          introduction.hidden = false;
          start.focus({ preventScroll: true });
          stage.dataset.scene = 'opening';
        });
      } else if (embedded) {
        signalParent('study');
      } else {
        location.assign(studyCard.href);
      }
    });
  }
}

function proceed(now) {
  if (stage.dataset.passage === 'prelude' && visitor.voice === 'linger') {
    enterClassroom();
  } else {
    showNext(now);
  }
}

function continueDialogue() {
  if (stage.dataset.scene !== 'dialogue' || log.open || crossing || action) return;
  const now = performance.now();
  if (now < advanceAfter) return;
  if (writer) {
    sound.effect('advance');
    finishLine(now);
  } else if (stage.dataset.readyLine === 'true' && now >= readyAt) {
    sound.effect('advance');
    proceed(now);
  }
}

function reset() {
  const now = performance.now();
  sound.rewind();
  metaStage.reset();
  performanceStage.reset(now);
  stage.dataset.scene = 'opening';
  delete stage.dataset.passage;
  delete stage.dataset.line;
  delete stage.dataset.branch;
  delete stage.dataset.silence;
  delete stage.dataset.readyLine;
  logButton.hidden = autoplayButton.hidden = dialogue.hidden = choices.hidden = true;
  introduction.hidden = false;
  announcement.textContent = '';
  advance.inert = dialogue.inert = hud.inert = false;
  whiteout.hidden = true;
  whiteout.style.opacity = '';
  whiteout.getAnimations().forEach(animation => animation.cancel());
  writer = visitor = action = null;
  crossing = false;
  start.focus({ preventScroll: true });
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
  suspend();
}

function suspend() {
  if (pausedAt) return;
  pausedAt = performance.now();
  cancelAnimationFrame(frame);
  frame = 0;
  sound.pause();
}

function resume() {
  if (document.hidden || log.open) return;
  if (pausedAt) {
    const pause = performance.now() - pausedAt;
    if (writer) writer.at += pause;
    if (action) action.at += pause;
    advanceAfter += pause;
    readyAt += pause;
    performanceStage.shift(pause);
    metaStage.shift(pause);
    pausedAt = 0;
  }
  sound.resume();
  schedule();
}

start.addEventListener('click', begin);
advance.addEventListener('click', continueDialogue);
replay.addEventListener('click', reset);
autoplayButton.addEventListener('click', () => setAutoplay(!autoplay));
logButton.addEventListener('click', showLog);
get('close-log').addEventListener('click', () => log.close());
log.addEventListener('close', resume);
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
  if (crossing || stage.dataset.scene === 'waiting' || stage.dataset.meta === 'handover') {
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
      sound.setEnabled(!muted);
      soundButton.setAttribute('aria-pressed', String(!muted));
      if (!muted) sound.prepare();
      begin();
      if (keyboard) advance.focus({ preventScroll: true });
    }
  });
  const font = document.fonts.load('17px "Classroom Song"', '许栀').catch(() => {});
  const ornament = new Image();
  ornament.src = new URL('assets/bow-ornament.webp', import.meta.url);
  // The opening sheet belongs to the whiteout's destination.
  performanceStage.warm(['turn-back', 'arrival-smile']);
  Promise.all([roomArt.decode(), performanceStage.ready, font, ornament.decode().catch(() => {})])
    .then(() => signalParent('ready'), () => signalParent('failed'));
} else {
  performanceStage.ready.catch(() => {});
}

if (rehearsal) {
  introduction.querySelector('h1').textContent = '放学后的五分钟';
  start.firstChild.textContent = rehearsalName === 'meta' ? '播放终幕' : '播放关键动作';
  metaStage.warm();
}

schedule();
