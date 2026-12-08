#!/usr/bin/env node
/* Reproducible Playwright acceptance run for baseline and skill-guided build. */
const fs = require('fs');
const path = require('path');
const { chromium } = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..');
const EVIDENCE = path.join(ROOT, 'evidence');
const SHOTS = path.join(EVIDENCE, 'screenshots');
const VIDEOS = path.join(EVIDENCE, 'videos');
const TRACES = path.join(EVIDENCE, 'traces');
for (const d of [EVIDENCE, SHOTS, VIDEOS, TRACES]) fs.mkdirSync(d, { recursive: true });
const BASE = process.env.LAB_URL || 'http://127.0.0.1:8765';
const report = { startedAt: new Date().toISOString(), base: BASE, browser: null, scenarios: [], environment: { viewportDesktop: '1280x800', viewportMobile: '390x844', renderingNote: 'Headless Chromium may use software WebGL; FPS is evidence for this environment, not a device benchmark.' } };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function shot(page, name) { const file = path.join(SHOTS, name + '.png'); await page.screenshot({ path: file, fullPage: false }); return path.relative(ROOT, file); }
async function saveVideo(video, finalPath) { const originalPath = await video.path(); await video.saveAs(finalPath); if (originalPath !== finalPath) fs.rmSync(originalPath, { force:true }); }
async function metrics(page) { return await page.evaluate(() => JSON.parse(JSON.stringify(window.__LAB_METRICS__ || {}))); }
async function fps(page, duration = 1800) { return await page.evaluate(async duration => { const deltas = []; let last = performance.now(), start = last; await new Promise(resolve => { function tick(now) { deltas.push(now - last); last = now; if (now - start >= duration) resolve(); else requestAnimationFrame(tick); } requestAnimationFrame(tick); }); const usable = deltas.slice(2).filter(x => x > 0); const sorted = [...usable].sort((a,b)=>a-b); const avg = usable.reduce((a,b)=>a+b,0) / Math.max(1,usable.length); return { samples: usable.length, averageFps: +(1000/avg).toFixed(1), averageFrameMs: +avg.toFixed(2), p95FrameMs: +(sorted[Math.floor(sorted.length*.95)]||0).toFixed(2), framesOver50ms: usable.filter(x=>x>50).length }; }, duration); }
function watch(page, scenario) { page.on('pageerror', e => scenario.pageErrors.push(String(e))); page.on('console', m => { if (m.type() === 'error') scenario.consoleErrors.push(m.text()); }); page.on('requestfailed', r => scenario.requestFailures.push({ url: r.url(), error: r.failure()?.errorText })); }
async function checkOverflow(page) { return await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1 })); }
async function stageLayout(page) { return await page.evaluate(() => { const main=document.querySelector('main').getBoundingClientRect(),view=document.querySelector('.view.active').getBoundingClientRect();return {route:App.current,mainHeight:Math.round(main.height),viewHeight:Math.round(view.height),fills:view.height>=main.height-2}; }); }
async function storyTo(page, target) { for(let i=0;i<24;i++){const m=await page.evaluate(()=>Labs.story.getMetrics());if(m.nodeId===target){if(m.typing){const next=page.locator('[data-testid="story-next"]');if(await next.isVisible()&&await next.isEnabled())await next.click();else await page.waitForFunction(()=>!Labs.story.getMetrics().typing);}await page.waitForTimeout(120);return;}await page.locator('[data-testid="story-next"]').click();await page.waitForTimeout(70);}throw new Error('Story target not reached: '+target); }
async function run() {
 const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/local/bin/chromium')?'/usr/local/bin/chromium':undefined);
 const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox','--enable-unsafe-swiftshader'] });
 report.browser = await browser.version();
 // Skill-guided desktop run with trace and video.
 const skilled = { name: 'skill-guided-desktop', pageErrors: [], consoleErrors: [], requestFailures: [], screenshots: {}, checks: {}, metrics: {} }; report.scenarios.push(skilled);
 const context = await browser.newContext({ viewport: { width:1280,height:800 }, recordVideo: { dir: VIDEOS, size: { width:1280,height:800 } } });
 await context.tracing.start({ screenshots:true, snapshots:true, sources:true });
 const page = await context.newPage(); watch(page, skilled);
 await page.goto(BASE + '/lab/index.html', { waitUntil:'networkidle', timeout:60000 }); await page.waitForTimeout(800);
 skilled.checks.title = await page.title(); skilled.checks.dependencies = await page.evaluate(()=>({gsap:!!window.gsap,three:!!window.THREE}));
 skilled.screenshots.home = await shot(page,'skilled-01-home');
 await page.locator('[data-testid="home-enter"]').click(); await page.waitForTimeout(1300); skilled.checks.motionLayout=await stageLayout(page);
 skilled.screenshots.motion = await shot(page,'skilled-02-motion');
 const motionPlay = page.locator('[data-testid="motion-play"]'); if (await motionPlay.count()) { await motionPlay.click(); await page.waitForTimeout(1400); skilled.screenshots.motionPlaying = await shot(page,'skilled-03-motion-playing'); }
 skilled.metrics.fpsMotion = await fps(page);
 await page.locator('.nav-btn[data-route="world"]').click(); await page.waitForTimeout(1700); skilled.checks.worldLayout=await stageLayout(page);
 const canvas = page.locator('[data-testid="world-canvas"]'); if (await canvas.count()) { skilled.screenshots.world = await shot(page,'skilled-04-world'); const box=await canvas.boundingBox(); if(box){await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.4,box.y+box.height*.55,{steps:12});await page.mouse.up();} await page.keyboard.down('KeyW');await page.waitForTimeout(450);await page.keyboard.up('KeyW'); }
 skilled.metrics.fpsWorld = await fps(page,2500); skilled.metrics.world = await metrics(page);
 const quality=page.locator('[data-testid="world-quality"]');if(await quality.count()){await quality.click();await page.locator('[data-testid="world-reset"]').click();await page.waitForTimeout(700);skilled.metrics.fpsWorldLow=await fps(page,1800);skilled.metrics.worldLow=await metrics(page);skilled.screenshots.worldLow=await shot(page,'skilled-04b-world-low');}
 const enterWorld=page.locator('[data-testid="world-enter"]');if(await enterWorld.count()){await enterWorld.click();await page.keyboard.down('KeyW');await page.waitForTimeout(250);await page.keyboard.up('KeyW');skilled.checks.firstPerson=(await metrics(page)).world.mode==='fps';await page.locator('[data-testid="world-reset"]').click();}
 await page.locator('.nav-btn[data-route="story"]').click(); await page.waitForTimeout(1200); skilled.checks.storyLayout=await stageLayout(page);
 await storyTo(page,'notice');skilled.screenshots.story = await shot(page,'skilled-05-story');
 await storyTo(page,'choice1');await page.locator('[data-testid="story-choice-a"]').click();await page.waitForTimeout(120);if((await metrics(page)).story.typing)await page.locator('[data-testid="story-next"]').click();skilled.screenshots.storySoft=await shot(page,'skilled-05b-story-soft');
 await storyTo(page,'offer');await page.locator('[data-testid="story-choice-b"]').click();await page.waitForTimeout(120);if((await metrics(page)).story.typing)await page.locator('[data-testid="story-next"]').click();skilled.screenshots.storyWorried=await shot(page,'skilled-05c-story-worried');
 await storyTo(page,'echo');skilled.screenshots.storyEnding=await shot(page,'skilled-05d-story-ending');skilled.metrics.story = await metrics(page);
 await page.locator('.nav-btn[data-route="game"]').click(); await page.waitForTimeout(1200); skilled.checks.gameLayout=await stageLayout(page);
 const gameStart=page.locator('[data-testid="game-start"]');if(await gameStart.count()){await gameStart.click();await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);await page.keyboard.up('ArrowRight');const action=page.locator('[data-testid="game-action"]');if(await action.count())await action.click();}
 skilled.screenshots.game = await shot(page,'skilled-06-game'); skilled.metrics.fpsGame = await fps(page); skilled.metrics.game = await metrics(page);
 const pause=page.locator('[data-testid="game-pause"]');if(await pause.count()){await pause.click();const before=(await metrics(page)).game;await page.waitForTimeout(300);const after=(await metrics(page)).game;skilled.checks.gamePause={status:after.status,timeFrozen:Math.abs(after.timeLeft-before.timeLeft)<.02,running:after.running};await page.locator('[data-testid="game-restart"]').click();const restarted=(await metrics(page)).game;skilled.checks.gameRestart={status:restarted.status,score:restarted.score,lives:restarted.lives};}
 await page.locator('.nav-btn[data-route="mobile"]').click(); await page.waitForTimeout(1200); skilled.screenshots.mobileDesktop = await shot(page,'skilled-07-mobile-desktop');
 skilled.checks.overflow = await checkOverflow(page); skilled.checks.finalMetrics = await metrics(page);
 const stoppedGameX=skilled.checks.finalMetrics.game.player.x;await page.keyboard.down('ArrowLeft');await page.waitForTimeout(180);await page.keyboard.up('ArrowLeft');const isolatedMetrics=await metrics(page);skilled.checks.cleanup={worldStopped:!isolatedMetrics.world.running,gameStopped:!isolatedMetrics.game.running,keyboardIsolated:isolatedMetrics.game.player.x===stoppedGameX};
 await context.tracing.stop({ path:path.join(TRACES,'skilled-desktop-trace.zip') });
 const skilledVideo=page.video();await context.close();await saveVideo(skilledVideo,path.join(VIDEOS,'skill-guided-desktop.webm'));
 // Mobile touch run.
 const mobile = { name:'skill-guided-mobile',pageErrors:[],consoleErrors:[],requestFailures:[],screenshots:{},checks:{},metrics:{} }; report.scenarios.push(mobile);
 const mc = await browser.newContext({ viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,recordVideo:{dir:VIDEOS,size:{width:390,height:844}} });
 const mp = await mc.newPage();watch(mp,mobile);await mp.goto(BASE+'/lab/index.html#mobile',{waitUntil:'networkidle',timeout:60000});await mp.waitForTimeout(1400);
 mobile.screenshots.mobile = await shot(mp,'mobile-01-story');mobile.checks.overflow=await checkOverflow(mp);
 const explore=mp.locator('[data-testid="mobile-explore"]');if(await explore.count())await explore.tap({force:true});await mp.evaluate(()=>window.scrollTo({top:document.body.scrollHeight*.55,behavior:'instant'}));await mp.waitForFunction(()=>window.__LAB_METRICS__?.mobile?.progress>.2);await mp.waitForTimeout(300);mobile.screenshots.mobileScrolled=await shot(mp,'mobile-02-scrolled');mobile.metrics.fps=await fps(mp);mobile.metrics.modules=await metrics(mp);mobile.checks.layout=await mp.evaluate(()=>{const nav=document.querySelector('.main-nav').getBoundingClientRect(),progress=document.querySelector('.mobile-progress-row').getBoundingClientRect();return {navPosition:getComputedStyle(document.querySelector('.main-nav')).position,navBottomGap:Math.round(innerHeight-nav.bottom),navTop:Math.round(nav.top),progressTop:Math.round(progress.top),stickyProgress:Math.abs(progress.top-62)<3};});
 const mobileVideo=mp.video();await mc.close();await saveVideo(mobileVideo,path.join(VIDEOS,'skill-guided-mobile.webm'));
 // Baseline run: same broad tasks, no deliberate disabling of browser features.
 const baseline={name:'baseline-desktop',pageErrors:[],consoleErrors:[],requestFailures:[],screenshots:{},checks:{},metrics:{}};report.scenarios.push(baseline);
 const bc=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:VIDEOS,size:{width:1280,height:800}}});const bp=await bc.newPage();watch(bp,baseline);
 await bp.goto(BASE+'/lab/baseline.html',{waitUntil:'load'});baseline.screenshots.home=await shot(bp,'baseline-01-home');
 await bp.locator('a[href="#motion"]').first().click();await bp.locator('[data-testid="baseline-motion"]').click();await bp.waitForTimeout(500);baseline.screenshots.motion=await shot(bp,'baseline-02-motion');baseline.metrics.fpsMotion=await fps(bp);
 await bp.locator('nav a[href="#world"]').click();baseline.screenshots.world=await shot(bp,'baseline-03-world');baseline.metrics.fpsWorld=await fps(bp);
 await bp.locator('nav a[href="#story"]').click();await bp.locator('[data-testid="baseline-story"]').click();baseline.screenshots.story=await shot(bp,'baseline-04-story');
 await bp.locator('nav a[href="#game"]').click();await bp.locator('[data-testid="baseline-game"]').click();const target=bp.locator('#target');if(await target.count())await target.click();baseline.screenshots.game=await shot(bp,'baseline-05-game');baseline.checks.overflow=await checkOverflow(bp);
 const baselineVideo=bp.video();await bc.close();await saveVideo(baselineVideo,path.join(VIDEOS,'baseline-desktop.webm'));
 await browser.close();report.finishedAt=new Date().toISOString();
 report.acceptance={noRuntimeErrors:report.scenarios.every(s=>!s.pageErrors.length&&!s.consoleErrors.length&&!s.requestFailures.length),dependencies:skilled.checks.dependencies.gsap&&skilled.checks.dependencies.three,noOverflow:report.scenarios.every(s=>!s.checks.overflow||!s.checks.overflow.overflow),storyBranches:skilled.metrics.story.story.choiceCount===2&&skilled.metrics.story.story.ended,gamePause:!!skilled.checks.gamePause?.timeFrozen&&skilled.checks.gamePause.status==='paused'&&!skilled.checks.gamePause.running,gameRestart:skilled.checks.gameRestart?.status==='playing'&&skilled.checks.gameRestart?.score===0&&skilled.checks.gameRestart?.lives===3,firstPerson:!!skilled.checks.firstPerson,cleanup:!!skilled.checks.cleanup?.worldStopped&&!!skilled.checks.cleanup?.gameStopped&&!!skilled.checks.cleanup?.keyboardIsolated,desktopStages:['motionLayout','worldLayout','storyLayout','gameLayout'].every(k=>skilled.checks[k]?.fills),mobileNav:mobile.checks.layout?.navPosition==='fixed'&&Math.abs(mobile.checks.layout.navBottomGap)<=2&&mobile.checks.layout.navTop>700,mobileSticky:!!mobile.checks.layout?.stickyProgress,mobileScroll:mobile.metrics.modules.mobile.progress>.2&&mobile.metrics.modules.mobile.chaptersRevealed>=2};report.pass=Object.values(report.acceptance).every(Boolean);
 const file=path.join(EVIDENCE,'playwright-report.json');fs.writeFileSync(file,JSON.stringify(report,null,2));console.log(JSON.stringify({report:file,pass:report.pass,acceptance:report.acceptance,scenarios:report.scenarios.map(s=>({name:s.name,pageErrors:s.pageErrors.length,consoleErrors:s.consoleErrors.length,requestFailures:s.requestFailures.length,overflow:s.checks.overflow}))},null,2));if(!report.pass)process.exitCode=2;
}
run().catch(async e=>{report.fatal=String(e.stack||e);fs.writeFileSync(path.join(EVIDENCE,'playwright-report.json'),JSON.stringify(report,null,2));console.error(e);process.exit(1)});
