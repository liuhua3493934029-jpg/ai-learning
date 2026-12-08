import {
  AnimationMixer, LoopOnce, NoToneMapping, OrthographicCamera, Quaternion, Scene,
  SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const root = document.querySelector('.shell');
const canvas = document.querySelector('.canvas');
const timeline = document.querySelector('#timeline');
const playback = document.querySelector('#play');
const panels = [...document.querySelectorAll('[data-pane]')];
const status = document.querySelector('#status');
const markers = document.querySelector('#markers');
const event = document.querySelector('#event');
const time = document.querySelector('#time');
const caption = document.querySelector('#subtitle');
const matte = document.querySelector('#matte');
const volume = document.querySelector('#volume');
const repairedLabel = document.querySelector('#repaired-label');
const axes = ['yaw', 'pitch', 'roll'];
const slider = Object.fromEntries(axes.map(id => [id, document.getElementById(id)]));
const angleAxis = new Vector3(0, 0, 1);
const turn = new Quaternion();
const speakFrom = 6;
const speakUntil = 11.014;
const media = document.querySelector('#voice');
let clock = 0;
let raf = 0;
let running = false;
let last = 0;
let model = {};
let renderer;
let softwareRenderer = false;
let viewports = [];
let program;
let folds;
let speaking = false;
let manually = false;
let spring = { x: 0, roll: 0, vx: 0, vr: 0 };
let voiceUrl;
const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 16);
camera.position.set((570 - 512) / 512, (768 - 420) / 512, 7);

const speaker = '../dusk-classroom/assets/voice-dusk-closing-3.mp3';
const legacyPath = '../dusk-model/assets/xu-zhi.glb';
const repairPath = './assets/xu-zhi-linked.glb';

function setSleevePaint(material, mid, open) {
  const uniforms = {mid: {value: mid}, open: {value: open}, midWeight: {value: 0}, openWeight: {value: 0}};
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = `uniform sampler2D mid, open;\nuniform float midWeight, openWeight;\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float restWeight = 1.0 - midWeight - openWeight;
      vec4 a = restWeight > 0.00001 ? texture2D(map, vMapUv) : vec4(0.0);
      vec4 b = midWeight > 0.00001 ? texture2D(mid, vMapUv) : vec4(0.0);
      vec4 c = openWeight > 0.00001 ? texture2D(open, vMapUv) : vec4(0.0);
      float ar = a.a * restWeight, am = b.a * midWeight, ao = c.a * openWeight;
      float coverage = ar + am + ao;
      diffuseColor *= vec4((ar * a.rgb + am * b.rgb + ao * c.rgb) / max(coverage, 0.00001), coverage);
    `);
  };
  return uniforms;
}

async function readModel(path) {
  const {scene: character, animations} = await new GLTFLoader().loadAsync(path);
  const scene = new Scene();
  scene.add(character);
  const mixer = new AnimationMixer(character);
  const clip = animations[0];
  mixer.clipAction(clip).setLoop(LoopOnce, 1).play();
  const drawings = [];
  const shapes = [];
  let foldsTrack;
  let paint;
  let skull;
  character.traverse(node => {
    if (node.name === 'Skull') skull = node;
    if (!node.isMesh) return;
    node.frustumCulled = false;
    node.renderOrder = node.userData.paint_order ?? 0;
    node.material.depthWrite = false;
    node.material.depthTest = false;
    node.material.transparent = true;
    if (node.userData.step_exposure) drawings.push(node);
    if (node.userData.rig_role && node.morphTargetDictionary) shapes.push(node);
    if (node.userData.fold_cues) {
      foldsTrack = JSON.parse(node.userData.fold_cues);
      paint = setSleevePaint(node.material, ...folds);
    }
  });
  return {scene, mixer, clip, drawings, shapes, foldsTrack, paint, skull};
}

