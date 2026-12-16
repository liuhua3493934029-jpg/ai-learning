import snapshot from './course-snapshot.mjs';
import {loadCourse} from '../course-packs/catalog.mjs';
import {readProgress,writeProgress} from '../course-packs/progress.mjs';

const $=id=>document.getElementById(id);
// Use the linked course from the active lesson pack, not a hard-coded URL.
function officialCourseURL(html){
 const raw=new DOMParser().parseFromString(html,'text/html');
 const href=raw.querySelector('.paper-course-link a[href]')?.getAttribute('href');
 if(!href)throw Error('No official course link');
 const url=new URL(href);
 if(url.protocol!=='https:')throw Error('Unsupported official course link');
 return url.href;
}
export function createCourseReader(slot){
 let entry=null, pending=null, volatileComplete=null;
 const ordinal=['','一','二','三','四','五','六','七','八','九','十'][Number(slot)];
 const done=$('lesson-done'),sheet=$('lesson-sheet');
 const refresh=()=>{
  if(!entry)return;
  let complete=false;
  try{complete=readProgress(localStorage,entry)==='done'}catch{}
  if(volatileComplete!==null)complete=volatileComplete;
  done.textContent=complete?'已完成 · 撤销':'标记完成';
  done.setAttribute('aria-pressed',String(complete));
  $('lesson-return').hidden=!complete;
 };
 function present(data){
   if(entry&&JSON.stringify(entry)===JSON.stringify(data))return true;
   const c=data.course,href=officialCourseURL(data.html);
   $('lesson-print-title').textContent=c.title;
   $('lesson-title').textContent=c.title;
   $('lesson-course-link').href=href;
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
  }catch{
   volatileComplete=finish;
  }
  refresh();
  if(finish)document.body.dispatchEvent(new CustomEvent('course:reading-complete',{bubbles:true,detail:{slot,courseId:entry.course.id}}));
 };
 return {load,refresh};
}
