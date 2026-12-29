import * as T from '../preflight/package/build/three.module.js';

const pearl=0xf9fcff,ice=0xc1e8ff,steel=0x7ca8d9,ink=0x16264b,gold=0xffbf57;
const skin=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

// One indexed loft batch per joint. A painted cool penumbra under each vane
// keeps individual feathers legible in the dark without per-bird lights.
function joint(parent,x=0,y=0,z=0){
 const p=[],colors=[],indices=[],c=new T.Color();
 function surface(rows,n,point){
  const start=p.length/3;
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n;
   const [X,Y,Z,tint,light]=point(j,Math.cos(a),Math.sin(a));
   p.push(X-x,Y-y,Z-z);
   c.set(tint).multiplyScalar(light);
   colors.push(c.r,c.g,c.b);
   if(j){
    const k=start+j*n+i,h=start+j*n+(i+1)%n;
    indices.push(k-n,h-n,h,h,k,k-n);
   }
  }
 }
 // Sections in the bird's sagittal plane, with independent depth.
 function tube(color,sections,n=12,flatten=false){
  surface(sections.length,n,(i,u,v)=>{
   const [X,Y,Z,w,d=w]=sections[i];
   const a=sections[Math.max(0,i-1)],b=sections[Math.min(sections.length-1,i+1)];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   if(flatten){
    u=Math.sign(u)*Math.pow(Math.abs(u),.38);
    v=Math.sign(v)*Math.pow(Math.abs(v),.38);
   }
   const up=u*Math.cos(angle);
   return [X-u*w*Math.sin(angle),Y+up*w,Z+v*d,color,.78+.22*up-.11*v+.08*u];
  });
 }
 function oval(color,X,Y,Z,w,h,d,n=12){
  tube(color,Array.from({length:9},(_,i)=>{
   const a=Math.PI*i/8;
   return [X-w*Math.cos(a),Y,Z,h*Math.sin(a),d*Math.sin(a)];
  }),n);
 }
 function vane(color,x0,y0,z0,x1,y1,z1,width,arch){
  const angle=Math.atan2(z1-z0,x1-x0);
  const profile=[0,.83,1,.96,.81,.51,0];
  surface(profile.length,8,(i,u,v)=>{
   const f=i/6,bow=4*f*(1-f),r=profile[i]*width;
   const w=r*u+.22*bow*width;
   return [x0+(x1-x0)*f-w*Math.sin(angle),y0+(y1-y0)*f+arch*bow+.12*r*v,
    z0+(z1-z0)*f+w*Math.cos(angle),color,.4+.27*f+.29*v-.17*u];
  });
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,skin);
  parent.add(mesh);mesh.position.set(x,y,z);return mesh;
 }
 return {tube,oval,vane,finish};
}

