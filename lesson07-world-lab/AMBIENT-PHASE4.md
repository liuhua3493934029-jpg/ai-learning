# Phase 4 · Optional environment sound

`dist/life/ambient.js` is original Web Audio synthesis: nine mono looped beds,
each with a different band of wind/water and irregular events (e.g. a harbor
horn and gull-like calls, windmill-country bells, robotics whirr, canal
ripples, sandy harness bells, mining knocks, a distant whale-like call and
a skyport horn/wood creak). These are stylized procedural textures, not
field recordings, sound effects synchronized to specific actors, music
or voice. No samples, network requests, timers on disabled frames, or
user-media permissions.

## Attach in the atlas

```html
<button id="ambient-sound" type="button" aria-pressed="false">环境声音</button>
```

```js
import {createAmbient} from './life/ambient.js';
const ambient = createAmbient({button: document.getElementById('ambient-sound')});
// After the normal world/ride update. camera.matrixWorld must be current.
ambient.update(camera, {
  sky: !!passage?.sky,
  inside: !!passage?.inside,    // set only when the camera is below the surface
  ride: document.body.dataset.riding || null // rail | boat | air | null
});
// Add to the caller's existing permanent disposal path.
ambient.dispose();
```

Place the button next to, but separate from, the animation pause button.
Leave its accessible name stable so `aria-pressed` describes the on/off
state. The module doesn't alter canvas listeners, focus, route or ride
controls and doesn't store the permission across reloads. `button` is
optional to let the caller disable rendering for A/B, stress, or embed
previews. No visual styles are injected. Calling `stats()` is optional.

On boot no AudioContext exists. A genuine button activation creates /
resumes the graph; unsupported Web Audio disables the control, and a
rejected resume remains off and retryable. Muting, hiding or pagehide
stop and disconnect all source/filter/gain/pan graphs and suspend audio.
Foreground return can restore the user's session-only opt-in; permanent
teardown also clears cache and closes the context (including re-entry
into a brand-new atlas). User input is not intercepted.

## Behaviour and budget

- Maximum two graph voices, including fading tails. Nearest regions blend
  with mild hysteresis. Camera-relative stereo balances the sources; the
  globe's far view is quieter, and ride mode changes perspective/filtering
  without restarting the existing sample. Inside water is low-passed and
  reef only. A single regional bed can cover several visible buildings.
- Region scoring runs at most about 6.25 Hz while enabled. The short beds
  are lazily synthesized one at a time off the render callback. At most
  four cached 12 kHz, 13–17 s mono PCM loops (upper bound ~3.3 MB core PCM;
  no claim about browser resampling overhead). No added GPU work. Muting
  retains these short buffers until dispose.
- All PCM sources are authored in this module; no third-party asset license
  applies. The normal repository policy applies to the code.

## Verification

From `lesson07-world-lab` after `sh build.sh`:

```
node checks/phase4-ambient-state.mjs
node checks/phase4-ambient.cjs     # Playwright installed; CHROMIUM_PATH optional
```

The first check compares deterministic, non-silent finite PCM at all nine
locations; seam endpoints, near/far level, deep-water and ride filtering.
The browser check mounts a test-only sound button beside the normal atlas
entry, uses actual touch input and Web Audio's analyser output, then checks
sky layering and the hidden/restore, bfcache-event, mute/re-enable,
disposal, policy-rejection and unsupported paths. Test viewport 390×844,
DPR1, Chromium 131 / SwiftShader. Browser lifecycle events were simulated,
not Android system suspend. This is not evidence of listening preference,
real Android performance, or real speaker audibility.
