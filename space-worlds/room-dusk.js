/* The dialogue runs in one transparent frame from the star map to the classroom. */
const spaceRoomDusk = (() => {
  function create({dialog, url, button, message, canOpen, isMuted, onOpen, onFade, onCover, onCancel, onMute, onLeave, onStudy, signal}) {
    const targetOrigin=window.origin;
    let handoff;

    function discard() {
      if(!handoff) return;
      clearTimeout(handoff.timer);
      handoff.frame.remove();
      handoff=null;
      button.disabled=false;
      button.removeAttribute('aria-busy');
    }

    function fail() {
      const show=handoff?.requested;
      const wasOpen=handoff?.open;
      discard();
      if(show) message.hidden=false;
      if(wasOpen) onCancel();
      else if(show) button.focus({preventScroll:true});
    }

    function prepare() {
      if(handoff || !canOpen()) return;
      const frame=document.createElement('iframe');
      frame.className='room-dusk-frame';
      // Match the light document in the frame so its transparent canvas stays clear over the dark reader.
      frame.style.colorScheme='light';
      frame.title='黄昏教室';
      frame.allow='autoplay';
      frame.tabIndex=-1;
      handoff={frame, timer:setTimeout(fail,15000), ready:false, requested:false, open:false, fading:false};
      frame.addEventListener('error',fail,{once:true,signal});
      if(url.startsWith('<!doctype html>')) frame.srcdoc=url;
      else frame.src=url+'#handoff';
      dialog.append(frame);
    }

    function openWhenReady() {
      if(!canOpen() || !handoff?.ready || !handoff.requested || handoff.open) return;
      handoff.open=true;
      button.disabled=false;
      button.removeAttribute('aria-busy');
      onOpen();
      const {frame}=handoff;
      frame.toggleAttribute('data-visible',true);
      frame.contentWindow.focus();
      frame.contentWindow.postMessage({type:'dusk:begin',detail:{muted:isMuted(),keyboard:handoff.keyboard}},
        targetOrigin==='null'?'*':targetOrigin);
    }

    button.addEventListener('click',event=>{
      if(!canOpen() || handoff?.requested) return;
      message.hidden=true;
      prepare();
      handoff.requested=true;
      handoff.keyboard=event.detail===0;
      button.disabled=true;
      button.setAttribute('aria-busy','true');
      openWhenReady();
    },{signal});

    window.addEventListener('message',event=>{
      if(!handoff || event.source!==handoff.frame.contentWindow) return;
      if(event.origin!==targetOrigin) return;
      const {type,detail}=event.data||{};
      if(type==='dusk:ready') {
        clearTimeout(handoff.timer);
        handoff.ready=true;
        openWhenReady();
      } else if(type==='dusk:failed') {
        fail();
      } else if(handoff.open) {
        if(type==='dusk:fading' && !handoff.fading) {
          handoff.fading=true;
          onFade(Math.max(100,Math.min(1250,Number(detail)||875)));
        } else if(type==='dusk:covered' && handoff.fading) {
          onCover();
        } else if(type==='dusk:cancel' && !handoff.fading) {
          discard();
          onCancel();
        } else if(type==='dusk:muted') {
          onMute(Boolean(detail));
        } else if(type==='dusk:leave') {
          onLeave();
        } else if(type==='dusk:study' && handoff.fading) {
          onStudy();
        }
      }
    },{signal});
    signal.addEventListener('abort',discard,{once:true});
    return {prepare,discard};
  }

  return {create};
})();
