import {createCamera,captureFixed} from './camera.js';
import * as sound from './audio.js';
import {createLessonPaper} from './lesson-paper.js?v=journey-1';

const $=id=>document.getElementById(id);
const art='../art/assets/';
const mobile=matchMedia('(max-width:560px) and (orientation:portrait)');
const frames=[$('frame-a'),$('frame-b')];
const stills=new Map();
const chapters=['放学后的摄影师','不满意的照片','空着的位置','属于两个人的照片','下一张照片'];
const data=await fetch('story.json').then(r=>{if(!r.ok)throw Error('story unavailable');return r.json()}).catch(()=>null);
let i=0, serial=0, frameSeq=0, slot=0, timer=0, countdown=0, enabled=false, nextLine=null, allowAt=0;
const FRAME_CHANGED=Symbol('frame orientation'); let pendingRender=null;
let cam=null, photos={}, branch=null, displayStem='s01', feedback=null, queued=null, talkUntil=0, muted=false, flashTimer=0, capturing=false;
function visible(el,v=true){el.hidden=!v}
function shot(id){return data.shots.find(x=>x.id===id)}
function selectChapter(n){return chapters[n<=8?0:n<=12?1:n<=19?2:n<=23?3:4]}
function setShot(id){
 document.body.dataset.shot=id; $('chapter').textContent=selectChapter(+id.slice(1));
}
function frameURL(stem){
 if(/^s(10|18)$/.test(stem))return stem+(mobile.matches?'-portrait.webp':'-landscape.webp');
 const variant=stem+(mobile.matches?'-phone':'')+'.webp';
 if(stem==='s24')return 'clean/farewell-'+variant+'?v=ahoge33';
 if(/^handoff\/wide-(?:remember|take|offer|receive|stow|smile|palms)$/.test(stem))return variant+'?v=ahoge33';
 return /^(opening|handoff)\//.test(stem)?variant:/^s(?:21-(?:default|adjusted)|24)$/.test(stem)?'clean/'+variant:art+variant;
}
function preload(stem){
 const src=frameURL(stem);
 if(!stills.has(src)){
  const im=new Image();im.decoding='async';
  const p=new Promise((res,rej)=>{im.onload=()=>res(im);im.onerror=()=>{stills.delete(src);rej(Error(src))};im.src=src});
  stills.set(src,p);while(stills.size>12)stills.delete(stills.keys().next().value);
 }
 return stills.get(src);
}
async function paint(stem,{instant=false}={}){
 displayStem=stem;const render=++frameSeq,current=serial;
 const previous=pendingRender,request={wake:null};
 pendingRender=request;previous?.wake?.();
 const currentRender=()=>render===frameSeq&&current===serial;
 const wait=p=>Promise.race([p,new Promise(resolve=>{request.wake=()=>resolve(FRAME_CHANGED);})]);
 try{
  while(currentRender()){
   const src=frameURL(stem);
   try{
    const im=await wait(preload(stem));if(!currentRender())return null;
    if(im===FRAME_CHANGED||src!==frameURL(stem))continue;
    if(frames[slot].getAttribute('src')===im.getAttribute('src'))return im;
    const a=frames[slot],b=frames[1-slot];b.src=im.src;
    const handoff=stem.startsWith('handoff/');
    if(handoff){
     const decoded=await wait(b.decode());if(!currentRender())return null;
     if(decoded===FRAME_CHANGED||src!==frameURL(stem))continue;
    }
    b.classList.toggle('instant',instant);
    b.classList.add('on');a.classList.toggle('instant',instant);a.classList.remove('on');slot=1-slot;
    if(handoff)lessonPaper.refreshFrame();
    return im;
   }catch(e){
    if(!currentRender())return null;
    if(src!==frameURL(stem))continue;
    failure('画面暂未载入。');return null;
   }
  }
  return null;
 }finally{if(pendingRender===request)pendingRender=null;}
}
const preferred={S09:'s04',S12:'s11-1',S17:'s16-alt',S21:'s21-default',S22:'s21-adjusted',S23:'s21-adjusted'};
function warm(n){
 for(let d=1;d<=2;d++){
  const s=data?.shots[n+d];
  if(!s||/^S0[6-8]$/.test(s.id))continue;
  const keys=new Set([preferred[s.id]||s.id.toLowerCase(),...s.lines.map(line=>line.frame).filter(Boolean)]);
  for(const stem of keys)preload(stem).catch(()=>{});
 }
}
function failure(msg){$('status').textContent=msg;visible($('status'))}
function flash(on=true){
 clearTimeout(flashTimer);$('flash').classList.remove('armed');
 if(on){void $('flash').offsetWidth;$('flash').classList.add('armed');flashTimer=setTimeout(()=>flash(false),370)}
}
function mix(fn,...args){try {const ans=sound[fn]?.(...args);if(ans?.then)ans.catch(()=>{});return ans}catch{}}
function delay(ms,fn,t=serial){clearTimeout(timer);timer=setTimeout(()=>{if(t===serial&&enabled)fn()},ms)}
function clearCue(){clearTimeout(timer);clearTimeout(countdown);nextLine=null;allowAt=Infinity;mix('stopVoice');visible($('dialogue'),false);visible($('countdown'),false);visible($('choices'),false)}
function showPhoto(kind,mode='',caption=false){
 $('photo-layer').className=mode;visible($('note'),caption);
 if(!photos[kind]){visible($('photo-layer'),false);return}
 if($('photo').getAttribute('src')!==photos[kind])$('photo').src=photos[kind];visible($('photo-layer'));
}
function hidePhoto(){visible($('photo-layer'),false);visible($('note'),false)}
function say(lines,done,{interactive=false,onLine}={}){
 if(!lines?.length){done?.();return}
 const t=serial;let cursor=0;
 visible($('dialogue'));$('next').hidden=interactive;
 function step(){
  if(t!==serial||!enabled)return;
  clearTimeout(timer);nextLine=null;allowAt=Infinity;
  if(cursor>=lines.length){visible($('dialogue'),false);done?.();return}
  const j=cursor++,line=lines[j];
  onLine?.(j);
  // Resolve a new expression before the corresponding subtitle and clip.
  function display(){
   if(t!==serial||!enabled)return;
   const speaking=Boolean(line.text);
   const declared=line.key?Number(sound.durations?.[line.key]??0):0;
   const duration=Math.max(line.ms,declared?declared+340:0);
   const speaker=line.speaker||'许栀';
   visible($('dialogue'),speaking);$('next').hidden=interactive;
   $('dialogue').dataset.speaker=speaker==='玩家'?'player':'xu';
   $('speaker').textContent=speaker;$('line').textContent=line.text;
   mix('stopVoice');if(line.key)mix('voice',line.key);
   talkUntil=performance.now()+duration;
   if(!interactive&&speaking){
    allowAt=performance.now()+Math.min(duration-100,Math.max(1250,declared-160));nextLine=step;
   }
   delay(duration,step,t);
  }
  if(line.frame&&line.frame!==displayStem){
   visible($('dialogue'),false);mix('stopVoice');
   paint(line.frame,{instant:true}).then(display);
  }else display();
 }
 step();
}
function cameraLeave(){cam?.destroy();cam=null;capturing=false;visible($('camera'),false);delete document.body.dataset.interactive}
function handleFeedback(key){
 if(!enabled || !cam || capturing || !['low','up','good'].includes(key)||!/^S0[5-8]$/.test(document.body.dataset.shot))return;
 queued=key;
 if(feedback===key)return;
 const t=serial,left=talkUntil-performance.now();
 if(feedback && left>0){delay(left,()=>{if(queued&&queued!==feedback)handleFeedback(queued)},t);return}
 feedback=key;queued=null;
 const map={low:'S06',up:'S07',good:'S08'},s=shot(map[key]);setShot(s.id);mix('scene',s.id);say(s.lines,()=>{if(queued&&queued!==feedback)handleFeedback(queued)},{interactive:true});
}
function openCamera(which){
 const t=serial;capturing=false;feedback=queued=null;talkUntil=0;document.body.dataset.interactive='true';visible($('camera'));
 try{
 cam=createCamera($('camera'),{shot:which,captions:true,onFeedback:key=>{if(t!==serial)return;
 if(!feedback&&performance.now()<cameraCutAt){queued=key;return}
 handleFeedback(key);},onShutter:()=>{if(t===serial){mix('effect','shutter');}},onCapture:(url,meta)=>{
 if(t!==serial||!enabled||capturing){if(typeof url==='string'&&url.startsWith('blob:'))URL.revokeObjectURL(url);return}
 capturing=true;photos[which]=url;
 if(which==='first'&&document.body.dataset.shot!=='S08'){setShot('S08');mix('scene','S08');say(shot('S08').lines,()=>visit(8),{interactive:true});}
 else {const left=Math.max(320,talkUntil-performance.now());delay(left,()=>visit(which==='first'?8:21),t);}
 },onError:()=>failure('取景器载入失败，请刷新后重试。')});
 cam.ready.catch(()=>{if(t===serial)failure('取景器载入失败，请刷新后重试。')});
 }catch{failure('取景器无法启动，请刷新后重试。')}
}
let cameraCutAt=0;
async function visit(n){
 if(!enabled||!data?.shots[n])return;
 const t=++serial;i=n;clearCue();cameraLeave();hidePhoto();visible($('status'),false);
 const s=data.shots[n],id=s.id;setShot(id);mix('scene',id);warm(n);
 if(id==='S22'||id==='S24')lessonPaper.warm();
 if(id==='S10')preload('s11-1').catch(()=>{});
 if(id==='S11')for(const f of ['s12','s12-1'])preload(f).catch(()=>{});
 const go=()=>visit(n+1);
 if(id==='S05'){
  cameraCutAt=performance.now()+s.ms;
  await paint('s05');if(t!==serial)return;
  openCamera('first');delay(Math.max(0,cameraCutAt-performance.now()),()=>handleFeedback(queued||'low'),t);return;
 }
 if(id==='S21'){
  await paint('s21-default');if(t!==serial)return;
  openCamera('final');say(s.lines,undefined,{interactive:true});return;
 }
 if(id==='S16'){
  const keySequence=['s15','s16','s16-alt'];await Promise.all(keySequence.map(preload)).catch(()=>{});
  if(t!==serial)return;
  const tick=async j=>{
   if(t!==serial)return;const img=await paint(keySequence[j],{instant:true});if(t!==serial)return;
   if(!img){failure('定时合照未载入，请刷新后重试。');return}
   $('countdown').textContent=String(3-j);visible($('countdown'));mix('effect','tick');
   countdown=setTimeout(async()=>{
    if(t!==serial)return;if(j<2){tick(j+1);return}
    try{
     const live=frames[slot];const url=await captureFixed(live.complete&&live.naturalWidth?live:img);if(t!==serial){URL.revokeObjectURL(url);return}
     photos.fixed=url;mix('effect','shutter');flash();visit(16);
    }catch{failure('定时合照未能保存，请刷新后重试。')}
   },1000);
  };
  tick(0);return;
 }
 if(id==='S09')showPhoto('first');
 if(id==='S10')showPhoto('first','inline');
 if(id==='S17')showPhoto('fixed');
 if(id==='S18')showPhoto('fixed','inline');
 if(id==='S22')showPhoto('final','dialogue');
 if(id==='S23')showPhoto('final','',true);
 const base=s.lines[0]?.frame||preferred[id]||id.toLowerCase();
 await paint(base,{instant:id==='S17'||id==='S22'});if(t!==serial||!enabled)return;
 if(id==='S12'){
  const box=$('choices');box.replaceChildren();for(const [k,label] of Object.entries(s.choices)){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.choice=k;
    b.onclick=async()=>{if(t!==serial||branch)return;branch=k;document.body.dataset.branch=k;visible(box,false);await paint(k==='B'?'s12-1':'s12',{instant:true});if(t===serial)say(data.branches[k],go)};box.append(b);
  }
  visible(box);box.firstElementChild?.focus({preventScroll:true});return;
 }
 if(id==='S24'){say(s.lines,()=>{delay(400,()=>lessonPaper.enter(t),t);});return;}
 if(s.lines.length){
  const cue=()=>say(s.lines,go,{onLine:j=>{if(id==='S11'&&j===1)paint('s11-1',{instant:true})}});
  if(s.leadMs)delay(s.leadMs,cue,t);else cue();
 }else delay(s.ms,go,t);
}
function start(at=0){
 lessonPaper.reset();
 if(!data){failure('暂时无法读取剧本，请刷新后重试。');return}
 clearCue();cameraLeave();flash(false);hidePhoto();++frameSeq;
 for(const p of Object.values(photos))if(p?.startsWith('blob:'))URL.revokeObjectURL(p);
 photos={};$('photo').removeAttribute('src');branch=null;delete document.body.dataset.branch;
 visible($('end'),false);visible($('start-card'),false);visible($('hud'));mix('stop');mix('unlock');mix('setMuted',muted);mix('music');
 enabled=true;visit(at);
}
$('next').onclick=()=>{if(nextLine&&performance.now()>=allowAt)nextLine()};
const lessonPaper=createLessonPaper({paint,preload,say,mix,frames,getSlot:()=>slot,getSerial:()=>serial});
const fromPaper=location.hash==='#from-paper';
if(fromPaper)$('start').textContent='从告别开始';
$('start').onclick=()=>start(fromPaper?23:0);$('replay').onclick=()=>start();
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'声音关':'声音开';$('mute').setAttribute('aria-pressed',String(muted));mix('setMuted',muted)};
document.addEventListener('keydown',e=>{if(e.repeat||!['Space','Enter'].includes(e.code)||!nextLine||e.target!==document.body)return;if(performance.now()>=allowAt){e.preventDefault();nextLine()}});
window.addEventListener('pagehide',event=>mix(event.persisted?'stop':'dispose'));
mobile.addEventListener('change',()=>{if(pendingRender?.wake)pendingRender.wake();else paint(displayStem,{instant:true});});
await paint('s01');if(data){warm(0);$('start').disabled=false;}else failure('暂时无法读取剧本，请刷新后重试。');

if(parent!==window){
 if(data)document.body.dataset.ready='true';
 parent.postMessage({channel:'classroom',event:data?'painted':'failed'},location.origin);
}
