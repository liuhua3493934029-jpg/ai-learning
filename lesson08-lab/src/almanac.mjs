// A page already in flight, sampled on the same local-clock contract as the fountain.
import * as T from '../preflight/package/build/three.module.js';
export function floatingAlmanac(scene,field){
 const root=new T.Group();
 const origin={x:-5.2,y:1.52,z:-1.34};
 const cover=new T.Mesh(new T.PlaneGeometry(.51,.68),new T.MeshStandardMaterial({color:0xcab68d,roughness:.92,side:T.DoubleSide}));
 root.add(cover);
 const ink=new T.LineBasicMaterial({color:0x594d51});
 const mark=[];
 for(let row=0;row<8;row++){
  const y=.18-row*.053;
  mark.push(-.15,y,.001,.12-(row%3)*.031,y,.001);
 }
 for(const z of [-.001,.001])for(const x of [-.19,.19])mark.push(x,-.27,z,x,.27,z);
 const lines=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(mark,3));
 root.add(new T.LineSegments(lines,ink));scene.add(root);
 let phase=0;
 field.register({id:'almanac',position:origin,sample(time){
  phase=time;
  const a=time*1.25;
  // Loops in space with no teleport when the local clock goes around.
  root.position.set(origin.x+.71*Math.sin(a),origin.y+.48*Math.sin(a*.5),origin.z+.38*(1-Math.cos(a)));
  root.rotation.set(-.27+.28*Math.sin(a),-1.12+.48*Math.sin(a*.5),.12+.38*Math.sin(a+.4));
 }});
 return {state:()=>phase};
}
