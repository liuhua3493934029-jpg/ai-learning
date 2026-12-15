import {readFile,writeFile} from 'node:fs/promises';
import {loadCourse} from '../dusk-photo/course-packs/catalog.mjs';
const json=await loadCourse('06',{fetcher:async url=>new Response(await readFile(url))});
await writeFile(new URL('../dusk-photo/play/course-snapshot.mjs',import.meta.url),
  '// Generated from the course-pack manifest and body: node scripts/bake-course-snapshot.mjs\nexport default '+JSON.stringify(json)+';\n');
