// Optional transport finder. It turns the real globe to the current service;
// a journey only starts by selecting the visible vehicle in world space.
export function wayfinder({fleet,journey,input,picker,resume}){
 const pin=document.getElementById('find-pin');
 if(!pin?.addEventListener)return {step(){},after(){},clear(){},dispose(){}};
 const nav=document.getElementById('finder'),buttons=[...nav.querySelectorAll('button')],route=document.getElementById('route-toggle');
 const options={rail:['north','south',...(fleet.lines.some(l=>l.course)?['course-mail']:[])],boat:['ferry'],air:['aero','harbor']},idx={rail:0,boat:0,air:0};
 let follow=null,zoom=2,duration=0,checkIn=0,clearShot=false,lastX=Infinity,lastY=Infinity;
 function clear(){
   if(!follow)return;
   pin.hidden=true;follow=null;buttons.forEach(b=>b.removeAttribute('aria-pressed'));
 }
 function cancel(e){
   if(follow&&!pin.hidden&&e.target.tagName==='CANVAS'&&e.type==='pointerdown'){
     // A finger lands on the frame the player SAW, not necessarily the
     // frame at release. Store that service, still subject to drag/pinch
     // cancellation, without testing every object on every pointerdown.
     const box=pin.getBoundingClientRect(),x=e.clientX,y=e.clientY;
     const o=follow.targets[follow.mode==='rail'?1:0],spot=picker.locate(o,false);
     if((x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)||Math.hypot(x-spot.x,y-spot.y)<Math.max(20,spot.r*1.13)){
       if(picker.locate(o,true).visible)picker.pin(e.pointerId,o);
     }
   }
   if(!nav.contains(e.target))clear();
 }
 function locate(button){
  if(fleet.current)return;
  clear();
  const mode=button.dataset.locate,services=options[mode],id=services[idx[mode]++%services.length];
  const line=fleet.lines.find(x=>x.id===id);if(!line)return;
  if(route.getAttribute('aria-expanded')==='true')route.click();
  document.getElementById('districts').open=false;
  follow=line;button.setAttribute('aria-pressed','true');
  pin.textContent=line.name+' · 点'+({rail:'车',boat:'船',air:'艇'})[mode]+'搭乘';
  duration=0;clearShot=false;checkIn=0;lastX=lastY=Infinity;
  zoom=line.course?2.76:mode==='air'?2.08:mode==='boat'?3.2:3.48;
  resume();journey.focus(line.p,zoom);
 }
 for(const b of buttons)b.onclick=()=>locate(b);
 const events=['pointerdown','wheel','keydown'];
 for(const e of events)document.addEventListener(e,cancel,true);
 return {
   clear,
   step(dt){
    if(!follow)return;
    const state=journey.data();
    if(state.sky||state.diving)return;
    duration+=dt;
    if(duration>10){clear();return;}
    input.focus(follow.p,zoom);
   },
   after(dt){
    if(!follow||duration<.32)return;
    const obj=follow.targets[follow.mode==='rail'?1:0];
    checkIn-=dt;
    const target=picker.locate(obj,checkIn<=0);
    if(checkIn<=0){clearShot=target.visible;checkIn=.22;}
    const movement=Math.hypot(target.x-lastX,target.y-lastY);
    lastX=target.x;lastY=target.y;
    pin.hidden=!target.visible||!clearShot||target.y<108||duration<.67||movement>4;
    if(!pin.hidden){
      pin.style.transform='translate3d('+Math.round(target.x)+'px,'+Math.round(target.y-Math.max(12,target.r*1.02))+'px,0) translate(-50%,-100%)';
    }
   },
   dispose(){for(const e of events)document.removeEventListener(e,cancel,true);buttons.forEach(b=>b.onclick=null);}
 };
}
