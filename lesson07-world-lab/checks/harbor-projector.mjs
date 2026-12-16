import fs from 'node:fs';import {deflateSync,crc32} from 'node:zlib';
const clamp=x=>Math.max(0,Math.min(1,x)),sr=x=>Math.round(255*(x>.0031308?1.055*Math.pow(Math.min(1,x),1/2.4)-.055:12.92*Math.max(0,x)));
const rrt=x=>(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
function tone(r,g,b){
  const l=rrt((.59719*r+.35458*g+.04823*b)*1.75),m=rrt((.076*r+.90834*g+.01566*b)*1.75),s=rrt((.0284*r+.13383*g+.83777*b)*1.75);
  return [(sr(1.60475*l-.53108*m-.07367*s)),sr(-.10208*l+1.10813*m-.00605*s),sr(-.00327*l-.07276*m+1.07602*s)];
}
function png(w,h,buf){
 const be=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;},chunk=(t,data)=>{const x=Buffer.concat([Buffer.from(t),data]);return Buffer.concat([be(data.length),x,be(crc32(x))]);};
 const raw=Buffer.alloc(h*(w*3+1));for(let i=0;i<h;i++)buf.copy(raw,i*(w*3+1)+1,i*w*3,(i+1)*w*3);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([be(w),be(h),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
export function savePair(file,orig,newer,w,h){
 const gap=4,W=w*2+gap,b=Buffer.alloc(W*h*3,222);
 for(let y=0;y<h;y++){
  orig.copy(b,y*W*3,y*w*3,(y+1)*w*3);newer.copy(b,(y*W+w+gap)*3,y*w*3,(y+1)*w*3);
 }
 fs.writeFileSync(file,png(W,h,b));
}
export function drawList(T,scene,camera){
 const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const list=[];let draws=0,tris=0;
 scene.traverseVisible(o=>{if(!o.isMesh||!o.material.visible||!o.layers.test(camera.layers)||(o.frustumCulled&&!fr.intersectsObject(o)))return;
  let count=o.isInstancedMesh?o.count:1;if(!count)return;
  const g=o.geometry,org=g.index?g.index.count:g.attributes.position.count;
  let n=Math.min(g.drawRange.count,org-g.drawRange.start);if(n<=0)return;
  list.push(o);draws++;tris+=count*Math.floor(n/3);
 });return{list,draws,tris};
}
export function render(T,scene,camera,w,h){
 const result=drawList(T,scene,camera),out=Buffer.alloc(w*h*3),depth=new Float32Array(w*h),ids=new Int32Array(w*h),parts=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*3;out[i]=12+21*y/h;out[i+1]=21+26*y/h;out[i+2]=42+31*y/h;
 }
 const sun=new T.Vector3(-11,17,12).normalize(),rim=new T.Vector3(7,1,-11).normalize(),hs=new T.Color(0xfff1dc),hg=new T.Color(0x577b9d),ss=new T.Color(0xffddae),rs=new T.Color(0x9dd8ee);
 const V=new T.Vector3(),N=new T.Vector3(),normal=new T.Matrix3(),mod=new T.Matrix4(),mat=new T.Matrix4(),ic=new T.Color(),tint=new T.Color();
 let tri=0,verts=new Float64Array(0);
 let meshes=result.list.sort((a,b)=>(!!a.material.transparent)-(!!b.material.transparent));
 const xScale=camera.projectionMatrix.elements[0]*w*.5,yScale=camera.projectionMatrix.elements[5]*h*.5;
 for(const o of meshes){
  const geo=o.geometry,att=geo.attributes,idx=geo.index?.array,m=o.material,p=att.position;
  const anc=[];for(let q=o;q;q=q.parent)if(q.name)anc.push(q.name);
  parts.push(anc.join(' / ')||'anonymous');
  if(verts.length<p.count*6)verts=new Float64Array(6*p.count);const v=verts;
  for(let instance=0;instance<(o.isInstancedMesh?o.count:1);instance++){
   mod.copy(o.matrixWorld);ic.copy(m.color);
   if(o.isInstancedMesh){o.getMatrixAt(instance,mat);mod.multiply(mat);if(o.instanceColor){o.getColorAt(instance,tint);ic.multiply(tint);}}
   normal.getNormalMatrix(mod);mat.multiplyMatrices(camera.matrixWorldInverse,mod);
   for(let i=0;i<p.count;i++){
    const j=6*i;V.fromBufferAttribute(p,i).applyMatrix4(mat);
    v[j]=V.x;v[j+1]=V.y;v[j+2]=-V.z;
    tint.copy(ic);
    if(m.vertexColors&&att.color)tint.setRGB(ic.r*att.color.getX(i),ic.g*att.color.getY(i),ic.b*att.color.getZ(i));
    if(att.normal&&!m.isMeshBasicMaterial){
     N.fromBufferAttribute(att.normal,i).applyNormalMatrix(normal);
     const sky=.5+.5*N.y,hemi=2.18/Math.PI,s=Math.max(0,N.dot(sun))*2.55/Math.PI,r=Math.max(0,N.dot(rim))*.48/Math.PI;
     tint.r=tint.r*(hemi*(hg.r+sky*(hs.r-hg.r))+ss.r*s+rs.r*r)+(m.emissive?.r||0);
     tint.g=tint.g*(hemi*(hg.g+sky*(hs.g-hg.g))+ss.g*s+rs.g*r)+(m.emissive?.g||0);
     tint.b=tint.b*(hemi*(hg.b+sky*(hs.b-hg.b))+ss.b*s+rs.b*r)+(m.emissive?.b||0);
    }
    const rgb=m.toneMapped?tone(tint.r,tint.g,tint.b):[sr(tint.r),sr(tint.g),sr(tint.b)];
    v[j+3]=rgb[0];v[j+4]=rgb[1];v[j+5]=rgb[2];
   }
   function draw(V,a,b,c){
    const az=1/V[a+2],bz=1/V[b+2],cz=1/V[c+2];
    const ax=V[a]*xScale*az+w*.5,ay=h*.5-V[a+1]*yScale*az,bx=V[b]*xScale*bz+w*.5,by=h*.5-V[b+1]*yScale*bz,cx=V[c]*xScale*cz+w*.5,cy=h*.5-V[c+1]*yScale*cz;
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if((m.side===0&&area>=0)||(m.side===1&&area<=0)||Math.abs(area)<1e-7)return;
    const x1=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x2=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
    const y1=Math.max(0,Math.floor(Math.min(ay,by,cy))),y2=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
    if(x2<x1||y2<y1)return;
    const alpha=m.opacity;tri++;
    for(let y=y1;y<=y2;y++){
     for(let x=x1;x<=x2;x++){
       const B=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/area;
       if(B<0||B>1)continue;
       const C=((bx-ax)*(y+.5-ay)-(by-ay)*(x+.5-ax))/area;
       if(C<0||C+B>1)continue;
       const A=1-B-C,zi=A*az+B*bz+C*cz,ix=y*w+x;if(zi<depth[ix])continue;
       if(m.depthWrite)depth[ix]=zi;
       ids[ix]=parts.length;
       const k=ix*3;
       for(let u=0;u<3;u++)out[k+u]=Math.min(255,Math.round((A*az*V[a+3+u]+B*bz*V[b+3+u]+C*cz*V[c+3+u])/zi*alpha+(1-alpha)*out[k+u]));
     }
    }
   }
   const last=Math.min(idx?.length??p.count,geo.drawRange.start+geo.drawRange.count),near=camera.near;
   for(let i=geo.drawRange.start;i<last;i+=3){
     const a=6*(idx?idx[i]:i),b=6*(idx?idx[i+1]:i+1),c=6*(idx?idx[i+2]:i+2);
     if(v[a+2]<near&&v[b+2]<near&&v[c+2]<near)continue;
     if(v[a+2]>=near&&v[b+2]>=near&&v[c+2]>=near)draw(v,a,b,c);
     else{
      const cut=[];let prev=c;
      for(const t of [a,b,c]){
       if((v[prev+2]>=near)!==(v[t+2]>=near)){
         const cross=(near-v[prev+2])/(v[t+2]-v[prev+2]);
         for(let j=0;j<6;j++)cut.push(v[prev+j]+cross*(v[t+j]-v[prev+j]));
       }
       if(v[t+2]>=near)for(let j=0;j<6;j++)cut.push(v[t+j]);prev=t;
      }
      for(let k=12;k<cut.length;k+=6)draw(cut,0,k-6,k);
     }
   }
  }
 }
 const seen={};for(let i=0;i<ids.length;i++)if(ids[i])seen[parts[ids[i]-1]]=(seen[parts[ids[i]-1]]||0)+1;
 return {out,seen,tri,draws:result.draws,tris:result.tris};
}
