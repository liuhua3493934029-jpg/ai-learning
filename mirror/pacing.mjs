// Feedback is driven only by consecutive active renders, never by skipped frames.
// A stable 60 Hz display can grow back towards the device's native density.
export function resolution(mode){
 let level=1,ceiling=1,count=0,late=0,severe=0,clean=0,hold=0
 function resize(w,h,dpr){
   ceiling=Math.min(dpr,1.85,Math.sqrt(1560000/(w*h)))
   level=mode==='sharp'?ceiling:Math.min(ceiling,mode==='light'?1.12:1.62)
   count=late=severe=clean=hold=0
   return level
 }
 function sample(dt){
   if(mode!=='auto'||ceiling<=1||dt<=0)return level
   // A long gap cannot trigger a resize alone. A consistently slow device
   // still needs relief even if its intervals exceed 300 ms.
   if(hold>0){hold-=dt;return level}
   count++
   if(dt>20.5)late++
   if(dt>35)severe++
   // Under continuous sub-30 pressure skip intermediate allocations.
   // 1x CSS with MSAA is the existing floor, never go below it.
   if(severe>=10&&severe*5>=count*4&&level>1){
     level=1;count=late=severe=clean=0;hold=1800
     return level
   }
   if(count>=32||late>=22){
     if(late>=9&&level>1){
       level=Math.max(1,level*(late>=22?.79:.9));clean=0;hold=1800
     }else if(late<=1&&level<ceiling){
       if(++clean>=7){level=Math.min(ceiling,level+.095);clean=0;hold=2400}
     }else clean=0
     count=late=severe=0
   }
   return level
 }
 return {resize,sample}
}

// Counts rendered intervals, not browser refresh callbacks or synthetic ticks.
export function meter(node,canvas,mode,show){
 let n=0,total=0,active=null,prev=0
 const buf=new Float32Array(360)
 function reset(){n=total=prev=0}
 function status(label){reset();if(show)node.textContent=label}
 function toggle(){show=!show;node.hidden=!show;status('采样中')}
 node.hidden=!show
 function frame(now,busy){
   if(!show)return
   if(active!==busy){reset();active=busy}
   if(prev&&now>prev){buf[n++]=now-prev;total+=now-prev}
   prev=now
   if(total>=900||n===buf.length){
     const p95=buf.slice(0,n).sort()[Math.ceil(n*.95)-1]
     node.textContent=(busy?'运行':'待机')+' '+(1000*n/total).toFixed(1)+' FPS · P95 '+Math.round(p95)+' ms\n'+mode+'  '+canvas.width+' × '+canvas.height
     n=total=0
   }
 }
 return {frame,toggle,status}
}
