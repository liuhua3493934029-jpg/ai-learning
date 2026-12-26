import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fromIndex, packReader} from '../pack-reader.mjs';

const index = await readFile(new URL('../../index.html',import.meta.url),'utf8');
const fixture = fromIndex(index);
const temp = async t => {
  const dir = await mkdtemp(join(tmpdir(),'chime-reader-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  return dir;
};
const fetcher = async url => new Response(await readFile(url));
async function load(output) {
  const {loadCourse} = await import(pathToFileURL(join(output,'course-packs/catalog.mjs')));
  return loadCourse('08',{fetcher});
}

test('pilot takes literal main-route text and link, refusing silent changes to ordering', () => {
  const {course,html} = fixture;
  assert.equal(course.id,'new-eval');
  for (const text of [course.title,course.subtitle,course.paper.intro,course.paper.bullets[0]]) {
    assert.ok(index.includes("'"+text+"'"));
  }
  const legacy='https://www.deeplearning.ai/courses/evaluating-ai-agents';
  assert.ok(html.includes('href="https://www.deeplearning.ai/short-courses/evaluating-ai-agents/"'));
  assert.ok(fromIndex(index.replace(legacy,'https://example.org/new-source')).html.includes('href="https://example.org/new-source"'));
  assert.throws(()=>fromIndex(index.replace("id:'new-mcp'", "id:'alternate'")), /order changed/);
  assert.throws(()=>fromIndex(index.replace("id:'new-eval'", "id:'alternate'")), /order changed/);
  const updated = fromIndex(index.replace(course.title,'Different Title').replace(course.paper.intro,'A & <B>'));
  assert.equal(updated.course.title,'Different Title');
  assert.match(updated.html,/A &amp; &lt;B&gt;/);
});

test('catalog loader sees only slot 08, original source has no writes', async t => {
  const out = await temp(t);
  await packReader(out);
  const entry = await load(out);
  assert.deepEqual(entry.course,fixture.course);
  assert.equal(entry.html,fixture.html);
  assert.deepEqual(await readdir(join(out,'course-packs/packs')),['star-index']);
  const generated = JSON.parse(await readFile(join(out,'course-packs/packs/star-index/pack.json')));
  assert.deepEqual(Object.keys(generated.slots),['08']);
  assert.equal(generated.scope,'pilot');
});

test('active slot 08 overrides pilot and retains independent course identities / versions', async t => {
  const work = await temp(t), out = join(work,'preview'), source = join(work,'source');
  const pack = join(source,'packs','sample');
  await mkdir(pack,{recursive:true});
  await writeFile(join(source,'active.json'),JSON.stringify({schemaVersion:1,activePack:'sample'}));
  const alternate = {...fixture.course, id:'sample-text', title:'示例课程', content:'example.html'};
  const config = {schemaVersion:1,packId:'sample',scope:'pilot',slots:{'06':fixture.course}};
  const save = () => writeFile(join(pack,'pack.json'),JSON.stringify(config));
  await save();
  await assert.rejects(packReader(out,source),/lacks slot 08/);
  config.slots['08'] = alternate;
  await save();
  await assert.rejects(packReader(out,source),/ENOENT/);
  await writeFile(join(pack,'example.html'),'<p>例文</p>');
  await packReader(out,source);
  const first = await load(out);
  assert.deepEqual(first.course,alternate);
  assert.equal(first.html,'<p>例文</p>');
  const {readProgress,writeProgress} = await import(pathToFileURL(join(out,'course-packs/progress.mjs')));
  const store = {getItem(k){return this[k]??null}, setItem(k,v){this[k]=v}};
  writeProgress(store,first,'done');
  assert.equal(readProgress(store,first),'done');
  assert.equal(readProgress(store,{...first,course:fixture.course}),'todo');
  alternate.progressVersion++;
  await save();
  await packReader(out,source);
  assert.equal(readProgress(store,await load(out)),'todo');
  assert.equal(store.ai_learning_tracker_v2,undefined);
});
