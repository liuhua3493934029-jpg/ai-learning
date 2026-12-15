import {durations} from './audio.js';

const $=id=>document.getElementById(id);
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const mixn=(a,b,t)=>a+(b-a)*t;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const url=new URL('./planet/planet.webp',import.meta.url);
const projection=await fetch(new URL('./planet/framing.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
export function planetTransition({stage,still,paint,say,mix,mobile}){
 const layer=$('planet-transition'), sky=$('planet-sky'), globe=$('planet-globe'), sprite=$('planet-baked'), canvas=$('planet-webgl'), cpu=$('planet-software');
 const subtitle=document.createElement('p');
 subtitle.id='planet-farewell-subtitle';subtitle.hidden=true;
 // The visual translation is not a second spoken line or part of the dialogue UI.
 subtitle.setAttribute('aria-hidden','true');subtitle.textContent='一路顺风。';layer.append(subtitle);
 let subtitleAnimation;
 let phase='idle', renderer, modulePromise, ready, raf=0, seq=0, elapsed=0, prev=0,last=0, angle=0, voiceSent=false, emitted=false, glTried=false, firstDraw=0, rendererType='still', htmlFrame;
 const frameNodes=[...document.querySelectorAll('#frames img')];
 const dispose=()=>{renderer?.destroy();renderer=null;canvas.hidden=true;cpu.hidden=true;sprite.hidden=false;rendererType='still'};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;sprite.hidden=false;renderer=null;rendererType='still'});
 canvas.addEventListener('webglcontextrestored',()=>{glTried=false;tryGL()});
 function preload(){
  mix('prepareVoices',['planetNext','planetFarewell']);
  modulePromise??=import('./planet/planet.js').then(async m=>(await m.preparePlanet())?m:null).catch(()=>null);
  ready??=(async()=>{sprite.src=url;try{await sprite.decode();return true}catch{return false}})();
 }
 function reset(){
  seq++;cancelAnimationFrame(raf);raf=0;dispose();
  phase='idle';prev=last=elapsed=angle=firstDraw=0;voiceSent=emitted=glTried=false;htmlFrame=null;
  subtitleAnimation?.cancel();subtitleAnimation=null;subtitle.hidden=true;
  layer.hidden=true;delete document.body.dataset.planetPhase;
  frameNodes.forEach(im=>{im.style.transform='';im.style.transformOrigin=''});
 }
 function tryGL(){
  if(glTried||phase==='idle')return;glTried=true;const token=seq;
  modulePromise?.then(m=>{
   if(token!==seq||!m||phase==='idle')return;
   try{
    canvas.width=canvas.height=Math.max(220,Math.min(640,Math.round(globe.offsetWidth*Math.min(1.5,devicePixelRatio||1))));
    renderer=m.createPlanet(canvas);
    let target=canvas;rendererType='webgl';
    if(!renderer){target=cpu;target.width=target.height=Math.min(224,canvas.width);renderer=m.createSoftwarePlanet(target);rendererType='software-3d'}
    if(!renderer||renderer.draw(0)===false){dispose();return;}
    angle=0;firstDraw=elapsed;target.hidden=false;sprite.hidden=true;
    if(phase==='settled')window.dispatchEvent(new CustomEvent('dusk:planet-renderer-ready',{detail:{renderer:rendererType,angleRadians:angle}}));
   }catch{dispose()}
  });
 }
 function render(t){
  const w=stage.clientWidth,h=stage.clientHeight;
  const im=still(), sw=im.naturalWidth||w, sh=im.naturalHeight||h,k=Math.max(w/sw,h/sh);
  const [cx,cy,relative]=projection?.[mobile.matches?'phone':'landscape']||[.5,.58,.16];
  const x0=(w-sw*k)*.5+cx*sw*k,y0=(h-sh*k)*(mobile.matches?.4:.5)+cy*sh*k;
  const d0=relative*Math.min(sw,sh)*k;
  const fast=reduce.matches;
  const q=ease(t);
  const x=mixn(x0,w*.5,q),y=mixn(y0,h*(mobile.matches?.45:.49),q);
  const size=mixn(d0,Math.min(w,h)*(mobile.matches?.71:.66),q);
  globe.style.width=size+'px';globe.style.left=x+'px';globe.style.top=y+'px';
  sky.style.opacity=String(ease((t-.28)/.62));
  if(htmlFrame&&!fast&&t<.96){
   htmlFrame.style.transformOrigin=x0+'px '+y0+'px';
   htmlFrame.style.transform='translate('+(x-x0)+'px,'+(y-y0)+'px) scale('+Math.min(3.8,size/Math.max(20,d0))+')';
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
   subtitleAnimation.finished.then(()=>{if(token===seq)subtitle.hidden=true},()=>{});
  }
  Promise.resolve(mix('voice','planetFarewell')).then(show,show);
 }
 function tick(now){
  raf=0;
  if(phase==='idle'||document.hidden)return;
  if(!prev)prev=now;
  elapsed+=Math.min(80,now-prev);prev=now;
  const pushMs=reduce.matches?850:3400;
  if(phase==='moving'){
   const t=clamp(elapsed/pushMs);render(t);
   // No WebGL creation until the classroom is out; the first render keeps the exact baked orientation.
   if(t===1){
    phase='settled';document.body.dataset.planetPhase='settled';prev=now;
    tryGL();
   }
  }
  if(phase==='settled'){
   angle=reduce.matches||!renderer?0:Math.max(0,elapsed-firstDraw-420)*.000055;
   if(renderer&&now-last>(rendererType==='webgl'?32:83)){try{renderer.draw(angle)}catch{dispose()} last=now}
   if(!voiceSent&&elapsed>=pushMs+480){voiceSent=true;farewell()}
   if(!emitted&&elapsed>=pushMs+3300){
    emitted=true;$('end').hidden=false;
    window.dispatchEvent(new CustomEvent('dusk:transition-ready',{detail:{fromSlot:'06',nextSlot:'07',angleRadians:angle,frame:{x:.5,y:mobile.matches?.45:.49,diameter:mobile.matches?.639:.594},renderer:rendererType}}));
   }
  }
  if(!reduce.matches||!emitted)raf=requestAnimationFrame(tick);
 }
 function resume(){prev=0;if(phase!=='idle'&&phase!=='presenting'&&!document.hidden&&!raf&&(!reduce.matches||!emitted))raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;prev=0}else resume()});
 new ResizeObserver(()=>{if(phase!=='idle')render(phase==='settled'?1:phase==='presenting'?0:clamp(elapsed/(reduce.matches?850:3400)))}).observe(stage);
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
   await sprite.animate([{opacity:0,transform:'translateY(9%)'},{opacity:1,transform:'translateY(0)',offset:.57},{opacity:1,transform:'translateY(0)'}],{duration:reduce.matches?175:1060,easing:'ease-out'}).finished.catch(()=>{});
   if(t!==seq)return;
   phase='moving';document.body.dataset.planetPhase='moving';resume();
  });
 }
 return {enter,reset,preload};
}
