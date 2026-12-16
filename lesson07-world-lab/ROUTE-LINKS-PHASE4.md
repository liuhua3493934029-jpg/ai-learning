# Phase 4 · Future City to Salt Road freight

One cobalt case with yellow bands and a red label rides the existing 星盘快车
from its existing future-city stop to the salt-road stop. A cantilever lifts
it off the teal dispatch well onto the real middle coach; after the exact
7.916 s outbound leg, the sandstone terminal lowers it into its receiving
well. It stays on show for a few seconds and then the well closes. Watch the
east edge of Future City, follow the short curved rail, then look by the
oasis. The round trip takes 23.831 s; no UI marker, added train, changed stops,
or delay to another feature. No tracking, economy, or collection state.

Connect in `dist/life/index.js`:

```js
import {routeLinkScenes} from './route-links.js';
// Add ...routeLinkScenes(options.rails) to the world-life scenes array.
```

The lifecycle uses the stage-3 train's timetable, epoch and clearances, so it
continues on the common clock even off camera. Crate transforms use the real
middle coach's un-reversed railway frame, not the locomotive's seat camera.
The two small fixed handling rigs and moving load share the existing box
pool; no standalone animation loop, per-frame raycasting, network resources,
or new draw call. Tested total incremental peak ~1k submitted triangles;
the moving crate is six boxes at close range, less far away.

Checks (run after `sh build.sh`):

- `node checks/phase4-route-links.mjs`: 24 time samples / sec, two train
  trips; exactly one matching payload stage; lift/lower only during existing
  station wait; mounted pose exact vs real fleet object; placement clearance
  in the real scene and beyond-horizon sleep.
- `node checks/phase4-route-links.cjs`: Playwright + Chromium, 390×844 and
  900×690. Loads the real atlas, checks actual package continuity and renders
  four phases, including the usual guide views. Test-only fixture can freeze
  the common clock and aim an orbit for screenshots; it is not shipped in the
  atlas. Inspection used Chromium 131 / SwiftShader, not an Android phone.
  The animated rigs read as small details at guide distance. The color-coded
  case itself is best viewed by zooming over the route; human discovery rate
  was not measured.
