// Static ornament shares a vertex-colour batch per moving part. Bake subtle
// directional shading here so small brass inlays cost no extra lights or draws.
import * as T from '../preflight/package/build/three.module.js';
const cube=new T.BoxGeometry();
const cone=new T.CylinderGeometry(0,1,1,8);
const shaft=new T.CylinderGeometry(1,1,1,8);
const dial=new T.CircleGeometry(1,48);
const rim=new T.RingGeometry(.954,1,64);
const local=new T.Vector3(), normal=new T.Vector3();
const color=new T.Color(), pose=new T.Object3D();
export const tau=Math.PI*2;
export function batch(parent) {
 const positions=[],colors=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.set(w,h,d);
  pose.updateMatrix();color.set(c);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<(g.index?.count??p.count);i++){
   const k=g.index?g.index.getX(i):i;
   local.fromBufferAttribute(p,k).applyMatrix4(pose.matrix);
   normal.fromBufferAttribute(n,k).applyQuaternion(pose.quaternion);
   const shade=.80+.20*normal.y-.10*normal.z-.12*normal.x;
   positions.push(local.x,local.y,local.z);
   colors.push(color.r*shade,color.g*shade,color.b*shade);
  }
 }
 const box=(...args)=>add(cube,...args);
 const round=(c,x,y,z,r,h,tip=false)=>add(tip?cone:shaft,c,x,y,z,r,h,r);
 const disc=(c,x,y,z,r,ring=false)=>add(ring?rim:dial,c,x,y,z,r,r,1,0,-Math.PI/2);
 function beam(c,a,b,w,d=w){
  const [x,y,z]=a,[X,Y,Z]=b;
  const length=Math.hypot(X-x,Y-y,Z-z);
  box(c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,length,d,Math.atan2(Z-z,Y-y),0,-Math.asin((X-x)/length));
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
  parent.add(mesh);return mesh;
 }
 return {box,round,disc,beam,finish};
}

// The two halves draw together at the centre seam. A lower gathered waist
// lets the folds fan back out beneath the tie. Geometry is local to the window.
export function velvet(parent,side){
 // Concentrate vertices near the embroidered hems.
 const levels=[0,1,2,3,4,5,6,9,12,15,18,21,25,30,35,41,44,45,46,48];
 const cols=58, rows=levels.length-1, positions=[],colors=[],index=[];
 const c=new T.Color();
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=levels[j]/48,k=j*(cols+1)+i;
  const wave=Math.cos(u*tau*7+v*.35);
  const piping=j===2||j===5||levels[j]===45||i===1||i===4;
  const embroidery=j===3||levels[j]===44||i===2;
  c.set(piping?0xefbd75:embroidery?0x9e6037:0x7f2947);
  c.multiplyScalar((.65+.35*wave)*(.50+v*.56)*(.6+.4*Math.sin(Math.PI*u)));
  colors.push(c.r,c.g,c.b);
  positions.push(0,0,0);
  if(i&&j)index.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
 }
 const geo=new T.BufferGeometry();
 const pos=new T.Float32BufferAttribute(positions,3);
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);
 const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 geo.boundingSphere=new T.Sphere(new T.Vector3(-31.94,1.58,2.13+side*.64),1.24);
 parent.add(cloth);
 let previous=-1;
 return t=>{
  if(previous===t)return;previous=t;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=levels[j]/48;
   const wave=Math.cos(u*tau*7+v*.35);
   const tuck=.19*Math.exp(-((v-.36)**2)*22);
   const width=1.285*(1-t*(.66+tuck));
   pos.setXYZ(j*(cols+1)+i,-31.944-.046*wave-.024*Math.sin(v*Math.PI),
    .65+1.87*v+.013*wave*(1-v),2.13+side*(1.28-width*(1-u)));
  }
  pos.needsUpdate=true;
 };
}

// A single set of soft radial billboards for the platform lamps.
export function halos(parent,lights) {
 const p=[],uv=[],sizes=[];
 for(const [x,y,z,r] of lights)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
  p.push(x,y,z);uv.push(u,v);sizes.push(r);
 }
 const g=new T.BufferGeometry();
 for(const [attr,data,n] of [['position',p,3],['uv',uv,2],['radius',sizes,1]])g.setAttribute(attr,new T.Float32BufferAttribute(data,n));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float radius;varying vec2 st;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=radius*uv;st=uv;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 st;void main(){float r=length(st);
   gl_FragColor=vec4(1.,.56,.19,.4*pow(max(0.,1.-r),3.));}`});
 parent.add(new T.Mesh(g,mat));
}
