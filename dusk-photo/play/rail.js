import {dialVeil} from './shards.js';
// Each stop owns its document, timers, input, and audio. Only the palm
// dissolve overlaps documents. The coach exchange keeps a still, not a GL scene.
const titles={6:'照片里没有你',7:'九境星球',8:'第十三声钟响',9:'镜界 · 折海宫'};
const rescue=document.getElementById('rescue');
const here=()=>({7:7,8:8,9:9}[new URLSearchParams(location.search).get('stop')]||6);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let current,planet,receive,veil,timer,slot=0,epoch=0;
const corners=journeyNav.mount(document.body,here());
function mount(src,n,hidden=false){
 const frame=document.createElement('iframe');
 frame.title=titles[n];frame.dataset.stop=n;frame.src=src;
 frame.allow='autoplay; fullscreen';frame.inert=hidden;
 if(hidden)frame.style.opacity='0';
 // A missing HTML document cannot send a module error or ready signal.
 frame.addEventListener('load',()=>{
  if(!frame.isConnected||frame.contentDocument?.querySelector('script[type=module]'))return;
  if(frame===current)fail();
  else if(frame===planet&&slot===6)receive?.({source:frame.contentWindow,origin:location.origin,data:{channel:'nine-horizons',event:'failed'}});
 });
 document.body.append(frame);return frame;
}
function mark(n,push){
 slot=n;document.title=titles[n];document.body.dataset.stop=n;corners.setLesson(n);
 if(push)history.pushState({stop:n},'','?stop='+n);
 document.getElementById('home').href=journeyNav.homeURL().href;
}
function clearTimer(){clearTimeout(timer);rescue.hidden=true;}
function fail(){clearTimeout(timer);rescue.hidden=false;}
function watch(){
 clearTimer();
 if(!document.hidden)timer=setTimeout(fail,40000);
}
function ready(){
 clearTimer();
 const frame=current;
 const activate=()=>{
  if(frame!==current||!frame.isConnected)return;
  frame.inert=false;frame.focus();
  if(slot===8)frame.contentWindow.postMessage({channel:'midnight',event:'release'},location.origin);
 };
 if(veil){
  const still=veil;
  if(still.reveal){
   still.reveal(()=>{
    if(veil!==still)return;
    still.release();still.remove();veil=null;activate();
   });
   return;
  }
  const fade=still.animate([{opacity:1},{opacity:0}],{duration:reduced.matches?0:340,fill:'forwards'});
  const finish=()=>{
   if(veil!==still)return;
   still.remove();veil=null;activate();
  };
  fade.finished.then(finish,finish);
 }else activate();
}
function teardown(){
 ++epoch;clearTimer();receive=null;
 planet?.remove();planet=null;current?.remove();current=null;
 veil?.release?.();veil?.remove();veil=null;
}
function chime(skip=false){
 const src=new URL('../../midnight/',location.href);
 src.hash='rail';
 if(skip)src.searchParams.set('skipArrival','1');
 current=mount(src,8,true);watch();
}
function sea(through){
 current=mount('../../mirror/'+(through?'#through':'#rail'),9,true);
 watch();
}
function enter(n){
 teardown();mark(n,false);
 document.body.style.background=n===7?'#090b13 url("planet/night.svg") center/cover':'#101722';
 if(n===6){
  current=mount('classroom.html'+(location.hash==='#from-paper'||history.state?.paper?'#from-paper':''),6);
  watch();
 }
 if(n===7){current=planet=mount('../../lesson07-world-lab/dist/',7);watch();}
 if(n===8)chime();
 if(n===9)sea(false);
}
document.getElementById('retry').onclick=()=>enter(slot);
window.rail=Object.freeze({
 mirror(source,canvas){
  if(slot!==8||source!==current?.contentWindow||canvas.ownerDocument!==current.contentDocument)return false;
  const token=++epoch;
  veil=dialVeil(canvas,reduced.matches);
  document.body.append(veil);veil.begin();
  current.inert=true;mark(9,true);
  requestAnimationFrame(()=>{
   if(token!==epoch)return;
   current.remove();current=null;
   requestAnimationFrame(()=>{if(token===epoch)sea(true)});
  });
  return true;
 },
 prepare(source,listener){
  if(source!==current.contentWindow||slot!==6)throw Error('Unexpected classroom');
  receive=listener;
  planet=mount('../../lesson07-world-lab/dist/#from-dusk',7,true);
  return planet;
 },
 signal(frame,event){
  if(frame!==planet||!frame?.isConnected||slot!==6)return;
  frame.contentWindow.postMessage({channel:'nine-horizons',event},location.origin);
  if(event!=='release')return;
  const room=current;
  document.body.style.background='#090b13 url("planet/night.svg") center/cover';
  // Back returns to the same handoff, without replaying the whole photo shoot.
  history.replaceState({stop:6,paper:true},'');
  current=planet;receive=null;mark(7,true);ready();
  // Let the classroom finish dispatching its public transition event.
  queueMicrotask(()=>room.remove());
 },
 // Called synchronously in the rendering task, before WebGL discards its buffer.
 closed(source,canvas,skip){
  if(slot!==7||source!==planet?.contentWindow||canvas.ownerDocument!==planet.contentDocument)return false;
  veil=document.createElement('canvas');veil.id='veil';
  veil.width=canvas.width;veil.height=canvas.height;
  veil.getContext('2d').drawImage(canvas,0,0);document.body.append(veil);
  const token=++epoch;
  current.inert=true;mark(8,true);
  requestAnimationFrame(()=>{
   if(token!==epoch)return;
   current.remove();current=planet=null;
   requestAnimationFrame(()=>{if(token===epoch)chime(skip)});
  });
  return true;
 }
});
addEventListener('message',e=>{
 if(e.origin!==location.origin)return;
 if(slot===6&&e.source===current?.contentWindow&&e.data?.channel==='classroom'){
  if(e.data.event==='painted')ready();
  if(e.data.event==='failed')fail();
  return;
 }
 if(planet&&e.source===planet.contentWindow&&e.data?.channel==='nine-horizons'){
  if(slot===6){receive?.(e);return;}
  if(slot!==7)return;
  if(e.data.event==='painted')ready();
  if(e.data.event==='failed')fail();
  if(e.data.event==='replay'){history.pushState({},'','./');enter(6);}
 }
 if(!current||e.source!==current.contentWindow)return;
 if(slot===9&&e.data?.channel==='mirror-realm'&&e.data.version===1){
  if(e.data.action==='failed')fail();
  if(e.data.action==='painted'){current.style.opacity='1';ready();}
  return;
 }
 if(slot!==8||e.data?.channel!=='midnight')return;
 if(e.data.event==='failed')fail();
 if(e.data.event==='painted'){
  current.style.transition='none';current.style.opacity='1';ready();
 }
});
addEventListener('popstate',()=>enter(here()));
addEventListener('pagehide',e=>{if(!e.persisted||slot===9)teardown()});
addEventListener('pageshow',e=>{if(e.persisted&&(!current||here()!==slot))enter(here())});
document.addEventListener('visibilitychange',()=>{
 if(!rescue.hidden||!current)return;
 if(document.hidden)clearTimeout(timer);
 else if(current.inert||!current.contentDocument?.body?.dataset.ready)watch();
});
enter(here());
