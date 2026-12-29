const ROOT = new URL('./', import.meta.url);
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BODY = /^[a-z0-9]+(?:-[a-z0-9]+)*\.html$/;
export const slots = Object.freeze(Array.from({length:10}, (_,i)=>String(i+1).padStart(2,'0')));
const check = (condition, message) => { if (!condition) throw new Error(message); };
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const str = (x,n) => typeof x === 'string' && x.trim().length > 0 && x.length <= n;
const id = x => str(x,64) && ID.test(x);
export function validateActive(x) {
  check(object(x) && x.schemaVersion === 1 && id(x.activePack),'Invalid active pack selector');
  return x.activePack;
}
export function validatePack(x, expectedId, {requireFull=false}={}) {
  check(object(x) && x.schemaVersion === 1 && id(x.packId) && x.packId === expectedId,'Invalid course pack');
  check(['pilot','full'].includes(x.scope) && object(x.slots),'Invalid course pack scope');
  const keys=Object.keys(x.slots), seen=new Set();
  check(keys.length>0 && keys.every(k=>slots.includes(k)),'Invalid course slots');
  check(!requireFull || x.scope==='full','A production pack must declare full scope');
  check(x.scope!=='full' || keys.length===slots.length,'A full pack must contain all ten slots');
  for (const k of keys) {
    const c=x.slots[k], p=c?.paper;
    check(object(c) && id(c.id) && !seen.has(c.id) && Number.isSafeInteger(c.progressVersion) && c.progressVersion>0,`Invalid or duplicated course identity at ${k}`);
    seen.add(c.id);
    check(str(c.title,72) && str(c.subtitle,36) && str(c.content,80) && BODY.test(c.content),`Invalid course labels/body at ${k}`);
    check(object(p) && str(p.intro,110) && str(p.heading,46) && Array.isArray(p.bullets) && p.bullets.length>=1 && p.bullets.length<=3 && p.bullets.every(b=>str(b,52)),`Invalid printable summary at ${k}`);
  }
  return x;
}
async function from(url, type, fetcher) {
  const res=await fetcher(url, {credentials:'same-origin', redirect:'error'});
  if(!res.ok)throw new Error(`Course resource unavailable: ${res.status}`);
  return type==='json'?res.json():res.text();
}
export async function describeCourse(slot, {root=ROOT,fetcher=fetch}={}) {
  check(slots.includes(slot),'Unknown scene slot');
  const packId=validateActive(await from(new URL('active.json',root),'json',fetcher));
  const base=new URL(`packs/${packId}/`,root);
  const pack=validatePack(await from(new URL('pack.json',base),'json',fetcher),packId);
  const course=pack.slots[slot];
  check(course,`Course slot ${slot} is not configured`);
  return {course,slot,packId,base};
}
export async function loadCourse(slot,options={}) {
  const {course,packId,base}=await describeCourse(slot,options);
  const {fetcher=fetch}=options;
  const html=await from(new URL(course.content,base),'text',fetcher);
  check(html.trim(),'Empty lesson');
  return {course,slot,packId,html};
}
