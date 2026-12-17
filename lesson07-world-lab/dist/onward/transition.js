// Reuses the world's already-allocated renderer; the layer supplies the cabin
// and near pillar. A receiver can accept precisely while the pillar hides the view.
export function playOnward({host,render,onHandoff,onBack}){
 const root=document.createElement('section');
 root.className='onward-cabin';root.setAttribute('aria-label','红桥车窗转场');
 root.innerHTML='<div class="onward-pillar" aria-hidden="true"></div><div class="onward-window" aria-hidden="true"></div><button type="button" class="onward-back">返回九境</button><button type="button" class="onward-skip">跳过</button><div class="onward-end" hidden><p>九境旅途 · 红桥</p><h2>窗外的下一站</h2><p>下一站场景尚未接入。</p><button type="button">返回九境</button></div>';
 host.append(root);
 const pillar=root.querySelector('.onward-pillar'),back=root.querySelector('.onward-back'),skipButton=root.querySelector('.onward-skip'),end=root.querySelector('.onward-end'),returnButton=end.querySelector('button');
 const controller=new AbortController(), {signal}=controller;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let raf=0,start,phase='moving',closed=false;
 function exit(){if(closed)return;dispose();onBack();}
 function dispose(){if(closed)return;closed=true;controller.abort();cancelAnimationFrame(raf);root.remove();}
 function handoff(reason){
  if(closed||phase!=='moving')return;phase='handoff';cancelAnimationFrame(raf);
  pillar.style.transform='translateX(0)';skipButton.hidden=true;
  let taken=false;
  try{taken=onHandoff?.({fromLesson:7,transition:'red-bridge-window',reducedMotion:reduced,reason,signal})===true;}catch(error){console.error(error);}
  if(!taken){phase='unbound';root.classList.add('onward-arrived');end.hidden=false;back.hidden=true;returnButton.focus({preventScroll:true});}
  else {root.remove();phase='accepted';}
 }
 function step(now){
  if(closed||phase!=='moving')return;
  start??=now;
  const elapsed=now-start,p=Math.min(1,elapsed/3550);
  render?.(p);
  const slide=Math.min(1,Math.max(0,(elapsed-2200)/1350));
  pillar.style.transform='translateX('+((1-slide)*125)+'%)';
  if(p>=1)handoff('pillar');else raf=requestAnimationFrame(step);
 }
 function skip(){handoff(reduced?'reduced-motion':'skip');}
 back.addEventListener('click',exit,{signal});returnButton.addEventListener('click',exit,{signal});
 skipButton.addEventListener('click',skip,{signal});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();exit();}},{signal});
 if(reduced)queueMicrotask(skip);else {render?.(0);back.focus({preventScroll:true});raf=requestAnimationFrame(step);}
 return {dispose,skip,state:()=>phase};
}
