// Project just the active eighth slot into this isolated preview. No changes
// to the site selector, the original course pack, or anyone's saved tracker.
import {readFile, writeFile, copyFile, mkdir} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateActive, validatePack} from '../dusk-photo/course-packs/catalog.mjs';

const lab = dirname(fileURLToPath(import.meta.url));
const packs = join(lab, '../dusk-photo/course-packs');
const read = name => readFile(name, 'utf8');
const json = value => JSON.stringify(value, null, 2) + '\n';
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Read the site's literal course records without evaluating the site's scripts.
// Exclude unnumbered staging stops. Abort when the curriculum changes instead
// of handing an unrelated course the same story/reading checkpoint.
export function fromIndex(index) {
  const data = index.match(/const\s+courses\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1];
  const prelude = index.match(/const\s+starPreludeIds\s*=\s*\[([^\]]+)\]/)?.[1];
  if (!data || !prelude) throw Error('Unrecognized course list');
  const omit = [...prelude.matchAll(/'([^']+)'/g)].map(m => m[1]);
  const records = data.trim().split(/}\s*,\s*{/).map(row => {
    const fields = [...row.matchAll(/(\w+)\s*:\s*'([^'\\]*)'/g)];
    const result = Object.fromEntries(fields.map(([,key,value]) => [key,value]));
    if (!result.group || !result.id) throw Error('Unrecognized course record');
    return result;
  });
  const main = records.filter(c => c.group === 'core' && !omit.includes(c.id));
  const c = main[7];
  if (main[6]?.id !== 'new-mcp' || c?.id !== 'new-eval' ||
      records.filter(row => row.id === c.id).length !== 1) {
    throw Error('Main course order changed. Configure slot 08 in the active pack.');
  }
  if (![c.title,c.source,c.desc,c.note,c.url].every(s => s?.trim()) ||
      new URL(c.url).protocol !== 'https:') throw Error('Invalid course data');
  // The partner's announcement uses the short-course permalink. Only
  // normalize this legacy index URL, never links supplied by a new pack.
  const sourceURL = c.url.replace(
    /^https:\/\/www\.deeplearning\.ai\/courses\/evaluating-ai-agents\/?$/,
    'https://www.deeplearning.ai/short-courses/evaluating-ai-agents/'
  );
  const course = {
    id:c.id, progressVersion:1, title:c.title, subtitle:c.source, content:c.id+'.html',
    paper:{intro:c.desc, heading:'学习备注', bullets:[c.note]}
  };
  const html = `<section><h2>课程内容</h2><p>${escape(c.desc)}</p></section>
<aside><h2>学习备注</h2><p>${escape(c.note)}</p></aside>
<p class="paper-course-link"><a href="${escape(sourceURL)}">打开原课程 ↗</a></p>
`;
  return {course, html};
}

export async function packReader(output, source = packs) {
  const packId = validateActive(JSON.parse(await read(join(source, 'active.json'))));
  const base = join(source, 'packs', packId);
  const original = validatePack(JSON.parse(await read(join(base, 'pack.json'))), packId);
  const active = original.slots['08'];
  if (!active && packId !== 'ai-learning') throw Error('Selected pack lacks slot 08');
  const {course, html} = active
    ? {course:active, html:await read(join(base, active.content))}
    : fromIndex(await read(join(lab, '../index.html')));
  if (!html.trim()) throw Error('Empty course');
  const id = active ? packId : 'star-index';
  const pack = validatePack({schemaVersion:1, packId:id, scope:'pilot', slots:{'08':course}}, id);
  const dest = join(output, 'course-packs'), target = join(dest, 'packs', id);
  await mkdir(join(output,'src'), {recursive:true});
  await mkdir(target, {recursive:true});
  for (const file of ['catalog.mjs','progress.mjs']) await copyFile(join(packs,file), join(dest,file));
  await copyFile(join(lab,'src/reader.css'), join(output,'src/reader.css'));
  await writeFile(join(target, course.content), html);
  await writeFile(join(target, 'pack.json'), json(pack));
  await writeFile(join(dest, 'active.json'), json({schemaVersion:1, activePack:id}));
  return {id, course};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw Error('Usage: node pack-reader.mjs PREVIEW_DIRECTORY');
  const {id,course} = await packReader(resolve(process.argv[2]));
  console.log(`08 / ${id} / ${course.id}@${course.progressVersion} / ${course.title}`);
}
