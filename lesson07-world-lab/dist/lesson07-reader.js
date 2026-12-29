import {lesson07Course,bindLesson07Link} from './lesson07-course.js';

import {readProgress,writeProgress,observeProgress} from '../../dusk-photo/course-packs/progress.mjs';
let instance=0;
function make(tag,className,text){
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(text!==undefined)el.textContent=text;
 return el;
}
function ensureStyle(){
 if(document.getElementById('lesson07-reader-css'))return;
 const css=document.createElement('link');
 css.id='lesson07-reader-css';css.rel='stylesheet';
 css.href=new URL('./lesson07-reader.css',import.meta.url).href;
 document.head.append(css);
}
function restoreFocus(trigger){
 if(trigger?.isConnected&&typeof trigger.focus==='function')trigger.focus({preventScroll:true});
}

export function createLesson07Reader({
 course=lesson07Course,onContinue=()=>{},canOpen=()=>true,onModalChange=()=>{}
}={}){
 const dialog=make('dialog','l7-postcard');
 const paper=make('article','l7-postcard__paper');
 const title=make('h2','l7-postcard__title',course.title);
 const closer=make('button','l7-postcard__close','×');
 const number=make('p','l7-postcard__number',`课程 ${course.slot}`);
 const actions=make('div','l7-postcard__actions');
 const visit=make('a','l7-postcard__visit','打开课程');
 const onward=make('button','l7-postcard__onward','继续旅行');
 const stamp=make('i','l7-postcard__stamp');
 stamp.setAttribute('aria-hidden','true');
 title.id=`lesson07-title-${++instance}`;
 dialog.setAttribute('aria-labelledby',title.id);
 dialog.dataset.lesson07Reader='';
 closer.type=onward.type='button';
 closer.setAttribute('aria-label','关闭课程明信片');
 closer.autofocus=true;
 onward.dataset.lesson07Onward='';
 visit.dataset.lesson07External='';
 bindLesson07Link(visit,{course});
 const entry={packId:'nine-horizons',slot:course.slot,course:{...course,progressVersion:course.progressVersion??1}};
 const undo=make('button','l7-undo','撤销完成');
 undo.type='button';
 const warning=make('small','l7-warning');
 warning.setAttribute('role','status');
 function refresh(){
  let done=false;
  try{done=readProgress(localStorage,entry)==='done'}catch{}
  onward.textContent=done?'归还并继续':'读完并继续';
  undo.hidden=!done;
 }
 const unwatch=observeProgress(()=>{
  if(!dialog.open)return;
  // A revocation during the fold must not be overwritten by its delayed end.
  refresh();
  if(isReturning&&wasDone&&undo.hidden)dismiss(true);
 });
 function save(status){
  try{writeProgress(localStorage,entry,status);refresh();return true;}
  catch{warning.textContent='未能保存到此浏览器';return false;}
 }
 undo.onclick=()=>{if(!isReturning)save('todo')};
 actions.append(visit,onward,undo,warning);
 paper.append(closer,stamp,number,title,actions);
 dialog.append(paper);
 ensureStyle();
 document.body.append(dialog);

 let wasDone=false,opened=false,disposed=false,origin=null,backdropPointer=false,showSource=null,unfold=null,returnAnimation=null,pocketOrigin=null,pocketArtwork=null,isReturning=false;
 function unfoldFrom(from){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||typeof dialog.animate!=='function')return;
  const d=dialog.getBoundingClientRect(),sx=Math.min(1,from.width/d.width),sy=Math.min(1,from.height/d.height);
  const x=from.left+from.width*.5-d.left-d.width*.5,y=from.top+from.height*.5-d.top-d.height*.5;
  // Lift the folded sheet from the same on-screen seat, then open it flat.
  unfold=dialog.animate([
    {transform:`translate(${x}px,${y}px) scale(${sx},${sy}) rotate(-5deg)`,opacity:.95,offset:0},
    {transform:`translate(${x*.64}px,${y*.61-34}px) scale(${Math.max(sx,.24)},${Math.max(sy,.25)}) rotate(-8deg)`,opacity:1,offset:.32},
    {transform:`translate(${x*.18}px,${y*.13}px) scale(.87,.49) rotate(1deg)`,opacity:1,offset:.67},
    {transform:'translate(0,0) scale(1,1) rotate(0deg)',opacity:1}
  ],{duration:765,easing:'cubic-bezier(.22,.66,.25,1)'});
 }
 function finish(restore){
  if(!opened)return null;
  const source=origin;
  opened=false;origin=null;backdropPointer=false;
  unfold?.cancel();unfold=null;
  isReturning=false;pocketOrigin=null;pocketArtwork=null;returnAnimation?.cancel();returnAnimation=null;
  dialog.classList.remove('l7-postcard--returning','l7-postcard--cover-art');dialog.style.removeProperty('--l7-pocket-art');
  showSource?.(true);showSource=null;
  onModalChange(false);
  if(restore&&!dialog.open)restoreFocus(source);
  return source;
 }
 function dismiss(restore){
  if(dialog.open)dialog.close();
  return finish(restore);
 }
 closer.addEventListener('click',()=>dismiss(true));
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss(true)});
 // If a caller/browser closes the native dialog, still release atlas input.
 // A queued close from an earlier session must not release a reopened reader.
 dialog.addEventListener('close',()=>{if(!dialog.open)finish(true)});
 // Dismiss a real backdrop tap, not a swipe that began on the paper.
 dialog.addEventListener('pointerdown',e=>{backdropPointer=e.isPrimary&&e.target===dialog});
 dialog.addEventListener('pointercancel',()=>{backdropPointer=false});
 dialog.addEventListener('click',e=>{
  const outside=backdropPointer&&e.target===dialog;
  backdropPointer=false;
  if(outside)dismiss(true);
 });
 onward.addEventListener('click',async()=>{
  if(!dialog.open||isReturning)return;
  wasDone=!undo.hidden;
  refresh();
  if(wasDone&&undo.hidden)return;
  const from=typeof pocketOrigin==='function'?(pocketOrigin()||null):pocketOrigin;
  if(from&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&typeof dialog.animate==='function'){
   isReturning=true;
   unfold?.cancel();unfold=null;
   const d=dialog.getBoundingClientRect(),sx=Math.min(1,from.width/d.width),sy=Math.min(1,from.height/d.height);
   const x=from.left+from.width/2-d.left-d.width/2,y=from.top+from.height/2-d.top-d.height/2;
   const cover=pocketArtwork?.();
   if(cover){
    dialog.style.setProperty('--l7-pocket-art',`url("${cover}")`);
    dialog.classList.add('l7-postcard--cover-art');
   }
   dialog.classList.add('l7-postcard--returning');
   returnAnimation=dialog.animate([
    {transform:'translate(0,0) scale(1,1) rotate(0deg)',offset:0},
    {transform:`translate(${x*.45}px,${y*.42-27}px) scale(${Math.max(.38,sx)},${Math.max(.32,sy)}) rotate(-5deg)`,offset:.55},
    {transform:`translate(${x}px,${y}px) scale(${sx},${sy}) rotate(0deg)`,offset:1}
   ],{duration:690,fill:'forwards',easing:'cubic-bezier(.32,.02,.18,1)'});
   try{await returnAnimation.finished;}catch{return;}
   if(!dialog.open||!isReturning)return;
  }
  // Only this explicit action commits completion. Cancelled folds, visiting
  // the external course and returning to the seat do not.
  if(!wasDone)save('done');
  const source=dismiss(false);
  onContinue(source);
 });
 return {
  open(trigger,{from=null,returnTo=null,returnArt=null,showSource:toggle=null}={}){
   if(disposed||dialog.open||!canOpen(trigger))return false;
   origin=trigger?.focus&&trigger.isConnected?trigger:document.activeElement;
   dialog.classList.toggle('l7-postcard--unfold',!!from);
   warning.textContent='';refresh();dialog.showModal();
   opened=true;
   pocketOrigin=returnTo||from;pocketArtwork=returnArt;showSource=toggle;showSource?.(false);
   onModalChange(true,!!from);
   if(from)unfoldFrom(from);
   return true;
  },
  close(){if(!dialog.open)return false;dismiss(true);return true;},
  isOpen:()=>dialog.open,
  dispose(){if(disposed)return;disposed=true;unwatch();dismiss(true);dialog.remove();}
 };
}
