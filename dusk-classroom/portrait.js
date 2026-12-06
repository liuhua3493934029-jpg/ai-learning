const vertexSource = `
attribute vec2 point;
uniform vec4 motion;
uniform vec3 movement;
varying vec2 uv;

void main() {
  uv = point;
  vec2 pixel = point * vec2(1024.0, 1536.0);
  float head = 1.0 - smoothstep(480.0, 663.0, pixel.y);
  vec2 neck = pixel - vec2(552.0, 528.0);
  float a = motion.x;
  vec2 rotated = vec2(cos(a) * neck.x - sin(a) * neck.y, sin(a) * neck.x + cos(a) * neck.y);
  pixel += head * (rotated - neck + vec2(motion.y, motion.z));

  float upper = 1.0 - smoothstep(538.0, 1400.0, point.y * 1536.0);
  pixel += upper * vec2(movement.x, -4.8 * motion.w);
  pixel.x += (point.x - 0.5) * motion.w * 4.0;

  float fist = (1.0 - smoothstep(274.0, 392.0, point.x * 1024.0)) *
    (1.0 - smoothstep(565.0, 935.0, point.y * 1536.0));
  pixel += fist * movement.y * vec2(9.0, -33.0);

  float eraserHand = smoothstep(738.0, 890.0, point.x * 1024.0) * smoothstep(1010.0, 1355.0, point.y * 1536.0);
  pixel += eraserHand * movement.z * vec2(-17.0, -16.0);

  float tail = smoothstep(718.0, 900.0, point.x * 1024.0) * smoothstep(254.0, 638.0, point.y * 1536.0) *
    (1.0 - smoothstep(787.0, 980.0, point.y * 1536.0));
  pixel += tail * vec2(8.5 * motion.w - movement.x * .68, -2.1 * motion.w);

  vec2 framed = (pixel + vec2(24.0, 28.0)) / vec2(1072.0, 1584.0);
  gl_Position = vec4(framed * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const fragmentSource = `
precision mediump float;
uniform sampler2D portrait;
uniform sampler2D sheet;
uniform vec4 expression;
varying vec2 uv;

vec3 withPatch(vec3 color, vec2 face, float row, float amount) {
  vec4 patch = texture2D(sheet, vec2(face.x, (face.y + row) / 4.0));
  return mix(color, patch.rgb, patch.a * amount);
}

