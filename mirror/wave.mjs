// Use a real projected puzzle endpoint and a radius that reaches every corner.
export const WAVE_MS=1050, REVEAL_MS=620
export function waveGeometry(width,height,px,py){
 const w=Math.max(1,width),h=Math.max(1,height)
 const x=Math.max(0,Math.min(w,Number.isFinite(px)?px:w/2))
 const y=Math.max(0,Math.min(h,Number.isFinite(py)?py:h/2))
 const radius=Math.ceil(Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+48)
 return {x,y,radius}
}
export function createWave(node){
 let phase='idle',revealEnd=0
 function cancel(){
   phase='idle';revealEnd=0;node.hidden=true;node.dataset.phase=''
 }
 return {
   get phase(){return phase},
   cancel,
   begin(w,h,x,y){
     if(phase!=='idle')return
     const g=waveGeometry(w,h,x,y)
     for(const [key,value] of Object.entries({'--wave-x':g.x+'px','--wave-y':g.y+'px','--wave-size':(2*g.radius)+'px','--wave-ms':WAVE_MS+'ms','--reveal-ms':REVEAL_MS+'ms'}))
       node.style.setProperty(key,value)
     node.hidden=false
     // A cancelled wave can be restarted during the next paint.
     node.dataset.phase=''
     node.getBoundingClientRect()
     phase='spread';node.dataset.phase=phase
   },
   reveal(now){
     if(phase!=='spread')return
     phase='reveal';node.dataset.phase=phase;revealEnd=now+REVEAL_MS
   },
   tick(now){if(phase==='reveal'&&now>=revealEnd)cancel()}
 }
}
