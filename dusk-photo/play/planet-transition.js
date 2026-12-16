import {durations} from './audio.js';

const $=id=>document.getElementById(id);
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const mixn=(a,b,t)=>a+(b-a)*t;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const url=new URL('./planet/nine.png',import.meta.url);
const projection=await fetch(new URL('./planet/framing.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
export function planetTransition({stage,still,paint,say,mix,mobile}){
 const layer=$('planet-transition'), sky=$('planet-sky'), globe=$('planet-globe'), sprite=$('planet-baked');
 const subtitle=document.createElement('p');
 subtitle.id='planet-farewell-subtitle';subtitle.hidden=true;
 // The visual translation is not a second spoken line or part of the dialogue UI.
 subtitle.setAttribute('aria-hidden','true');subtitle.textContent='一路顺风。';layer.append(subtitle);
 let subtitleAnimation;
 let phase='idle', ready, raf=0, seq=0, elapsed=0, prev=0, voiceSent=false, emitted=false, htmlFrame;
 let atlas=null,armed=false,launched=false,painted=false,blended=false,failed=false;
 let timeout=0,blend=null,arrival=null;
 const frameNodes=[...document.querySelectorAll('#frames img')];
 const retry=document.createElement('button');
 retry.id='atlas-retry';retry.type='button';retry.hidden=true;retry.textContent='未能开启 3D，点击重试';layer.append(retry);
 function send(event){atlas?.contentWindow?.postMessage({channel:'nine-horizons',event},location.origin)}
 function dispose(){
  clearTimeout(timeout);timeout=0;blend?.cancel();blend=null;
  atlas?.remove();atlas=null;armed=launched=painted=blended=failed=false;
  sprite.hidden=false;sprite.style.opacity='';retry.hidden=true;
  delete document.body.dataset.atlas;
 }
 function preload(){
  mix('prepareVoices',['planetNext','planetFarewell']);
  ready??=(async()=>{sprite.src=url;try{await sprite.decode();return true}catch{ready=null;return false}})();
 }
 function reset(){
  seq++;cancelAnimationFrame(raf);raf=0;arrival?.cancel();arrival=null;dispose();
  phase='idle';prev=elapsed=0;voiceSent=emitted=false;htmlFrame=null;
  subtitleAnimation?.cancel();subtitleAnimation=null;subtitle.hidden=true;
  layer.hidden=true;delete document.body.dataset.planetPhase;
  frameNodes.forEach(im=>{im.style.transform='';im.style.transformOrigin=''});
 }
 function report(){
  if(phase!=='settled'||!emitted||!subtitle.hidden)return;
  if(failed){retry.hidden=false;$('end').hidden=false;return}
  if(!blended||document.body.dataset.atlas==='explore')return;
  document.body.dataset.atlas='explore';atlas.inert=false;send('release');
  window.dispatchEvent(new CustomEvent('dusk:transition-ready',{detail:{fromSlot:'06',nextSlot:'07',angleRadians:0,frame:{x:.5,y:.5,diameter:1},renderer:'webgl'}}));
 }
 function fail(){
  if(!atlas||painted)return;
  dispose();failed=true;document.body.dataset.atlas='fallback';report();
 }
 function launch(){
  if(phase!=='settled'||painted||failed||!atlas||document.hidden)return;
  if(!timeout)timeout=setTimeout(fail,20000);
  if(armed&&!launched){launched=true;send('launch')}
 }
 function arm(){
  // Same-origin frame isolates the two sets of styles, input handlers and lifetimes.
  // Only fetch and evaluate modules here, never create a 3D context on the palms.
  atlas=document.createElement('iframe');atlas.id='planet-atlas';atlas.title='第七课 · 九境星图';
  atlas.inert=true;atlas.src=new URL('../../lesson07-world-lab/dist/#from-dusk',import.meta.url);
  layer.insertBefore(atlas,subtitle);document.body.dataset.atlas='loading';launch();
 }
 retry.onclick=()=>{dispose();$('end').hidden=true;arm()};
 addEventListener('message',event=>{
  if(!atlas||event.source!==atlas.contentWindow||event.origin!==location.origin||event.data?.channel!=='nine-horizons')return;
  switch(event.data.event){
   case 'armed': armed=true;launch();break;
   case 'failed': fail();break;
   case 'painted': {
    if(!launched||painted)return;
    painted=true;clearTimeout(timeout);timeout=0;const token=seq;
    // Only replace the plate after a complete GL draw. While the two are
    // blended the world clock is pinned to the baked frame.
    requestAnimationFrame(()=>{
     if(token!==seq)return;
     document.body.dataset.atlas='live';
     blend=sprite.animate([{opacity:1},{opacity:1,offset:.8},{opacity:0}],{duration:reduce.matches?0:560,fill:'forwards'});
     blend.finished.then(()=>{if(token!==seq)return;sprite.hidden=true;blended=true;report()},()=>{});
    });
    break;
   }
   case 'replay': if(blended&&emitted)$('replay').click();break;
  }
 });
 function render(t){
  const w=stage.clientWidth,h=stage.clientHeight;
  const im=still(), sw=im.naturalWidth||w, sh=im.naturalHeight||h,k=Math.max(w/sw,h/sh);
  const [cx,cy,relative]=projection?.[mobile.matches?'phone':'landscape']||[.5,.58,.16];
  const x0=(w-sw*k)*.5+cx*sw*k,y0=(h-sh*k)*(mobile.matches?.4:.5)+cy*sh*k;
  // Match apparent diameter: previous plate filled 90%, the live nine-world
  // silhouette occupies 73% of its padded square (including edge clouds).
  const d0=relative*Math.min(sw,sh)*k*.90/.73;
  const vw=layer.clientWidth,vh=layer.clientHeight;
  const box=stage.getBoundingClientRect();
  const fast=reduce.matches;
  const q=ease(t);
  const x=mixn(x0+box.left,vw*.5,q),y=mixn(y0+box.top,vh*.5,q);
  const size=mixn(d0,Math.min(vw,vh),q);
  globe.style.width=size+'px';globe.style.left=x+'px';globe.style.top=y+'px';
  sky.style.opacity=String(ease((t-.28)/.62));
  if(!fast&&t<.96){
   htmlFrame=still();
   htmlFrame.style.transformOrigin=x0+'px '+y0+'px';
   htmlFrame.style.transform='translate('+(x-x0-box.left)+'px,'+(y-y0-box.top)+'px) scale('+Math.min(3.8,size/Math.max(20,d0))+')';
  }
 }
 function farewell(){
  const token=seq;
  function show(){
   if(token!==seq||phase!=='settled')return;
   subtitle.hidden=false;
   const hold=durations.planetFarewell+22;
   const fade=reduce.matches?0:320;
   subtitleAnimation=subtitle.animate(fade?[{opacity:1,offset:0},{opacity:1,offset:hold/(hold+fade)},{opacity:0,offset:1}]:[{opacity:1},{opacity:1}],{duration:hold+fade,fill:'forwards'});
   subtitleAnimation.finished.then(()=>{if(token===seq){subtitle.hidden=true;report()}},()=>{});
  }
  Promise.resolve(mix('voice','planetFarewell')).then(show,show);
 }
 function tick(now){
  raf=0;
  if(phase==='idle'||document.hidden)return;
  if(!prev)prev=now;
  elapsed+=phase==='moving'?Math.min(80,now-prev):now-prev;prev=now;
  const pushMs=reduce.matches?850:3400;
  if(phase==='moving'){
   const t=clamp(elapsed/pushMs);render(t);
   // No WebGL creation until the classroom is out; the first render keeps the exact baked orientation.
   if(t===1){
    phase='settled';document.body.dataset.planetPhase='settled';prev=now;
    launch();
   }
  }
  if(phase==='settled'){
   if(!voiceSent&&elapsed>=pushMs+480){voiceSent=true;elapsed=pushMs+480;farewell()}
   if(!emitted&&elapsed>=pushMs+3300){emitted=true;report()}
  }
  if(!emitted)raf=requestAnimationFrame(tick);
 }
 function resume(){prev=0;launch();if(phase!=='idle'&&phase!=='presenting'&&!document.hidden&&!raf&&!emitted)raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timeout);timeout=0;cancelAnimationFrame(raf);raf=0;prev=0}else resume()});
 const refresh=()=>{if(phase!=='idle')render(phase==='settled'?1:phase==='presenting'?0:clamp(elapsed/(reduce.matches?850:3400)))};
 const observer=new ResizeObserver(refresh);observer.observe(stage);observer.observe(layer);
 frameNodes.forEach(im=>im.addEventListener('load',refresh));
 async function enter(){
  reset();preload();const t=seq;
  // The same paper is first visible in her hands, then is lowered out of view.
  $('end').hidden=true;
  say([{frame:'handoff/wide-receive',text:'',ms:470},{frame:'handoff/wide-take',text:'',ms:650},{frame:'handoff/wide-stow',text:'',ms:750},{frame:'handoff/wide-smile',text:'接下来，要去这里了哦。',key:'planetNext',ms:3000}],async()=>{
   if(t!==seq)return;
   const ok=await ready;if(t!==seq)return;
   const art=await paint('handoff/wide-palms',{instant:true});if(t!==seq)return;
   if(!ok||!art){ $('status').textContent='星球画面暂未载入，可以刷新重试。';$('status').hidden=false;$('end').hidden=false;return }
   htmlFrame=still();phase='presenting';document.body.dataset.planetPhase='presenting';layer.hidden=false;render(0);
   arm();arrival=sprite.animate([{opacity:0,transform:'translateY(9%)'},{opacity:1,transform:'translateY(0)',offset:.57},{opacity:1,transform:'translateY(0)'}],{duration:reduce.matches?175:1060,easing:'ease-out'});await arrival.finished.catch(()=>{});
   if(t!==seq)return;
   phase='moving';document.body.dataset.planetPhase='moving';resume();
  });
 }
 return {enter,reset,preload};
}
