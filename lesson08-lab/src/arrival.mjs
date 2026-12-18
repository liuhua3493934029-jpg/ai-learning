// Deterministic blocking for the train arrival. Physics stays at the final berth;
// this timeline runs before the walking controller receives any input.
export const ARRIVAL_END = 9.8;
const clamp=(n)=>Math.min(1,Math.max(0,n));
const smooth=(n)=>{n=clamp(n);return n*n*(3-2*n);};
const span=(t,a,b)=>smooth((t-a)/(b-a));
const mix=(a,b,q)=>a+(b-a)*q;
export function arrivalAt(seconds) {
 const t=Math.min(ARRIVAL_END,Math.max(0,seconds));
 const approach=clamp((t-.45)/6.25);
 const offset=-36*(1-approach)**2;
 const turn=span(t,6.85,7.85), handover=span(t,7.86,ARRIVAL_END);
 return {
  done:t>=ARRIVAL_END,offset,curtain:span(t,.38,2.18),door:span(t,6.77,7.70),
  handover,eye:[mix(-33.05,-34.76,turn),mix(1.62,1.64,turn),mix(1.12,0,turn)+offset],
  aim:[mix(-30.3,-30.3,turn),mix(1.66,1.27,turn),mix(5.3,0,turn)+offset],
  caption:t>7.33?'':t>5.9?'以及……属于您的时间。':t>4.65?'请携带好您的随身物品。':t>3.35?'终点站到了。':'',
 };
}
