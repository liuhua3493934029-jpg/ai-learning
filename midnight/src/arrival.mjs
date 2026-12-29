// Physics stays at the berth. Only the scenery, camera and passenger travel
// together before handover. All curves can also be sampled directly at the end.
export const ARRIVAL_END = 9.8;
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
const span=(t,a,b)=>smooth((t-a)/(b-a));
const mix=(a,b,q)=>a+(b-a)*q;
export function arrivalAt(seconds) {
 const t=Math.min(ARRIVAL_END,Math.max(0,seconds));
 const offset=-84*Math.max(0,1-t/6.7)**2;
 const reveal=span(t,.6,2.8)*(1-span(t,4.1,5.6));
 const turn=span(t,5.32,7.14), handover=span(t,7.86,ARRIVAL_END);
 // Look almost normally through the pane, then track the suspended dial.
 // The camera withdraws before crossing the passenger's shoulder.
 const track=Math.atan2(-23-offset-2.13,27)*reveal;
 const x=mix(-33.6+.38*reveal,-36.04,span(t,4.76,6.93));
 const z=offset+mix(2.13,.38,turn);
 return {
  done:t>=ARRIVAL_END,offset,curtain:span(t,.38,2.18),door:span(t,6.94,7.84),
  handover,eye:[x,1.58+.14*turn,z],
  aim:[x+4,1.56+.19*reveal-.44*turn,z+4*Math.tan(track)-.44*turn],
  caption:t>=8.36?'':t>=6?'以及……属于您的时间。':t>=3.98?'请携带好您的随身物品。':t>=2.5?'终点站到了。':'',
 };
}
