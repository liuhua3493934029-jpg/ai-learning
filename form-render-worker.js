/* The placeholder canvas commits worker drawing directly; no per-frame bitmap copy. */
'use strict';
try{
  importScripts('form-renderer.js?v=three-theme-2026-12');
  if(!new OffscreenCanvas(1,1).getContext('2d'))throw new Error('Worker Canvas 2D unavailable');
  let renderer;
  self.onmessage=({data})=>{
    try{
      if(data.type==='init'){renderer=FormSurface.create(data.canvas,{gpu:true});data.canvas.addEventListener('webglcontextlost',()=>self.postMessage({type:'error',reason:'gpu-context-lost'}));self.postMessage({type:'initialized'});return;}
      if(data.type!=='render'||!renderer)return;
      const started=performance.now();renderer.render(data.state);
      self.postMessage({type:'frame',state:data.state,surface:renderer.kind,viewport:renderer.viewport,renderMs:performance.now()-started});
    }catch(error){self.postMessage({type:'error',reason:['gpu-shader-compile','gpu-shader-link','gpu-context-lost'].includes(error?.code)?error.code:data.type==='init'?'worker-init-error':'worker-render-error'});}
  };
  self.postMessage({type:'ready'});
}catch{self.postMessage({type:'error',reason:'worker-bootstrap-error'});}