export function whitewing(parent,side){
 const root=new T.Group(),frame=new T.Group();
 parent.add(root);root.add(frame);frame.scale.z=side;
 const z=1.95,torso=joint(frame),neck=joint(frame,.62,-.06,z);
 const near=joint(frame,0,-.045,-1.57),far=joint(frame,0,0,z+.23);
 torso.tube(pearl,[[-1.65,0,z,0],[-1.15,-.06,z,.22,.25],[-.46,-.1,z,.39,.38],
  [.12,-.13,z,.47,.39],[.63,-.1,z,.4,.36],[.9,-.03,z,.29,.24],[1.03,.03,z,0]],16);
 for(let i=-4;i<=4;i++){
  torso.vane(i%2?ice:pearl,-.58,.13,z+i*.037,-2.19+.03*i*i,.25-.014*i*i,z+i*.075,.102,.065);
 }
 // The close wing has a level load-bearing chord. Only the primaries
 // past the outside edge of the pad flex. Heights are relative to the feet.
 torso.tube(0x99c2ed,[[-1.735,-.104,0,0,0],[-1.685,-.104,0,.065,1.63],
  [-.5,-.1,0,.071,1.71],[.98,-.11,0,.079,1.74],
  [1.685,-.104,0,.065,1.63],[1.722,-.104,0,0,0]],32,true);
 for(let j=0;j<3;j++){
  const n=11+j*2;
  for(let i=0;i<n;i++){
   const f=i/(n-1),s=-1.53+3.1*f;
   const tip=[-2.06,-1.06,.012][j]+.12*Math.cos(f*6+j*.84);
   torso.vane([ice,0xe0f3ff,pearl][j],1.51+.112*Math.sin(f*3)+.112*j,-.046+.014*j,s,tip,-.051+.022*j,
    s-.19*Math.sin(f*Math.PI),.335-j*.061,.022-j*.002);
  }
 }
 torso.vane(pearl,1.57,-.031,1.76,1.68,-.03,-1.69,.243,.029);
 for(let i=0;i<12;i++){
  const f=i/11;
  near.vane(i%3?ice:pearl,-1.56+3.12*f,-.076,-1.394,-2.07+3.75*f,
   .048+.16*Math.sin(f*Math.PI),-1.86-.74*Math.sin(f*Math.PI),.265,-.023);
  far.vane(i%3?pearl:ice,-.96+1.94*f,.025,z+.14,-2.03+3.36*f,
   .62+.48*f,z+2.17+1.86*Math.sin(f*2.1),.35,-.37);
 }
 for(let i=0;i<10;i++){
  const f=i/9;
  far.vane(pearl,-.85+1.62*f,.068,z,-1.37+2.68*f,.21+.2*f,z+1.64+.72*f,.295,-.036);
 }
 // Small gilt eyespots echo the metalwork on the gravity bells.
 for(let i=0;i<5;i++){
  const s=1.082-i*.486,k=.26+.27*Math.sin(i*.87);
  torso.vane(gold,k,.019,s,k-.36,.018,s,.063,.004);
  torso.vane(steel,k-.065,.031,s,k-.24,.03,s,.033,.003);
 }
 const {tube,oval}=neck;
 tube(pearl,[[.44,-.2,z,.29],[.79,-.005,z,.294],[.95,.24,z,.221],[.95,.47,z,.175],
  [.83,.74,z,.145],[.795,.93,z,.138],[.86,1.11,z,.136],[1.01,1.24,z,.143],
  [1.21,1.31,z,.156],[1.41,1.31,z,.099]],16);
 oval(pearl,1.27,1.326,z,.302,.194,.176,16);
 tube(gold,[[1.42,1.307,z,.108],[1.59,1.298,z,.092],[1.84,1.238,z,.059],[2.15,1.137,z,0]]);
 tube(gold,[[.959,.372,z,.209],[.958,.435,z,.195]]);
 for(const s of [-1,1]){
  // Trailing crown plumes and a dark eye stripe edged with amber.
  tube(ice,[[1.29,1.443,z+s*.074,.062],[.96,1.474,z+s*.116,.042],
   [.64,1.395,z+s*.14,.028],[.32,1.434,z+s*.154,0]],8);
  tube(gold,[[1.23,1.476,z+s*.069,.028],[.94,1.529,z+s*.113,.026],[.61,1.53,z+s*.139,0]],8);
  oval(ink,1.389,1.34,z+s*.135,.153,.064,.047);
  oval(gold,1.371,1.347,z+s*.18,.044,.043,.013,8);
  oval(ink,1.379,1.345,z+s*.19,.022,.028,.01,8);
 }
 oval(gold,1.128,.4,z,.061,.108,.064,8);
 torso.finish();
 const head=neck.finish(),tips=near.finish(),wing=far.finish();
 function sample(t){
  const phase=Math.PI*t+side*.51; // six complete strokes per local loop
  head.rotation.z=.068*Math.sin(phase-.6);
  head.rotation.y=.15*side+.095*Math.cos(phase*.5);
  tips.rotation.x=.41*Math.sin(phase-.39);
  tips.rotation.y=.045*Math.cos(phase);
  wing.rotation.x=-.34*Math.sin(phase);
  wing.rotation.y=-.067*Math.cos(phase);
 }
 sample(0);
 return {root,sample};
}
