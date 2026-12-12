/* CHROMIUM_PATH=/usr/bin/chromium DRAGON_REVIEW_DIR=/tmp/dragon-review node tests/space-dragon.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');

const reader = '.dragon-world[open][data-phase="reading"]';
const saveKey = 'ai_learning_space_dragon_v1';
const progressKey = 'ai_learning_tracker_v2';
const courseUrl = 'https://www.deeplearning.ai/courses/spec-driven-development-with-coding-agents';
const review = process.env.DRAGON_REVIEW_DIR;

function watchStage() {
  const report = window.dragonReview = {scenes: [], frames: [], handoff: {}, ink: [], timeOrigin:performance.timeOrigin};
  const sample = document.createElement('canvas');
  sample.width=36;
  sample.height=24;
  const sampleContext=sample.getContext('2d',{willReadFrequently:true});
  let cover;

  function readPaint(canvas) {
    sampleContext.clearRect(0,0,sample.width,sample.height);
    sampleContext.drawImage(canvas,0,0,sample.width,sample.height);
    const {data}=sampleContext.getImageData(0,0,sample.width,sample.height);
    const colors=new Set();
    let hash=0, clear=0, dark=0;
    for (let i=0;i<data.length;i+=4) {
      colors.add([data[i]>>5,data[i+1]>>5,data[i+2]>>5].join('/'));
      if(data[i+3]<255) clear++;
      if((data[i]+data[i+1]+data[i+2])/3<179) dark++;
      for (let j=0;j<4;j++) hash=(Math.imul(hash,31)+data[i+j])|0;
    }
    return {colors:colors.size,hash,clear,dark};
  }

  new MutationObserver(records => {
    for (const {target} of records) {
      if (!target.matches('.dragon-world,.comic-world')) continue;
      const last = report.scenes.at(-1);
      const world = target.matches('.dragon-world') ? 'dragon' : 'comic';
      const {phase, page, section, act} = target.dataset;
      if (last?.world === world && last?.phase === phase && last?.page === page &&
          last?.section === section && last?.act === act) continue;
      report.scenes.push({world, phase, page, section, act, at: performance.now()});
      if (world==='dragon' && phase==='intro' && act==='1' && cover && !report.handoff.firstAct) {
        const stage=target.querySelector('.dragon-canvas');
        report.handoff.firstAct={sameCanvas:stage===cover,paint:readPaint(stage)};
      }
    }
  }).observe(document, {subtree:true, attributes:true, attributeFilter:['data-phase','data-section','data-act']});
  let previous = 0;
  function clock(now) {
    const world = document.querySelector('.dragon-world[open]');
    const phase = world?.dataset.phase;
    if (phase && ['intro','drawing','play','ending'].includes(phase) && previous) {
      report.frames.push({phase, delta: now-previous});
    }
    if (phase==='intro' || phase==='drawing') {
      const canvas=world.querySelector('.dragon-canvas');
      const {inkStage,panelCount}=canvas.dataset;
      const act=world.dataset.act;
      const last=report.ink.at(-1);
      if (inkStage && (last?.phase!==phase || last?.act!==act || last?.inkStage!==inkStage || now-last.at>=240)) {
        report.ink.push({phase,act,inkStage,panelCount:Number(panelCount),at:now,paint:readPaint(canvas)});
      }
    }
    if (!report.handoff.firstAct) {
      const paper=document.querySelector('.comic-world[data-phase="envelope-flip"] .comic-dragon-reverse canvas');
      const envelope=paper?.closest('.comic-dragon-envelope');
      if (envelope) {
        cover=paper;
        const transform=new DOMMatrixReadOnly(getComputedStyle(envelope).transform);
        if (transform.m33<-.25) {
          const rect=paper.getBoundingClientRect();
          const width=Math.max(0,Math.min(innerWidth,rect.right)-Math.max(0,rect.left));
          const height=Math.max(0,Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top));
          if (width>24 && height>24) {
            const coverage=width*height/(innerWidth*innerHeight);
            report.handoff.reverse??={at:now,coverage,paint:readPaint(paper)};
            report.handoff.largest=Math.max(coverage,report.handoff.largest||0);
          }
        }
      }
    }
    previous = now;
    requestAnimationFrame(clock);
  }
  requestAnimationFrame(clock);
}

async function observe(context) {
  await context.addInitScript(watchStage);
  await context.route(/\/dragon-game\.js(?:\?|$)/, async route => {
    const response = await route.fetch();
    const body = await response.text() + `\n{
      const create=spaceDragonGame.create;
      spaceDragonGame.create=(emit,...args)=>{
        const events=[];
        const engine=create((name,data)=>{events.push({name,data,at:performance.now()});emit(name,data);},...args);
        window.dragonAudit={game:engine.game,events};
        return engine;
      };
    }`;
    await route.fulfill({response,body});
  });
}

function state(page) {
  return page.evaluate(() => ({...window.dragonAudit.game, phase:document.querySelector('.dragon-world').dataset.phase}));
}

async function stage(page, name, timeout = 14000) {
  await page.locator(`.dragon-world[open][data-phase="${name}"]`).waitFor({timeout});
}

function comicReader(page) {
  return page.locator('.comic-world[open][data-phase="reading"]');
}

async function openComic(page, url, mobile, beforeTurn) {
  await page.goto(url + '?theme=space&world=comic');
  for (let i=1; i<6; i++) {
    const settled = page.locator(`.comic-world[open][data-phase="settled"][data-page="${i}"]`);
    await settled.waitFor();
    beforeTurn?.(i);
    if (mobile) await settled.locator('.comic-next').tap();
    else await settled.locator('.comic-next').click();
  }
  await comicReader(page).waitFor();
}

async function controller(page, mobile) {
  if (!mobile) {
    let last = '';
    return {
      async move(dir) {
        const key = dir===1?'ArrowRight':dir===-1?'a':'';
        if (key===last) return;
        if (last) await page.keyboard.up(last);
        last = key;
        if (key) await page.keyboard.down(key);
      },
      async act(...names) {
        for (const name of names) await page.keyboard.down(name==='jump'?'Space':'j');
        for (const name of names) await page.keyboard.up(name==='jump'?'Space':'j');
      }
    };
  }
  const client = await page.context().newCDPSession(page);
  const point = async (name,id,pct=.5) => {
    const {x,y,width,height} = await page.locator('.dragon-'+name).boundingBox();
    return {x:Math.round(x+width*pct), y:Math.round(y+height/2), id};
  };
  const send = (type,touchPoints=[]) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  let stick, axis = 0;
  return {
    async move(dir) {
      if (dir===axis) return;
      if (!dir) {
        await send('touchEnd');
        stick = undefined;
      } else {
        stick = await point('stick',1,dir===1?.85:.15);
        await send(axis?'touchMove':'touchStart',[stick]);
      }
      axis = dir;
    },
    async act(...names) {
      const points = [];
      for (const name of names) points.push(await point(name, name==='jump'?2:3));
      await send('touchStart',points);
      // Releasing the action fingers must leave the joystick in its captured position.
      await send('touchEnd',points);
    }
  };
}

async function travel(page, control, target, margin = 15) {
  const {hero} = await state(page);
  if (Math.abs(target-hero.x)<=margin) return;
  const dir = Math.sign(target-hero.x);
  await control.move(dir);
  try {
    await page.waitForFunction(({target,dir,margin}) => {
      const {hero,mode} = window.dragonAudit.game;
      return (hero.x-target)*dir>=-margin || mode!=='play';
    },{target,dir,margin},{timeout:14000});
  } finally {
    await control.move(0);
  }
}

async function approachMoss(page, control, index, gap=106) {
  await control.move(1);
  try {
    await page.waitForFunction(({index,gap}) => {
      const {hero,mosses,mode} = window.dragonAudit.game;
      return mosses[index].x-hero.x<gap || mode!=='play';
    },{index,gap},{timeout:7000});
  } finally {
    await control.move(0);
  }
}

async function fightMoss(page, control, index) {
  assert.equal((await state(page)).mosses[index].hp,5);
  for (let remaining=4; remaining>=0; remaining--) {
    await approachMoss(page,control,index);
    await page.waitForFunction(() => {
      const h = dragonAudit.game.hero;
      return h.stagger===0 && h.strike<0;
    });
    await control.act('strike');
    await page.waitForFunction(({index,remaining}) => dragonAudit.game.mosses[index].hp===remaining,
      {index,remaining},{timeout:1800});
  }
  const {hero,mosses} = await state(page);
  assert.equal(mosses[index].phase,'down');
  assert.ok(mosses.slice(index+1).every(moss=>moss.hp===5),'Later encounters have separate health');
  return {home:mosses[index].home,heroHp:hero.hp};
}

async function jumpAndFight(page, control, mobile) {
  await control.move(1);
  await page.waitForFunction(() => dragonAudit.game.hero.x >= 408);
  await control.act('jump','strike');
  await page.waitForFunction(() => {
    const h = dragonAudit.game.hero;
    return !h.grounded && h.vx>92 && h.strike>=0;
  });
  const combined = (await state(page)).hero;
  await page.waitForFunction(() => dragonAudit.game.hero.x >= 720,null,{timeout:4000});
  await control.move(0);
  await page.waitForFunction(() => dragonAudit.game.hero.grounded);

  const encounters = [await fightMoss(page,control,0),await fightMoss(page,control,1)];
  await travel(page,control,2325);
  await control.move(1);
  await control.act('jump');
  await page.waitForFunction(() => dragonAudit.game.hero.x>2470 && dragonAudit.game.hero.grounded);
  const crest = (await state(page)).hero;
  assert.ok(Math.abs(crest.y-await page.evaluate(x => spaceDragonGame.ground(x),crest.x))<1);
  await control.move(0);
  encounters.push(await fightMoss(page,control,2));
  return {device:mobile?'touch':'keyboard', concurrent:combined, crest, encounters};
}

async function bossPhase(page, phase, age=0) {
  await page.waitForFunction(({phase,age})=>{
    const {dragon,mode}=dragonAudit.game;
    return mode==='dead'||!dragon.hp||(dragon.phase===phase&&dragon.age>=age);
  },{phase,age},{timeout:12000});
}

async function strikeDragon(page,control) {
  const {hero,dragon}=await state(page);
  const target=dragon.x+dragon.face*94;
  const face=Math.sign(target-hero.x)||1;
  if(hero.face!==face) {
    await control.move(face);
    try {
      await page.waitForFunction(face=>dragonAudit.game.hero.face===face,face);
    } finally {await control.move(0);}
  }
  const ready=await page.evaluate(()=>{
    const {dragon}=dragonAudit.game;
    return spaceDragonGame.canCounter(dragon)&&
      (dragon.phase!=='exposed'||dragon.age<spaceDragonGame.bossTiming.recover-.25);
  });
  if(!ready) return;
  await control.act('strike');
  await page.waitForFunction(hp=>{
    const {dragon}=dragonAudit.game;
    return dragon.hp===hp-1||!spaceDragonGame.canCounter(dragon);
  },dragon.hp,{timeout:1800});
  if((await state(page)).dragon.hp) await page.waitForFunction(()=>dragonAudit.game.hero.strike<0);
}

async function playBoss(page,control,output,name,lose=false) {
  await travel(page,control,4890,8);
  await bossPhase(page,'front-tell');
  const entrance=await page.evaluate(()=>dragonAudit.events.filter(event=>
    ['gate','brush','roar','front-tell'].includes(event.name)));
  assert.deepEqual(entrance.map(event=>event.name),['gate',...Array(7).fill('brush'),'roar','front-tell']);
  const [roar,attack]=entrance.slice(-2);
  assert.ok(attack.at-roar.at>=900,'Combat waits for the roar and its tail');
  assert.equal(await page.locator('.dragon-battle span').textContent(),'洞窟恶龙');
  assert.equal(await page.locator('.dragon-battle-marks i').count(),10);
  assert.equal((await state(page)).dragon.hp,10);
  const waves=[], retreats=[];
  for(let attempt=0;attempt<10;attempt++) {
    const front=attempt%2===0;
    await bossPhase(page,front?'front-tell':'sky-tell');
    const {hero,dragon,mode}=await state(page);
    if(!dragon.hp||mode==='dead') break;
    if(front) {
      if (lose) {
        await travel(page,control,4910,10);
      } else {
        const limit=await page.evaluate(()=>{
          const {dragon}=dragonAudit.game;
          const flame=spaceDragonGame.frontFlame({...dragon,phase:'front-fire',age:.52});
          return flame.x+flame.face*flame.length;
        });
        await travel(page,control,limit-35,8);
        await bossPhase(page,'front-fire',.33);
        const sample=await state(page);
        assert.equal(sample.balls.length,0,'Front breath cannot create falling fire');
        assert.ok(sample.hero.x<limit-12,'The hero retreats beyond the drawn flame');
        retreats.push({from:Math.round(hero.x),to:Math.round(sample.hero.x),edge:Math.round(limit)});
        if(output&&attempt===0) await page.screenshot({path:path.join(output,name+'-front-fire.png')});
      }
      await bossPhase(page,'exposed');
      if(lose) continue;
      assert.equal((await state(page)).hero.hp,hero.hp,'Retreat avoids the front breath');
      await travel(page,control,5070);
      await strikeDragon(page,control);
      if((await state(page)).dragon.hp) await strikeDragon(page,control);
    } else {
      await bossPhase(page,'sky-fire',.25);
      assert.equal((await state(page)).balls.length,0,'The sky plume rises before any warning or falling fire');
      await bossPhase(page,'rain');
      const {balls,hero:warned}=await state(page);
      const warning=await page.evaluate(()=>dragonAudit.events.findLast(event=>event.name==='warning').data);
      assert.ok(balls.length>=3 && balls.length<=5);
      assert.equal(balls[0].x,warning.lockedX,'The first landing point is the position sampled at the warning');
      assert.ok(balls.every(ball=>ball.age<.98),'Ground marks precede the first fireball');
      const wave={round:dragon.round+1,xs:balls.map(ball=>ball.x),lock:warning.lockedX,hp:hero.hp};
      waves.push(wave);
      if(lose) {
        assert.ok(Math.abs(warned.x-warning.lockedX)<39,'The stationary hero is inside the targeted mark');
        await page.waitForFunction(hp=>dragonAudit.game.hero.hp===hp-2,hero.hp,{timeout:3500});
        await bossPhase(page,'exposed');
        continue;
      }
      const {gate}=await page.evaluate(()=>({gate:spaceDragonGame.gate}));
      const left=gate+24, right=dragon.x-47;
      const options=Array.from({length:1+Math.ceil((right-left)/6)},(_,i)=>Math.min(right,left+6*i))
        .filter(x=>Math.abs(x-warned.x)<168&&balls.every(ball=>Math.abs(x-ball.x)>72));
      assert.ok(options.length,'A safe landing gap is within one short move');
      const inReach=options.filter(x=>Math.abs(x-(dragon.x+dragon.face*94))<133);
      const shelter=(inReach.length?inReach:options).reduce((best,x)=>Math.abs(x-warned.x)<Math.abs(best-warned.x)?x:best);
      await travel(page,control,shelter,6);
      const dodged=await state(page);
      wave.dodgedX=dodged.hero.x;
      assert.ok(Math.abs(dodged.hero.x-warning.lockedX)>39);
      assert.deepEqual(dodged.balls.map(ball=>ball.x),wave.xs,'Warning circles stay fixed as the player moves');
      if(output&&waves.length===1) await page.screenshot({path:path.join(output,name+'-fire-tell.png')});
      await bossPhase(page,'rain',1.10);
      if(inReach.length) await strikeDragon(page,control);
      await bossPhase(page,'exposed');
      assert.equal((await state(page)).hero.hp,hero.hp,'Staying off the marks avoids the fireballs');
      if((await state(page)).dragon.hp) {
        await travel(page,control,5070);
        await strikeDragon(page,control);
      }
    }
    if(!(await state(page)).dragon.hp) break;
  }
  if(lose) {
    await stage(page,'dead');
    return {waves,retreats};
  }
  await page.waitForFunction(()=>dragonAudit.game.dragon.cleared,null,{timeout:6000});
  const hits=await page.evaluate(()=>dragonAudit.events.filter(event=>event.data?.target==='dragon'));
  assert.equal(hits.length,10);
  assert.ok(waves.length&&retreats.length,'The player survives and counters both attacks');
  return {waves,retreats};
}

async function adventure(page, url, mobile, options = {}) {
  const name = mobile?'mobile':'desktop';
  const {output, beforeHandoff} = options;
  const errors = [];
  const assets = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status()>=400) errors.push(response.status()+' '+response.url());
    if (response.url().includes('/dragon-assets/')) assets.add(response.url());
  });
  await openComic(page,url,mobile,index=>{
    assert.equal(assets.size,0,'Do not load fourth-lesson assets before leaving comic page '+index);
  });
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry=>
    /\/dragon-assets\/notebook\//.test(entry.name)),null,{timeout:10000});
  await beforeHandoff?.(page);
  const next = comicReader(page).locator('.comic-next');
  if (mobile) await next.tap(); else await next.click();
  await stage(page,'intro');
  await stage(page,'drawing',28000);
  const beforeDraw=await state(page);
  assert.equal(await page.locator('.dragon-keys').isVisible(),false,'Keyboard hints stay hidden during drawing');
  assert.equal(await page.locator('.dragon-stick').isVisible(),false,'Touch controls stay hidden during drawing');
  await page.keyboard.down('ArrowRight');
  try {
    await page.waitForTimeout(110);
    const drawing=await state(page);
    assert.equal(drawing.phase,'drawing');
    assert.equal(drawing.hero.x,beforeDraw.hero.x,'Player movement remains locked until the drawn realm is ready');
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await stage(page,'play',8000);
  const {scenes,handoff,ink}=await page.evaluate(() => ({scenes:dragonReview.scenes,handoff:dragonReview.handoff,ink:dragonReview.ink}));
  const phases=scenes.map(scene=>scene.phase);
  for (const phase of ['envelope-tuck','envelope-flip','intro','drawing','play']) assert.ok(phases.includes(phase),phase);
  const acts=[...new Set(scenes.filter(s=>s.phase==='intro').map(s=>s.act))];
  assert.deepEqual(acts,['1','2','3'],'The uninterrupted opening plays all three acts in order');
  for (const act of acts) {
    const samples=ink.filter(sample=>sample.phase==='intro'&&sample.act===act);
    const order=act==='1'?['graphite','pigment','cel']:['paper','graphite','pigment','cel'];
    assert.deepEqual([...new Set(samples.map(sample=>sample.inkStage))],order,`Panel ${act} paints before acting`);
    assert.ok(new Set(samples.filter(sample=>sample.inkStage==='pigment').map(sample=>sample.paint.hash)).size>1,
      `Panel ${act} builds up color across several frames`);
    assert.ok(samples.some(sample=>sample.panelCount===Number(act)),`Panel ${act} composes with earlier panels`);
    assert.ok(new Set(samples.map(sample=>sample.paint.hash)).size>3,`Panel ${act} visibly evolves`);
  }
  const spread=ink.filter(sample=>sample.phase==='drawing');
  for(const inkStage of ['draft-out','shade-out']) assert.ok(spread.some(sample=>sample.inkStage===inkStage),inkStage);
  assert.ok(new Set(spread.map(sample=>sample.paint.hash)).size>3,'The playable scene develops across visible frames');
  const drawingTime=scenes.find(scene=>scene.phase==='play').at-scenes.find(scene=>scene.phase==='drawing').at;
  assert.ok(drawingTime>=600,'The drawn expansion is a visible stage before play');
  assert.ok(handoff.reverse?.coverage<.95,'The turned envelope should show the destination while it still covers less than 95% of the viewport');
  assert.ok(handoff.largest>.94,'The painted envelope grows to cover the viewport');
  assert.ok(handoff.reverse?.paint.colors>=7,'The early reverse must already contain a colored drawing');
  assert.equal(handoff.reverse?.paint.clear,0,'The entrance contains paper even between drawn strokes');
  assert.ok(handoff.firstAct?.sameCanvas,'The stage should reuse the exact content mounted on the reverse');
  assert.equal(handoff.firstAct.paint.hash,handoff.reverse.paint.hash,'The canvas carries the same picture into act one');
  const control = await controller(page,mobile);
  const movement = await jumpAndFight(page,control,mobile);
  assert.equal((await state(page)).mosses.filter(moss=>moss.hp===0).length,3);
  const {waves,retreats} = await playBoss(page,control,output,name);
  await travel(page,control,5730);
  await stage(page,'ending');
  if (output) {
    await page.waitForTimeout(1060);
    await page.screenshot({path:path.join(output,name+'-rescue.png')});
  }
  await stage(page,'reading');
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),saveKey),'cleared');
  assert.equal(await page.locator(reader+' .dragon-course-link').getAttribute('href'),courseUrl);
  assert.match(await page.locator(reader+' #dragon-course-title').textContent(), /Spec-Driven Development/);
  const p = await page.locator(reader+' .dragon-tablet-scroll').evaluate(element => ({w:element.clientWidth,h:element.clientHeight,total:element.scrollHeight}));
  if (mobile) {
    assert.ok(p.h<p.total,'The long course scrolls inside the stone');
    const stone = page.locator('.dragon-tablet');
    const before = await stone.boundingBox();
    await scrollStone(page);
    assert.deepEqual(await stone.boundingBox(),before,'The stone stays fixed while the text scrolls');
    await page.locator('.dragon-tablet-scroll').evaluate(element => {element.scrollTop=0;});
  }
  if (output) await page.screenshot({path:path.join(output,name+'-tablet.png')});
  const report = await page.evaluate(() => {
    const {scenes,frames,timeOrigin} = window.dragonReview;
    const canvas = document.querySelector('.dragon-canvas');
    const samples = frames.filter(frame=>frame.phase==='play').map(frame=>frame.delta).sort((a,b)=>a-b);
    const percentile = fraction => samples[Math.floor((samples.length-1)*fraction)];
    const entries = performance.getEntriesByType('resource').filter(entry =>
      /\/dragon-assets\/|\/dragon(?:-audio|-film|-game|-pencil|-scene)?\.(?:js|css)/.test(entry.name));
    return {scenes, timeOrigin, measuredFrames:samples.length, medianFrameMs:percentile(.5), p95FrameMs:percentile(.95),
      over50ms:samples.filter(n=>n>50).length, canvas:{w:canvas.width,h:canvas.height},
      loadedBytes:entries.reduce((bytes,entry)=>bytes+entry.encodedBodySize,0),
      events:dragonAudit.events.filter(event=>!['step','land'].includes(event.name))};
  });
  await options.onReading?.(page);
  assert.deepEqual(errors,[]);
  return {name, handoff, ink, drawingTime, movement, waves, retreats, tablet:p, ...report};
}

async function scrollStone(page) {
  const {x,y,width,height} = await page.locator('.dragon-tablet-scroll').boundingBox();
  const client = await page.context().newCDPSession(page);
  const point = position => ({x:Math.round(x+width*.54),y:Math.round(y+height*position)});
  const send = (type,touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  try {
    await send('touchStart',[point(.83)]);
    for (const step of [.74,.66,.58,.50,.42,.34,.26,.18]) await send('touchMove',[point(step)]);
    await send('touchEnd',[]);
    await page.waitForFunction(() => document.querySelector('.dragon-tablet-scroll').scrollTop>32);
  } finally {
    await client.detach();
  }
}

async function readerChecks(page,url,mobile) {
  const click = async name => {
    const node = page.locator('.dragon-'+name);
    if (mobile) await node.tap(); else await node.click();
  };
  const completed = page.locator('.dragon-complete');
  assert.equal(await completed.getAttribute('aria-pressed'),'false');
  await click('complete');
  assert.equal(await completed.getAttribute('aria-pressed'),'true');
  const learning = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progressKey);
  assert.ok(JSON.stringify(learning).includes('new-spec'));
  const exercise = page.locator('.dragon-exercise');
  await exercise.locator('summary').click();
  assert.equal(await exercise.getAttribute('open'),null);
  await page.goto(url+'?theme=space&world=dragon');
  await stage(page,'reading');
  assert.equal(await completed.getAttribute('aria-pressed'),'true');
  await click('complete');
  assert.equal(await completed.getAttribute('aria-pressed'),'false');
  await click('sound');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ai_learning_space_muted')),'true');
  await click('replay');
  await stage(page,'play');
  assertFreshRun(await state(page));
  await click('exit');
  await page.locator('.dragon-entry:visible').waitFor();
}

function assertFreshRun({hero,mosses,dragon,balls}) {
  assert.equal(hero.hp,5);
  assert.ok(hero.x<190);
  assert.equal(hero.invincible,0);
  assert.equal(hero.stagger,0);
  assert.equal(hero.reaction,null);
  assert.deepEqual(mosses.map(({home,hp,phase})=>[home,hp,phase]),[
    [1180,5,'patrol'],[2380,5,'patrol'],[3220,5,'patrol']
  ]);
  assert.ok(mosses.every(moss=>Math.abs(moss.x-moss.home)<12),'All moss beasts return to their own starts');
  assert.equal(dragon.hp,10);
  assert.equal(dragon.phase,'sleeping');
  assert.equal(dragon.nextAttack,'front');
  assert.equal(dragon.breathHit,false);
  assert.equal(balls.length,0);
}

async function retry(browser,url,boss,output) {
  const context = await browser.newContext({viewport:{width:1280,height:800}});
  try {
    await observe(context);
    const page = await context.newPage();
    await page.goto(url+'?theme=space&world=dragon');
    await page.locator('.dragon-skip').click();
    await stage(page,'play');
    const control = await controller(page,false);
    if (boss) {
      await jumpAndFight(page,control,false);
      assert.equal((await state(page)).hero.hp,5);
      await playBoss(page,control,output,'dragon-retry',true);
    } else {
      await fightMoss(page,control,0);
      for (let hp=4; hp>=0; hp--) {
        await approachMoss(page,control,1,68);
        await page.waitForFunction(hp=>dragonAudit.game.hero.hp===hp,hp,{timeout:5500});
      }
      await stage(page,'dead');
      assert.deepEqual((await state(page)).mosses.map(moss=>moss.hp),[0,5,5]);
    }
    const damage = await page.evaluate(() => dragonAudit.events.filter(event=>event.name==='hurt').map(event=>event.data));
    const hits=damage.map(hit=>hit.amount);
    assert.deepEqual(hits,boss?[2,2,2]:[1,1,1,1,1]);
    if(boss) assert.deepEqual([...new Set(damage.map(hit=>hit.source))],['front-fire','fireball']);
    const defeated=await page.evaluate(()=>dragonAudit.events.find(event=>event.name==='defeat').data);
    assert.ok(Math.abs((await state(page)).hero.x-defeated.x)>8,'The last hit still carries the hero into the fall');
    assert.equal(await page.locator('.dragon-hearts i[data-empty]').count(),5);
    assert.equal(await page.locator('.dragon-hearts i[data-loss]').count(),1);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),saveKey),null);
    assert.match(await page.locator('.dragon-retry h3').textContent(),/勇者，请再试一次。/);
    const name = boss?'dragon':'moss';
    if (output) await page.screenshot({path:path.join(output,name+'-defeat.png')});
    await page.locator('.dragon-restart').click();
    await stage(page,'play');
    const fresh = await state(page);
    assertFreshRun(fresh);
    assert.equal(await page.locator('.dragon-hearts i[data-loss]').count(),0);
    if (output) await page.screenshot({path:path.join(output,name+'-restart.png')});
    return {name,hits,sources:damage.map(hit=>hit.source),fresh};
  } finally {
    await context.close();
  }
}

async function main() {
  const root = path.resolve(__dirname,'..');
  let server;
  const url = process.env.DRAGON_BASE_URL || 'http://127.0.0.1:8868/';
  if (!process.env.DRAGON_BASE_URL) {
    server = spawn('python3',['-m','http.server','8868','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
  }
  if (review) fs.mkdirSync(review,{recursive:true});
  const result = [];
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    for (const mobile of [false,true]) {
      if (process.env.DRAGON_VIEW && process.env.DRAGON_VIEW !== (mobile?'mobile':'desktop')) continue;
      const context = await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},
        deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile});
      await observe(context);
      const page = await context.newPage();
      try {
        const row = await adventure(page,url,mobile,{output:review});
        await readerChecks(page,url,mobile);
        result.push(row);
        console.log(`PASS ${row.name} complete adventure; ${row.waves.length} boss volleys; median ${row.medianFrameMs.toFixed(1)}ms, p95 ${row.p95FrameMs.toFixed(1)}ms`);
      } catch (error) {
        if (review) await page.screenshot({path:path.join(review,(mobile?'mobile':'desktop')+'-failure.png')}).catch(()=>{});
        console.error(await state(page).catch(()=>null));
        throw error;
      } finally {await context.close();}
    }
    if (!process.env.DRAGON_VIEW) {
      for (const boss of [false,true]) {
        const row = await retry(browser,url,boss,review);
        result.push(row);
        console.log('PASS',row.name,'death, damage accounting and fresh castle restart');
      }
    }
  } finally {
    if (review) fs.writeFileSync(path.join(review,'browser-results.json'),JSON.stringify(result,null,2)+'\n');
    await browser.close();
    server?.kill();
  }
}

module.exports = {observe,adventure,readerChecks,retry,scrollStone};
if (require.main===module) main().catch(error=>{console.error(error);process.exitCode=1;});
