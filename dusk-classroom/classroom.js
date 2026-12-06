import { opening, replies, closing } from './story.js';
import { createPortrait } from './portrait.js';
import { createRoom } from './room.js';
import { classroomSound } from './sound.js';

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

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = classroomSound();
const drawRoom = createRoom();
const portrait = createPortrait(schedule);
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

function schedule() {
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
  drawRoom(now, motion.matches);
  if (stage.dataset.scene !== 'opening') portrait.draw(now, motion.matches);
  if (!motion.matches || arrival || writer || nextSound) schedule();
}

function write(now) {
  let lastSpoken;
  while (writer.count < writer.characters.length && now >= writer.at) {
    const character = writer.characters[writer.count++];
    if (!punctuation.test(character)) lastSpoken = character;
    const pause = /[。！？]/.test(character) ? 180 : /[，、…]/.test(character) ? 77 : 0;
    writer.at += (visitor.pose === 'laugh' ? 46 : 53) + pause;
  }
  line.textContent = writer.characters.slice(0, writer.count).join('');
  if (lastSpoken && visitor.speaker === '许栀') portrait.syllable(lastSpoken, now);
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
  portrait.quiet();
  portrait.act(visitor.pose, visitor.gesture, now);
  nextSound = visitor.sound ? { name: visitor.sound, at: now + 420 } : null;
  writer = { characters: [...visitor.text], count: 0, at: now + 88 };
  if (motion.matches) finishLine(now);
  schedule();
}

function showChoices() {
  stage.dataset.scene = 'choice';
  advance.hidden = cue.hidden = true;
  choices.hidden = false;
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

function begin() {
  if (stage.dataset.scene !== 'opening') return;
  const now = performance.now();
  queue = [...opening];
  history = [];
  branchChosen = false;
  stage.dataset.scene = 'arrival';
  start.blur();
  introduction.hidden = true;
  logButton.hidden = false;
  portrait.reset(now);
  sound.begin();
  sound.effect('entrance');
  if (motion.matches) showNext(now);
  else arrival = now + 660;
  schedule();
}

function continueDialogue() {
  if (stage.dataset.scene !== 'dialogue' || log.open) return;
  const now = performance.now();
  if (now < advanceAfter) return;
  sound.effect('advance');
  if (writer) {
    portrait.quiet();
    finishLine(now);
  } else {
    showNext(now);
  }
}

function reset() {
  sound.rewind();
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
    pausedAt = 0;
  }
  sound.resume();
  schedule();
}

start.addEventListener('click', begin);
advance.addEventListener('click', continueDialogue);
replay.addEventListener('click', reset);
logButton.addEventListener('click', showLog);
get('close-log').addEventListener('click', () => log.close());
soundButton.addEventListener('click', () => soundButton.setAttribute('aria-pressed', String(sound.toggle())));
motion.addEventListener('change', () => {
  if (motion.matches && writer) finishLine(performance.now());
  schedule();
});
window.addEventListener('pagehide', suspend);
window.addEventListener('pageshow', resume);
document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());

document.addEventListener('keydown', event => {
  if (log.open || event.altKey || event.ctrlKey || event.metaKey) return;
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

schedule();
