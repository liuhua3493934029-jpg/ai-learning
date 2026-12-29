// Independent drives allow a second grip to move before the first has seated.
// Only the actual eased position is used by the mesh and collision code.
export function drive(){
 const axes=new Map()
 function aim(key,u,v,x,y,kind){
   const old=axes.get(key)
   if(old&&old.kind===kind&&old.x===x&&old.y===y)return
   if(old?.kind==='escape'&&kind==='follow'){
     old.x=x;old.y=y
     return
   }
   axes.set(key,{key,u,v,x,y,kind,at:0})
 }
 function step(dt,write,reduce=false){
   for(const s of axes.values()){
     const seat=s.kind==='seat',pop=s.kind==='escape'
     const duration=seat?.224:pop?.164:.078
     s.at+=Math.max(0,Math.min(dt,seat?.056:pop?.041:.042))
     const f=reduce?1:Math.min(1,s.at/duration)
     const k=seat?f*f*(3-2*f):pop?f*f*f*(10+f*(6*f-15)):1-(1-f)**3
     const done=f===1
     write(s.key,done?s.x:s.u+(s.x-s.u)*k,done?s.y:s.v+(s.y-s.v)*k,done&&seat)
     if(done)axes.delete(s.key)
   }
 }
 return {aim,step,axes,get active(){return axes.size>0},get key(){return axes.keys().next().value}}
}
// Beyond the capture band a grip initially yields only slightly. A full
// breakaway releases its stored displacement over several display frames.
export function tension(distance,threshold){
 const t=Math.min(1,Math.max(0,(distance/threshold-.86)/.14))
 return .17*t*t*(3-2*t)
}
