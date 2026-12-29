import {planetTransition} from './planet-transition.js?v=journey-1';
import {createCourseReader} from './course-reader.js';
const $=id=>document.getElementById(id);
const stems=['handoff/wide-remember','handoff/wide-take','handoff/wide-offer'];
const layout=await fetch(new URL('./handoff/layout.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
export function createLessonPaper({paint,preload,say,mix,frames,getSlot,getSerial}){
 const button=$('lesson-sheet'),reader=$('lesson-reader'),article=$('lesson-article'),stage=$('stage');
 const mat=reader.querySelector('.reader-mat');
 const secondary=$('lesson-open-fallback');
 const ink=$('lesson-print');
 let phase='idle', animation=null, run=0;
 const content=createCourseReader('06');
 const still=()=>frames[getSlot()];
 const isMobile=()=>matchMedia('(max-width:560px) and (orientation:portrait)').matches;
 const ending=planetTransition({stage,still,paint,say,mix,mobile:{get matches(){return isMobile()}}});
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 function position(){
   const im=still(), stem=/handoff\/(wide-take|wide-offer|wide-receive|take|offer|receive)(?:-phone)?\.webp/.exec(im.getAttribute('src')||'')?.[1];
   if(phase==='idle'||!stem||!im.naturalWidth||!im.naturalHeight){ink.hidden=true;return;}
   const sw=stage.clientWidth,sh=stage.clientHeight, phone=isMobile();
   const k=Math.max(sw/im.naturalWidth,sh/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;
   const xp=(sw-w)*.5,yp=(sh-h)*(phone?.4:.5);
   const mode=phone?'phone':'landscape';
   const points=layout?.quads?.[stem]?.[mode];
   if(!points||points.length!==4){ink.hidden=true;return;}
   let [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=points.map(([x,y])=>[xp+w*x,yp+h*y]);
   // Homography from the print plane to painted corners: preserve tilt, not a floating text overlay.
   const sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,dx1=x1-x2,dy1=y1-y2,dx2=x3-x2,dy2=y3-y2;
   const d=dx1*dy2-dx2*dy1;
   if(Math.abs(d)<1){ink.hidden=true;return;}
   const g=(sx*dy2-sy*dx2)/d,q=(dx1*sy-dy1*sx)/d;
   const ax=x1-x0+g*x1,bx=x3-x0+q*x3,ay=y1-y0+g*y1,by=y3-y0+q*y3;
   const ww=300,hh=402;
   ink.style.transform='matrix3d('+[ax/ww,ay/ww,0,g/ww,bx/hh,by/hh,0,q/hh,0,0,1,0,x0,y0,0,1].join(',')+')';
   ink.hidden=!$('lesson-print-title').textContent;ink.dataset.beat=stem;
   const l=Math.max(0,Math.min(x0,x1,x2,x3)),r=Math.min(sw,Math.max(x0,x1,x2,x3));
   const t=Math.max(0,Math.min(y0,y1,y2,y3)),b=Math.min(sh,Math.max(y0,y1,y2,y3));
   if((stem==='wide-offer'||stem==='offer')&&r>l&&b>t){
    button.style.left=l+'px';button.style.top=t+'px';
    button.style.width=(r-l)+'px';button.style.height=(b-t)+'px';
    button.style.clipPath='polygon('+[[x0,y0],[x1,y1],[x2,y2],[x3,y3]].map(([x,y])=>(100*(x-l)/(r-l))+'% '+(100*(y-t)/(b-t))+'%').join(',')+')';
   }
 }
 function warm(){
  mix('prepareVoices',['paper01','paperRead']);
  for(const stem of [...stems,'handoff/wide-receive','handoff/wide-stow','handoff/wide-smile','handoff/wide-palms'])preload(stem).catch(()=>{});
  content.load().then(ok=>{if(ok)position()});
  ending.preload();
 }
 const stageObserver=new ResizeObserver(position);stageObserver.observe(stage);
 for(const im of frames)im.addEventListener('load',position);
 function reset(){
  run++;phase='idle';secondary.hidden=true;delete reader.dataset.returning;ending.reset();animation?.cancel();if(reader.open)reader.close();
  ink.hidden=true;button.hidden=true;button.disabled=false;
  delete document.body.dataset.lessonPaper;
 }
 function enter(serial){
  reset();warm();phase='scene';document.body.dataset.lessonPaper='scene';
  const r=run, valid=()=>getSerial()===serial&&run===r&&phase==='scene';
  say([{frame:stems[0],text:'啊，差点忘了！',key:'paper01',ms:2350},
       {frame:stems[1],text:'',ms:2200},
       {frame:stems[2],text:'先看完这个。',key:'paperRead',ms:2450}],()=>{
    if(!valid())return;phase='offered';document.body.dataset.lessonPaper='offered';
    button.hidden=false;secondary.hidden=false;position();secondary.focus({preventScroll:true});mix('scene','end');$('end').hidden=false;
   },{onLine:n=>{if(n===1)mix('effect','print')}});
 }
 async function open(){
  if(phase!=='offered')return;
  const r=run;phase='loading';button.disabled=true;secondary.disabled=true;
  if(!await content.load()){
    if(r===run){phase='offered';button.disabled=false;secondary.disabled=false;$('status').textContent='讲义暂未载入，点纸张重试。';$('status').hidden=false;}return;
  }
  if(r!==run)return;
  $('status').hidden=true;phase='reading';document.body.dataset.lessonPaper='reading';
  const from=button.getBoundingClientRect();reader.showModal();mat.scrollTop=0;
  const to=article.getBoundingClientRect();
  if(!reduced()&&to.width&&from.width){
   const dx=from.left-to.left,dy=from.top-to.top,sc=from.width/to.width;
   const angle='0deg';
   animation=article.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sc+') rotate('+angle+')',opacity:.78},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.68,.24,1)'});
  }
  button.disabled=false;secondary.disabled=false;secondary.hidden=true;content.refresh();mix('effect','print');article.focus({preventScroll:true});
 }
 button.onclick=open;secondary.onclick=open;
 $('lesson-back').onclick=()=>{if(phase==='reading')reader.close()};
 async function returnSheet(){
  content.refresh();
  if(phase!=='reading'||$('lesson-done').getAttribute('aria-pressed')!=='true')return;
  const r=run;phase='returning';document.body.dataset.lessonPaper='returning';$('end').hidden=true;
  mix('unlock');
  const from=article.getBoundingClientRect(),to=button.getBoundingClientRect();
  const x=Math.max(8,from.left),y=Math.max(12,from.top),w=Math.min(innerWidth-16,from.width);
  const h=Math.max(80,Math.min(innerHeight-y-10,from.bottom-y));
  const clone=document.createElement('div');clone.className='return-sheet-visual';clone.setAttribute('aria-hidden','true');
  clone.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  const sheet=article.cloneNode(true);
  sheet.removeAttribute('id');sheet.removeAttribute('tabindex');
  for(const node of sheet.querySelectorAll('[id]'))node.removeAttribute('id');
  for(const node of sheet.querySelectorAll('button, a, summary'))node.tabIndex=-1;
  sheet.style.cssText='margin:0;width:'+from.width+'px;max-width:none;transform:translateY('+(from.top-y)+'px)';
  clone.append(sheet);reader.append(clone);reader.dataset.returning='';
  const dx=to.left-x,dy=to.top-y,sx=to.width/Math.max(1,w),sy=to.height/Math.max(1,h);
  if(reduced()||!to.width)clone.hidden=true;
  else{
   animation?.cancel();animation=clone.animate([{transform:'none',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')',opacity:.92,offset:.83},{transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')',opacity:0}],{duration:620,easing:'cubic-bezier(.26,.62,.29,1)'});
   await animation.finished.catch(()=>{});
  }
  clone.remove();if(r!==run)return;
  delete reader.dataset.returning;reader.close();button.hidden=true;button.disabled=false;
  mix('effect','print');phase='returned';document.body.dataset.lessonPaper='returned';ending.enter();
 }
 $('lesson-return').onclick=returnSheet;
 reader.addEventListener('cancel',e=>{if(phase==='returning')e.preventDefault()});
 reader.addEventListener('close',()=>{
  if(phase!=='reading')return;
  phase='offered';document.body.dataset.lessonPaper='offered';secondary.hidden=false;secondary.focus({preventScroll:true});
 });
 return {warm,enter,reset,refreshFrame:position};
}
