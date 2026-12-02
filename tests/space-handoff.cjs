/* CHROMIUM_PATH=/usr/bin/chromium COMIC_REVIEW_DIR=/tmp/comic-check node tests/space-handoff.cjs */
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const reader = '.space-world-phone';
const stage = '.comic-world';
const initial = stage + '[open][data-page="1"][data-phase="settled"]';
const store = 'ai_learning_tracker_v2';
const output = process.env.COMIC_REVIEW_DIR;

function watchTransfer() {
  window.transferAudit = [];
  let desktop;
  const started = performance.now();
  new MutationObserver(records => {
    for (const {target} of records) {
      if (!target.matches('.space-world[open], .comic-world[open]')) continue;
      const beat = target.dataset.beat || target.dataset.phase;
      if (beat === 'cover') continue;
      if (window.transferAudit.at(-1)?.beat === beat) continue;
      const sample = {beat, ms: performance.now()-started};
      if (beat === 'phone-approach') {
        sample.source = target.dataset.handset;
        sample.path = [];
        const element = target.querySelector('.space-world-phone');
        const capture = () => {
          if (target.dataset.beat !== 'phone-approach') return;
          const upright = element.hasAttribute('data-upright');
          const projection = new DOMMatrix(getComputedStyle(element).transform);
          const from = projection.transformPoint(new DOMPoint());
          const to = projection.transformPoint(new DOMPoint(upright ? 0 : element.offsetWidth,
            upright ? element.offsetHeight : 0));
          const dx = to.x / to.w - from.x / from.w;
          const dy = to.y / to.w - from.y / from.w;
          sample.path.push({ms:performance.now()-started, upright,
            angle:Math.atan2(dy,dx)*180/Math.PI, longEdge:Math.hypot(dx,dy)});
          requestAnimationFrame(capture);
        };
        requestAnimationFrame(capture);
      }
      if (beat === 'phone-covered') {
        const element = target.querySelector('.space-world-phone');
        const box = element.getBoundingClientRect();
        sample.glass = [box.left,box.top,box.right,box.bottom];
        sample.viewport = [innerWidth,innerHeight];
        sample.upright = element.hasAttribute('data-upright');
        const heading = element.querySelector('.space-world-title').firstChild;
        const firstLetter = new Range();
        firstLetter.setStart(heading,0);
        firstLetter.setEnd(heading,1);
        sample.titleLeft = firstLetter.getBoundingClientRect().left;
      }
      if (beat === 'app-exit') {
        const app = target.querySelector('.comic-phone-app');
        const icon = target.querySelector('.comic-phone-home [data-app="journal"]');
        sample.widths = [];
        const capture = () => {
          if (target.dataset.beat !== 'app-exit') return;
          const card = app.getBoundingClientRect();
          const spot = icon.getBoundingClientRect();
          sample.widths.push(Math.round(card.width));
          sample.distanceToIcon = Math.hypot(card.x + card.width/2 - spot.x - spot.width/2,
            card.y + card.height/2 - spot.y - spot.height/2);
          requestAnimationFrame(capture);
        };
        requestAnimationFrame(capture);
      }
      if (beat === 'phone-desktop') {
        desktop = target.querySelector('.comic-phone-home');
        sample.apps = desktop.querySelectorAll('.comic-app-grid .comic-app-icon').length;
        sample.photos = desktop.querySelector('img').naturalWidth;
        sample.appHidden = target.querySelector('.comic-phone-app').hidden;
        sample.realReader = target.querySelector('.comic-phone-app .space-world-phone') !== null;
      }
      if (beat === 'turning') {
        sample.sameDesktop = !!desktop && target.querySelector('.comic-paper-face .comic-phone-home') === desktop;
        sample.pageAtRest = target.querySelector('.comic-sheet')?.getAnimations({subtree:true}).length === 0;
      }
      if (beat === 'holding') sample.leaf = !!target.querySelector('.comic-turn-leaf');
      window.transferAudit.push(sample);
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-beat','data-phase']});
}

async function swipe(context,page) {
  const {x,y,width,height} = await page.locator(reader).boundingBox();
  const client = await context.newCDPSession(page);
  const point = (u) => ({x:Math.round(x+width*u),y:Math.round(y+height*.52)});
  try {
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(.86)]});
    for (const x of [.75,.61,.46,.32,.18]) {
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(x)]});
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } finally {
    await client.detach();
  }
}

