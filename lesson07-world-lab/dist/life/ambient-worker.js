// This script is loaded only by the optional environment audio module's Worker.
// Synthesis (including normalization) stays off the WebGL render thread.
const hz=12000,TAU=2*Math.PI,{sin,sqrt,abs,min,max,exp}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// seconds, noise seed, bed colour; accents are synthesized separately.
const palette={
 port: [13,411,.90], kingdom:[17,861,.74], future:[13,257,.50],
 east:[15,389,1.30], polar:[17,491,.89], desert:[16,277,.81],
 volcano:[14,673,.70], reef:[16,317,1.16], sky:[15,233,.93]
};
export function renderAmbience(id){
 const [seconds,seed,scale]=palette[id], n=seconds*hz, out=new Float32Array(n);
 let rng=seed,slow=0,mid=0,high=0,pink=0,steady=0,sum=0;
 for(let i=0;i<n;i++){
  rng=(Math.imul(1664525,rng)+1013904223)>>>0;
  const w=rng/2147483648-1,t=i/hz;
  slow+=(w-slow)*.025;mid+=(w-mid)*.086;high+=(w-high)*.35;
  pink+=(w-pink)*.006;steady+=(slow-steady)*.00065;
  const ripple=.68+.22*sin(TAU*t*3/seconds)+.10*sin(TAU*t*7/seconds+.8);
  const hush=.74+.16*sin(TAU*t*4/seconds+1.4)+.1*sin(TAU*t*9/seconds);
  const gust=slow-steady;
  let x=0;
  switch(id){
  case 'port': x=(gust*.90+.32*(mid-pink))*ripple+.45*(high-mid)*ripple**4;break;
  case 'kingdom': x=(gust*.9+.32*(mid-pink))*hush+.14*(high-mid)*ripple;break;
  case 'future': x=.34*gust+.13*(mid-pink)+.16*sin(TAU*61*t)*hush+.10*sin(TAU*91*t+.42*sin(TAU*t*2/seconds));break;
  case 'east': x=(.74*gust+.50*(mid-pink))*hush+.27*(high-mid)*ripple;break;
  case 'polar': x=(1.20*gust+.28*(mid-pink))*ripple**2;break;
  case 'desert': x=(.80*gust+.39*(high-mid))*hush**2;break;
  case 'volcano': x=(1.10*gust+.12*(mid-pink))*ripple+.10*sin(TAU*44*t)*hush;break;
  case 'reef': x=(1.17*gust+.30*(mid-pink))*ripple+.46*(high-mid)*ripple**3;break;
  case 'sky': x=(gust*1.0+.27*(mid-pink))*ripple**2+.08*sin(TAU*53*t)*hush;break;
  }
  // Start/end at zero with a 55 ms feather to keep looping noise click-free.
  out[i]=x*scale*smooth(0,.055,t)*smooth(seconds,seconds-.055,t);
 }
 function accent(at,len,f,sweep,amp,voice){
  for(let i=0,j=Math.floor(at*hz);i<len*hz&&j<n;i++,j++){
   const t=i/hz,q=t/len, a=TAU*(f*t+.5*sweep*t*q);
   const e=smooth(0,voice==='wood' ? .012 : .06,t)*smooth(1,.68,q)*exp(-q*1.8);
   let s=sin(a);
   if(voice==='bell')s=(s+.36*sin(a*2.68)*exp(-5*q)+.19*sin(a*4.15)*exp(-7*q))*.68;
   if(voice==='whistle')s=(s+.24*sin(2*a+.33*sin(TAU*11*t)))*(.82+.18*sin(TAU*11*t));
   if(voice==='horn')s=(s+.54*sin(2*a)+.3*sin(3*a))*(.73+.25*sin(TAU*3.8*t));
   if(voice==='wood')s=(s+.45*sin(a*1.39)+.4*sin(a*2.21))*exp(-q*4);
   out[j]+=s*amp*e;
  }
 }
 // A small repeating scene, not a song: irregular timings and no melody bed.
 switch(id){
 case 'port':
  accent(1.9,.45,690,-150,.22,'whistle');accent(2.43,.31,573,-155,.14,'whistle');
  accent(9.3,1.35,112,-9,.25,'horn');break;
 case 'kingdom':
  accent(3.05,.61,478,-22,.15,'whistle');accent(8.3,2.3,231,0,.34,'bell');
  accent(9.37,2.3,231,0,.25,'bell');break;
 case 'future':
  accent(2.4,1.6,84,61,.25,'horn');accent(4.2,.42,267,57,.19,'whistle');
  accent(9.1,1.4,126,-42,.15,'horn');break;
 case 'east':
  for(const [t,f] of [[1.9,520],[2.07,630],[2.38,690],[6.7,470],[6.83,560],[11.1,623],[11.34,490]])
   accent(t,.17,f,-330,.18,'wood');
  accent(8.84,.6,300,-103,.14,'wood');break;
 case 'polar':
  accent(3.2,1.36,287,0,.20,'bell');accent(3.63,1.05,348,0,.15,'bell');break;
 case 'desert':
  accent(2.5,.63,356,0,.15,'bell');accent(2.8,.54,466,0,.15,'bell');
  accent(3.26,.65,398,0,.16,'bell');accent(11.1,.6,191,-78,.13,'wood');break;
 case 'volcano':
  for(const t of [2.34,2.69,3.04,7.7,8.18,8.55,11.6])
   accent(t,.34,117,-67,.25,'wood');break;
 case 'reef':
  accent(3.6,1.9,132,97,.23,'whistle');accent(5.67,1.15,195,-87,.20,'whistle');break;
 case 'sky':
  accent(3.2,1.4,159,-62,.16,'horn');accent(7.7,.4,310,-161,.15,'wood');
  accent(7.98,.46,237,-81,.13,'wood');break;
 }
 let peak=0;
 for(const x of out){sum+=x*x;peak=max(peak,abs(x));}
 const k=min(.067/sqrt(sum/n),.39/peak);
 for(let i=0;i<n;i++)out[i]*=k;
 return out;
}

if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
 globalThis.onmessage=({data:{id}})=>{
  if(!Object.hasOwn(palette,id))return;
  const pcm=renderAmbience(id);
  globalThis.postMessage({id,pcm},[pcm.buffer]);
 };
}