void main() {
  vec4 base = texture2D(portrait, uv);
  vec2 face = (uv * vec2(1024.0, 1536.0) - vec2(396.0, 267.0)) / vec2(292.0, 192.0);
  if (face.x > 0.0 && face.x < 1.0 && face.y > 0.0 && face.y < 1.0) {
    base.rgb = withPatch(base.rgb, face, 1.0, expression.y * (1.0 - expression.x));
    base.rgb = withPatch(base.rgb, face, 0.0, expression.x);
    base.rgb = withPatch(base.rgb, face, 2.0, expression.z * (1.0 - expression.w));
    base.rgb = withPatch(base.rgb, face, 3.0, expression.w);
  }
  gl_FragColor = base;
}`;

function meshRenderer(canvas, still, atlas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      return null;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  for (const [unit, uniform, image] of [[0, 'portrait', still], [1, 'sheet', atlas]]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(gl.getUniformLocation(program, uniform), unit);
  }

  const columns = 24;
  const rows = 36;
  const vertices = [];
  const indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      vertices.push(col / columns, row / rows);
      if (row === rows || col === columns) continue;
      const top = row * (columns + 1) + col;
      const bottom = top + columns + 1;
      indices.push(top, top + 1, bottom, top + 1, bottom + 1, bottom);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const motion = gl.getUniformLocation(program, 'motion');
  const movement = gl.getUniformLocation(program, 'movement');
  const expression = gl.getUniformLocation(program, 'expression');

  function resize() {
    const height = canvas.clientHeight;
    if (!height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 1100 / height);
    const width = Math.round(canvas.clientWidth * ratio);
    const scaledHeight = Math.round(height * ratio);
    if (canvas.width === width && canvas.height === scaledHeight) return;
    canvas.width = width;
    canvas.height = scaledHeight;
    gl.viewport(0, 0, width, scaledHeight);
  }

  return {
    resize,
    draw(tilt, headX, headY, breath, lean, arm, hand, blink, gaze, round, smile) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(motion, tilt, headX, headY, breath);
      gl.uniform3f(movement, lean, arm, hand);
      gl.uniform4f(expression, blink, gaze, round, smile);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}

const poses = {
  warm: { tilt: -0.025, lean: -2, arm: 0.03, gaze: 0 },
  board: { tilt: 0.034, lean: 4, arm: 0.26, gaze: 0 },
  watch: { tilt: -0.014, lean: 1, arm: 0.04, gaze: 0 },
  wry: { tilt: -0.048, lean: -5, arm: 0.16, gaze: 1 },
  laugh: { tilt: 0.029, lean: 5, arm: 0.26, gaze: 0 },
  startled: { tilt: -0.032, lean: -3, arm: -0.09, gaze: 1 },
};

const duration = { show: 880, nod: 580, laugh: 910, pocket: 1050 };
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

function blinkAt(elapsed) {
  return smooth(elapsed / 59) * (1 - smooth((elapsed - 77) / 105));
}

export function createPortrait(onReady) {
  const actor = document.querySelector('#actor');
  const still = document.querySelector('#actor-art');
  const canvas = document.querySelector('#actor-mesh');
  const fallback = document.querySelector('#actor-static');
  const atlas = new Image();
  const patches = Array.from({ length: 4 }, (_, index) => {
    const patch = document.createElement('i');
    patch.style.setProperty('--face-position', `${index / 3 * 100}%`);
    patch.style.opacity = '0';
    document.querySelector('#actor-face').append(patch);
    return patch;
  });
  atlas.src = new URL('assets/xu-zhi-golden-face.webp', import.meta.url);

  let renderer;
  const ready = Promise.all([still.decode(), atlas.decode()]).then(() => {
    try { renderer = meshRenderer(canvas, still, atlas); }
    catch { renderer = null; }
    if (renderer) {
      actor.dataset.renderer = 'mesh';
      renderer.resize();
    }
    onReady();
  });

  canvas.addEventListener('webglcontextlost', () => {
    renderer = null;
    actor.dataset.renderer = 'image';
    onReady();
  });
  new ResizeObserver(() => {
    renderer?.resize();
    onReady();
  }).observe(actor);

  let target = poses.warm;
  let pose = { ...target };
  let gesture;
  let gestureAt = -Infinity;
  let last = 0;
  let nextBlink = Infinity;
  let speechAt = -Infinity;
  let speechShape = 0;
  let syllable = 0;

  return {
    ready,
    reset(now) {
      target = poses.warm;
      pose = { ...target };
      last = now;
      nextBlink = now + 1180;
      speechAt = gestureAt = -Infinity;
    },
    act(name, action, now) {
      target = poses[name];
      gesture = action;
      gestureAt = now;
    },
    syllable(character, now) {
      if (now - speechAt < 94) return;
      syllable++;
      speechAt = now;
      speechShape = target === poses.laugh || (!/[哦口走都不]/.test(character) && syllable % 3 !== 0) ? 1 : 0;
    },
    quiet() { speechAt = -Infinity; },
    draw(now, reduced) {
      const dt = Math.min(60, now - last);
      last = now;
      const follow = reduced ? 1 : 1 - Math.exp(-dt / 147);
      for (const part of Object.keys(pose)) pose[part] += (target[part] - pose[part]) * follow;
      if (now > nextBlink + 185) nextBlink = now + 2350 + Math.random() * 2280;
      const elapsed = now - gestureAt;
      const action = duration[gesture] ? Math.sin(clamp(elapsed / duration[gesture]) * Math.PI) : 0;
      const amusement = gesture === 'laugh' ? smooth(elapsed / 139) * (1 - smooth((elapsed - 545) / 200)) : 0;
      const blink = reduced ? 0 : Math.max(blinkAt(now - nextBlink), amusement);
      const breath = reduced ? 0 : Math.sin(now / 605);
      const nod = !reduced && gesture === 'nod' ? action : 0;
      const chuckle = reduced ? 0 : amusement;
      const lift = !reduced && gesture === 'show' ? action : chuckle * .36;
      const hand = !reduced && gesture === 'pocket' ? action : 0;
      const gaze = smooth((pose.gaze - .44) / .15);
      const greeting = gesture === 'show' && !reduced
        ? smooth((elapsed - 72) / 134) * (1 - smooth((elapsed - 575) / 230)) : 0;

      const syllableAge = now - speechAt;
      const pulse = reduced ? 0 : smooth(syllableAge / 27) * (1 - smooth((syllableAge - 46) / 71));
      const round = speechShape === 0 ? pulse * 0.92 : 0;
      const smile = Math.max(greeting, chuckle, speechShape === 1 ? pulse : 0);
      const tilt = reduced ? 0 : pose.tilt + Math.sin(now / 2040) * .012 + nod * .053 - chuckle * .038;
      const drift = reduced ? 0 : pose.lean + Math.sin(now / 1460) * 3.3;
      const headX = drift * .8 + lift * 4;
      const headY = nod * 6 - lift * 5 - chuckle * Math.sin(elapsed / 63) * 2.2;

      if (renderer) {
        renderer.draw(tilt, headX, headY, breath, drift, pose.arm + lift, hand, blink, gaze, round, smile);
      } else {
        fallback.style.transform = `translate(${drift / 3.2}px, ${-breath * 1.5}px) rotate(${tilt * 40}deg)`;
        for (const [index, opacity] of [blink, gaze * (1 - blink), round * (1 - smile), smile].entries()) {
          patches[index].style.opacity = opacity.toFixed(3);
        }
      }
    },
  };
}
