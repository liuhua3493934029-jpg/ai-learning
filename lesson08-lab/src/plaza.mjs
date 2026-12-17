// Art blockout with authored silhouettes, not a city assembled from free models.
// Gameplay hulls stay low/simple. Decorative stone/glass/metal are batched.
import * as T from '../preflight/package/build/three.module.js';

export function buildPlaza(scene,R,world){
 const palette={
  wet:new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.59}),
  stone:new T.MeshStandardMaterial({vertexColors:true,metalness:.025,roughness:.87}),
  slate:new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.12}),
  bronze:new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.34}),
  luminous:new T.MeshBasicMaterial({vertexColors:true}),
  beacon:new T.MeshBasicMaterial({vertexColors:true,fog:false}),
 };
 const parts=new Map(Object.keys(palette).map(k=>[k,[]]));
 const bounds=new T.Matrix4(), quat=new T.Quaternion();
 const loc=new T.Vector3(),sc=new T.Vector3(1,1,1);
 let seed=211;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sharedBox=new T.BoxGeometry(1,1,1);
 const sharedRound=new T.CylinderGeometry(1,1,1,12);
 function add(geo,kind,color,position,rotation=[0,0,0],scale=[1,1,1]){
  quat.setFromEuler(new T.Euler(...rotation));loc.fromArray(position);sc.fromArray(scale);bounds.compose(loc,quat,sc);
  const copy=geo.index?geo.toNonIndexed():geo.clone();
  copy.applyMatrix4(bounds);
  parts.get(kind).push([copy,new T.Color(color)]);
 }
 function box(kind,col,x,y,z,sx,sy,sz,ay=0){add(sharedBox,kind,col,[x,y,z],[0,ay,0],[sx,sy,sz]);}
 function pillar(kind,col,x,y,z,r,h){add(sharedRound,kind,col,[x,y,z],[0,0,0],[r,h,r]);}
 function collision(x,y,z,xw,yh,zd){world.createCollider(R.ColliderDesc.cuboid(xw/2,yh/2,zd/2).setTranslation(x,y,z));}
 function pool(cols){return cols[Math.floor(random()*cols.length)];}
 const masonry=[0x465064,0x50566a,0x55586d,0x485463,0x3a4557,0x595165];
 // Staggered pavers; patches and metal drains give the stone believable scale.
 function pavement(a,b,depth){
  const count=Math.ceil(depth/.58);
  for(let iz=0;iz<count;iz++){
   const z=(iz-(count-1)*.5)*.56;
   for(let x=a+.43-(iz%2)*.29;x<b+.33;x+=.86){
    const l=Math.max(a,x-.42),r=Math.min(b,x+.42);if(r-l<.09)continue;
    box('wet',pool(masonry),(l+r)*.5,-.049+random()*.009,z,r-l,.086,.54);
   }
  }
  box('stone',0x303646,(a+b)/2,-.53,0,b-a,.92,depth);
  box('stone',0x4b4d5d,(a+b)/2,-.36,depth/2-.10,b-a,.18,.23);
  box('stone',0x4b4d5d,(a+b)/2,-.36,-depth/2+.10,b-a,.18,.23);
  collision((a+b)/2,-.4,0,b-a,.8,depth);
 }
 pavement(-12,0,9.9);pavement(6,14,8);
 function shapeFor(w,h,rise){
  const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-rise);
  s.quadraticCurveTo(w*.53,h-rise*.35,0,h);
  s.quadraticCurveTo(-w*.53,h-rise*.35,-w/2,h-rise);s.lineTo(-w/2,0);return s;
 }
 const local=(cx,cz,a,x,z)=>[cx+x*Math.cos(a)+z*Math.sin(a),cz-x*Math.sin(a)+z*Math.cos(a)];
 function facadeBox(kind,col,cx,cz,a,x,y,z,w,h,d){
  const [X,Z]=local(cx,cz,a,x,z);box(kind,col,X,y,Z,w,h,d,a);
 }
 function lancet(cx,y,cz,a,w,h,bright=true,glass=0xcea172){
  const s=shapeFor(w,h,w*.54);
  let g=new T.ShapeGeometry(s,8);
  add(g,'stone',0x9a9392,[cx,y,cz],[0,a,0]);g.dispose();
  const q=shapeFor(w*.81,h*.925,w*.44);g=new T.ShapeGeometry(q,8);
  const [ax,az]=local(cx,cz,a,0,.014);
  add(g,'luminous',bright?glass:0x456077,[ax,y+.055,az],[0,a,0]);g.dispose();
  facadeBox('bronze',0x5a4144,cx,cz,a,0,y+h*.4,.03,w*.055,h*.775,.02);
  facadeBox('bronze',0x5a4144,cx,cz,a,0,y+h*.49,.03,w*.81,.032,.02);
  facadeBox('stone',0x8a7e80,cx,cz,a,0,y-.037,.051,w*1.12,.074,.14);
 }
 function building(x,z,a,w,h,d,i){
  facadeBox('stone',pool(masonry),x,z,a,0,h*.5,0,w,h,d);
  // Base plinth, vertical corner quoins and a bay setback produce layered street silhouettes.
  for(const f of [.12,.65,h*.46,h-.23,h-.12]){
   facadeBox('stone',f<1?0x697282:0x798295,x,z,a,0,f,d*.5+.02,w+.115,.10,.16);
  }
  for(const s of [-1,1]){
   for(let y=.22;y<h-.2;y+=.37){
    facadeBox('stone',pool(masonry),x,z,a,s*(w/2-.09+(y%.74)*.055),y,d*.5+.02,.27,.24,.15);
   }
  }
  const type=i%3;
  const glass=type===1?0xd6a16e:type===2?0xaa835b:0xe5b88b;
  for(let floor=0;floor<3;floor++){
   for(const k of (type===1&&floor===2?[-.58,.58]:[-1,0,1])){
    if(floor===0&&k===0)continue;
    const [X,Z]=local(x,z,a,k*w*.285,d*.5+.027);
    const bottom=.75+floor*(h-.8)/3;
    lancet(X,bottom,Z,a,w*.18,Math.min(1.02,h*.23),floor===0?(i+k)%3!==0:(i+k+floor)%4===0,glass);
   }
  }
  const [doorX,doorZ]=local(x,z,a,0,d*.5+.12);
  lancet(doorX,.08,doorZ,a,type===1?1.55:1.21,1.92,type===1,0xd3a26e);
  for(const sign of [-1,1]) {
   facadeBox('stone',0x77717d,x,z,a,sign*.73,.93,d*.5+.095,.13,1.84,.27);
   facadeBox('bronze',0x594754,x,z,a,sign*.23,.09,d*.5+.27,.52,.16,.35);
  }
  if(type===1){
   for(let k=0;k<9;k++){
    const [X,Z]=local(x,z,a,(k-4)*w*.094,d*.5+.46);
    add(sharedBox,'slate',[0x403449,0x534253][k%2],[X,2.16,Z],[.20,a,0],[w*.096,.057,.68]);
    facadeBox('slate',k%2?0x584658:0x48394e,x,z,a,(k-4)*w*.094,2.078,d*.5+.76,w*.096,.12,.025);
   }
  }else if(type===2){
   for(const k of [-1,1])facadeBox('bronze',0x626070,x,z,a,k*.48,h*.68,d*.5+.17,.62,.19,.28);
   facadeBox('bronze',0x9b805d,x,z,a,.71,2.69,d*.5+.22,.046,.044,.37);
   facadeBox('bronze',0x6f5355,x,z,a,.71,2.49,d*.5+.38,.32,.29,.065);
   facadeBox('luminous',0xdcb678,x,z,a,.71,2.49,d*.5+.415,.16,.034,.008);
  }
  // The paired angled roof planes fold over a stepped masonry shell.
  for(const side of [-1,1]){
   const tilt=side*.63;
   const ly=h+.38, lz=side*d*.28;
   const [X,Z]=local(x,z,a,0,lz);
   const roofRot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt));
   const e=new T.Euler().setFromQuaternion(roofRot);
   add(sharedBox,'slate',pool([0x29324c,0x392d44,0x313b55]),[X,ly,Z],[e.x,e.y,e.z],[w+.24,.127,d*.73]);
  }
  const roofTip=shapeFor(w*.98,h*.36,w*.46);
  const roofMesh=new T.ShapeGeometry(roofTip,5);const [px,pz]=local(x,z,a,0,d*.5+.03);
  add(roofMesh,'slate',0x34394d,[px,h-.09,pz],[0,a,0]);roofMesh.dispose();
  facadeBox('stone',0x524d5d,x,z,a,-w*.31,h+.62,-d*.05,.36,1.02,.42);
  facadeBox('stone',0x746d76,x,z,a,-w*.31,h+1.09,-d*.05,.46,.13,.52);
  if(Math.abs(z)<8&&x<15)collision(x,h*.5,z,Math.abs(Math.sin(a))>.7?d:w,h,Math.abs(Math.sin(a))>.7?w:d);
 }
 for(const [side,a] of [[-1,0],[1,Math.PI]]){
  const depths=[[4.0,5.8],[3.35,7.3],[3.68,5.15]];
  for(let i=0;i<3;i++)building(-10.7+i*3.9,side*(6.4+(i%2)*.16),a,...depths[i],2.8,i);
 }
 for(const [x,z,w,h] of [[12,-5.4,4.1,7.2],[14,5.8,4.4,7.9],[18,-5.8,5.4,9.4],[20,5,4.2,7.1],[23,-9,5.7,11.0],[26,9,6.2,10.1],[31,-12,5.1,14.3],[35,9,6.9,14.1],[38,-6,4.5,10.6]]){
  building(x,z,-Math.PI/2,w,h,3.8,Math.round(x));
 }
 function post(x,z,h=2.8){
  pillar('bronze',0x34283a,x,h*.5,z,.043,h);
  pillar('stone',0x686576,x,.15,z,.137,.3);
  pillar('bronze',0x766052,x,h-.14,z,.16,.10);
  box('luminous',0xf2bf84,x,h+.075,z,.20,.32,.20);
  const roof=new T.ConeGeometry(.26,.24,4);
  add(roof,'bronze',0xa07553,[x,h+.34,z],[0,Math.PI/4,0]);roof.dispose();
  for(const sx of [-1,1])for(const sz of [-1,1]){
   box('bronze',0x5c493c,x+sx*.106,h+.075,z+sz*.106,.024,.365,.024);
  }
 }
 for(const [x,z] of [[-10.8,-2.9],[-8.1,3.8],[-4.7,-3.2],[-1.35,2.72],[-.75,-2.75],[6.55,2.35],[6.55,-2.35],[12.05,3.4]])post(x,z);
 // Cut masonry and bolted channels frame the actual opening. Nothing extends across it.
 for(const [x,dir] of [[-.085,-1],[6.085,1]]){
  for(const side of [-1,1]){
   const z=side*1.65;
   pillar('stone',0x5b6175,x+dir*.25,z,.25,.89);
   box('bronze',0x968278,x+dir*.25,.465,z,.37,.072,.37);
   box('luminous',0xcfaa82,x+dir*.25,.54,z,.16,.103,.16);
   box('stone',0x424d65,x+dir*.64,.086,z,.46,.2,.38);
  }
  for(let k=-4;k<=4;k++){
   const z=k*.377;
   box('stone',pool(masonry),x+(k%2)*.035,-.155,z,.22,.305,.337);
   box('stone',0x9a909c,x-dir*.08,-.117,z,.033,.012,.277);
  }
 }
 for(const [x,z,a] of [[-9.7,4.57,.12],[-3.7,-4.49,0],[-2.2,4.47,-.08],[10.4,3.58,0]]){
  for(const side of [-1,1])facadeBox('bronze',0x514452,x,z,a,side*.50,.18,0,.065,.36,.30);
  for(const slat of [-1,0,1])facadeBox('bronze',0x71605c,x,z,a,0,.385,slat*.084,1.21,.047,.072);
 }
 // Feature lamps use textured ground pools without realtime shadows.
 const gCan=document.createElement('canvas');gCan.width=gCan.height=64;
 const ctx=gCan.getContext('2d');const grad=ctx.createRadialGradient(32,32,1,32,32,31);
 [[0,'rgba(255,193,127,.47)'],[.26,'rgba(216,148,87,.30)'],[.65,'rgba(214,166,97,.1)'],[1,'rgba(255,163,84,0)']].forEach(([v,c])=>grad.addColorStop(v,c));
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const pools=new T.InstancedMesh(new T.PlaneGeometry(4.4,4.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(gCan),transparent:true,opacity:.67,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,blending:T.AdditiveBlending}),8);
 const o=new T.Object3D();o.rotation.x=-Math.PI/2;
 [[-10.8,-2.9],[-8.1,3.8],[-4.7,-3.2],[-1.35,2.72],[-.75,-2.75],[6.55,2.35],[6.55,-2.35],[12.05,3.4]].forEach(([x,z],i)=>{o.position.set(x,.003,z);o.updateMatrix();pools.setMatrixAt(i,o.matrix);});
 scene.add(pools);
 // Clock tower has a legible silhouette and hands even without postprocessing.
 const tx=29.2,tz=-.85,face=-Math.PI/2,fc=[tx-2.17,13.6,tz];
 box('stone',0x4b5368,tx,7.75,tz,4.15,15.5,4.82);
 box('stone',0x5c6275,tx,11.0,tz,4.46,.28,5.12);
 box('stone',0x6c7082,tx,15.55,tz,4.64,.43,5.2);
 for(const [x,z] of [[tx-2.0,tz-2.2],[tx-2.0,tz+2.2],[tx+2.0,tz-2.2],[tx+2.0,tz+2.2]]){
  box('stone',0x575870,x,9,z,.59,17,.63);
  const roof=new T.ConeGeometry(.57,2.8,4);add(roof,'slate',0x343b55,[x,18.0,z],[0,Math.PI/4,0]);roof.dispose();
 }
 const crown=new T.ConeGeometry(3.7,6.0,4);
 add(crown,'slate',0x41405b,[tx,18.45,tz],[0,Math.PI/4,0]);crown.dispose();
 bossDisk(1.68,.17,'bronze',0x9f715b);
 bossDisk(1.5,.207,'beacon',0xb97751);
 bossDisk(1.37,.232,'stone',0x3c3545);
 for(let k=0;k<12;k++){
  const angle=k*Math.PI/6;
  facePiece(Math.sin(angle)*1.18,Math.cos(angle)*1.18,.253,.062,.20,angle,'beacon',0xdab085);
 }
 facePiece(0,.42,.272,.072,.91,0,'beacon',0xffce8c);
 facePiece(-.035,.58,.276,.035,1.17,-.057,'bronze',0xd7a578);
 bossDisk(.10,.28,'beacon',0xffd69c);
 function bossDisk(radius,raised,mat,col){
  const c=new T.CircleGeometry(radius,48);add(c,mat,col,[fc[0]-raised,fc[1],fc[2]],[0,face,0]);c.dispose();
 }
 function facePiece(u,v,f,w,h,angle,mat,col){
  add(sharedBox,mat,col,[fc[0]-f,fc[1]+v,fc[2]+u],[angle,face,0],[w,h,.017]);
 }

 // Brass linkage and two buttress pairs visually separate the clock from the residential facades.
 for(const k of [-1,1]){
  const pillarX=tx-1.98,pillarZ=tz+k*2.34;
  box('stone',0x62677d,pillarX,5.25,pillarZ,.8,10.5,.43);
  box('stone',0x7a798a,pillarX-.08,8.5,pillarZ,.95,.26,.61);
  const lancetX=fc[0]-.1;
  lancet(lancetX,10.11,tz+k*1.34,face,.48,1.21,false);
 }
 for(const cy of [5.2,8.0,10.4,15.2])box('stone',0x626781,tx-2.03,cy,tz,.42,.23,4.84);
 const depths=[[-19,5.3,17],[-16.5,-8.9,12],[38,18,14],[43,-17,18],[48,8,12],[51,-20,11]];
 for(const [x,z,height] of depths){
  box('slate',0x333c58,x,height*.46-2,z,5.4,height*.92,5.1);
  const mesh=new T.ConeGeometry(4.1,height*.34,4);
  add(mesh,'slate',0x3d4361,[x,height-1.3,z],[0,Math.PI/4,0]);mesh.dispose();
 }
 let triangles=0;
 for(const [key,all] of parts){
  if(!all.length)continue;
  let size=0;for(const [g] of all)size+=g.getAttribute('position').array.length;
  const p=new Float32Array(size),n=new Float32Array(size),c=new Float32Array(size);
  let offset=0;
  for(const [g,col] of all){
   const a=g.getAttribute('position').array,b=g.getAttribute('normal').array;
   p.set(a,offset);n.set(b,offset);
   for(let i=0;i<a.length;i+=3){c[offset+i]=col.r;c[offset+i+1]=col.g;c[offset+i+2]=col.b;}
   offset+=a.length;g.dispose();
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(n,3));
  geo.setAttribute('color',new T.BufferAttribute(c,3));geo.computeBoundingSphere();triangles+=size/9;
  scene.add(new T.Mesh(geo,palette[key]));
 }
 sharedBox.dispose();sharedRound.dispose();
 return {triangles};
}