function samplePaint(figure, at) {
  if (!figure.foldsTrack) return;
  let middle = 0;
  let raised = 0;
  const index = figure.foldsTrack.findIndex(([time]) => time > at);
  if (index > 0) {
    const [fromTime, from] = figure.foldsTrack[index - 1];
    const [toTime, to] = figure.foldsTrack[index];
    const x = (at - fromTime) / (toTime - fromTime);
    const t = x * x * (3 - 2 * x);
    middle = (from === 'mid' ? 1 - t : 0) + (to === 'mid' ? t : 0);
    raised = (from === 'open' ? 1 - t : 0) + (to === 'open' ? t : 0);
  }
  figure.paint.midWeight.value = middle;
  figure.paint.openWeight.value = raised;
}

function bindFrame(figure, at) {
  // Three.js skips writing unchanged property tracks. Restore the last
  // animated values before it evaluates a frame after a manual override.
  if (figure.manualBase) {
    const { position, rotation, shapes } = figure.manualBase;
    if (figure.skull) {
      figure.skull.position.copy(position);
      figure.skull.quaternion.copy(rotation);
    }
    for (const [index, weights] of shapes.entries()) {
      const influences = figure.shapes[index].morphTargetInfluences;
      weights.forEach((weight, key) => { influences[key] = weight; });
    }
    figure.manualBase = null;
  }
  figure.mixer.setTime(Math.min(at, figure.clip.duration - .0001));
  for (const drawing of figure.drawings) drawing.visible = drawing.scale.x > .5;
  samplePaint(figure, at);
}

function poseByHand(figure) {
  const yaw = Number(slider.yaw.value);
  const pitch = Number(slider.pitch.value);
  const roll = Number(slider.roll.value);
  bindFrame(figure, program.stressStart);
  figure.manualBase = {
    position: figure.skull?.position.clone(),
    rotation: figure.skull?.quaternion.clone(),
    shapes: figure.shapes.map(mesh => mesh.morphTargetInfluences.slice()),
  };
  const offsets = {
    'Yaw left': Math.max(0, -yaw) / 24, 'Yaw right': Math.max(0, yaw) / 24,
    'Pitch down': Math.max(0, -pitch) / 15, 'Pitch up': Math.max(0, pitch) / 15,
    'Hair yaw lag': (spring.x - yaw) / 34, 'Hair roll lag': (spring.roll - roll) / 21,
    'Chest lean': (yaw * .27 + roll * .19) / 30, 'Chest lift': -pitch * .19 / 12,
  };
  for (const mesh of figure.shapes) {
    for (const [name, value] of Object.entries(offsets)) {
      const key = mesh.morphTargetDictionary[name];
      if (key !== undefined) mesh.morphTargetInfluences[key] = value;
    }
  }
  if (figure.skull) {
    turn.setFromAxisAngle(angleAxis, -roll * Math.PI / 180);
    figure.skull.quaternion.multiply(turn);
    figure.skull.position.x += (yaw * .27 + roll * .19) / 512;
    figure.skull.position.y += pitch * .275 / 512;
  }
}

function render() {
  if (!renderer || root.dataset.state !== 'ready') return;
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  const talk = root.dataset.mode === 'talk';
  for (const { side, box } of viewports) {
    const figure = model[side];
    if (manually && side === 'new') poseByHand(figure);
    else bindFrame(figure, clock);
    const tall = talk ? 2.10 : 1.84;
    const wide = tall * box[2] / box[3];
    camera.left = -wide / 2;
    camera.right = wide / 2;
    camera.top = tall / 2;
    camera.bottom = -tall / 2;
    camera.position.y = (768 - (talk ? 484 : 420)) / 512;
    camera.updateProjectionMatrix();
    renderer.setViewport(...box);
    renderer.setScissor(...box);
    renderer.render(figure.scene, camera);
  }
  const hideCaption = !talk || clock < speakFrom || clock >= speakUntil;
  if (caption.hidden !== hideCaption) caption.hidden = hideCaption;
}

