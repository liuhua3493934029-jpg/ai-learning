// Temporary pleated cloth, mounted to the original coach instead of the screen.
import * as T from '../phase1/vendor/three.module.js';
const N=48,H=16,stride=H+1;
export function createCoachCurtain(parent){
 const frame=new T.Group();
 frame.name='九境邮车 · 双开车帘';
 parent.add(frame);
 const rails=new T.MeshBasicMaterial({color:0xb88549});
 const rod=new T.Mesh(new T.CylinderGeometry(.017,.017,1.57,8),rails);
 rod.position.set(0,.793,-1.315);rod.rotation.z=Math.PI/2;frame.add(rod);
 const panels=[];
 for(const sign of [-1,1]){
  const g=new T.BufferGeometry();
  const xyz=new Float32Array((N+1)*stride*3),colors=new Float32Array(xyz.length),indices=[];
  const dark=new T.Color('#382e30'),light=new T.Color('#9e684e');
  for(let i=0;i<=N;i++)for(let j=0;j<=H;j++){
   const u=i/N,v=j/H;
   const pleat=.47+.31*Math.cos(u*Math.PI*12)+.10*Math.cos(u*Math.PI*24+.64);
   const weave=.035*Math.sin((i*17+j*11)*1.345)*Math.sin(j*2.37);
   const hem=j===H-1?.1:j===H?-.10:0;
   const index=i*stride+j;
   dark.clone().lerp(light,pleat*(1-.16*v)+weave+hem).toArray(colors,index*3);
   if(i&&j)indices.push(index-stride-1,index-stride,index-1,index-1,index-stride,index);
  }
  g.setIndex(indices);g.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  const cloth=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  cloth.frustumCulled=false;frame.add(cloth);panels.push({sign,g,xyz});
 }
 let last;
 function set(amount){
  if(amount===last)return;last=amount;
  const extent=.118+amount*.673;
  for(const {sign,g,xyz} of panels){
   for(let i=0;i<=N;i++)for(let j=0;j<=H;j++){
    const u=i/N,v=j/H,bend=Math.cos(u*Math.PI*12);
    const x=sign*(.758-u*extent)+(1-amount)*.022*sign*u*v;
    const y=(.782-.017*Math.sin(u*Math.PI)**2)*(1-v)+(-.654+.023*Math.sin(u*Math.PI*6)**2+.088*(1-amount)*u)*v;
    const z=-1.303+.019*bend*(1.18-.36*amount)+.011*Math.sin(v*Math.PI)*bend+(sign>0?.017:0);
    const a=(i*stride+j)*3;xyz[a]=x;xyz[a+1]=y;xyz[a+2]=z;
   }
   g.attributes.position.needsUpdate=true;
  }
 }
 set(0);
 return {set,dispose(){frame.removeFromParent();frame.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}};
}
