import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourse,validateActive,validatePack,slots} from '../dusk-photo/course-packs/catalog.mjs';
import {readProgress,writeProgress} from '../dusk-photo/course-packs/progress.mjs';
const dir=new URL('../dusk-photo/course-packs/',import.meta.url);
const fetchFile=async url=>new Response(await readFile(url));
const base=await loadCourse('06',{root:dir,fetcher:fetchFile});
const six=base.course;
test('default pack and approved body load only requested resources',async()=>{
 const paths=[];
 const e=await loadCourse('06',{root:dir,fetcher:u=>{paths.push(u.pathname.slice(dir.pathname.length));return fetchFile(u)}});
 assert.deepEqual(paths,['active.json','packs/ai-learning/pack.json','packs/ai-learning/ai-code-review.html']);
 assert.equal(e.course.title,'AI Code Review');
 assert.match(e.html,/第二次打开相册/);
 assert.equal([...e.html.matchAll(/<details>/g)].length,4);
 assert.doesNotMatch(e.html,/<script\b/i);
});
test('one selector swaps all ten slots without altering scene code',async()=>{
 const root=new URL('https://example.test/course-packs/');
 const makePack=packId=>({schemaVersion:1,scope:'full',packId,slots:Object.fromEntries(slots.map(slot=>[slot,{...six,id:`${packId}-${slot}`,content:`lesson-${slot}.html`,title:`${packId} ${slot}`}]))});
 let activePack='alpha';
 const fetcher=async u=>{
  const p=u.pathname.slice(root.pathname.length);
  if(p==='active.json')return Response.json({schemaVersion:1,activePack});
  const [,pack,file]=p.split('/');
  return file==='pack.json'?Response.json(makePack(pack)):new Response(`<p>${pack}/${file}</p>`);
 };
 for(const pack of ['alpha','beta']){
  activePack=pack;
  for(const slot of slots){
   const e=await loadCourse(slot,{root,fetcher});
   assert.equal(e.course.id,`${pack}-${slot}`);
   assert.equal(e.html,`<p>${pack}/lesson-${slot}.html</p>`);
  }
 }
});
test('rejects incomplete production packs, invalid paths and duplicate identities',()=>{
 assert.throws(()=>validateActive({schemaVersion:1,activePack:'../admin'}));
 const pack={schemaVersion:1,packId:'example',scope:'pilot',slots:{'06':six}};
 assert.throws(()=>validatePack(pack,'example',{requireFull:true}));
 assert.throws(()=>validatePack({...pack,scope:'full'},'example'));
 assert.throws(()=>validatePack({...pack,slots:{'06':{...six,content:'../escape.html'}}},'example'));
 assert.throws(()=>validatePack({...pack,slots:{'06':six,'07':six}},'example'));
});
test('default old progress preserved; replacements and revisions start fresh',()=>{
 const cache=new Map([['ai_learning_tracker_v2',JSON.stringify({version:2,statuses:{'new-review':'done','lesson-other':'skip'}})]]);
 const store={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
 const swap={...base,packId:'alternative',course:{...six,id:'other-topic'}};
 assert.equal(readProgress(store,base),'done');
 assert.equal(readProgress(store,swap),'todo');
 writeProgress(store,swap,'done');
 assert.equal(readProgress(store,{...swap,course:{...swap.course,progressVersion:2}}),'todo');
 writeProgress(store,base,'todo');
 assert.equal(readProgress(store,swap),'done');
 assert.equal(readProgress(store,base),'todo');
 assert.equal(JSON.parse(store.getItem('ai_learning_tracker_v2')).statuses['lesson-other'],'skip');
});
test('unknown slot or unavailable body rejects rather than showing old content',async()=>{
 await assert.rejects(loadCourse('01',{root:dir,fetcher:fetchFile}),/not configured/);
 await assert.rejects(loadCourse('06',{root:dir,fetcher:u=>u.pathname.endsWith('.html')?new Response('',{status:404}):fetchFile(u)}),/404/);
});

test('built-in paper and reader snapshot comes from the active pack',async()=>{
  const {default:snapshot}=await import('../dusk-photo/play/course-snapshot.mjs');
  assert.deepEqual(snapshot,await loadCourse('06',{fetcher:fetchFile}));
});

test('reset/import of an older tracker cannot revive a former completion',()=>{
 const cache=new Map();
 const store={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
 writeProgress(store,base,'done');
 assert.equal(readProgress(store,base),'done');
 store.setItem('ai_learning_tracker_v2',JSON.stringify({version:2,statuses:{'old-3':'done'}}));
 assert.equal(readProgress(store,base),'todo');
});
