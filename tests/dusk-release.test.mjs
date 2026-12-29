import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, stat} from 'node:fs/promises';
import vm from 'node:vm';

const base=new URL('../dusk-photo/play/', import.meta.url);
const source=path=>readFile(new URL(path,base),'utf8');
const player=await source('play.js');
const story=JSON.parse(await source('story.json'));
const exists=async path=>assert.ok((await stat(new URL(path,base))).size>0,path);

test('relative Star and room entrances on a GitHub Pages subpath; no preview shortcuts',async()=>{
 const home=await source('../../index.html'), room=await source('../../space-worlds/room.js');
 const hub='https://example.org/ai-learning/?theme=space&world=room';
 const href=room.match(/class="dusk-entry" href="([^"]+)"/)[1];
 assert.equal(new URL(href,hub).pathname,'/ai-learning/dusk-photo/play/');
 assert.equal((room.match(/class="room-course-link"/g)||[]).length,1);
 const stops=vm.runInNewContext('('+home.match(/const stops=(\{[^;]+\});/)[1]+')');
 assert.equal(stops['new-review'],href);
 assert.ok(home.includes('const playDusk = star && stops[next.id]'));
 assert.ok(home.includes('continueLink.href = playDusk || next.url'));
 const entry=new URL(href,hub);
 for(const [id,n] of [['new-mcp',7],['new-eval',8]]){
  assert.equal(new URL(stops[id],hub).href,entry.href+'?stop='+n);
 }
 assert.ok(home.includes("mirror.href='./dusk-photo/play/?stop=9'"));
 assert.ok(home.includes("link.href = '"+href+"'"));
 const shell=await source('index.html'), rail=await source('rail.js');
 assert.match(shell,/src="rail\.js[?]/);
 assert.ok(rail.includes("mount('classroom.html'"));
 assert.ok(rail.includes("mount('../../mirror/"));
 const view=await source('classroom.html');
 const back=view.match(/class="dusk-home" target="_top" href="([^"]+)"/)[1].replace('&amp;','&');
 assert.equal(new URL(back,new URL(href,hub)).href,hub.replace('world=room','home=station'));
 assert.doesNotMatch(player+view+await source('lesson-paper.js'),/quickReturn|previewReturn|URLSearchParams|review=|play-review/);
});

test('all 24 story beats and both replies have landscape/portrait art or camera assets',async()=>{
 assert.deepEqual(story.shots.map(s=>s.id),Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0')));
 assert.deepEqual(Object.keys(story.branches),['A','B']);
 const preferred=vm.runInNewContext('('+player.match(/const preferred=([^;]+);/)[1]+')');
 const resolveCode=player.slice(player.indexOf('function frameURL('),player.indexOf('function preload('));
 const stems=new Set(['s12','s12-1','s16-alt','s11-1']);
 for(const shot of story.shots){
  if(/^S0[6-8]$/.test(shot.id))continue;
  stems.add(preferred[shot.id]||shot.id.toLowerCase());
  for(const line of shot.lines)if(line.frame)stems.add(line.frame);
 }
 for(const f of ['lesson-paper.js','planet-transition.js']){
  for(const m of (await source(f)).matchAll(/'(handoff\/wide-[a-z]+)'/g))stems.add(m[1]);
 }
 for(const matches of [false,true]){
  const frame=vm.runInNewContext(resolveCode+';frameURL',{mobile:{matches},art:'../art/assets/'});
  for(const stem of stems)await exists(frame(stem).split('?')[0]);
 }
 for(const f of ['pout','guide-v8','smile-v8','invite-v8','surprise-v8','classroom-golden-wide','classroom-golden-portrait'])await exists('../assets/'+f+'.webp');
 for(const path of ['clean/wink.webp','../art/assets/s23-message.svg','planet/planet.webp','planet/planet-map.webp','dusk-opening.woff','dusk-album.woff'])await exists(path);
});

test('every line, both branches, paper handoff, finale and score have local tracks',async()=>{
 const allLines=[...story.shots.flatMap(s=>s.lines),...Object.values(story.branches).flat()];
 const keys=allLines.map(l=>l.key).filter(Boolean).concat('paper01','paperRead','planetNext','planetFarewell');
 const cues=JSON.parse((await source('audio.js')).match(/durations = Object.freeze\((\{[^}]+\})\)/)[1]);
 assert.deepEqual(Object.keys(cues).sort(),keys.sort());
 const files=[...keys,'score','tail'].map(k=>k+'.mp3').sort();
 assert.deepEqual((await readdir(new URL('audio/',base))).sort(),files);
 for(const f of files)await exists('audio/'+f);
});
