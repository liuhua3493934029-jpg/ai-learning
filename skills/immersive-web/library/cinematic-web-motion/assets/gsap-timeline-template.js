/* Adapt this named-phase GSAP template; do not copy without state cleanup. */
function createCinematicTimeline({ scenes, reducedMotion = false, onPhase = () => {} }) {
  if (!window.gsap) throw new Error('GSAP is unavailable; use the static scene fallback.');
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  scenes.forEach((scene, index) => {
    const label = scene.id || `scene-${index + 1}`;
    tl.addLabel(label);
    tl.call(onPhase, [label, index], label);
    if (reducedMotion) {
      tl.set(scene.target, { autoAlpha: 1, clearProps: 'transform,filter' }, label);
      tl.to({}, { duration: .01 });
    } else {
      tl.fromTo(scene.target,
        { autoAlpha: 0, scale: scene.startScale || 1.08, filter: 'blur(8px)' },
        { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: scene.duration || 1.2 }, label);
      if (scene.exit) tl.to(scene.target, scene.exit, `${label}+=${scene.duration || 1.2}`);
    }
  });
  return tl;
}
/* Positive: explicit labels, reversible paused timeline, reduced-motion path.
   Negative: anonymous nested timeouts, permanent inline filters, autoplay with no pause. */
