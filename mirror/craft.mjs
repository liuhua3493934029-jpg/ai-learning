import * as T from './vendor/three.module.js'
export const PI=Math.PI,TAU=2*PI,V=(...p)=>new T.Vector3(...p)
const cache=new Map()
function proto(key,create){if(!cache.has(key))cache.set(key,create());return cache.get(key)}
// These columns use world-space textures. Discard the UV seams at the
// cap centres but keep every hard edge (position AND normal must match).
// Only a cap completely covered by an adjacent, concentric tier can be omitted.
function column(s,base,covered){
 const src=new T.CylinderGeometry(1,base,1,s),{position,normal}=src.attributes
 const ids=new Map(),p=[],n=[],idx=[]
 for(const group of src.groups){
   if(group.materialIndex&covered)continue
   for(let i=group.start;i<group.start+group.count;i++){
     const j=src.index.array[i]*3
     const a=position.array.subarray(j,j+3),b=normal.array.subarray(j,j+3)
     const key=a+'|'+b
     if(!ids.has(key)){ids.set(key,ids.size);p.push(...a);n.push(...b)}
     idx.push(ids.get(key))
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 g.setIndex(idx)
 return g
}
const origin=V(),sizeV=V(),mid=V(),delta=V(),v=V(),n=V(),mat=new T.Matrix4(),norm=new T.Matrix3(),q=new T.Quaternion(),e=new T.Euler(),up=V(0,1,0)
export const stone=0xbecac9, pearl=0xefe2c7, blue=0x416072, ink=0x122f40, gilt=0xd6a158,bronze=0x89502c,ice=0x81faff,flame=0xffdd8c
// Mesh families are baked once per set of parts that move together.
export class Carve {
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 add(g,at,size,color,kind=0,rot=[0,0,0]){
   mat.compose(origin.set(...at),rot.isQuaternion?rot:q.setFromEuler(e.set(...rot)),sizeV.set(...size))
   norm.getNormalMatrix(mat)
   const pos=g.attributes.position,normal=g.attributes.normal,index=g.index?.array,off=this.p.length/3
   const r=(color>>16)/255,b=(color&255)/255,h=((color>>8)&255)/255
   for(let j=0;j<pos.count;j++){
     v.fromBufferAttribute(pos,j).applyMatrix4(mat)
     n.fromBufferAttribute(normal,j).applyMatrix3(norm).normalize()
     this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.c.push(r,h,b,kind)
   }
   for(let j=0;j<(index?index.length:pos.count);j++)this.i.push(off+(index?index[j]:j))
 }
 block(at,size,c,k,rot){this.add(proto('b',()=>new T.BoxGeometry()),at,size,c,k,rot)}
 drum(at,r,h,c,k=0,s=24,base=1,rot,covered=0){
   this.add(proto('d'+[s,base,covered],()=>column(s,base,covered)),at,[r,h,r],c,k,rot)
 }
 ring(at,r,t,c,k=1,rot=[0,0,0],arc=TAU,s=64){
   // Preserve the large mirror rims. Limit small trim to a chord error
   // <= .003 world units, round up to retain the cardinal points.
   if(r<=1.4)s=Math.min(s,Math.max(16,4*Math.ceil(arc*Math.sqrt((r+t)/.024)/4)))
   const f=+(t/r).toPrecision(2)
   this.add(proto('r'+[s,arc,f],()=>new T.TorusGeometry(1,f,6,s,arc)),at,[r,r,r],c,k,rot)
 }
 gem(at,size,c,k=2,rot){
   this.add(proto('g',()=>new T.OctahedronGeometry(1)),at,size,c,k,rot)
 }
 orb(at,size,c,k=1){
   this.add(proto('s',()=>new T.SphereGeometry(1,16,10)),at,size,c,k)
 }
 bar(a,b,r,c,k=1,s=8){
   const d=delta.set(...b).sub(origin.set(...a)),h=d.length()
   if(h<.0001)return
   this.drum(mid.copy(origin).addScaledVector(d,.5).toArray(),r,h,c,k,s,1,q.setFromUnitVectors(up,d.normalize()))
 }
 // An extruded true arch with distinct keystone faces and stepped mouldings.
 arch(x,y,z,r,w,d,c,k=0,count=28,gap=.004,span=PI){
   for(let j=0;j<count;j++){
     const low=j*span/count+gap,high=(j+1)*span/count-gap
     const pts=[]
     for(const side of [-1,1])for(const [a,b] of [[low,r],[low,r+w],[high,r+w],[high,r]])
       pts.push([x+Math.cos(a)*b,y+Math.sin(a)*b,z+side*d/2])
     for(const [a,b,u,t] of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
       const start=this.p.length/3
       n.crossVectors(V(...pts[b]).sub(V(...pts[a])),V(...pts[u]).sub(V(...pts[a]))).normalize()
       for(const l of [a,b,u,t]){
         this.p.push(...pts[l]);this.n.push(n.x,n.y,n.z);this.c.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255,k)
       }
       this.i.push(start,start+1,start+2,start,start+2,start+3)
     }
   }
 }
 // A face can be removed only when back-facing over the entire local
 // orthographic eye cone. Keep a guard band around grazing silhouettes.
 facing(yaw,pitch,radius,above=false){
   const x=Math.sin(yaw)*Math.cos(pitch),y=Math.sin(pitch),z=Math.cos(yaw)*Math.cos(pitch)
   const limit=Math.sin(radius+.014)**2,idx=this.i,p=this.p
   let out=0
   for(let j=0;j<idx.length;j+=3){
     const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
     const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
     const l=p[c]-p[a],m=p[c+1]-p[a+1],n=p[c+2]-p[a+2]
     const nx=v*n-w*m,ny=w*l-u*n,nz=u*m-v*l
     const dot=x*nx+y*ny+z*nz
     if(above&&ny<0&&nx===0&&nz===0)continue
     if(dot<0&&dot*dot>(nx*nx+ny*ny+nz*nz)*limit)continue
     idx[out++]=idx[j];idx[out++]=idx[j+1];idx[out++]=idx[j+2]
   }
   idx.length=out
   this.compact=true
   return this
 }
 mesh(material){
   const g=new T.BufferGeometry(),idx=this.i
   // Shared stair weights must keep the original vertex order.
   const map=this.compact?new Uint32Array(this.p.length/3):null
   let count=0
   if(map){
     for(let i=0;i<idx.length;i++){
       const v=idx[i]
       if(!map[v])map[v]=++count
       idx[i]=map[v]-1
     }
   }else count=this.p.length/3
   const p=new Float32Array(count*3),normal=new Float32Array(count*3),rgb=new Uint8Array(count*4)
   for(let i=0;i<this.p.length/3;i++){
     const j=map?map[i]-1:i
     if(j<0)continue
     for(let a=0;a<3;a++){
       p[3*j+a]=this.p[3*i+a];normal[3*j+a]=this.n[3*i+a]
       rgb[4*j+a]=Math.round(this.c[4*i+a]*255)
     }
     rgb[4*j+3]=this.c[4*i+3]
   }
   g.setAttribute('position',new T.BufferAttribute(p,3))
   g.setAttribute('normal',new T.BufferAttribute(normal,3))
   g.setAttribute('tint',new T.BufferAttribute(rgb,4,true))
   g.setIndex(idx)
   return new T.Mesh(g,material)
 }
}
export const flat=[PI/2,0,0]
export function crown(b,x,y,z,r,h=1){
 b.drum([x,y+.08*h,z],r,.16*h,blue,0,12,1.16)
 b.drum([x,y+.18*h,z],r*1.06,.04*h,gilt,1,12)
 b.drum([x,y+.33*h,z],r*.65,.28*h,ink,1,12,1.3)
 b.drum([x,y+.49*h,z],r*.87,.055*h,gilt,1,12)
 b.gem([x,y+.75*h,z],[r*.72,.32*h,r*.72],flame)
 b.drum([x,y+1.24*h,z],r*.035,.69*h,gilt,1,8,8)
}
export function pillar(b,x,y,z,r,h,fancy=false){
 const m=[0,.05,.065,.1,.135,.16,.82,.85,.88,.91,.96,1]
 const widths=[1.62,1.67,1.31,1.2,1.27,1,1.08,1.28,1.14,1.46,1.66]
 for(let j=0;j<widths.length;j++){
  const metal=[1,4,6,8,10].includes(j)
  const base=j===5?1.12:1
  const covered=(widths[j+1]*(j+1===5?1.12:1)>=widths[j]?1:0)|
                (widths[j-1]>=widths[j]*base?2:0)
  b.drum([x,y+h*(m[j]+m[j+1])/2,z],widths[j]*r,h*(m[j+1]-m[j]),metal?gilt:j===5?stone:j===2||j===9?blue:pearl,metal?1:0,fancy?16:8,base,undefined,covered)
 }
 if(fancy)for(let j=0;j<12;j++){
  const a=j*TAU/12
  b.bar([x+r*1.11*Math.cos(a),y+h*.17,z+r*1.11*Math.sin(a)],[x+r*Math.cos(a),y+h*.81,z+r*Math.sin(a)],r*.047,blue,0,5)
 }
}
export function dais(b,x,y,z,r,len=9){
 const levels=[[.06,1,pearl],[.045,1.02,gilt],[.18,.98,stone],[.09,.94,ink],[.04,.965,gilt],[.20,.92,blue],[.13,.84,stone],[.07,.77,gilt]]
 let depth=0
 for(const [j,[h,f,c]] of levels.entries()){
  const covered=(levels[j-1]?.[1]>=f?1:0)|(levels[j+1]?.[1]>=f?2:0)
  b.drum([x,y-depth-h/2,z],r*f,h,c,c===gilt?1:0,32,1,undefined,covered);depth+=h
 }
 b.drum([x,y-depth-len*.5,z],r*.74,len,blue,0,16,.045)
 for(let j=0;j<12;j++){
  const a=j*TAU/12
  b.bar([x+.75*r*Math.sin(a),y-depth,z+.75*r*Math.cos(a)],[x+.034*r*Math.sin(a),y-depth-len,z+.034*r*Math.cos(a)],r*.049,stone,0,6)
 }
 for(const f of [.67,.86,.91]) b.ring([x,y+.008,z],r*f,.016,gilt,1,flat)
 for(let j=0;j<16;j++){
   const a=j*PI/8
   b.gem([x+r*.77*Math.sin(a),y+.015,z+r*.77*Math.cos(a)],[.044,.009,r*.085],blue,0,[0,a,0])
 }
}
