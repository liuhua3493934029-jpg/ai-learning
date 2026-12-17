import {lesson07Course,bindLesson07Link} from './lesson07-course.js';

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
 actions.append(visit,onward);
 paper.append(closer,stamp,number,title,actions);
 dialog.append(paper);
 ensureStyle();
 document.body.append(dialog);

 let opened=false,disposed=false,origin=null,backdropPointer=false;
 function finish(restore){
  if(!opened)return null;
  const source=origin;
  opened=false;origin=null;backdropPointer=false;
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
 onward.addEventListener('click',()=>{
  if(!dialog.open)return;
  const source=dismiss(false);
  onContinue(source);
 });
 return {
  open(trigger){
   if(disposed||dialog.open||!canOpen(trigger))return false;
   origin=trigger?.focus&&trigger.isConnected?trigger:document.activeElement;
   dialog.showModal();
   opened=true;
   onModalChange(true);
   return true;
  },
  close(){if(!dialog.open)return false;dismiss(true);return true;},
  isOpen:()=>dialog.open,
  dispose(){if(disposed)return;disposed=true;dismiss(true);dialog.remove();}
 };
}