function adjustSize() {
  const stage = canvas.getBoundingClientRect();
  const ratio = softwareRenderer ? 1 : Math.min(devicePixelRatio || 1, 1.5);
  if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
  const width = Math.round(stage.width);
  const height = Math.round(stage.height);
  const size = renderer.domElement;
  if (size.width !== Math.floor(width * ratio) || size.height !== Math.floor(height * ratio)) {
    renderer.setSize(width, height, false);
  }
  viewports = panels.flatMap(panel => {
    const rect = panel.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    return [{ side: panel.dataset.pane, box: [rect.left - stage.left, stage.bottom - rect.bottom, rect.width, rect.height] }];
  });
  render();
}

function markList() {
  if (root.dataset.mode === 'stress') {
    return program.stress.filter(([time]) => [17, 18.38, 20.23, 22.17, 24.13, 25.8, 27.47, 28.55, 30.16].includes(time));
  }
  return root.dataset.mode === 'talk' ? [[6, '开口'], [8.92, '伸手'], [11.49, '收势']] : program.markers;
}

function syncText() {
  const items = markList();
  let selected = items[0];
  for (const point of items) if (point[0] <= clock + .01) selected = point;
  const elapsed = Math.max(0, clock - Number(timeline.min));
  const duration = `${elapsed.toFixed(1)} 秒`;
  if (time.value !== duration) time.value = duration;
  timeline.value = String(clock);
  const name = manually ? '手动组合' : selected[1];
  if (event.textContent !== name) event.textContent = name;
  for (const button of markers.children) {
    const current = !manually && Number(button.dataset.time) === selected[0];
    if (current && !button.hasAttribute('aria-current')) button.setAttribute('aria-current', 'true');
    else if (!current && button.hasAttribute('aria-current')) button.removeAttribute('aria-current');
  }
}

function pauseMedia() {
  speaking = false;
  media.pause();
}

function pause() {
  running = false;
  pauseMedia();
  cancelAnimationFrame(raf);
  playback.textContent = clock >= Number(timeline.max) ? '重播' : '播放';
}

function tryVoice() {
  if (!voiceUrl || root.dataset.mode !== 'talk' || clock < speakFrom || clock >= speakUntil) return;
  speaking = true;
  media.currentTime = clock - speakFrom;
  media.play().catch(() => { speaking = false; });
}

function tick(now) {
  if (!running) return;
  if (!last) last = now;
  const elapsed = (now - last) / 1000;
  last = now;
  if (!speaking) clock += elapsed;
  else if (media.ended) {
    clock = speakUntil;
    speaking = false;
  } else if (!media.paused && !media.seeking) clock = speakFrom + media.currentTime;
  const end = Number(timeline.max);
  if (clock >= end) {
    clock = end;
    pause();
  }
  syncText();
  render();
  if (running) raf = requestAnimationFrame(tick);
}

function play() {
  if (running) {
    pause();
    return;
  }
  manually = false;
  if (clock >= Number(timeline.max)) clock = Number(timeline.min);
  running = true;
  playback.textContent = '暂停';
  last = 0;
  tryVoice();
  raf = requestAnimationFrame(tick);
}

function move(value) {
  pause();
  manually = false;
  clock = Number(value);
  playback.textContent = clock >= Number(timeline.max) ? '重播' : '播放';
  syncText();
  render();
}

