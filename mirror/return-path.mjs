// Local coordinates on the right read from outside to inside like the left.
// Each row increases towards the viewer. Holes have no support on either axis.
export const maps=[
 ['#.#','...','.#.','..#','#..'],
 ['#.#','#..','..#','#..','...']
]
export const reefs=['.#...','....#','.#...','..#..','.....']
export const steps=[[0,-1],[1,0],[0,1],[-1,0]]
export const seals=[4,20],well=12
export const point=(cell,side)=>{
 const x=cell% (side==null?5:3),z= Math.floor(cell/(side==null?5:3))
 return [side==null?(x-2)*1.82:(side?1:-1)*(2.96-(x-1)*1.74),0,(z-2)*1.82]
}
export const direction=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0)
function neighbor(i,d,map){
 const [dx,dy]=steps[d],w=map[0].length,x=i%w+dx,y=Math.floor(i/w)+dy
 return map[y]?.[x]==='.'?y*w+x:i
}
export function trace(twin,cells,bits,d){
 if(twin)return cells.map((p,i)=>neighbor(p,d,maps[i]))
 let p=cells[0]
 for(;;){
  const n=neighbor(p,d,reefs)
  if(n===p||n===well&&bits!==3)break
  p=n
  if(n===well)break
 }
 return [p]
}
export function voyage(twin){
 let cells,bits,trip,arrived,flash,heading,history
 const reset=()=>{cells=twin?[13,13]:[24];bits=0;trip=null;arrived=false;flash=0;heading=-1;history=[]}
 reset()
 function move(d,back=false){
  if(trip||arrived)return false
  if(back&&!history.length)return false
  const prev=back?history.pop():null
  const goal=prev?prev.cells:trace(twin,cells,bits,d)
  heading=prev?(prev.d+2)%4:d
  if(goal.every((p,i)=>p===cells[i])){flash=.26;return false}
  if(!prev)history.push({cells,bits,d})
  if(history.length>128)history.shift()
  const distance=Math.max(...goal.map((p,i)=>Math.abs(p-cells[i])))
  trip={goal,duration:twin ? .46 : .27+.093*(distance>=5?distance/5:distance),f:0,undo:prev?.bits}
  flash=0
  return true
 }
 function tick(dt){
  flash=Math.max(0,flash-dt)
  if(!trip)return
  trip.f=Math.min(1,trip.f+Math.min(.09,dt)/trip.duration)
  if(trip.f<1)return
  cells=trip.goal
  if(trip.undo!=null)bits=trip.undo
  else if(!twin&&seals.includes(cells[0]))bits|=1<<seals.indexOf(cells[0])
  arrived=twin?cells.every(c=>c===1):bits===3&&cells[0]===well
  trip=null
 }
 function state(){
  const f=trip?.f??0,k=twin?f*f*(3-2*f):f*f
  const xyz=(p,i)=>point(p,twin?i:null)
  const pos=cells.map((p,i)=>{
   const from=xyz(p,i),to=xyz(trip?.goal[i]??p,i)
   return from.map((v,j)=>v+k*(to[j]-v))
  })
  return {cells,bits,arrived,trip,pos,flash,heading,undo:history.length>0}
 }
 return {reset,move,tick,state,moving:()=>!!trip||flash>0,movingPiece:()=>!!trip,undo:()=>move(0,true)}
}
