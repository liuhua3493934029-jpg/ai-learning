import * as T from '../dist/vendor/three.module.js';
import {createWorld} from '../dist/world.js';
import {createControls} from '../dist/controls.js';
import {writeFileSync} from 'node:fs';
const out=process.argv[2], only=process.argv[3];if(!out)throw Error('provide output path');
const group=new T.Group(), world=createWorld(group);
const camera=new T.PerspectiveCamera(39,1.4,.12,160);
const mock={getBoundingClientRect:()=>({width:1050,height:750,left:0,top:0}),addEventListener(){},removeEventListener(){},getAttribute(){return null},setAttribute(){},removeAttribute(){},style:{},tabIndex:0};
const controls=createControls(camera,mock,{radius:10});
const positions=[],colors=[], faces=[], views=[];
const M=new T.Matrix4(), nmat=new T.Matrix3(), p=new T.Vector3(), N=new T.Vector3(), color=new T.Color(), instanceColor=new T.Color();
const sun=new T.Vector3(-11,17,12).normalize(),rim=new T.Vector3(7,1,-11).normalize();
const toRGB=x=>Math.max(0,x);
function geometry(geo,mat,c){
 const A=geo.getAttribute('position'),C=geo.getAttribute('color'), normals=geo.getAttribute('normal'), idx=geo.index;
 const base=positions.length/3;nmat.getNormalMatrix(mat);
 for(let i=0;i<A.count;i++){
  p.fromBufferAttribute(A,i).applyMatrix4(mat);
  positions.push(...p);
  if(C)color.fromBufferAttribute(C,i).multiply(c);else color.setRGB(1,1,1).multiply(c);
  if(normals)N.fromBufferAttribute(normals,i).applyNormalMatrix(nmat);else N.copy(p).normalize();
  const hemi=.52+.25*(N.y*.5+.5), d=Math.max(0,N.dot(sun)), f=Math.max(0,N.dot(rim));
  colors.push(toRGB(color.r*(hemi+.92*d+.13*f)),toRGB(color.g*(hemi+.78*d+.17*f)),toRGB(color.b*(hemi+.64*d+.23*f)));
 }
 if(idx)for(let i=0;i<idx.count;i+=3)faces.push([base+idx.getX(i),base+idx.getX(i+1),base+idx.getX(i+2)]);
 else for(let i=0;i<A.count;i+=3)faces.push([base+i,base+i+1,base+i+2]);
}
for(const [name,normal,zoom] of [['orbit',null,1],['harbour',[.13,.10,.98],6],['back',[-.53,.26,-.81],1]]){
 if(only&&name!==only)continue;
 if(normal)controls.focus(new T.Vector3(...normal),zoom);else controls.home();
 for(let i=0;i<500;i++)controls.update(1/60);
 views.push({name,position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,aspect:camera.aspect});
 if(only||name==='orbit')world.update(0,4.5,camera);
}
group.updateMatrixWorld(true);
for(const mesh of group.children){
 if(!mesh.isMesh)continue;
 if(mesh.isInstancedMesh){for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,M);M.premultiply(mesh.matrixWorld);instanceColor.setRGB(1,1,1);if(mesh.instanceColor)mesh.getColorAt(i,instanceColor);geometry(mesh.geometry,M,instanceColor);}}
 else geometry(mesh.geometry,mesh.matrixWorld,instanceColor.setRGB(1,1,1));
}
writeFileSync(out,JSON.stringify({positions,faces,colors,views}));
