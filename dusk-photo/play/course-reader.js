import snapshot from './course-snapshot.mjs';
import {loadCourse} from '../course-packs/catalog.mjs';
import {readProgress,writeProgress,observeProgress} from '../course-packs/progress.mjs';

const $=id=>document.getElementById(id);
const allowed=new Set('P SPAN B I STRONG EM SMALL H2 H3 H4 SECTION ASIDE BLOCKQUOTE PRE CODE UL OL LI DETAILS SUMMARY A BR HR'.split(' '));
const attrs=new Set(['class','id','aria-label','aria-labelledby']);
function contentFragment(html){
 const raw=new DOMParser().parseFromString(html,'text/html');
 const out=document.createDocumentFragment();
 function copy(n,target){
  if(n.nodeType===3){target.append(document.createTextNode(n.data));return;}
  if(n.nodeType!==1||!allowed.has(n.tagName))return;
  const el=document.createElement(n.tagName.toLowerCase());
  for(const a of n.attributes){
   if(attrs.has(a.name))el.setAttribute(a.name,a.value);
   if(n.tagName==='A'&&a.name==='href'){
    try{const url=new URL(a.value);if(url.protocol==='https:'){el.href=url.href;el.target='_blank';el.rel='noopener noreferrer'}}catch{}
   }
  }
  for(const c of n.childNodes)copy(c,el);
  target.append(el);
 }
 for(const n of raw.body.childNodes)copy(n,out);
 if(!out.textContent.trim())throw Error('Course body unavailable');
 return out;
}
export function createCourseReader(slot){
 let entry=null, pending=null, volatileComplete=null;
 const ordinal=['','一','二','三','四','五','六','七','八','九','十'][Number(slot)];
 const done=$('lesson-done'),note=$('lesson-read-note'),sheet=$('lesson-sheet');
 const refresh=()=>{
  if(!entry)return;
  let complete=false;
  try{complete=readProgress(localStorage,entry)==='done'}catch{}
  if(volatileComplete!==null)complete=volatileComplete;
  done.textContent=complete?'已完成 · 撤销':'标记完成';
  done.setAttribute('aria-pressed',String(complete));
  $('lesson-return').hidden=!complete;
 };
 observeProgress(()=>{
  volatileComplete=null;
  refresh();
 });
 function present(data){
   if(entry&&JSON.stringify(entry)===JSON.stringify(data))return true;
   const c=data.course,p=c.paper,body=contentFragment(data.html);
   $('lesson-print-title').textContent=c.title;
   $('lesson-print-subtitle').textContent=c.subtitle;
   $('lesson-print-intro').textContent=p.intro;
   $('lesson-print-heading').textContent=p.heading;
   $('lesson-print-bullets').replaceChildren(...p.bullets.map(t=>{const li=document.createElement('li');li.textContent=t;return li}));
   $('lesson-title').textContent=c.title;
   $('lesson-original').replaceChildren(body);
   sheet.setAttribute('aria-label',`接过讲义，打开第${ordinal}课 ${c.subtitle}`);
   entry=data;return true;
 }
 function load(){
  if(!entry&&snapshot.slot===slot){try{present(snapshot)}catch{}}
  if(!pending)pending=loadCourse(slot).then(present).catch(()=>{pending=null;return Boolean(entry)});
  return entry?Promise.resolve(true):pending;
 }
 done.onclick=()=>{
  if(!entry)return;
  const finish=done.getAttribute('aria-pressed')!=='true';
  try{
   writeProgress(localStorage,entry,finish?'done':'todo');volatileComplete=null;
   note.textContent=finish?`已标记第${ordinal}课完成。`:'已撤销完成标记。';
  }catch{
   volatileComplete=finish;
   note.textContent=finish?'浏览器未保存进度，但本次可以继续归还讲义。':'已撤销本次完成标记。';
  }
  refresh();
  if(finish)document.body.dispatchEvent(new CustomEvent('course:reading-complete',{bubbles:true,detail:{slot,courseId:entry.course.id}}));
 };
 return {load,refresh};
}
