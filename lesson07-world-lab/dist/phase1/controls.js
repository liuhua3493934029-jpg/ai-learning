import * as THREE from './vendor/three.module.js';

// q transforms a frame at the selected patch of ground to world space.
// +Z is the surface normal; tilt is independent of orbit (no pole limits).
export function createControls(camera, dom, opts = {}) {
  const {clamp, degToRad, smoothstep} = THREE.MathUtils;
  const R = opts.radius ?? 10;
  const envelope = opts.maxRadius ?? 12.2;
  const endTilt = degToRad(49);
  const minD = Math.max(.44*R, (envelope + .7 - R) / Math.cos(endTilt));
  const X = new THREE.Vector3(1,0,0), Y = new THREE.Vector3(0,1,0);
  const start = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-(opts.pitch ?? .2), opts.yaw ?? 0, 0, 'YXZ')
  );
  const q = start.clone(), destination = start.clone();
  const spin = new THREE.Quaternion(), tilt = new THREE.Quaternion();
  const up = new THREE.Vector3(), eye = new THREE.Vector3();
  const ray = new THREE.Vector3(), prev = new THREE.Vector3(), next = new THREE.Vector3();
  const pointers = new Map();
  let pair = null, movedPair = false;
  let logZ = 0, goal = 0, maxLog = 0, farD = 0, d = 0, tan = 0, angle = 0;
  let vx = 0, vy = 0, lastMove = 0, travelling = false, anchor = null;
  let active = true;
  function layout() {
    const t = Math.tan(degToRad(camera.fov) / 2);
    const edge = Math.max(.001, t * Math.min(1, camera.aspect) * (opts.fill ?? .9));
    const newD = Math.max(minD + 1, envelope * Math.hypot(1,1/edge) - R);
    if (newD === farD && tan === t) return;
    const m = Math.log(newD / minD);
    if (maxLog) { logZ *= m/maxLog; goal *= m/maxLog; }
    maxLog = m; farD = newD; tan = t;
    boom();
  }
  function boom() {
    d = farD * Math.exp(-logZ);
    angle = endTilt * (1 - smoothstep(Math.log(d/R), Math.log(minD/R), Math.log(2.2)));
    tilt.setFromAxisAngle(X, angle);
    eye.set(0, -d*Math.sin(angle), R + d*Math.cos(angle));
  }
  function drawCamera() {
    camera.position.copy(eye).applyQuaternion(q);
    camera.quaternion.copy(q).multiply(tilt);
    camera.updateMatrixWorld();
    syncLens();
  }
  function syncLens(damping=1){
    if (opts.lens) {
      const lens = opts.lens(up.set(0,0,1).applyQuaternion(q),logZ/maxLog,camera.aspect);
      if (Math.abs(camera.zoom-lens)>1e-8) { camera.zoom+=damping*(lens-camera.zoom); camera.updateProjectionMatrix(); return true; }
    }
    return false;
  }
  // For wheel/pinch, pin the ground under the cursor, not an arbitrary
  // plane at the origin. Ease the outermost 15% toward the horizon:
  // otherwise zooming on the sky can reverse direction when a ray lands.
  function ground(uv, out) {
    const x = uv.x*tan*camera.aspect/camera.zoom, y = uv.y*tan/camera.zoom, slope = Math.hypot(x,y);
    if (!slope) { out.set(0,0,1); return; }
    const a = R*Math.cos(angle), b = R*Math.sin(angle)*y/slope;
    const ratio = slope * Math.max(0, (d+a)*b + Math.sqrt((d*d+2*d*a)*(a*a+b*b))) / (a*a);
    const ease = ratio<.85 ? 1 : (.95 - .1*Math.exp(-10*(ratio-.85)))/ratio;
    ray.set(x*ease,y*ease,-1).normalize().applyQuaternion(tilt);
    const h = -eye.dot(ray), disc = h*h - eye.lengthSq() + R*R;
    const s = .22*R;
    const root = disc > s*s ? Math.sqrt(disc) : s*Math.exp((disc/(s*s)-1)*.5);
    out.copy(eye).addScaledVector(ray, Math.max(0, h-root)).normalize();
  }
  function rotate(x,y) {
    q.multiply(spin.setFromAxisAngle(Y, x)).multiply(spin.setFromAxisAngle(X, y)).normalize();
  }
  function update(dt = 1/60) {
    if (!active) return;
    layout();
    if (movedPair) syncPair();
    dt = clamp(dt, 0, .08);
    if (travelling) {
      q.slerp(destination, 1-Math.exp(-8*dt));
      if (q.angleTo(destination) < .0001) { q.copy(destination); travelling = false; }
    } else if (!pointers.size && (vx || vy)) {
      const decay = Math.exp(-8*dt);
      rotate(vx*(1-decay)/8, vy*(1-decay)/8);
      vx *= decay; vy *= decay;
      if (Math.abs(vx)+Math.abs(vy)<.00025) vx = vy = 0;
    }
    if (goal !== logZ) {
      if (anchor) ground(anchor, prev);
      logZ += (goal-logZ)*(1-Math.exp(-(pointers.size>1?27:14)*dt));
      if (Math.abs(goal-logZ) < .00005) logZ = goal;
      boom();
      if (anchor) {
        syncLens();
        ground(anchor, next);
        q.multiply(spin.setFromUnitVectors(next, prev)).normalize();
        // When focus crosses the optical shoulder keep the tapped ray pinned.
        for (let i=0;i<16 && syncLens(.57);i++){
          prev.copy(next); ground(anchor,next);
          q.multiply(spin.setFromUnitVectors(next,prev)).normalize();
        }
      }
    }
    drawCamera();
  }
  function zoomBy(factor, uv = null) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    goal = clamp(goal + Math.log(factor), 0, maxLog);
    anchor = uv; travelling = false; vx = vy = 0;
  }
  function home() {
    vx = vy = goal = 0; anchor = null; travelling = true; destination.copy(start);
  }
  const compass = new THREE.Matrix4(), zero = new THREE.Vector3(), localZ = new THREE.Vector3(0,0,1);
  function focus(normal, zoom = 1, northUp = false, bearing = 0) {
    if (Array.isArray(normal)) next.fromArray(normal); else next.copy(normal);
    if (!(next.lengthSq()>0)) return;
    next.normalize();
    prev.set(0,0,1).applyQuaternion(q);
    if (northUp) destination.setFromRotationMatrix(compass.lookAt(next,zero,Y));
    else destination.setFromUnitVectors(prev,next).multiply(q);
    if (bearing) destination.multiply(spin.setFromAxisAngle(localZ,bearing));
    vx = vy = 0; travelling = true; anchor = null;
    goal = clamp(Math.log(zoom || 1),0,maxLog);
  }
  function uvAt(x,y,rect) {
    return {x:clamp(2*(x-rect.left)/rect.width-1,-1,1),
            y:clamp(1-2*(y-rect.top)/rect.height,-1,1)};
  }
  function wheel(e) {
    if (pointers.size || !e.deltaY) return;
    e.preventDefault();
    const r = dom.getBoundingClientRect();
    const delta = e.deltaY * (e.deltaMode===1 ? 16 : e.deltaMode===2 ? r.height : 1);
    zoomBy(Math.exp(clamp(-delta*(e.ctrlKey ? .008 : .0019),-.4,.4)), uvAt(e.clientX,e.clientY,r));
  }
  function down(e) {
    if (e.button !== 0 || pointers.size >= 2) return;
    e.preventDefault();
    dom.focus({preventScroll:true});
    dom.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (pointers.size===2) syncPair();
    vx = vy = 0; travelling = false; lastMove = e.timeStamp;
  }
  // A single two-finger sample can arrive as two successive pointermoves.
  // Consume their combined midpoint once per frame to avoid sideways wobble.
  function syncPair() {
    movedPair = false;
    const [a,b] = pointers.values(), r = dom.getBoundingClientRect();
    if (!a || !b || !r.width || !r.height) { pair=null; return; }
    const center = uvAt((a.x+b.x)/2,(a.y+b.y)/2,r);
    const span = Math.max(24,Math.hypot(a.x-b.x,a.y-b.y));
    if (pair) {
      ground(pair.center,prev); ground(center,next);
      q.multiply(spin.setFromUnitVectors(next,prev)).normalize();
      zoomBy(span/pair.span,center);
    }
    pair = {center,span};
  }
  function move(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX-p.x, dy = e.clientY-p.y;
    if (!dx && !dy) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size===2) { movedPair=true; return; }
    const r = dom.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Centre derivative in radians/CSS pixel. No pole clamp, no hard
    // edge on the disc, no accelerated spin when touching the horizon.
    const gain = 2*tan*d/(R*r.height*camera.zoom);
    const x = -dx*gain, y = -dy*gain/Math.cos(angle);
    rotate(x,y);
    const elapsed = clamp((e.timeStamp-lastMove)*.001, .006, .12);
    const scale = Math.min(1/elapsed, 2.1/Math.hypot(x,y));
    const a = 1-Math.exp(-elapsed*32);
    vx += (x*scale-vx)*a; vy += (y*scale-vy)*a;
    lastMove = e.timeStamp;
  }
  function release(e) {
    if (movedPair) syncPair();
    if (!pointers.delete(e.pointerId)) return;
    pair = null;
    if (e.type!=='pointerup' || e.timeStamp-lastMove>65 || pointers.size) vx = vy = 0;
    lastMove = e.timeStamp;
    if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
  }
  function cancel() {
    vx = vy = 0; pair = null; movedPair = false;
    for (const id of pointers.keys()) if (dom.hasPointerCapture(id)) dom.releasePointerCapture(id);
    pointers.clear();
  }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || pointers.size) return;
    const step = clamp(d*.003,.013,.115);
    switch(e.key) {
      case 'ArrowRight': rotate(step,0); break;
      case 'ArrowLeft': rotate(-step,0); break;
      case 'ArrowUp': rotate(0,-step); break;
      case 'ArrowDown': rotate(0,step); break;
      case '+': case '=': zoomBy(1.2); break;
      case '-': case '_': zoomBy(1/1.2); break;
      case 'Home': home(); e.preventDefault(); return;
      default:return;
    }
    e.preventDefault(); travelling = false; vx = vy = 0;
  }
  const oldTouch = dom.style.touchAction, oldTab = dom.getAttribute('tabindex');
  dom.style.touchAction = 'none'; if (oldTab===null) dom.tabIndex = 0;
  const handlers = {pointerdown:down,pointermove:move,pointerup:release,
    pointercancel:release,lostpointercapture:release,wheel,keydown:key,blur:cancel};
  for (const [name, fn] of Object.entries(handlers)) dom.addEventListener(name,fn,{passive:false});
  function dispose() {
    if (!active) return;
    active = false;
    for (const [name, fn] of Object.entries(handlers)) dom.removeEventListener(name,fn);
    cancel(); dom.style.touchAction = oldTouch;
    if (oldTab===null) dom.removeAttribute('tabindex');
  }
  update(0);
  return {update,zoomBy,home,focus,dispose,cancel,
    get zoom(){return Math.exp(logZ);}, get maxZoom(){return Math.exp(maxLog);},
    get progress(){return logZ/maxLog;}, get dragging(){return !!pointers.size;},
    get normal(){return up.set(0,0,1).applyQuaternion(q);}
  };
}
