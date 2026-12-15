import assert from 'node:assert/strict';
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0), mul=(a,s)=>a.map(x=>x*s), add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>add(a,mul(b,-1)), norm=a=>mul(a,1/Math.hypot(...a));
const R=10,H=2.1;
function road(a,b,m){const t=Math.acos(dot(a,b));return add(mul(a,Math.sin((1-m)*t)/Math.sin(t)),mul(b,Math.sin(m*t)/Math.sin(t)));}
let radialError=0, clearance=Infinity, nearSideProjection=Infinity;
for(let j=0;j<96;j++){
 const phi=j*2.39996323, z=(j+.5)*2/96-1, h=Math.sqrt(1-z*z);
 const n=[h*Math.cos(phi),z,h*Math.sin(phi)];
 const axis=norm([-Math.sin(phi),0,Math.cos(phi)]);
 const neighbor=add(mul(n,Math.cos(.3)),mul(axis,Math.sin(.3)));
 let prev;
 for(let i=0;i<=50;i++){
  const u=i/50,p=mul(road(n,neighbor,u),R+.012);
  radialError=Math.max(radialError,Math.abs(Math.hypot(...p)-R-.012));
  if(prev) assert.ok(Math.hypot(...sub(p,prev))<.061);
  prev=p;
 }
 for(let i=0;i<=100;i++){
  const u=i/100, radial=R+H+.9+26*(1-u)**2;
  const eye=add(mul(n,radial),mul(axis,4.5*u*u));
  clearance=Math.min(clearance,Math.hypot(...eye)-R-H);
  if(i===100){
   const forward=norm(sub(mul(n,R),eye));
   nearSideProjection=Math.min(nearSideProjection,Math.sqrt(1-dot(forward,n)**2));
  }
 }
}
assert.ok(radialError<1e-10&&clearance>.7&&nearSideProjection>.6);
console.log(JSON.stringify({ sampledDirectionCount:96, roadSegments:96*50, cameraSamples:96*101,radialError,minimumEnvelopeClearance:clearance,nearSideProjection }));
