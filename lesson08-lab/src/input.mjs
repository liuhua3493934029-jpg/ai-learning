// Lesson 8: camera drag, movement and abilities have independent pointer owners.
export function makeInput({viewport,stick,jump,flow,rewind},events={}){
 const keys=new Set(),held=new Map(),roles=new Map(),off=[];
 const recognized=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyE','KeyR']);
 let moveX=0,moveY=0,lookX=0,lookY=0,zoom=0,jumps=0,pointerJump=null;
 const on=(el,name,fn,opts)=>{el.addEventListener(name,fn,opts);off.push(()=>el.removeEventListener(name,fn,opts));};
 function drop(id,cancelled=false){
  const p=held.get(id);if(!p)return;
  held.delete(id);roles.delete(p.role);
  if(cancelled&&p.role==='look')lookX=lookY=0;
  if(p.role==='jump'&&pointerJump===id){
   // A finished tap belongs to the next physics step. Cancelling a
   // subsequent finger before the next frame must not erase it.
   if(!cancelled)jumps++;
   pointerJump=null;
  }
  if(p.role==='move'){moveX=moveY=0;events.stick?.(0,0);}
 }
 function reset(){
  for(const [id,p] of [...held]){drop(id);if(p.el.hasPointerCapture?.(id))p.el.releasePointerCapture(id);}
  keys.clear();moveX=moveY=lookX=lookY=zoom=jumps=0;pointerJump=null;
 }
 function acquire(role,el,e){
  if(held.has(e.pointerId)||roles.has(role)||(e.pointerType==='mouse'&&e.button!==0))return;
  e.stopPropagation();if(e.cancelable)e.preventDefault();
  const b=el.getBoundingClientRect();
  const p={role,el,x:e.clientX,y:e.clientY,cx:b.left+b.width/2,cy:b.top+b.height/2,r:Math.max(24,Math.min(b.width,b.height)*.38)};
  held.set(e.pointerId,p);roles.set(role,e.pointerId);
  // A quick tap can already be up when the main thread receives
  // pointerdown. Retain its edge and use the window fallback below.
  try{el.setPointerCapture?.(e.pointerId);}
  catch(error){if(error.name!=='NotFoundError')throw error;}
  if(role==='jump')pointerJump=e.pointerId;
  if(role==='move')update(p,e);
 }
 function update(p,e){
  if(p.role==='move'){
    const x=(e.clientX-p.cx)/p.r,y=(e.clientY-p.cy)/p.r,m=Math.max(1,Math.hypot(x,y));
    moveX=x/m;moveY=y/m;events.stick?.(moveX,moveY);
  }else if(p.role==='look'){lookX+=e.clientX-p.x;lookY+=e.clientY-p.y;}
  p.x=e.clientX;p.y=e.clientY;
 }
 for(const [el,role] of [[stick,'move'],[jump,'jump'],[flow,'flow'],[rewind,'rewind'],[viewport,'look']]){
  on(el,'pointerdown',e=>acquire(role,el,e),{passive:false});
  on(el,'contextmenu',e=>e.preventDefault());
  on(el,'pointermove',e=>{const p=held.get(e.pointerId);if(p?.el===el)update(p,e);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(el,type,e=>{if(held.get(e.pointerId)?.el===el)drop(e.pointerId,type!=='pointerup');});
 }
 // Some touch webviews provide implicit capture only. Route events
 // delivered outside the original control by pointer ID in that case.
 on(window,'pointermove',e=>{
  const p=held.get(e.pointerId);
  if(p&&e.target!==p.el&&!p.el.contains?.(e.target))update(p,e);
 });
 for(const type of ['pointerup','pointercancel'])on(window,type,e=>drop(e.pointerId,type==='pointercancel'));
 on(window,'pagehide',reset);
 on(viewport,'wheel',e=>{e.preventDefault();zoom+=Math.sign(e.deltaY);},{passive:false});
 on(window,'keydown',e=>{
  if(!recognized.has(e.code)||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input, textarea, select, button, [contenteditable]'))return;
  e.preventDefault();
  if(e.code==='Space'&&!e.repeat&&!keys.has('Space'))jumps++;
  keys.add(e.code);
 });
 on(window,'keyup',e=>keys.delete(e.code));
 on(window,'blur',reset);
 on(document,'visibilitychange',()=>{if(document.hidden)reset();});
 return {sample(){
   let x=moveX+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   let z=-moveY+Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
   const length=Math.max(1,Math.hypot(x,z));x/=length;z/=length;
   const s={x,z,lookX,lookY,zoom,jump:jumps>0||pointerJump!==null,run:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(moveX,moveY)>.82,flow:roles.has('flow')||keys.has('KeyE'),rewind:roles.has('rewind')||keys.has('KeyR')};
   lookX=lookY=zoom=jumps=0;pointerJump=null;return s;
 },reset,dispose(){reset();for(const fn of off)fn();}};
}
