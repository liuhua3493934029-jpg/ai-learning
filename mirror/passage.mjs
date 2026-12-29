// Require continuous, settled geometric alignment before moving on.
// A key identifies a single puzzle, never the free book/ending scene.
export function createPassage(delay=1050){
 let key=null,since=null,fired=false
 function reset(){key=null;since=null;fired=false}
 return {
   reset,
   get pending(){return since!==null&&!fired},
   tick(nextKey,fit,blocked,now){
     if(nextKey===null||!fit||blocked){reset();return 'idle'}
     if(key!==nextKey){reset();key=nextKey;since=now}
     if(fired)return 'idle'
     if(now-since<delay)return 'pending'
     fired=true;return 'advance'
   }
 }
}

// Only count frames submitted with the final pose. An expensive draw cannot
// spend its own dwell interval, and a single stalled callback cannot skip it.
export function landing(delay=200){
 let start=null,frames=0
 const reset=()=>{start=null;frames=0}
 return {reset,get active(){return frames>0},get frames(){return frames},
   observe(valid,now){
     if(!valid){reset();return false}
     if(start===null)start=now
     return ++frames>=3&&now-start>=delay
   }}
}
