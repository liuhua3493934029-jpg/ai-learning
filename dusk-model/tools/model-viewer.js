import {
  AnimationMixer, LoopOnce, OrthographicCamera, Scene, WebGLRenderer, NoToneMapping,
  SRGBColorSpace, TextureLoader,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const stage = document.querySelector('#stage');
const figure = document.querySelector('.animated-figure');
const play = document.querySelector('#play-toggle');
const progress = document.querySelector('#timeline');
const counter = document.querySelector('#timecode');
const sound = document.querySelector('#mute-toggle');
const subtitle = document.querySelector('#spoken');
const voice = document.querySelector('#voice');
const markers = Array.from(document.querySelectorAll('[data-time]'));
const duration = Number(progress.max);
const lineStart = 6;
const lineEnd = 11.014;

let renderer;
let softwareRenderer = false;
let scene;
let camera;
let mixer;
let timeline = 0;
let active = false;
let lastTick = 0;
let raf = 0;
let pendingSound = false;
let alignSound = false;
let muted = false;
let audioUrl;
let voiceFailed = false;
let shownSecond = -1;
const drawings = [];
let foldPaint;
let foldCues = [];

function updateFoldPaint() {
  const index = foldCues.findIndex(([time]) => time > timeline);
  const [fromTime, from] = foldCues[Math.max(0, index - 1)];
  const [toTime, to] = index < 0 ? foldCues.at(-1) : foldCues[index];
  const raw = index <= 0 ? 1 : (timeline - fromTime) / (toTime - fromTime);
  const t = raw * raw * (3 - 2 * raw);
  foldPaint.midWeight.value = (from === 'mid' ? 1 - t : 0) + (to === 'mid' ? t : 0);
  foldPaint.openWeight.value = (from === 'open' ? 1 - t : 0) + (to === 'open' ? t : 0);
}

function draw() {
  mixer.setTime(Math.min(timeline, duration - .000001));
  for (const drawing of drawings) drawing.visible = drawing.scale.x > .5;
  updateFoldPaint();
  renderer.render(scene, camera);
  progress.value = String(timeline);
  const second = Math.floor(timeline);
  if (second !== shownSecond) {
    counter.textContent = `0:${String(second).padStart(2, '0')} / 0:${duration}`;
    shownSecond = second;
  }
  subtitle.hidden = timeline < lineStart || timeline >= lineEnd;
}

function startVoiceAtCursor() {
  if (!audioUrl || voiceFailed || pendingSound || timeline < lineStart || timeline >= lineEnd) return;
  if (alignSound) {
    voice.currentTime = timeline - lineStart;
    alignSound = false;
  }
  if (voice.paused && !voice.ended) {
    pendingSound = true;
    voice.play().catch(error => {
      if (error.name !== 'AbortError') voiceFailed = true;
    }).finally(() => { pendingSound = false; });
  }
}

function primeVoice() {
  // Prime the reused element inside the user's click on browsers that gate it.
  pendingSound = true;
  voice.muted = true;
  voice.play().catch(() => {}).finally(() => {
    voice.pause();
    voice.muted = muted;
    pendingSound = false;
  });
}

function tick(now) {
  if (!active) return;
  const elapsed = lastTick ? (now - lastTick) / 1000 : 0;
  lastTick = now;
  if (!audioUrl || voiceFailed || timeline >= lineEnd) {
    timeline = Math.min(duration, timeline + elapsed);
  } else {
    if (timeline < lineStart) timeline = Math.min(lineStart, timeline + elapsed);
    if (timeline >= lineStart) {
      startVoiceAtCursor();
      // Follow the actual media clock so that a slow rendering frame cannot
      // skip a syllable or make the mouth get ahead of the recorded voice.
      if (!pendingSound && !voice.seeking) {
        timeline = voice.ended ? lineEnd : Math.min(lineEnd, lineStart + voice.currentTime);
      }
    }
  }
  if (timeline >= duration) {
    stop();
    draw();
    return;
  }
  draw();
  raf = requestAnimationFrame(tick);
}

function stop() {
  active = false;
  cancelAnimationFrame(raf);
  voice.pause();
  play.textContent = timeline >= duration ? '重播' : '播放';
}

function start() {
  if (active) return;
  if (timeline >= duration) timeline = 0;
  active = true;
  lastTick = 0;
  alignSound = true;
  play.textContent = '暂停';
  if (timeline < lineStart && audioUrl && !pendingSound) primeVoice();
  else startVoiceAtCursor();
  raf = requestAnimationFrame(tick);
}

function seek(time) {
  timeline = Math.max(0, Math.min(duration, time));
  alignSound = true;
  if (timeline >= duration) stop();
  else if (!active) play.textContent = '播放';
  if (active && timeline >= lineStart && timeline < lineEnd) startVoiceAtCursor();
  else voice.pause();
  draw();
}

function resize() {
  const {width, height} = figure.getBoundingClientRect();
  // Fill rate is the limiting cost on software WebGL at larger stage sizes.
  // Keep the source painting and mesh unchanged while scaling that canvas.
  const pixelRatio = softwareRenderer ? (width >= 480 ? .8 : 1) : Math.min(devicePixelRatio || 1, 1.5);
  if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  draw();
}

async function loadVoice() {
  const response = await fetch(voice.dataset.source);
  if (!response.ok) throw new Error(`Audio preparation failed (${response.status})`);
  audioUrl = URL.createObjectURL(await response.blob());
  voice.src = audioUrl;
}

async function loadFoldMap(loader, stage) {
  const map = await loader.loadAsync(`./assets/sleeve-fold-${stage}.png`);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  return map;
}

function sleeveSurface(material, mid, open) {
  foldPaint = {mid: {value: mid}, open: {value: open}, midWeight: {value: 0}, openWeight: {value: 0}};
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, foldPaint);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float restWeight = 1.0 - midWeight - openWeight;
      vec4 paintedRest = restWeight > 0.00001 ? texture2D(map, vMapUv) : vec4(0.0);
      vec4 paintedMid = midWeight > 0.00001 ? texture2D(mid, vMapUv) : vec4(0.0);
      vec4 paintedOpen = openWeight > 0.00001 ? texture2D(open, vMapUv) : vec4(0.0);
      // All three paintings use the same moving mesh and registered UVs.
      // Composite the color premultiplied to keep the cuff edge clean.
      float ar = paintedRest.a * restWeight;
      float am = paintedMid.a * midWeight;
      float ao = paintedOpen.a * openWeight;
      float coverage = ar + am + ao;
      vec3 pigment = (ar * paintedRest.rgb + am * paintedMid.rgb + ao * paintedOpen.rgb) / max(coverage, 0.00001);
      diffuseColor *= vec4(pigment, coverage);
    `);
    shader.fragmentShader = `uniform sampler2D mid, open;\nuniform float midWeight, openWeight;\n${shader.fragmentShader}`;
  };
}

async function initialize() {
  renderer = new WebGLRenderer({alpha: true, antialias: false});
  renderer.setClearAlpha(0);
  renderer.toneMapping = NoToneMapping;
  const gl = renderer.getContext();
  const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
  if (rendererInfo) {
    const device = gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL);
    softwareRenderer = /SwiftShader|llvmpipe|softpipe|software/i.test(device);
  }
  figure.append(renderer.domElement);
  scene = new Scene();
  camera = new OrthographicCamera(-1, 1, 1.5, -1.5, .1, 20);
  camera.position.z = 8;
  const loader = new GLTFLoader();
  const textures = new TextureLoader();
  const [model, mid, open] = await Promise.all([
    loader.loadAsync('./assets/xu-zhi.glb'),
    loadFoldMap(textures, 'mid'),
    loadFoldMap(textures, 'open'),
    document.querySelector('#room-image').decode().catch(() => {}),
    loadVoice().catch(error => {
      console.error(error);
      sound.disabled = true;
      sound.textContent = '声音不可用';
    }),
  ]);
  if (model.animations.length !== 1 || model.animations[0].duration < duration) {
    throw new Error('The performance clip is missing or incomplete');
  }
  model.scene.traverse(object => {
    if (!object.isMesh) return;
    object.frustumCulled = false;
    object.renderOrder = object.userData.paint_order;
    object.material.depthWrite = false;
    object.material.depthTest = false;
    if (object.userData.step_exposure) drawings.push(object);
    if (object.userData.fold_cues) {
      foldCues = JSON.parse(object.userData.fold_cues);
      sleeveSurface(object.material, mid, open);
    }
  });
  scene.add(model.scene);
  mixer = new AnimationMixer(model.scene);
  const performance = mixer.clipAction(model.animations[0]);
  // The last authored frame is sampled before LoopOnce can mark it finished.
  performance.setLoop(LoopOnce, 0).play();
  resize();
  play.disabled = false;
  progress.disabled = false;
  markers.forEach(marker => { marker.disabled = false; });
  stage.dataset.state = 'ready';
  new ResizeObserver(resize).observe(figure);
}

play.addEventListener('click', () => active ? stop() : start());
progress.addEventListener('input', event => seek(Number(event.target.value)));
markers.forEach(marker => marker.addEventListener('click', () => {
  seek(Number(marker.dataset.time));
  start();
}));
sound.addEventListener('click', () => {
  muted = !muted;
  voice.muted = muted;
  sound.setAttribute('aria-pressed', String(muted));
  sound.textContent = muted ? '声音关闭' : '声音开启';
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
initialize().catch(error => {
  console.error(error);
  stage.dataset.state = 'error';
  document.querySelector('#model-status').textContent = '立绘暂时无法载入，请刷新页面重试。';
});
