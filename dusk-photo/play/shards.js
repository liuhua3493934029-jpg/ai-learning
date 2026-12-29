// One still of the final WebGL frame, retained only until the next room paints.
// Adjacent faces share all vertices, so cracks meet even after a rotation.
export function dialVeil(source,reduced){
 const glass=document.createElement('canvas'),still=document.createElement('canvas');
 glass.id='veil';
 const scale=Math.min(1,Math.sqrt(1150000/(source.width*source.height)));
 const w=glass.width=still.width=Math.round(source.width*scale);
 const h=glass.height=still.height=Math.round(source.height*scale);
 still.getContext('2d').drawImage(source,0,0,w,h);
 const c=glass.getContext('2d'),r=Math.min(w,h)*.44,d=Math.hypot(w,h);
 const rays=Array.from({length:13},(_,i)=>{
   const a=i*Math.PI*2/13+.07*Math.sin(i*17);
   const pt=(l,k=0)=>[Math.cos(a+k)*l,Math.sin(a+k)*l];
   return [[0,0],pt(.26*r,.09),pt(.44*r,-.07),pt(.59*r,.04),pt(.84*r,-.025),pt(d)];
 });
 const faces=rays.map((ray,i)=>{
   const p=new Path2D();
   for(const [x,y] of ray.concat(rays[(i+1)%13].slice().reverse()))p.lineTo(x,y);
   p.closePath();return p;
 });
 const born=performance.now();
 let start=null,done,raf;
 function draw(now){
   if(!glass.isConnected)return;
   const wait=(now-born)/1000;
   const f=start==null?0:Math.max(0,Math.min(1,(now-start)/1050));
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
   c.translate(w/2,h/2);
   if(f===0){
    c.drawImage(still,-w/2,-h/2);
    if(!reduced){
     const wash=c.createRadialGradient(0,0,0,0,0,d*.52);
     wash.addColorStop(0,'#64f6ed30');wash.addColorStop(.55,'#09506073');wash.addColorStop(1,'#031329da');
     c.globalAlpha=Math.min(1,wait*2);c.fillStyle=wash;c.fillRect(-w/2,-h/2,w,h);
     c.globalAlpha=1;
    }
   }
   if(!reduced){
    faces.forEach((path,i)=>{
     const a=(i+.5)*Math.PI*2/13;
     const t=Math.max(0,(f-.025*(i%4))/.925);
     const travel=d*t*t*(.62+.08*(i%3));
     c.save();
     c.translate(Math.cos(a)*travel,Math.sin(a)*travel);
     c.rotate((i%2?-.26:.2)*t*t);c.scale(1+t*.5,1+t*.5);
     c.globalAlpha=Math.min(1,Math.max(0,(1-f)*2.2));
     c.clip(path);
     if(f>0){
      c.drawImage(still,-w/2,-h/2);
      c.fillStyle='rgba(8,69,89,'+(.31*(1-f))+')';c.fill(path);
     }
     c.globalAlpha*=Math.min(1,Math.max(0,wait*3.6-(i%3)*.43))*(.76+.21*Math.sin(wait*4+i));
     c.lineWidth=1+r/130;c.strokeStyle='#96fff5';c.stroke(path);
     c.restore();
    });
   }
   if(f===1){done();return;}
   if(!reduced)raf=requestAnimationFrame(draw);
 }
 glass.begin=()=>draw(born);
 glass.reveal=activate=>{
   if(start!=null)return;
   done=activate;start=performance.now();
   if(reduced)activate();
 };
 glass.release=()=>{cancelAnimationFrame(raf);still.width=glass.width=0;};
 return glass;
}
