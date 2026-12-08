/* Dependency-free fixed timestep loop. Include as a classic script or adapt as a module. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ImmersiveGameLoop = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return function createLoop(options) {
    const update = options.update, render = options.render;
    const step = options.step || 1 / 60, maxSteps = options.maxSteps || 5;
    let running = false, raf = 0, last = 0, accumulator = 0, frames = 0, updates = 0;
    function frame(now) {
      if (!running) return;
      const elapsed = Math.min((now - last) / 1000, .1);
      last = now; accumulator += elapsed;
      let count = 0;
      while (accumulator >= step && count < maxSteps) {
        update(step); updates++; accumulator -= step; count++;
      }
      if (count === maxSteps) accumulator = 0;
      render(accumulator / step); frames++;
      raf = requestAnimationFrame(frame);
    }
    return {
      start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); },
      getMetrics() { return { running, frames, updates, step, maxSteps }; }
    };
  };
});
