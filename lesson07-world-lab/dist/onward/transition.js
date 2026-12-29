// The handoff runs at the fully closed curtain, not during the approach.
// Without a registered next lesson, reopen on the current live coach view.
const smooth=(x)=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u);};
export function playOnward({host,render,onHandoff,onBack}){
 const root=document.createElement('section');
 root.className='onward-cabin';root.setAttribute('aria-label','邮车窗帘转场');
 root.innerHTML='<div class="onward-destination" hidden></div><div class="onward-match" hidden aria-hidden="true"><i></i><i></i></div><button type="button" class="onward-back">返回九境</button><button type="button" class="onward-skip">跳过</button><div class="onward-end" hidden><p>九境旅途 · 终点</p><h2>下一站见</h2><p>第八课场景尚未接入。</p><button type="button">返回九境</button></div>';
 host.append(root);
 const destination=root.querySelector('.onward-destination'),match=root.querySelector('.onward-match'),panels=match.children;
 const back=root.querySelector('.onward-back'),skipButton=root.querySelector('.onward-skip'),end=root.querySelector('.onward-end'),returnButton=end.querySelector('button');
 const controller=new AbortController(),{signal}=controller,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let raf=0,elapsed=0,last=0,phase='approach',disposed=false,accepted=false,handed=false,fast=false;
 function state(name){phase=name;root.dataset.phase=name;}
 function dispose(){if(disposed)return;disposed=true;controller.abort();cancelAnimationFrame(raf);root.remove();}
 function exit(){if(disposed)return;dispose();onBack();}
 function handoff(reason){
  if(handed)return;handed=true;state('closed');
  try{accepted=onHandoff?.({fromLesson:7,transition:'mail-window-curtain',reducedMotion:reduced,reason,signal,returnToJourney:exit},destination)===true;}catch(error){console.error(error);}
  if(accepted){
   // A document transfer must leave the real cloth closed. An in-place
   // receiver may still use the original two-panel transition below.
   if(parent!==window&&parent.rail){state('accepted');root.hidden=true;return;}
   destination.hidden=false;match.hidden=false;
  }
 }
 function finish(){
  state(accepted?'accepted':'arrived');skipButton.hidden=true;match.hidden=true;
  if(!accepted){end.hidden=false;back.hidden=true;returnButton.focus({preventScroll:true});}
 }
 function step(now){
  if(disposed)return;
  const dt=last?Math.min(45,now-last):16;last=now;
  // If opened from the atlas fallback, let the existing boarding sequence
  // finish before starting the curtain clock.
  const advance=(turn,amount)=>render?.(turn,amount,dt)===true;
  if(!advance(smooth(elapsed/780),elapsed<825?0:elapsed<1600?smooth((elapsed-825)/710):1-smooth((elapsed-1780)/740))){
    raf=requestAnimationFrame(step);return;
  }
  if(reduced||fast){
    advance(1,1);handoff(reduced?'reduced-motion':'skip');if(root.hidden)return;advance(1,0);finish();return;
  }
  elapsed+=dt;
  if(elapsed>=1550&&!handed){advance(1,1);handoff('curtain-closed');if(root.hidden)return;}
  if(elapsed>=1780){
   state('opening');
   const k=smooth((elapsed-1780)/740);
   if(accepted){panels[0].style.transform='translateX('+(-101*k)+'%)';panels[1].style.transform='translateX('+(101*k)+'%)';}
  }else if(!handed&&elapsed>=825)state('closing');
  if(elapsed>=2535){advance(1,0);finish();return;}
  raf=requestAnimationFrame(step);
 }
 back.addEventListener('click',exit,{signal});returnButton.addEventListener('click',exit,{signal});
 skipButton.addEventListener('click',()=>{fast=true;},{signal});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();exit();}},{signal});
 state('approach');back.focus({preventScroll:true});raf=requestAnimationFrame(step);
 return {dispose,state:()=>phase};
}