function selectMode(mode) {
  if (!program) return;
  root.dataset.mode = mode;
  document.querySelectorAll('.modes button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  const range = mode === 'stress' ? [program.stressStart, program.end] : mode === 'talk' ? [6, 12.5] : [0, program.originalEnd];
  [timeline.min, timeline.max] = range;
  repairedLabel.textContent = mode === 'talk' ? '对白中的许栀' : mode === 'stress' ? '角度与跟随' : '修复后';
  volume.hidden = mode !== 'talk';
  markers.replaceChildren(...markList().map(([position, name]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.dataset.time = position;
    button.addEventListener('click', () => move(position));
    return button;
  }));
  move(range[0]);
  requestAnimationFrame(adjustSize);
}

function moveManually() {
  pause();
  manually = true;
  last = 0;
  for (const id of axes) document.querySelector(`output[for="${id}"]`).value = `${slider[id].value}°`;
  syncText();
  function settle(now) {
    const dt = Math.min(.025, last ? (now - last) / 1000 : .012);
    last = now;
    const dx = Number(slider.yaw.value) - spring.x;
    const dr = Number(slider.roll.value) - spring.roll;
    spring.vx += (98 * dx - 12 * spring.vx) * dt;
    spring.vr += (80 * dr - 10 * spring.vr) * dt;
    spring.x += spring.vx * dt;
    spring.roll += spring.vr * dt;
    render();
    if (Math.abs(dx) + Math.abs(dr) + Math.abs(spring.vx) + Math.abs(spring.vr) > .04) raf = requestAnimationFrame(settle);
  }
  render();
  raf = requestAnimationFrame(settle);
}

async function loadFold(name) {
  const texture = await new TextureLoader().loadAsync(`../dusk-model/assets/sleeve-fold-${name}.png`);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

async function loadVoice() {
  try {
    const result = await fetch(speaker);
    if (result.ok) {
      voiceUrl = URL.createObjectURL(await result.blob());
      media.src = voiceUrl;
      media.preload = 'auto';
    }
  } catch (error) {
    console.warn('Voice could not preload', error);
  }
}

async function boot() {
  renderer = new WebGLRenderer({alpha: true, antialias: false, powerPreference: 'high-performance'});
  renderer.autoClear = false;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0, 0);
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  softwareRenderer = info && /SwiftShader|llvmpipe|softpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  canvas.append(renderer.domElement);
  const data = fetch('./tools/poses.json').then(response => {
    if (!response.ok) throw new Error(`Pose program HTTP ${response.status}`);
    return response.json();
  });
  folds = await Promise.all(['mid', 'open'].map(loadFold));
  [program, model.old, model.new] = await Promise.all([data, readModel(legacyPath), readModel(repairPath), loadVoice()]);
  root.dataset.state = 'ready';
  timeline.disabled = false;
  playback.disabled = false;
  selectMode('compare');
  new ResizeObserver(adjustSize).observe(canvas);
}

playback.addEventListener('click', play);
timeline.addEventListener('input', () => move(timeline.value));
document.querySelectorAll('.modes [data-mode]').forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
document.querySelectorAll('.mobile-sides [data-side]').forEach(button => button.addEventListener('click', () => {
  root.dataset.side = button.dataset.side;
  document.querySelectorAll('.mobile-sides button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  requestAnimationFrame(adjustSize);
}));
for (const id of axes) slider[id].addEventListener('input', moveManually);
document.querySelector('#reset').addEventListener('click', () => {
  for (const id of axes) slider[id].value = 0;
  moveManually();
});
matte.addEventListener('click', () => {
  const light = root.dataset.matte !== 'light';
  root.dataset.matte = light ? 'light' : 'dark';
  matte.setAttribute('aria-pressed', String(light));
  matte.textContent = light ? '切换深色底' : '切换浅色底';
});
volume.addEventListener('click', () => {
  media.muted = !media.muted;
  volume.setAttribute('aria-pressed', String(!media.muted));
  volume.textContent = media.muted ? '声音已关闭' : '声音已开启';
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('pagehide', event => {
  pause();
  if (!event.persisted && voiceUrl) URL.revokeObjectURL(voiceUrl);
});
boot().catch(error => {
  console.error(error);
  status.textContent = '模型未能载入。请检查浏览器的 WebGL 支持并重试。';
  root.dataset.state = 'error';
});