async function check(browser,url,viewport,mobile) {
  const context = await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile});
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  try {
    await page.goto(url+'?theme=space&world=cell');
    await page.waitForFunction(()=>document.querySelector('.space-world-phone').style.getPropertyValue('--world-phone-w'),null,{timeout:36000});
    const existing = await page.locator(reader).boundingBox();
    const toggle = page.locator(reader+' .toggle');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    // The original progress control must not trigger the reader handoff.
    assert.equal(await page.locator('.space-world[open]').getAttribute('data-beat'),'reading');

    if (!mobile) {
      await page.locator('.space-world-title').click();
      await page.locator(reader+'[data-upright]').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('.space-world[data-beat=reading]').waitFor();
      assert.deepEqual(await page.locator(reader).boundingBox(),existing);
    }

    await page.evaluate(watchTransfer);
    if (mobile) await swipe(context,page);
    else await page.locator('.space-world-title').click();
    await page.locator('.space-world[data-beat=phone-approach]').waitFor();
    // An extra programmatic input verifies that the transfer itself ignores duplicate triggers.
    await page.locator(reader).dispatchEvent('click');
    await page.locator(initial).waitFor({timeout:16000});
    assert.equal(await page.locator('.space-world[open]').count(),0);
    const audit = await page.evaluate(()=>window.transferAudit);
    const beats = audit.map(e=>e.beat);
    assert.deepEqual(beats,['phone-approach','phone-covered','app-exit','phone-desktop','turning','holding','acting','settled']);
    const [approach,covered,exit,desktop,turn,hold,act] = audit;
    assert.equal(approach.source,'rig-shot');
    const start = approach.path[0];
    const banked = approach.path.find(p=>p.upright && p.angle>85 && p.angle<95);
    assert.ok(start && approach.path.some(p=>p.angle>25 && p.angle<65) && banked,
      'The held glass travels through intermediate angles before it goes upright');
    assert.ok(banked.longEdge < 1.12 * start.longEdge &&
      approach.path.at(-1).longEdge > 1.9 * banked.longEdge,
      'Most of the push-in happens after the glass is upright');
    assert.ok(covered.upright && covered.glass[0] <= 0 && covered.glass[1] <= 0 &&
      covered.glass[2] >= covered.viewport[0] && covered.glass[3] >= covered.viewport[1], 'The projected phone glass covers the viewport');
    assert.ok(covered.titleLeft >= 0 && covered.titleLeft < covered.viewport[0],
      'The portrait course begins inside the frame as the glass covers it');
    assert.ok(new Set(exit.widths).size >= 6 && exit.distanceToIcon < 5, 'The application smoothly shrinks into its actual icon');
    assert.ok(desktop.apps===8 && desktop.photos>0 && desktop.appHidden && desktop.realReader);
    assert.ok(turn.sameDesktop && turn.pageAtRest);
    assert.equal(hold.leaf,false);
    assert.ok(act.ms-hold.ms>=485 && act.ms-hold.ms<=580, 'Page one holds after the desktop finishes turning');
    await page.waitForTimeout(600);
    assert.equal(await page.locator(initial).count(),1,'No automatic turn or click-through');
    const progress = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).statuses,store);
    assert.equal(progress['old-5'],'done');
    assert.equal(progress['old-6'],undefined);
    await page.locator('.comic-exit').click();
    assert.equal(await page.locator(stage+'[open]').count(),0);
    const entry = page.locator('[data-course-id="old-6"] .comic-entry');
    await entry.waitFor();
    assert.deepEqual(errors,[]);
    return {viewport,audit};
  } finally {
    await context.close();
  }
}

(async()=>{
  const root=path.resolve(__dirname,'..');
  const server=spawn('python3',['start-preview.py','--port','0','--no-browser'],{cwd:root});
  let browser;
  try {
    const url=await new Promise((resolve,reject)=>{
      server.on('error',reject);
      server.on('exit',code=>reject(Error('Preview server exited: '+code)));
      server.stdout.on('data',buffer=>{
        const address=buffer.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);
        if(address) resolve(address[0]);
      });
    });
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
      args:['--no-sandbox','--enable-unsafe-swiftshader']});
    const desktop=await check(browser,url,{width:1280,height:800},false);
    const mobile=await check(browser,url,{width:390,height:844},true);
    const landscape=await check(browser,url,{width:844,height:390},true);
    if(output){
      fs.mkdirSync(output,{recursive:true});
      fs.writeFileSync(path.join(output,'handoff-browser-results.json'),
        JSON.stringify({browser:browser.version(),desktop,mobile,landscape},null,2)+'\n');
    }
    console.log('PASS phone-to-comic handoff on desktop and both touch orientations: optical roll before push-in, fully covered portrait glass, original app exit, paper turn, first-page hold and cancellation.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error=>{
  console.error(error);
  process.exitCode=1;
});
