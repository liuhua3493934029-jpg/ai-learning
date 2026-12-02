/* Run: CHROMIUM_PATH=/path/to/chromium node tests/space-smoke.cjs
   Omit CHROMIUM_PATH when using Playwright's installed Chromium. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '..');

(async () => {
  const files = {'/':'index.html', '/index.html':'index.html', '/space.css':'space.css', '/space.js':'space.js', '/space-worlds.js':'space-worlds.js', '/terrain.css':'terrain.css', '/terrain.js':'terrain.js', '/weft.css':'weft.css', '/weft.js':'weft.js','/form.css':'form.css','/form.js':'form.js','/form-performance.css':'form-performance.css','/form-performance.js':'form-performance.js','/form-renderer.js':'form-renderer.js','/form-render-worker.js':'form-render-worker.js'};
  for (const file of fs.readdirSync(path.join(root, 'space-assets'))) files['/space-assets/' + file] = 'space-assets/' + file;
  const manifest = require('../space-world-assets/catalog.json');
  for (const file of ['space-worlds/kingdom.js', 'space-worlds/cell.js', 'space-worlds/vendor/three-gltf.min.js', 'space-world-assets/catalog.json',
    'space-worlds/comic.js', 'space-worlds/comic.css', 'comic-assets/bridge/phone-offer.json',
    ...['wide', 'portrait', 'landscape'].map(name => 'comic-assets/bridge/phone-' + name + '.mp4'),
    'comic-assets/art/roofs.webp', 'comic-assets/art/rooftop-courier.webp', 'comic-assets/art/phone-wallpaper.webp',
    'comic-assets/audio/page.mp3', 'comic-assets/audio/wind.mp3',
    ...Object.values(manifest.worlds).flatMap(scene => Object.values(scene).flatMap(group => Object.values(group)))]) files['/' + file] = file;
  const server = http.createServer((request, response) => {
    const file = files[new URL(request.url, 'http://localhost').pathname];
    if (!file) { response.writeHead(404); response.end(); return; }
    response.setHeader('Content-Type', file.endsWith('.webp') ? 'image/webp' : file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.mp4') ? 'video/mp4' : 'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root, file)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--enable-unsafe-swiftshader']});
    const context = await browser.newContext({viewport: {width: 1280, height: 900}, acceptDownloads: true});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, options) {
        // Pixel assertions read a rendered frame after the browser presents it.
        if (type==='webgl' && this.id==='space-canvas') options={...options,preserveDrawingBuffer:true};
        return getContext.call(this,type,options);
      };
      window.testGraphics = {draws: 0, textures: 0, deletedTextures: 0, framebuffer: null, journey: -1, eye: [], ambience: 0, scenery: 0,
        wake: 0, peakWake: 0, cruiseFrames: 0, localEye: [], vistaTriangles: 0, arrivalTexture: '', air: [], walkers: []};
      const prototype = WebGLRenderingContext.prototype;
      const draw = prototype.drawArrays, texture = prototype.createTexture, bind = prototype.bindFramebuffer;
      const deleteTexture=prototype.deleteTexture;
      const locate = prototype.getUniformLocation, uniform = prototype.uniform1f, vector = prototype.uniform3fv;
      const two = prototype.uniform2f, four = prototype.uniform4f, matrix = prototype.uniformMatrix3fv;
      const fourVector = prototype.uniform4fv, jointPalettes = new WeakSet();
      const paintImage = CanvasRenderingContext2D.prototype.drawImage;
      const elements = prototype.drawElements, use = prototype.useProgram;
      const journeys = new WeakSet(), cameras = new WeakSet(), timers = new WeakSet(), scenery = new WeakSet();
      const trails = new WeakSet(), viewpoints = new WeakSet(), vistas = new WeakSet(), entries = new WeakSet();
      const viewBasis = new WeakSet(), walkerOrigins = new WeakSet();
      const sky = new WeakSet(), bodies = new WeakSet(), lenses = new WeakSet();
      const brushes=new WeakSet(), kingdomCenters=new WeakSet(), kingdomAxes=new WeakSet();
      const clouds = new WeakSet(), cloudCameras = new WeakSet(), cloudPrograms = new WeakSet();
      let currentProgram;
      prototype.drawArrays = function(...args) {
        if (!testGraphics.framebuffer) testGraphics.draws++;
        return draw.apply(this, args);
      };
      prototype.drawElements = function(...args) {
        if (scenery.has(currentProgram)) testGraphics.scenery += args[1];
        if (vistas.has(currentProgram)) testGraphics.vistaTriangles = args[1] / 3;
        return elements.apply(this, args);
      };
      prototype.useProgram = function(program) {
        currentProgram = program;
        return use.call(this, program);
      };
      prototype.createTexture = function(...args) { testGraphics.textures++; return texture.apply(this, args); };
      prototype.deleteTexture = function(value) {
        if (value) testGraphics.deletedTextures++;
        return deleteTexture.call(this,value);
      };
      CanvasRenderingContext2D.prototype.drawImage = function(source,...args) {
        if (source instanceof HTMLImageElement && source.src.includes('/space-assets/')) {
          testGraphics.arrivalTexture = source.src;
        }
        return paintImage.call(this,source,...args);
      };
      prototype.bindFramebuffer = function(target, value) { testGraphics.framebuffer = value; return bind.call(this, target, value); };
      prototype.getUniformLocation = function(program, name) {
        const location = locate.call(this, program, name);
        if (name === 'journey' && location) {
          journeys.add(location);
          sky.add(program);
        }
        if (name === 'cameraPosition' && location) cameras.add(location);
        if (name === 'ambience' && location) timers.add(location);
        if ((name === 'presence'||name==='brush') && location) scenery.add(program);
        if (name==='brush' && location) brushes.add(location);
        if (name==='kingdomOrigin' && location) kingdomCenters.add(location);
        if (name==='kingdomAxes' && location) kingdomAxes.add(location);
        if (name === 'trailTravel' && location) trails.add(location);
        if (name === 'siteEye' && location) viewpoints.add(location);
        if (name === 'entry' && location) entries.add(location);
        if (name === 'cloudSea' && location) {
          clouds.add(location);
          cloudPrograms.add(program);
        }
        if (name === 'cloudEye' && location && cloudPrograms.has(program)) cloudCameras.add(location);
        if (name === 'walkerOrigin' && location) walkerOrigins.add(location);
        if (name === 'jointPose[0]' && location) jointPalettes.add(location);
        if (name === 'viewBasis' && location) viewBasis.add(location);
        if (name === 'lens' && location) lenses.add(location);
        if (name === 'body' && location) bodies.add(location);
        if (name === 'roomMap' && location) vistas.add(program);
        return location;
      };
      prototype.uniform1f = function(location, value) {
        if (journeys.has(location)) {
          testGraphics.journey = value;
          testGraphics.scenery = 0;
          testGraphics.vistaTriangles = 0;
          testGraphics.walkers = [];
          testGraphics.joints = [];
          testGraphics.planet = null;
          testGraphics.cloud = 0;
          testGraphics.cloudGeometry=0;
          if (value > .15 && value < .86) testGraphics.cruiseFrames++;
        }
        if (timers.has(location)) testGraphics.ambience = value;
        return uniform.call(this, location, value);
      };
      prototype.uniform3fv = function(location, value) {
        if (cameras.has(location)) {
          testGraphics.eye = Array.from(value);
          if (sky.has(currentProgram)) testGraphics.orbitEye = testGraphics.eye;
        }
        if (lenses.has(location) && sky.has(currentProgram)) testGraphics.lens = Array.from(value);
        if (viewpoints.has(location)) testGraphics.localEye = Array.from(value);
        if (cloudCameras.has(location)) testGraphics.cloudAltitude = value[1];
        if (kingdomCenters.has(location)) testGraphics.kingdomCenter=Array.from(value);
        if (walkerOrigins.has(location)) testGraphics.walkers.push(Array.from(value));
        if (trails.has(location)) {
          testGraphics.wake = Math.hypot(...value);
          testGraphics.peakWake = Math.max(testGraphics.peakWake, testGraphics.wake);
        }
        return vector.call(this, location, value);
      };
      prototype.uniform2f = function(location, x, y) {
        if (clouds.has(location)) testGraphics.cloud = x;
        return two.call(this,location,x,y);
      };
      prototype.uniform4f = function(location, x, y, z, w) {
        if (entries.has(location)) testGraphics.air = [testGraphics.journey,x,z];
        if (bodies.has(location) && w>10) testGraphics.planet = [x,y,z,w];
        if (brushes.has(location) && x===3) {
          testGraphics.cloudGeometry=Math.max(testGraphics.cloudGeometry,y);
          const up=testGraphics.kingdomUp, center=testGraphics.kingdomCenter, camera=testGraphics.eye;
          testGraphics.cloudAltitude=up.reduce((sum,axis,i)=>sum+axis*(camera[i]-center[i]),0)/up.reduce((sum,v)=>sum+v*v,0);
        }
        return four.call(this,location,x,y,z,w);
      };
      prototype.uniform4fv = function(location, value) {
        if (jointPalettes.has(location)) testGraphics.joints.push(Array.from(value));
        return fourVector.call(this,location,value);
      };
      prototype.uniformMatrix3fv = function(location, transpose, value) {
        if (kingdomAxes.has(location)) testGraphics.kingdomUp=Array.from(value).slice(3,6);
        if (viewBasis.has(location)) {
          testGraphics.gaze = value[7];
          if (sky.has(currentProgram)) testGraphics.orbitBasis = Array.from(value);
        }
        return matrix.call(this,location,transpose,value);
      };
    });
    const url = `http://127.0.0.1:${server.address().port}`;
    await page.goto(url);
    assert.equal(await page.locator('#pct').textContent(), '30%');
    for (const [tab, count] of Object.entries({core:10, optional:6, archive:4, skipped:2, all:22})) {
      await page.locator(`[data-tab="${tab}"]`).click();
      assert.equal(await page.locator('#courses .card').count(), count);
    }
    assert.equal(await page.locator('#courses a[target="_blank"][rel="noopener noreferrer"]').count(), 22);
    await page.locator('[data-tab=core]').click();
    await page.locator('[data-course-id=old-5] [data-action=toggle]').click();
    assert.equal(await page.locator('#pct').textContent(), '40%');
    await page.reload();
    assert.equal(await page.locator('#pct').textContent(), '40%');
    // Legacy indexes migrate independently of the visual preference.
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('ai_learning_tracker_v1', '[0,1,2,3,5,13]');
    });
    await page.reload();
    const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('ai_learning_tracker_v2')).statuses);
    assert.equal(migrated['old-6'], 'done');
    assert.equal(migrated['old-4'], 'skip');
    assert.equal(migrated['old-14'], 'skip');
    assert.equal(await page.locator('#pct').textContent(), '40%');
    const downloadEvent = page.waitForEvent('download');
    await page.locator('#export').click();
    const download = await downloadEvent;
    const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.equal(backup.version, 2);
    await page.locator('.backup-details summary').click();
    await page.locator('#reset').click();
    await page.locator('#confirm-reset').click();
    assert.equal(await page.locator('#pct').textContent(), '30%');
    async function importProgress(text) {
      await page.locator('#file').setInputFiles({name:'progress.json', mimeType:'application/json', buffer:Buffer.from(text)});
      await page.waitForFunction(() => document.getElementById('file').value === '');
    }
    await importProgress(JSON.stringify(backup));
    assert.equal(await page.locator('#pct').textContent(), '40%');
    await importProgress('{invalid');
    assert.equal(await page.locator('#pct').textContent(), '40%');
    // Space begins on a usable course, including its original actions.
    await page.evaluate(() => scrollTo({top:0, behavior:'instant'}));
    await page.locator('[data-theme-choice=space]').click();
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.waitForFunction(() => document.documentElement.dataset.spaceReady === 'true');
    assert.equal(await page.getAttribute('html', 'data-renderer'), 'webgl');
    await page.reload();
    assert.equal(await page.getAttribute('html', 'data-theme'), 'space');
    await page.waitForFunction(() => document.documentElement.dataset.spaceReady === 'true');
    const resources = await page.evaluate(() => testGraphics.textures);
    assert.ok(resources > 0);
    assert.equal(await page.locator('#courses [aria-current=true]').getAttribute('data-course-id'), 'old-1');
    assert.ok(await page.locator('[data-course-id=old-1] .link').evaluate(link => {
      const rect = link.getBoundingClientRect();
      return rect.top > 0 && rect.bottom < innerHeight;
    }));
    const eyeAtDeparture = await page.evaluate(() => testGraphics.eye);
    const courseAnchors = await page.locator('#courses .card').evaluateAll(cards => cards.map(card => {
      return scrollY + card.getBoundingClientRect().top;
    }));
    await page.mouse.move(1024, 520);
    const leg = courseAnchors[1] - courseAnchors[0];
    assert.ok(leg > 900 * 1.26, 'a vertical gesture traverses a longer interplanetary leg');
    const wheelDistance = Math.round(leg * .39);
    const wheelStop = wheelDistance / leg;
    const waitAt = target => page.waitForFunction(value => Math.abs(testGraphics.journey - value) < .00002, target);
    await page.mouse.wheel(0, wheelDistance);
    await waitAt(wheelStop);
    assert.equal(await page.locator('#space-course-position').textContent(), '01 / 10');
    const eyeInFlight = await page.evaluate(() => testGraphics.eye);
    assert.ok(eyeInFlight[2] - eyeAtDeparture[2] > 26 &&
      Math.hypot(eyeInFlight[0] - eyeAtDeparture[0], eyeInFlight[1] - eyeAtDeparture[1]) > 3,
      'the camera traverses a deep route and changes course on the way out');
    assert.equal(await page.locator('#space-flight-stage').textContent(), '绕入引导环');
    assert.equal(await page.locator('#space-flight-leg').textContent(), '01 → 02');
    assert.equal(await page.locator('#courses [aria-current=true]').count(), 0);
    const rings = await page.evaluate(() => testGraphics.scenery);
    assert.ok(rings > 1500, 'the guidance rings are drawn in real 3D during the spiral');
    for (const id of ['old-1', 'old-2']) {
      assert.equal(await page.locator(`[data-course-id=${id}] h3`).evaluate(title =>
        getComputedStyle(title.closest('.space-transmission') || title).opacity), '0',
        'course text waits while the camera is cruising');
    }
    await page.mouse.wheel(0, -wheelDistance);
    await waitAt(0);
    assert.deepEqual(await page.evaluate(() => testGraphics.eye), eyeAtDeparture, 'reversing the wheel retraces world position');
    await page.evaluate(() => { testGraphics.cruiseFrames = 0; });
    await page.mouse.wheel(0, Math.round(leg));
    await waitAt(Math.round(leg) / leg);
    assert.ok((await page.evaluate(() => testGraphics.cruiseFrames)) >= 3,
      'a sharp full-leg wheel impulse still travels through several camera poses');
    await page.mouse.wheel(0, -Math.round(leg));
    await waitAt(0);

    await page.locator('#space-next').click();
    await page.waitForFunction(() => testGraphics.journey > .12 && testGraphics.journey < .8);
    await page.mouse.move(1024, 520);
    await page.mouse.wheel(0, -Math.ceil(leg));
    await waitAt(0);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => scrollY), 0, 'wheel input cancels an in-progress button flight');

    await page.mouse.wheel(0, wheelDistance);
    await waitAt(wheelStop);
    assert.deepEqual(await page.evaluate(() => testGraphics.eye), eyeInFlight);

    const seek = progress => {
      const from = Math.floor(progress);
      const start = courseAnchors[from], end = courseAnchors[from + 1];
      return page.evaluate(top => scrollTo({top, behavior: 'instant'}), start + (end - start) * (progress % 1));
    };
    const travel = Math.round(leg * .024);
    const cruiseEnd = (wheelDistance + travel * 6) / leg;
    async function resetWake() {
      await seek(wheelStop);
      await waitAt(wheelStop);
      await page.waitForFunction(() => testGraphics.wake === 0);
      await page.evaluate(() => { testGraphics.peakWake = 0; });
    }
    await resetWake();
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, travel);
      await page.waitForTimeout(100);
    }
    await waitAt(cruiseEnd);
    const slowWake = await page.evaluate(() => testGraphics.peakWake);
    await resetWake();
    await page.mouse.wheel(0, travel * 6);
    await waitAt(cruiseEnd);
    assert.ok(await page.evaluate(slow => testGraphics.peakWake > slow + .35, slowWake),
      'one fast wheel gesture produces a stronger flight wake than the same travel at a measured pace');
    await seek(.80);
    await page.waitForFunction(() => testGraphics.journey > .79 && testGraphics.journey < .81);
    assert.equal(await page.locator('#space-flight-stage').textContent(), '驶入环廊');
    assert.equal(await page.locator('[data-course-id=old-2] .space-transmission').evaluate(surface =>
      getComputedStyle(surface).opacity), '0');
    assert.ok(await page.evaluate(() => testGraphics.localEye[2] < -5.2), 'the viewpoint first sees the station through its gate');
    await seek(.974);
    await page.waitForFunction(() => testGraphics.journey > .97);
    assert.ok((await page.evaluate(() => testGraphics.eye[2])) - eyeAtDeparture[2] > 110);
    assert.ok(await page.evaluate(() => testGraphics.localEye[2] > -5.2), 'the viewpoint subsequently crosses the same fixed gate');
    assert.ok(await page.locator('[data-course-id=old-2] h3').evaluate(title => {
      return Number(getComputedStyle(title.closest('.space-transmission')).opacity) > .96 &&
        title.getBoundingClientRect().top > 135;
    }), 'the destination title resolves inside the reading area near docking');
    async function assertRoom(position, id, place) {
      await seek(position);
      await waitAt(position);
      await page.waitForFunction(type => document.documentElement.dataset.spaceRoom === type,place);
      assert.equal(await page.getAttribute('html','data-space-room'), place);
      assert.match(await page.evaluate(() => testGraphics.arrivalTexture), new RegExp(place+'(\\.webp|-portrait)'));
      assert.ok(await page.evaluate(() => testGraphics.vistaTriangles > 500), 'the destination uses a projected depth mesh');
      assert.equal(await page.locator(`#courses [aria-current=true][data-course-id=${id}]`).getAttribute('data-space-place'), place);
      assert.ok(await page.locator(`[data-course-id=${id}] .space-transmission .link`).isVisible());
    }
    await assertRoom(1,'old-2','station');
    const airAt = async phase => {
      await seek(phase);
      await page.waitForFunction(value => Math.abs(testGraphics.air[0] - value) < .0008,phase);
    };
    const readScene = async () => {
      const snapshot = await page.waitForFunction(()=>{
        const gl=document.getElementById('space-canvas').getContext('webgl');
        const pixel=new Uint8Array(4), samples=[];
        for (const u of [.045,.19,.34,.50,.66,.81,.955]) for (const v of [.045,.19,.34,.50,.66,.81,.955]) {
          gl.readPixels(Math.floor(u*gl.drawingBufferWidth),Math.floor(v*gl.drawingBufferHeight),
            1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          samples.push(Array.from(pixel.slice(0,3)));
        }
        // The adaptive canvas can resize one frame before the scene is repainted.
        return samples.some(rgb=>rgb.some(Boolean))?samples:false;
      },null,{timeout:5000});
      const samples=await snapshot.jsonValue();
      await snapshot.dispose();
      return samples;
    };
    await airAt(1.521);
    assert.equal(await page.locator('#space-flight-stage').textContent(), '接近星球');
    const planetAt = async phase => {
      await airAt(phase);
      return page.evaluate(() => {
        const {planet,orbitEye,orbitBasis,lens,air}=testGraphics;
        const radius=planet[3], delta=orbitEye.map((axis,i)=>planet[i]-axis);
        const centerDistance=Math.hypot(...delta);
        let coverage=0;
        for (let y=0;y<20;y++) for (let x=0;x<30;x++) {
          const u=((x+.5)/15-1)*lens[2]*innerWidth/innerHeight-lens[0];
          const v=((y+.5)/10-1)*lens[2]-lens[1];
          const depth=delta.reduce((sum,d,i)=>sum+d*(orbitBasis[i]*u+orbitBasis[i+3]*v+orbitBasis[i+6]),0);
          if (depth>0 && centerDistance**2-depth**2/(1+u*u+v*v)<=radius**2) coverage++;
        }
        return {coverage:coverage/600,height:air[2],shell:radius*.19,air:air[1]};
      });
    };
    const far = await planetAt(1.497);
    const limb = await planetAt(1.625);
    const entry = await planetAt(1.644);
    assert.ok(far.coverage<.70 && far.air===0 && limb.coverage>.95 && limb.air===0 && limb.height>limb.shell &&
      entry.height<entry.shell && entry.coverage>.95 && entry.air>.12,
      'the globe fills the view before visible extinction begins inside its atmospheric shell');
    const lightAt = async phase => {
      await airAt(phase);
      await page.waitForTimeout(200);
      return (await readScene()).map(rgb=>Math.min(...rgb));
    };
    const average = samples=>samples.reduce((sum,value)=>sum+value,0)/samples.length;
    const clearSky = await lightAt(1.625);
    const firstHaze = await lightAt(1.645);
    const brightening = await lightAt(1.654);
    const levels=[clearSky,firstHaze,brightening].map(average);
    assert.ok(levels[1]>levels[0]+3 && levels[2]>levels[1]+26 && levels[2]<248 &&
      [0,6,42,48].filter(i=>brightening[i]>firstHaze[i]+12).length>=3,
      'the atmosphere brightens the view progressively ('+levels.map(value=>value.toFixed(1)).join(' → ')+')');
    await airAt(1.668);
    const betweenDecks = await page.evaluate(() => testGraphics.air[2]);
    assert.ok(betweenDecks < entry.height && betweenDecks > entry.shell*.76,
      'the camera descends through the cloud bank in three-dimensional space');
    assert.equal(await page.locator('#space-flight-stage').textContent(), '穿过外层大气');
    const wrapped = await lightAt(1.668);
    assert.ok(wrapped.every(light=>light>=219),'the atmospheric medium envelopes the whole view');
    const storyPhase = approach=>2-.68*(1-approach);
    const stageAt = async (approach, stage) => {
      const position=storyPhase(approach);
      await seek(position);
      await page.waitForFunction(value => Math.abs(testGraphics.journey-value)<.0008,position);
      assert.equal(await page.locator('#space-flight-stage').textContent(),stage);
    };
    const cloudState = () => page.evaluate(() => ({eye:testGraphics.orbitEye,height:testGraphics.cloudAltitude,cloud:testGraphics.cloud,deck:testGraphics.cloudGeometry}));
    const distance = (a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    const landscape = pixels=>pixels.filter(([r,g,b])=>g>r+6&&g>b+6).length;
    await stageAt(.571,'越过云海');
    const firstGlide = await cloudState();
    await stageAt(.607,'越过云海');
    const lastGlide = await cloudState();
    await page.waitForTimeout(200);
    const sea = await readScene();
    assert.ok(firstGlide.deck>.95 && firstGlide.height>20 && lastGlide.height>19 &&
      distance(firstGlide.eye,lastGlide.eye)>.8 && landscape(sea)<4 &&
      sea.filter(([r,g,b])=>r>151&&g>173&&b>187).length>=13,
      'a bright cloud sea stretches below the moving camera before the dive');
    await stageAt(.647,'俯冲穿云');
    const inside = await cloudState();
    await page.waitForTimeout(200);
    assert.ok(inside.cloud>.17 && inside.height>13 && inside.height<18 &&
      average((await readScene()).map(rgb=>Math.min(...rgb)))<average(wrapped)-20,
      'the camera travels inside the cloud sea while the color and lighting remain visible');
    await stageAt(.701,'高空俯瞰山谷');
    await page.waitForTimeout(210);
    const revealed = await cloudState();
    const visibleGround=landscape(await readScene());
    assert.ok(revealed.cloud<.04 && visibleGround>=6,
      'the village gradually becomes visible underneath the cloud deck ('+visibleGround+' terrain samples, '+revealed.cloud+' cloud presence)');
    const reverseDive=storyPhase(.630);
    await page.mouse.wheel(0,Math.round((courseAnchors[2]-courseAnchors[1])*(reverseDive-storyPhase(.701))));
    await page.waitForFunction(target => Math.abs(testGraphics.journey-target)<.0008,reverseDive);
    assert.equal(await page.locator('#space-flight-stage').textContent(), '穿云爬升');
    await airAt(1.668);
    assert.ok(Math.abs((await page.evaluate(() => testGraphics.air[2])) - betweenDecks) < .03,
      'the same atmosphere can be retraced in reverse');
    const note = page.locator('[data-course-id=old-3] .space-transmission');
    const villageFrames = {};
    for (const [key,approach,stage] of [['dive',.720,'俯冲进镇'],['lane',.747,'低飞穿过街巷'],
      ['front',.781,'穿过工坊并滚转'],['inverted',.792,'穿过工坊并滚转'],['exit',.812,'出窗越过屋顶'],
      ['sight',.822,'掠过屋顶锁定城堡'],['gate',.834,'飞入城堡'],['held',.845,'王座厅加冕'],['raised',.856,'王座厅加冕'],['crowned',.882,'王座厅加冕'],
      ['rear',.903,'从王座后方穿窗'],['wall',.922,'侧倾掠过城墙'],['left',.938,'让村民先过街'],
      ['right',.949,'让村民先过街'],['pass',.957,'转入另一条街道'],['climb',.968,'抬升至观测屋侧窗'],
      ['window',.977,'穿过侧窗'],['study',.986,'进入书房']]) {
      await stageAt(approach,stage);
      assert.equal(await note.evaluate(surface=>getComputedStyle(surface).opacity),'0');
      villageFrames[key]=await page.evaluate(()=>{
        const {eye,walkers,joints,orbitBasis,orbitEye,lens,kingdomUp}=testGraphics;
        const relative=walkers[0]?.map((value,i)=>value-orbitEye[i]);
        const dot=(offset)=>relative.reduce((sum,value,i)=>sum+value*orbitBasis[i+offset],0);
        const actorX=relative ? (dot(0)/dot(6)+lens[0])/(lens[2]*innerWidth/innerHeight) : null;
        const tilt=offset=>kingdomUp.reduce((sum,v,i)=>sum+v*orbitBasis[offset+i],0);
        return {eye,figures:walkers,joints,roll:Math.atan2(tilt(0),tilt(3)),actorX};
      });
      const indices = stage === '进入书房' ? 750 : 1800;
      assert.ok(await page.evaluate(count => testGraphics.scenery > count && !testGraphics.vistaTriangles,indices),
        'the town, window and room are parts of the same modeled site');
      if (key === 'lane') {
        await page.waitForFunction(() => testGraphics.walkers.length>=1);
        const pedestrians=await page.evaluate(()=>testGraphics.walkers);
        await page.waitForFunction(({before,p})=>Math.abs(testGraphics.journey-p)<.002 &&
          testGraphics.walkers.some((position,i)=>before[i] &&
            Math.hypot(...position.map((value,j)=>value-before[i][j]))>.025),{before:pedestrians,p:storyPhase(approach)});
      }
    }
    const roomGaze = await page.evaluate(() => testGraphics.gaze);
    const {front,inverted,exit,left,right,pass,rear,raised}=villageFrames;
    const [held,lifted,crowned]=[villageFrames.held,raised,villageFrames.crowned].map(frame=>frame.figures);
    assert.ok(Math.abs(front.roll)>.45 && Math.abs(front.roll)<1.45 &&
      Math.abs(inverted.roll)>2.6 && Math.abs(exit.roll)<.27 &&
      distance(front.eye,inverted.eye)>.86 && distance(inverted.eye,exit.eye)>1,
      'the shuttle moves through the building while its camera rolls and levels outside');
    assert.ok(left.actorX<0 && right.actorX>0 && Math.abs(left.actorX)<.7 && right.actorX<.7 &&
      distance(left.figures[0],right.figures[0])>.70 && distance(left.eye,right.eye)>.6 &&
      distance(right.eye,pass.eye)>1.3,
      'the crossing walker moves across the frame while the shuttle continues forward and passes behind');
    assert.ok(held?.length===3 && lifted?.length===3 && crowned?.length===3 && raised.joints.length===2 &&
      distance(held[0],crowned[0])<.001 && lifted[2][1]>held[2][1]+.10 && lifted[2][1]>crowned[2][1]+.06,
      'the princess raises and sets the modeled crown over the seated king');
    const neutral=villageFrames.held.joints[0], bowed=villageFrames.crowned.joints[0];
    assert.ok(neutral.some((_value,i)=>i%8===0 &&
      Math.abs(neutral.slice(i,i+4).reduce((dot,q,j)=>dot+q*bowed[i+j],0))<.99),
      'the seated king changes pose on the original skeleton');
    assert.ok(distance(villageFrames.lane.eye,raised.eye)>5 &&
      distance(raised.eye,rear.eye)>1.3 && distance(rear.eye,pass.eye)>4,
      'the camera travels across town, passes through the rear window and returns to a different street');
    const crownReturn = Math.round((courseAnchors[2]-courseAnchors[1])*(storyPhase(.986)-storyPhase(.856)));
    await page.mouse.wheel(0,-crownReturn);
    await page.waitForFunction(()=>Math.abs(testGraphics.journey-1.902)<.0014 && testGraphics.walkers.length===3);
    assert.ok(distance(lifted[2],await page.evaluate(()=>testGraphics.walkers[2]))<.035,
      'reverse scrolling retraces the same crown pose');
    await seek(2);
    await waitAt(2);
    assert.equal(await page.getAttribute('html','data-space-room'),'settlement');
    assert.equal(await page.locator('#courses [aria-current=true]').getAttribute('data-course-id'),'old-3');
    assert.ok(await page.evaluate(before => testGraphics.gaze < before-.24 && !testGraphics.vistaTriangles,roomGaze),
      'the camera lowers its gaze to the physical notebook without drawing a backdrop');
    assert.ok(await note.locator('.link').evaluate(link=>{
      const rect=link.getBoundingClientRect();
      const paper = getComputedStyle(link.closest('.space-transmission'));
      return paper.opacity==='1' && paper.transform==='none' &&
        link.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    }), 'the notebook contains the usable course link');
    await page.waitForTimeout(320);
    assert.ok(await page.locator('#space-canvas').evaluate(canvas=>{
      const gl=canvas.getContext('webgl'), sample=new Uint8Array(4);
      gl.readPixels(Math.floor(gl.drawingBufferWidth*.23),Math.floor(gl.drawingBufferHeight*.44),
        1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
      return sample[0]>100 && sample[1]>100 && canvas.width===innerWidth && canvas.height===innerHeight;
    }), 'the parked notebook still has a readable page when drawing pauses');
    await seek(2.46);
    await page.waitForFunction(() => testGraphics.journey > 2.44 && testGraphics.journey < 2.48);
    assert.equal(await page.locator('#space-flight-stage').textContent(), '穿行碎石峡');
    const canyon = await page.evaluate(() => testGraphics.scenery);
    assert.ok(canyon > 1500 && canyon !== rings, 'the canyon uses a different route mesh');
    await assertRoom(3,'old-5','cabin');
    for (const [tab,id,carrier] of [
      ['core','new-eval','chart'],['optional','new-smol','terminal'],['archive','old-9','slate']
    ]) {
      await page.locator(`[data-tab=${tab}]`).click();
      await page.waitForFunction(id=>document.querySelector(`[data-course-id=${id}][data-space-place]`),id);
      await page.locator('#space-route').evaluate((slider,id)=>{
        const cards=[...document.querySelectorAll('#courses [data-course-id]')];
        slider.value=cards.findIndex(card=>card.dataset.courseId===id);
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      },id);
      await page.waitForFunction(id=>document.querySelector('#courses [data-space-docked]')?.dataset.courseId===id,id);
      const destination=page.locator(`[data-course-id=${id}][data-space-docked]`);
      assert.equal(await destination.getAttribute('data-space-carrier'),carrier);
      assert.ok(await destination.locator('.link').evaluate(link=>{
        const {x,y,width,height}=link.getBoundingClientRect();
        return link.contains(document.elementFromPoint(x+width/2,y+height/2));
      }), 'the landing leaves the original course action on the carrier');
    }
    await page.locator('[data-tab=core]').click();
    await waitAt(0);
    await seek(3);
    await waitAt(3);
    await seek(wheelStop);
    await waitAt(wheelStop);
    assert.equal(await page.locator('#space-flight-leg').textContent(), '02 → 01');

    await page.locator('#space-next').evaluate(button => {
      button.click();
      button.click();
      button.click();
    });
    await page.locator('.space-world-phone').waitFor();
    assert.equal(await page.locator('.space-world-title').textContent(), 'Agent Skills with Anthropic');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => Math.abs(testGraphics.journey - 3) < .01);
    assert.equal(await page.locator('#space-course-position').textContent(), '04 / 10');
    assert.equal(await page.locator('#courses [aria-current=true]').getAttribute('data-course-id'), 'old-5');
    await page.locator('#space-prev').click();
    await page.waitForFunction(() => Math.abs(testGraphics.journey - 2) < .01);
    await page.locator('[data-tab=optional]').click();
    await page.waitForFunction(() => document.getElementById('space-route').max === '5');
    await page.locator('#space-resume').click();
    await page.locator('.space-world-phone').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('#courses [aria-current=true]')?.dataset.courseId === 'old-5');
    await waitAt(3);
    await page.waitForTimeout(350);
    const parked = await page.evaluate(() => testGraphics.draws);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => testGraphics.draws), parked, 'the hidden sky rests inside a room');
    await seek(0);
    await waitAt(0);
    const docked = await page.evaluate(() => ({eye: testGraphics.eye, time: testGraphics.ambience}));
    await page.waitForFunction(time => testGraphics.ambience > time + .16, docked.time);
    assert.deepEqual(await page.evaluate(() => testGraphics.eye), docked.eye, 'ambient motion keeps the docked camera and course steady');

    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForTimeout(250);
    const staticDraws = await page.evaluate(() => testGraphics.draws);
    await page.evaluate(() => scrollTo({top:1400, behavior:'instant'}));
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => testGraphics.draws), staticDraws, 'reduced motion must not repaint on scroll');
    await page.evaluate(() => {
      const course = document.querySelector('[data-course-id=old-5]');
      scrollTo({top:course.getBoundingClientRect().top + scrollY - 100, behavior:'instant'});
    });
    const course = page.locator('[data-course-id=old-5]');
    const top = (await course.boundingBox()).y;
    const texturesBeforeSwitch=await page.evaluate(() => testGraphics.textures);
    assert.equal(await page.evaluate(() => testGraphics.textures-testGraphics.deletedTextures),resources,
      'the first kingdom releases its atlas when the route returns to the hub');
    await page.locator('[data-theme-choice=classic]').click();
    assert.ok(Math.abs((await course.boundingBox()).y - top) < 3);
    await page.locator('[data-theme-choice=space]').click();
    assert.ok(Math.abs((await course.boundingBox()).y - top) < 3);
    assert.equal(await page.evaluate(() => testGraphics.textures), texturesBeforeSwitch,
      'returning to the shared sky reuses its graphics resources');
    const scroll = await page.evaluate(() => scrollY);
    await page.locator('[data-theme-choice=space]').click();
    assert.equal(await page.evaluate(() => scrollY), scroll);
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width, height:844});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    // Losing the graphics context does not affect the learning UI or data.
    await page.evaluate(() => {
      window.contextExtension = document.querySelector('canvas').getContext('webgl').getExtension('WEBGL_lose_context');
      contextExtension.loseContext();
    });
    await page.waitForFunction(() => document.documentElement.dataset.renderer === 'fallback');
    assert.equal(await page.locator('#pct').textContent(), '40%');
    await page.waitForTimeout(100);
    await page.evaluate(() => contextExtension.restoreContext());
    await page.waitForFunction(() => document.documentElement.dataset.renderer === 'webgl');
    const unavailable = await browser.newPage();
    await unavailable.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
      localStorage.setItem('ai_learning_visual_theme', 'space');
    });
    await unavailable.goto(url);
    await unavailable.waitForFunction(() => document.documentElement.dataset.renderer === 'fallback');
    await unavailable.locator('#space-next').click();
    await unavailable.waitForFunction(() => document.getElementById('space-course-position').textContent === '02 / 10');
    await unavailable.locator('[data-course-id=old-5] [data-action=toggle]').click();
    assert.equal(await unavailable.locator('#pct').textContent(), '40%');
    await unavailable.close();

    const touchContext = await browser.newContext({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});
    const touch = await touchContext.newPage();
    touch.on('pageerror', error => errors.push(error.message));
    await touch.goto(url + '?theme=space');
    await touch.waitForFunction(() => document.getElementById('space-course-position').textContent === '01 / 10');
    await touch.waitForFunction(() => document.documentElement.dataset.spaceReady === 'true');
    await touch.locator('#space-next').tap();
    await touch.waitForFunction(() => scrollY > 115);
    await touch.setViewportSize({width:390, height:859});
    await touch.waitForFunction(() => {
      const card = document.querySelector('#courses [data-space-docked][data-course-id=old-2]');
      return card && Math.abs(card.getBoundingClientRect().top) < 2;
    });
    await touch.evaluate(() => scrollTo({top:0,behavior:'instant'}));
    await touch.waitForFunction(() => document.querySelector('#courses [data-space-docked]')?.dataset.courseId === 'old-1');
    const start = await touch.evaluate(() => scrollY);
    const touchSession = await touchContext.newCDPSession(touch);
    const finger = (type, y) => touchSession.send('Input.dispatchTouchEvent', {
      type, touchPoints: y === undefined ? [] : [{x:185, y}]
    });
    await finger('touchStart', 690);
    for (const y of [650, 600, 520, 440, 350, 270, 185, 120]) await finger('touchMove', y);
    await finger('touchEnd');
    await touch.waitForFunction(top => scrollY > top + 280, start);
    await touch.waitForFunction(() => !document.getElementById('space-flight').hidden ||
      document.getElementById('space-course-position').textContent !== '01 / 10');
    assert.equal(await touch.locator('#courses .card').count(), 10);
    await touchContext.close();

    // Third theme: the contour survey must switch, persist, redraw and fit every width.
    await page.setViewportSize({width: 1280, height: 844});
    await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
    await page.locator('[data-theme-choice=terrain]').click();
    assert.equal(await page.getAttribute('html', 'data-theme'), 'terrain');
    assert.ok(await page.locator('.terrain-map').isVisible());
    assert.equal(await page.locator('.theme-switch button').count(), 5);
    assert.equal(await page.getAttribute('meta[name=theme-color]', 'content'), '#e4e4da');
    assert.equal(await page.locator('.terrain-map').evaluate(node => node.getBoundingClientRect().height > 150), true);
    const canvasInk = await page.evaluate(() => {
      const canvas = document.getElementById('terrain-canvas');
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let painted = 0;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) painted++;
      return painted;
    });
    assert.ok(canvasInk > 10000, 'contour canvas must actually be drawn');
    const surveyBefore = await page.evaluate(() => document.getElementById('terrain-canvas').toDataURL().length);
    await page.locator('[data-course-id=new-spec] [data-action=toggle]').click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator('#pct').textContent(), '50%');
    assert.equal(await page.locator('#terrain-legend').textContent(), '已学 50 / 100');
    assert.match(await page.locator('#terrain-pin-label').textContent(), /50%/);
    const surveyAfter = await page.evaluate(() => document.getElementById('terrain-canvas').toDataURL().length);
    assert.notEqual(surveyBefore, surveyAfter, 'progress must redraw the survey');
    await page.reload();
    assert.equal(await page.getAttribute('html', 'data-theme'), 'terrain');
    assert.ok(await page.locator('.terrain-map').isVisible());
    assert.equal(await page.locator('#pct').textContent(), '50%');
    // Reading position survives switching away and back.
    await page.evaluate(() => {
      const course = document.querySelector('[data-course-id=old-5]');
      scrollTo({top: course.getBoundingClientRect().top + scrollY - 100, behavior: 'instant'});
    });
    const terrainTop = (await page.locator('[data-course-id=old-5]').boundingBox()).y;
    const themePainted = () => page.evaluate(() =>
      new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.locator('[data-theme-choice=classic]').click();
    await themePainted();
    assert.equal(await page.locator('.terrain-map').isVisible(), false);
    assert.ok(Math.abs((await page.locator('[data-course-id=old-5]').boundingBox()).y - terrainTop) < 3);
    await page.locator('[data-theme-choice=terrain]').click();
    await themePainted();
    assert.ok(Math.abs((await page.locator('[data-course-id=old-5]').boundingBox()).y - terrainTop) < 3);
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({width, height: 844});
      await page.waitForTimeout(120);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `terrain overflows at ${width}px`);
    }
    // At zero progress the pin still has a place to stand: the coast, labelled as the foot.
    await page.setViewportSize({width: 1280, height: 844});
    await page.evaluate(() => localStorage.setItem('ai_learning_tracker_v2', JSON.stringify({version: 2, statuses: {'old-1': 'todo', 'old-2': 'todo', 'old-3': 'todo'}})));
    await page.reload();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#pct').textContent(), '0%');
    assert.equal(await page.locator('#terrain-pin').isVisible(), true);
    assert.match(await page.locator('#terrain-pin-label').textContent(), /山脚/);
    assert.deepEqual(errors, []);
    console.log('PASS: course swipe and wheel input, shared scroll transitions, rapid navigation, idle drawing, progress, migration, backups, theme persistence, reading anchors, responsive layout and WebGL fallback/recovery.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exit(1); });
