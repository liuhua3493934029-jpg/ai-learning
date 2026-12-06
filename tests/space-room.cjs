/* CHROMIUM_PATH=/usr/bin/chromium ROOM_REVIEW_DIR=/tmp/room-review node tests/space-room.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');

const room = '.room-world[open]';
const saveKey = 'ai_learning_space_room_v1';
const progressKey = 'ai_learning_tracker_v2';
const soundKey = 'ai_learning_space_muted';
const courseId = 'old-11';
const courseUrl = 'https://academy.openai.com/public/videos/september-30-codex-bootcamp-201-2026-10-01';
const socket = [1.58, .36, -3.985];
const helm = [1.35, .325, -4.064];
const keyStart = [-1.48, .84, -.80];
const exit = [3.55, 5.8, -1.50];
const roomResource = /\/(room-assets\/|space-worlds\/room(?:[-.]|\/))/;

const sub = (a,b) => a.map((n,i)=>n-b[i]);
const dot = (a,b) => a.reduce((n,x,i)=>n+x*b[i],0);
const norm = a => Math.hypot(...a);
const scale = (a,n) => a.map(x=>x*n);
const unit = a => scale(a,1/(norm(a)||1));
const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
const tangent = (vector,up) => sub(vector,scale(up,dot(vector,up)));
const supportUp = frame => frame.angle<-1.5?[-1,0,0]:[0,1,0];
const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));

async function observe(context, clearedDragon=false) {
  if (clearedDragon) {
    await context.addInitScript(() => {
      localStorage.setItem('ai_learning_space_dragon_v1','cleared');
      if (!localStorage.getItem('ai_learning_tracker_v2')) {
        localStorage.setItem('ai_learning_tracker_v2',JSON.stringify({version:2,statuses:{'old-1':'done',
          'old-2':'done','old-3':'done','old-4':'skip','old-14':'skip','new-spec':'done','old-5':'todo'}}));
      }
    });
  }
  await context.addInitScript(() => {
    const report=window.roomReview={scenes:[],handoff:[],slate:[],rise:[],unlock:[],turn:[],reveal:[],frames:[],events:[],
      timeOrigin:performance.timeOrigin};
    let previous;
    let lastRoomPhase;
    let lastDragonPhase;
    let lastDust;
    let lastTabletSample;
    let lastCarrierSample;
    const readTilt=({style},name)=>style.getPropertyValue('--room-handoff-'+name);
    function measureCarrier(layer) {
      const reader=layer.querySelector('.room-reader');
      const card=reader.querySelector('.room-course');
      if(reader.hidden) return null;
      const {x,y,width,height}=card.getBoundingClientRect();
      return {x,y,width,height,inert:reader.inert||card.inert,projected:reader.hasAttribute('data-projected'),
        preparing:reader.hasAttribute('data-projecting')};
    }
    function observeFrame(now) {
      const layer=document.querySelector('.room-world[open]');
      const dragon=document.querySelector('.dragon-world[open]');
      const dust=document.querySelector('.room-handoff-dust');
      const roomPhase=layer?.dataset.phase;
      const dragonPhase=dragon?.dataset.phase;
      if (roomPhase && roomPhase!==lastRoomPhase) {
        const canvas=layer.querySelector('.room-view');
        report.scenes.push({phase:roomPhase,at:now,drawingBuffer:[canvas.width,canvas.height]});
      }
      if (dragonPhase && dragonPhase!==lastDragonPhase) report.scenes.push({phase:'dragon-'+dragonPhase,at:now});
      const dustState=dust?{phase:dust.dataset.phase,mounted:!!layer}:null;
      if (dustState?.phase!==lastDust?.phase || dustState?.mounted!==lastDust?.mounted) {
        const alpha=dustState?.phase==='opaque'&&!lastDust?.mounted?
          dust.getContext('2d').getImageData(Math.floor(dust.width*.52),Math.floor(dust.height*.43),1,1).data[3]:null;
        report.handoff.push({at:now,phase:dustState?.phase||'removed',mounted:!!layer,alpha,
          depth:!!dragon?.querySelector('.room-handoff-depth')});
      }
      if (dustState?.phase==='tablet'&&dragon&&(!lastTabletSample||now-lastTabletSample>=65)) {
        const tablet=readTilt(dragon,'tablet');
        if(tablet.startsWith('matrix3d(')&&readTilt(dragon,'face')!=='hidden') {
          const {bottom,width,height}=dragon.querySelector('.dragon-tablet').getBoundingClientRect();
          report.slate.push({at:now,bottom,width,height,perspective:new DOMMatrixReadOnly(tablet).m24});
        }
        lastTabletSample=now;
      }
      if (roomPhase&&roomPhase!=='reading') {
        if (previous!=null && lastRoomPhase===roomPhase) report.frames.push({phase:roomPhase,delta:now-previous});
        if (report.engine) {
          if (roomPhase==='rise'||roomPhase==='turn') {
            const {angle,eye,up,forward,gravityUp,smallDoor,roll,wheel}=report.engine.frame();
            report[roomPhase].push({at:now,angle,eye,up,forward,gravityUp,smallDoor,roll,wheel,dust:dustState?.phase});
          }
          if(roomPhase==='explore') {
            const {key,smallDoor,angle}=report.engine.frame();
            if(key.inserted && smallDoor!==report.unlock.at(-1)?.smallDoor) {
              report.unlock.push({at:now,smallDoor,angle});
            }
          }
          if (roomPhase==='reveal'&&(!lastCarrierSample||now-lastCarrierSample>=65)) {
            const {exitDoor,eye,reveal}=report.engine.frame();
            report.reveal.push({at:now,exitDoor,eye,reveal,carrier:measureCarrier(layer)});
            lastCarrierSample=now;
          }
        }
      }
      if (roomPhase==='reading'&&lastRoomPhase!=='reading') report.openReader=measureCarrier(layer);
      previous=now;
      lastRoomPhase=roomPhase;
      lastDragonPhase=dragonPhase;
      lastDust=dustState;
      requestAnimationFrame(observeFrame);
    }
    requestAnimationFrame(observeFrame);
  });
  await context.route(/\/room-logic\.js(?:\?|$)/,async route => {
    const response=await route.fetch();
    const body=(await response.text())+`\n{
      const original=spaceRoomLogic.create;
      spaceRoomLogic.create=(options)=>{
        const emit=options.emit;
        const engine=original({...options,emit(name,data) {
          window.roomReview.events.push({name,data,at:performance.now()});
          emit?.(name,data);
        }});
        window.roomReview.engine=engine;
        return engine;
      };
    }\n`;
    await route.fulfill({response,body});
  });
}

function snapshot(page) {
  return page.evaluate(() => ({...window.roomReview.engine.frame(),prompt:window.roomReview.engine.prompt()}));
}

async function phase(page,name,timeout=14000) {
  await page.locator(`${room}[data-phase="${name}"]`).waitFor({timeout});
}

function active(page) {
  return page.locator(room);
}

async function hit(page,selector,mobile) {
  const el=page.locator(selector);
  if (mobile) await el.tap();
  else await el.click();
}

async function openTools(page,mobile) {
  const settings=active(page).locator('.room-settings');
  if (await settings.getAttribute('aria-expanded')!=='true') await hit(page,`${room} .room-settings`,mobile);
  assert.equal(await settings.getAttribute('aria-expanded'),'true');
  assert.ok(await active(page).locator('.room-tools').isVisible(),'Settings expand on request');
}

async function control(page,mobile) {
  const look=active(page).locator('.room-look');
  const base=mobile?await page.context().newCDPSession(page):undefined;
  const touch=(type,touchPoints) => base.send('Input.dispatchTouchEvent',{type,touchPoints});
  let stick;
  let keyboard=[];
  const pulse=() => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  async function setMove(x,y) {
    if (!mobile) {
      const keys=[x>0?'d':x<0?'a':null,y>0?'w':y<0?'s':null].filter(Boolean);
      for (const key of keyboard) if (!keys.includes(key)) await page.keyboard.up(key);
      for (const key of keys) if (!keyboard.includes(key)) await page.keyboard.down(key);
      keyboard=keys;
      return;
    }
    if (!x&&!y) {
      if (stick) await touch('touchEnd',[stick]);
      stick=undefined;
      return;
    }
    const b=await active(page).locator('.room-stick').boundingBox();
    assert.ok(b?.width,'Visible touch joystick');
    const middle={id:1,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
    if (!stick) await touch('touchStart',[middle]);
    stick={...middle,x:middle.x+Math.round(x*b.width*.36),y:middle.y-Math.round(y*b.height*.36)};
    await touch('touchMove',[stick]);
  }
  async function drag(dx,dy,{steps=3,surface=look,delay=0}={}) {
    if (!dx&&!dy) return;
    const b=await surface.boundingBox();
    assert.ok(b?.width,'Visible look surface');
    const x=Math.round(b.x+(b.width-dx)/2);
    const y=Math.round(b.y+(b.height-dy)/2);
    if (mobile) {
      let finger={id:2,x,y};
      const all=() => [stick,finger].filter(Boolean);
      await touch('touchStart',all());
      for (let i=1;i<=steps;i++) {
        finger={id:2,x:x+Math.round(dx*i/steps),y:y+Math.round(dy*i/steps)};
        await touch('touchMove',all());
        if(delay) await page.waitForTimeout(delay);
      }
      await touch('touchEnd',[finger]);
    } else {
      await page.mouse.move(x,y);
      await page.mouse.down();
      // Keep fine camera corrections above the game's click-to-interact threshold.
      if (surface===look && Math.hypot(dx,dy)<5) {
        await page.mouse.move(x+8,y);
        await pulse();
      }
      if(delay) {
        for(let i=1;i<=steps;i++) {
          await page.mouse.move(x+dx*i/steps,y+dy*i/steps);
          await page.waitForTimeout(delay);
        }
      } else await page.mouse.move(x+dx,y+dy,{steps});
      await page.mouse.up();
    }
    await pulse();
  }
  async function use() {
    const action=active(page).locator('.room-use');
    if (!mobile) {
      await page.keyboard.press('e');
    } else if (stick) {
      const b=await action.boundingBox();
      assert.ok(b?.width,'Visible touch interaction');
      const finger={id:3,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
      await touch('touchStart',[stick,finger]);
      await touch('touchEnd',[finger]);
    } else await action.tap();
    await pulse();
  }
  async function lookAt(target,{level=false,gentle=false}={}) {
    const gains=mobile?[.0057,.0054]:[.0032,.0030];
    for(let i=0;i<12;i++) {
      const picture=await snapshot(page);
      const {eye,forward}=picture;
      const up=supportUp(picture);
      const facing=unit(tangent(forward,up));
      const to=unit(sub(target,eye));
      const desired=unit(tangent(to,up));
      const yaw=norm(desired)<.001?0:Math.atan2(dot(desired,cross(facing,up)),dot(desired,facing));
      const pitch=(level?0:Math.asin(clamp(dot(to,up),-1,1)))-Math.asin(clamp(dot(forward,up),-1,1));
      if (Math.abs(yaw)<.012 && Math.abs(pitch)<.012) return;
      const b=await look.boundingBox();
      const dx=Math.round(clamp(yaw/gains[0],-b.width*.76,b.width*.76));
      const dy=Math.round(clamp(-pitch/gains[1],-b.height*.52,b.height*.52));
      if (dx===0&&dy===0) return;
      await drag(dx,dy,{steps:gentle?Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/38)+1:3});
    }
    const state=await snapshot(page);
    const forward=level?unit(tangent(state.forward,state.up)):state.forward;
    const desired=level?unit(tangent(sub(target,state.eye),state.up)):unit(sub(target,state.eye));
    assert.ok(dot(forward,desired)>.994,`Look converged for ${target} from ${state.eye} with ${state.forward}`);
  }
  return {setMove,use,lookAt,drag,close:async()=>{
    await setMove(0,0);
    await base?.detach();
  }};
}

async function travel(page,inputs,target,{within=.24,gentle=false}={}) {
  const start=await snapshot(page);
  if (norm(tangent(sub(target,start.eye),supportUp(start)))<within) return start;
  await inputs.lookAt(target,{level:true,gentle});
  await inputs.setMove(0,1);
  try {
    await page.waitForFunction(({target,within})=>{
      const {eye,angle}=window.roomReview.engine.frame();
      const up=angle<-1.5?[-1,0,0]:[0,1,0];
      const delta=target.map((n,i)=>n-eye[i]);
      const normal=delta.reduce((n,x,i)=>n+x*up[i],0);
      return Math.hypot(...delta.map((n,i)=>n-normal*up[i]))<within;
    },{target,within},{timeout:4500});
  } catch(error) {
    const {eye,forward}=await snapshot(page);
    throw Error(`Walk toward ${target} from ${start.eye} ended at ${eye} (${forward})`,{cause:error});
  } finally {
    await inputs.setMove(0,0);
  }
  await page.waitForTimeout(220);
  return snapshot(page);
}

async function storage(page,key) {
  return page.evaluate(key=>localStorage.getItem(key),key);
}

async function completeCourse(page,mobile) {
  const reader=active(page).locator('.room-reader');
  const completion=reader.locator('.room-complete');
  assert.equal(await reader.locator('.room-course-link').getAttribute('href'),courseUrl);
  assert.match(await reader.textContent(),/Codex Bootcamp 201/);
  const before=JSON.parse(await storage(page,progressKey)||'{}');
  await hit(page,`${room} .room-complete`,mobile);
  assert.equal(await completion.getAttribute('aria-pressed'),'true');
  const after=JSON.parse(await storage(page,progressKey));
  assert.equal(after.version,2);
  assert.equal(after.statuses[courseId],'done');
  assert.deepEqual({...after.statuses,[courseId]:undefined},{...before.statuses,[courseId]:undefined});
  return {courseId,state:after.statuses[courseId]};
}

async function journey(page,url,mobile,options={}) {
  const {output,record,gentle=false}=options;
  const mark=async name=>{
    if (output) await page.screenshot({path:path.join(output,`${mobile?'mobile':'desktop'}-${name}.png`)});
    if (gentle) await page.waitForTimeout(name==='reader'?1400:680);
  };
  const scriptErrors=[];
  const requests=[];
  page.on('pageerror',error=>scriptErrors.push(error.message));
  page.on('response',response=>{
    if (roomResource.test(response.url())) {
      requests.push({path:new URL(response.url()).pathname,status:response.status()});
    }
  });
  await page.goto(url+'?theme=space&world=dragon');
  await page.locator('.dragon-world[open][data-phase="reading"]').waitFor();
  if (await storage(page,soundKey)==='true') await hit(page,'.dragon-sound',mobile);
  await mark('stone');
  const keepStart=await record?.();
  await hit(page,'.dragon-world[open] .dragon-next',mobile);
  await phase(page,'explore',22000);
  const inputs=await control(page,mobile);
  let movement,placement,steering,rotation,course;
  try {
    const start=await snapshot(page);
    assert.ok(Math.abs(start.angle)<.01,'Original room orientation');
    assert.ok(norm(sub(start.key.position,keyStart))<.08,'Real tabletop key in the starting layout');
    if(gentle) {
      await inputs.lookAt([-2.6,2.65,-1.40],{gentle});
      await page.waitForTimeout(700);
      await inputs.lookAt(exit,{gentle});
      await page.waitForTimeout(650);
    }
    if(mobile) {
      await inputs.setMove(0,.64);
      await page.waitForTimeout(100);
      const before=await snapshot(page);
      await inputs.drag(25,12);
      const after=await snapshot(page);
      await inputs.setMove(0,0);
      const distance=norm(sub(before.eye,after.eye));
      const viewChange=norm(sub(before.forward,after.forward));
      assert.ok(distance>.02,'Touch joystick moves during the second touch');
      assert.ok(viewChange>.05,'Second touch simultaneously changes view');
      movement={device:'touch',combinedMove:distance,combinedLook:viewChange};
    } else {
      movement={device:'keyboard and mouse'};
    }
    await travel(page,inputs,[-.19,1.66,1.0],{gentle});
    await inputs.lookAt(keyStart,{gentle});
    const targeted=await snapshot(page);
    assert.ok(targeted.prompt.possible,`Reachable tabletop pickup: ${JSON.stringify(targeted.prompt)}`);
    assert.ok(await active(page).getAttribute('data-marker')!==null,'The contextual prompt is attached to the tabletop key');
    await mark('key-table');
    await inputs.use();
    const held=await snapshot(page);
    assert.ok(held.key.held,'Actual pointer/touch input picks up the key');
    await inputs.lookAt([.22,0,.70],{gentle});
    const near=await snapshot(page);
    assert.ok(near.key.destination,'A floor ray gives a prospective resting spot');
    await inputs.lookAt([1.72,0,-1.65],{gentle});
    const far=await snapshot(page);
    assert.ok(far.key.destination,'A further floor ray gives a prospective resting spot');
    assert.ok(far.key.destination.length>near.key.destination.length*1.35,'A longer ray produces an appreciably larger world key');
    const nearRatio=near.key.destination.length/near.key.destination.depth;
    const farRatio=far.key.destination.length/far.key.destination.depth;
    assert.ok(Math.abs(nearRatio-farRatio)<.0001,'The camera-ray perspective ratio stays constant');
    await mark('key-perspective');
    await inputs.use();
    await page.waitForFunction(()=>window.roomReview.events.some(e=>e.name==='place'));
    const placed=await snapshot(page);
    assert.ok(!placed.key.held && !placed.key.inserted,'Ordinary placement leaves a real key and the lock stays closed');
    assert.ok(Math.abs(start.key.length-placed.key.length)>.038,`Placement changes actual size: ${start.key.length} => ${placed.key.length}`);
    assert.ok(norm(sub(placed.key.position,start.key.position))>.6,'Key is resting at its world target');
    await mark('key-placed');
    await travel(page,inputs,[1.38,1.66,-.98],{gentle,within:.32});
    await inputs.lookAt(placed.key.position,{gentle});
    assert.ok((await snapshot(page)).prompt.possible,'Reachable placed key can be re-grabbed');
    await inputs.use();
    assert.ok((await snapshot(page)).key.held,'Re-grab succeeds');
    await travel(page,inputs,[1.59,1.66,-2.45],{gentle});
    await inputs.lookAt(socket,{gentle});
    const distant=await snapshot(page);
    assert.equal(distant.prompt.kind,'lock','Approaching from farther away still aims at the same lock');
    assert.ok(!distant.key.fit,'The farther ray produces a physically oversized key');
    if (!mobile) await inputs.use();
    assert.ok((await snapshot(page)).key.held,'Wrong size leaves the key in hand');
    await mark('lock-wrong-size');
    const candidates=[-2.90,-3.22,-3.46,-3.62,-3.04,-2.64,-2.32];
    let fitted=distant;
    for(const z of candidates) {
      if(fitted.key.fit || fitted.key.inserted) break;
      await travel(page,inputs,[1.59,1.66,z],{gentle,within:.11});
      await inputs.lookAt(socket,{gentle});
      fitted=await snapshot(page);
      if (!fitted.key.fit && fitted.prompt.kind!=='lock') {
        await page.waitForTimeout(240);
        await inputs.lookAt(socket,{gentle});
        fitted=await snapshot(page);
      }
    }
    assert.ok(fitted.key.fit || fitted.key.inserted,`At the socket, nearby drop distance produces a key that fits: ${JSON.stringify(fitted.key)}`);
    await mark('lock-align');
    if (!fitted.key.inserted) await inputs.use();
    await page.waitForFunction(()=>window.roomReview.engine.frame().smallDoor===1);
    await phase(page,'explore');
    const unlocked=await snapshot(page);
    assert.ok(unlocked.key.inserted&&unlocked.angle===0&&unlocked.wheel.angle===0,
      'The key opens the little door and leaves the room and wheel stationary');
    await inputs.lookAt(helm,{gentle});
    const discovered=await snapshot(page);
    assert.ok(discovered.prompt.kind==='helm'&&discovered.prompt.possible,'The revealed wheel is an independent nearby interaction');
    assert.equal(discovered.angle,0,'Looking at the wheel never turns the room');
    await mark('wheel-discovered');
    await inputs.use();
    await phase(page,'turn');
    const control=active(page).locator('.room-helm-drag');
    const box=await control.boundingBox();
    assert.ok(box?.width,'Wheel has an active drag surface');
    await mark('wheel-gripped');
    assert.equal((await snapshot(page)).angle,0,'Gripping alone never starts the roll');
    const span=Math.max(126,Math.min(285,box.width*.53));
    await inputs.drag(Math.round(span*.47),0,{surface:control,steps:7,delay:gentle?52:22});
    const partial=await snapshot(page);
    assert.ok(partial.wheel.angle>.61&&partial.wheel.angle<.86,'Partial drag advances the wheel by the input distance');
    assert.equal(partial.angle,-partial.wheel.angle,'Partial wheel and room angles are locked together');
    await mark('wheel-paused');
    await page.waitForTimeout(gentle?340:420);
    const paused=await snapshot(page);
    assert.equal(paused.wheel.angle,partial.wheel.angle,'Releasing the controls preserves the chosen angle');
    assert.equal(paused.angle,partial.angle,'The room stays still until the next drag');
    assert.ok(paused.wheel.motion<.02,'The mechanism loses drive after the drag stops');
    await inputs.drag(Math.round(span*.59),0,{surface:control,steps:10,delay:gentle?44:16});
    await phase(page,'rotated');
    const from=await snapshot(page);
    assert.ok(Math.abs(from.angle+Math.PI/2)<.018,'The room geometry has rotated 90 degrees');
    assert.ok(from.up[0]<-.98,'The original +X wall now supports a new upright frame');
    assert.equal(from.wheel.angle,Math.PI/2,'The wheel automatically locks at 90 degrees');
    assert.ok(from.wheel.latched&&await control.isHidden(),'Normal controls return once the wheel has locked');
    await mark('new-floor');
    if(gentle) {
      await inputs.lookAt([-2.36,.83,-1.52],{gentle});
      await page.waitForTimeout(710);
    }
    await travel(page,inputs,[from.eye[0],4.38,-1.46],{gentle,within:.31});
    const moved=await snapshot(page);
    assert.ok(moved.eye[1]>from.eye[1]+1.2 && Math.abs(moved.eye[0]-from.eye[0])<.12,
      `Movement is along the previous wall, ${from.eye} to ${moved.eye}`);
    await inputs.lookAt(exit,{gentle});
    assert.ok((await snapshot(page)).prompt.possible,'Aimed at reachable ceiling exit');
    await mark('exit');
    await inputs.use();
    await phase(page,'reveal');
    if(output) {
      await page.waitForTimeout(870);
      await mark('stars');
    }
    await phase(page,'reading');
    assert.equal(await storage(page,saveKey),'cleared');
    await mark('reader');
    const scrolling=active(page).locator('.room-study-scroll');
    const readerSize=await scrolling.evaluate(el=>({height:el.clientHeight,content:el.scrollHeight}));
    const exercise=active(page).locator('.room-exercise summary');
    const toggleExercise=()=>hit(page,`${room} .room-exercise summary`,mobile);
    await toggleExercise();
    assert.ok(await exercise.evaluate(el=>!el.parentElement.open),'Exercise can collapse on the integrated reader');
    await toggleExercise();
    if(mobile&&readerSize.content>readerSize.height) {
      const b=await scrolling.boundingBox();
      const client=await page.context().newCDPSession(page);
      try {
        const p={x:Math.round(b.x+b.width*.45),y:Math.round(b.y+b.height*.76)};
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
        for(let i=1;i<=6;i++) {
          await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,y:p.y-i*25}]});
        }
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.waitForFunction(()=>document.querySelector('.room-study-scroll').scrollTop>15);
      } finally {await client.detach();}
    }
    course={...await completeCourse(page,mobile),readerSize};
    if(gentle) await page.waitForTimeout(850);
    placement={original:start.key.length,held:held.key.length,near:near.key.destination,far:far.key.destination,
      dropped:placed.key.length,dropPosition:placed.key.position,lockFromFar:distant.key.fit,
      matched:fitted.key.destination||unlocked.key,lockEye:fitted.eye};
    steering={unlockedAngle:unlocked.angle,engagedAtZero:true,pauseAngle:partial.wheel.angle,
      pauseDrift:paused.angle-partial.angle,latchedAngle:from.wheel.angle,latched:from.wheel.latched};
    rotation={angle:from.angle,up:from.up,beforeWalk:from.eye,afterWalk:moved.eye};
  } finally {
    await inputs.close();
  }
  assert.deepEqual(scriptErrors,[]);
  assert.ok(requests.length && requests.every(request=>request.status<400),`Failed room assets: ${JSON.stringify(requests.filter(request=>request.status>=400))}`);
  const report=await page.evaluate(resourcePattern=>{
    const {scenes,handoff,slate,rise,unlock,turn,reveal,openReader,frames,events,timeOrigin}=window.roomReview;
    const renderPattern=new RegExp(resourcePattern);
    const timing=rows=>{
      const sorted=rows.map(row=>row.delta).sort((a,b)=>a-b);
      const at=q=>sorted[Math.max(0,Math.ceil(sorted.length*q)-1)];
      return {samples:sorted.length,median:at(.5),p95:at(.95),slowFrames:sorted.filter(ms=>ms>50).length};
    };
    const canvas=document.querySelector('.room-view');
    const gl=canvas.getContext('webgl2');
    const debug=gl?.getExtension('WEBGL_debug_renderer_info');
    const assets=performance.getEntriesByType('resource').filter(entry=>renderPattern.test(entry.name));
    return {scenes,handoff,slate,rise,unlock,turn,reveal,openReader,events,timeOrigin,
      cost:{...timing(frames),rolling:timing(frames.filter(row=>row.phase==='turn')),
        portal:timing(frames.filter(row=>row.phase==='reveal')),
        gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
        drawingBuffer:[canvas.width,canvas.height],roomAssetsBytes:assets.reduce((n,a)=>n+a.encodedBodySize,0)}};
  },roomResource.source);
  let trace=0;
  for(const row of report.scenes) {
    if (row.phase===['dragon-reading','rise','explore','turn','rotated','reveal','reading'][trace]) trace++;
  }
  assert.equal(trace,7,'Handoff, low arrival, exploration, roll, new gravity, exit and course occur in order');
  const dustPhases=report.handoff.map(sample=>sample.phase);
  for (const expected of ['impact','ground','opaque','clearing','removed']) {
    assert.ok(dustPhases.includes(expected),`Stone fall reaches ${expected}: ${dustPhases}`);
  }
  const loaded=report.handoff.find(sample=>sample.mounted);
  assert.ok(['opaque','clearing'].includes(loaded?.phase),'The room is already behind dust before the reveal');
  assert.equal(report.handoff.find(sample=>sample.phase==='opaque'&&sample.alpha!==null)?.alpha,255,
    'The live dust buffer makes the 2D to 3D cut while fully opaque');
  assert.ok(report.handoff.find(sample=>sample.phase==='impact')?.depth,'A separate spatial stage carries the pre-cut camera fall');
  const firstSlate=report.slate[0];
  assert.ok(firstSlate&&report.slate.some(sample=>Math.abs(sample.perspective)>.0003 &&
    sample.width>firstSlate.width*1.18&&Math.abs(sample.bottom-firstSlate.bottom)<firstSlate.height*.13),
    'The top of the live tablet approaches in perspective while the bottom remains at the hinge');
  const eyes=report.rise;
  const low=eyes.find(sample=>!sample.dust&&sample.eye[1]<.53);
  assert.ok(low,'Low first-person vantage is visible after dust clears');
  assert.ok(eyes.some(sample=>sample.eye[1]>.65&&sample.eye[1]<1.55),'Standing is a continuous rise');
  assert.ok(eyes.at(-1)?.eye[1]>1.5,'Player stands before receiving control');
  assert.ok(report.turn.some(row=>row.angle<-.4 && row.angle>-1.4),'Rotation advances through intermediate physical angles');
  assert.ok(report.unlock.some(row=>row.smallDoor>.03&&row.smallDoor<.97) &&
    report.unlock.every(row=>row.angle===0),'Small door opens progressively while the room stays still');
  assert.ok(report.turn.every(row=>Math.abs(row.angle+row.wheel.angle)<1e-8),
    'The scene and wheel remain coupled throughout visibly sampled turns');
  assert.equal(report.events.filter(row=>row.name==='wheel-latch').length,1,'The wheel latches only once');
  const worldTurn=report.turn.map(row=>row.roll).filter(Boolean);
  assert.ok(worldTurn.some(row=>row.slide>.1&&row.slide<.95)&&worldTurn.some(row=>row.fall>.1&&row.fall<.95),
    'Furnishings slide and fall in different moments during the roll');
  assert.ok(report.reveal.some(row=>row.exitDoor>.15&&row.exitDoor<.85),'Ceiling hatch opens progressively');
  const projections=report.reveal.filter(row=>row.carrier?.preparing&&row.carrier.projected).map(row=>row.carrier);
  assert.ok(projections.length>=2&&projections.every(row=>row.inert),'A real course surface is projected but inert as it approaches');
  const area=row=>row.width*row.height;
  assert.ok(Math.max(...projections.map(area))>Math.min(...projections.map(area))*1.12,'The projected course grows with the approach');
  assert.ok(report.openReader?.projected&&!report.openReader.inert,'The same projected course becomes interactive in reading');
  return {keepStart,movement,placement,steering,rotation,course,requests,...report};
}

async function resilience(browser,url,mobile) {
  const context=await browser.newContext(optionsFor(mobile,{reducedMotion:'reduce'}));
  try {
    await observe(context);
    const page=await context.newPage();
    const downloads=[];
    page.on('request',request=>{if(roomResource.test(request.url())) downloads.push(request.url());});
    await page.goto(url+'?theme=space');
    await page.locator('.room-entry').first().waitFor();
    assert.equal(downloads.length,0,'Course listing does not download the room renderer or assets');
    await page.goto(url+'?theme=space&world=room');
    await phase(page,'explore');
    const controls=await control(page,mobile);
    assert.equal(await active(page).locator('.room-settings').getAttribute('aria-expanded'),'false');
    assert.ok(!await active(page).locator('.room-tools').isVisible(),'Settings controls start hidden from the room view');
    let sawPointerLock=false;
    try {
      const initial=await snapshot(page);
      if (!mobile) {
        await openTools(page,mobile);
        const lock=active(page).locator('.room-lock');
        await lock.click();
        await page.waitForFunction(()=>document.pointerLockElement!=null,null,{timeout:3500});
        sawPointerLock=true;
        // Chromium exits native lock on Escape in interactive windows. The app also handles scripted Escape.
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>document.pointerLockElement==null,null,{timeout:3500});
        await phase(page,'explore');
      }
      await controls.lookAt(keyStart,{level:true});
      await controls.setMove(0,1);
      await page.waitForTimeout(270);
      await controls.setMove(0,0);
      assert.ok(norm(sub((await snapshot(page)).eye,initial.eye))>.15,'Controls work before reset');
      await travel(page,controls,[-1.95,1.66,.57],{within:.21});
      await controls.lookAt([-1.95,0,-1.10],{level:true});
      await controls.setMove(0,1);
      await page.waitForTimeout(1450);
      await controls.setMove(0,0);
      const stopped=await snapshot(page);
      assert.ok(stopped.eye[2]>=-.255 && stopped.eye[2]<.10,'Walking forward stops at the table collision boundary');
      await openTools(page,mobile);
      await hit(page,`${room} .room-reset`,mobile);
      await phase(page,'explore');
      assert.ok(norm(sub((await snapshot(page)).eye,initial.eye))<.06,'Reset returns to original spawn');
      await openTools(page,mobile);
      await hit(page,`${room} .room-sound`,mobile);
      assert.equal(await storage(page,soundKey),'true','Mute preference is shared with previous lessons');
      await hit(page,`${room} .room-skip`,mobile);
      await phase(page,'reading');
      assert.equal(await storage(page,saveKey),null,'Accessibility skip does not claim a solved puzzle');
      await hit(page,`${room} .room-replay`,mobile);
      await phase(page,'explore');
      await openTools(page,mobile);
      await hit(page,`${room} .room-exit`,mobile);
      await page.locator(room).waitFor({state:'detached'});
    } finally { await controls.close(); }
    return {reducedMotion:true,pointerLock:sawPointerLock,settings:true,tableCollision:true,reset:true,mute:true,skip:true,replay:true,exit:true,listingDownloads:0};
  } finally {await context.close();}
}

function optionsFor(mobile,overrides={}) {
  return {...(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}}),
    deviceScaleFactor:1,locale:'zh-CN',...overrides};
}

async function main() {
  const root=path.join(__dirname,'..');
  const port=process.env.ROOM_QA_PORT||'8179';
  const url=process.env.ROOM_QA_URL||`http://127.0.0.1:${port}/`;
  const server=process.env.ROOM_QA_URL?undefined:spawn('python3',['start-preview.py','--port',port,'--no-browser'],{cwd:root,stdio:'ignore'});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const output=process.env.ROOM_REVIEW_DIR;
  if(output) fs.mkdirSync(output,{recursive:true});
  try {
    for(let tries=0;tries<30;tries++){
      if(await fetch(url).then(response=>response.ok,()=>false)) break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    const modes=process.argv.slice(2);
    for(const mobile of [false,true]) {
      const name=mobile?'mobile':'desktop';
      if(modes.length && !modes.includes(name)) continue;
      const context=await browser.newContext(optionsFor(mobile));
      try {
        await observe(context,true);
        const page=await context.newPage();
        const run=await journey(page,url,mobile,{output});
        const recovery=await resilience(browser,url,mobile);
        if(output) fs.writeFileSync(path.join(output,`${name}.json`),JSON.stringify({...run,recovery},null,2));
        console.log(name,run.movement,run.rotation,run.cost,recovery);
      } finally {await context.close();}
    }
  } finally {
    await browser.close();
    server?.kill();
  }
}

module.exports={journey,observe,optionsFor,resilience,snapshot};
if(require.main===module) main().catch(error=>{console.error(error);process.exitCode=1;});
