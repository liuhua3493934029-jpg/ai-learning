// Painted shopfronts, the tower dial and projecting watch signs share one
// locally drawn 1024px atlas. Only the far dial ignores distance fog.
import * as T from '../preflight/package/build/three.module.js';

function dial(g,paintHands=true) {
 const ink='#18243a',gold='#ffcf84',pale='#fff1b0';
 const ring=(r,c,w)=>{
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 };
 g.translate(256,256);
 g.fillStyle=ink;g.beginPath();g.arc(0,0,256,0,Math.PI*2);g.fill();
 ring(248,'#af7848',11);ring(232,pale,6);
 ring(179,'#c5995d',3);ring(151,'#554647',38);
 ring(169,gold,2);ring(133,gold,3);ring(114,'#815942',3);
 for(let k=0;k<60;k++){
  g.save();
  g.rotate(k*Math.PI/30);
  g.fillStyle=k%5?gold:pale;
  g.fillRect(-2,-226,4,k%5?11:20);
  if(k%5===0){
   g.textAlign='center';g.font='bold 31px serif';
   g.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][k/5],0,-182);
   g.fillStyle=gold;g.fillRect(-3,-166,6,28);
   g.translate(0,-79);ring(34,'#b0895b',3);
  }
  g.restore();
 }
 ring(43,'#ca9c5e',4);ring(22,pale,5);
 if(!paintHands)return;
 // At 23:59:59 the second hand is a tick short of twelve.
 g.rotate(-Math.PI/30);g.fillStyle='#ff9461';g.fillRect(-2,-213,4,273);
 g.rotate(Math.PI/30);g.fillStyle=pale;
 g.fillRect(-4,-182,8,202);g.fillRect(-7,-104,14,113);
 g.rotate(Math.PI/4);g.fillRect(-10,-10,20,20);
}

function shop(g,i) {
 const base=['#193842','#49283b','#24304a'][i],trim='#ca9958',dark='#181d2b';
 const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 rect(dark,0,0,512,512);rect(base,6,6,500,500);
 for(const y of [12,18,76,82,420,497])rect(trim,9,y,494,2);
 g.font='bold 34px serif';g.textAlign='center';g.fillStyle='#ffda9a';
 g.fillText(['LIBRAIRIE','CAFÉ  LUNE','HORLOGERIE'][i],256,60);
 for(const x of [60,452]){
  g.save();g.translate(x,47);g.scale(1.8,1);g.rotate(.785);rect(trim,-7,-7,14,14);rect(base,-4,-4,8,8);g.restore();
 }
 const columns=[[25,150],[191,130],[337,150]];
 for(const [x,w] of columns){
  const door=x===191;
  const h=door?353:304,mid=x+w/2;
  rect(dark,x-6,96,w+12,door?414:312);
  const light=g.createRadialGradient(mid,235,10,mid,238,192);
  light.addColorStop(0,i===2?'#ffe0a1':'#ffe5ac');light.addColorStop(.6,i===0?'#d89360':'#e29854');light.addColorStop(1,'#502833');
  g.save();g.beginPath();g.roundRect(x,102,w,h,[w/2,w/2,0,0]);g.clip();
  rect(light,x,102,w,h);
  rect('#684143',mid-2,100,4,84);
  rect('#432e34',mid-19,177,38,10);
  rect('#432e34',mid-11,170,22,7);
  rect('#ffedbd',mid-11,187,22,9);
  if(!door){
   // Books, café bottles or miniature clocks on the display shelves.
   for(const y of [331,389]){
    rect('#4b2d31',x,y,w,8);
    for(let j=0;j<6;j++){
     const a=x+5+j*23,b=18+((j*7+y)%27);
     const shade=['#774046','#9d5441','#342b38','#45403e'][(j+y)%4];
     if(i===2){
      if(j%2)continue;
      rect(shade,a,y-9,42,10);
      g.save();g.translate(a+21,y-23);g.scale(.076,.076);g.translate(-256,-256);dial(g);g.restore();
     }else if(i===0){
      rect(shade,a,y-b,19,b);rect(trim,a+1,y-b+6,17,3);
     }else{
      rect(shade,a,y-b*.66,17,b*.66);rect(shade,a+5,y-b,7,b*.48);rect('#f3b74c',a,y-b*.49,17,6);
     }
    }
   }
  }
  g.restore();
  g.strokeStyle=trim;g.lineWidth=3;g.stroke();
  for(const sy of [148,230])rect(dark,x+2,sy,w-4,6);
  for(const dx of [12,w-17])rect(dark,x+dx,148,5,h-47);
  for(const dx of [2,6])rect(trim,x-10+dx,97,1.5,307);
  rect(base,x,406,w,door?100:86);
  g.strokeStyle=trim;g.strokeRect(x+8,418,w-16,62);
  if(door){rect(dark,x,326,w,14);rect(trim,x+103,300,6,53);}
 }
}

// Keep the engraved face in the atlas. The three blades share one draw,
// pivot around their pin and retain the same phase between uses of flow.
export function clockHands(scene,x,y,z,angle,size,field,id,anchor){
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  fog:!anchor,toneMapped:false,side:T.DoubleSide}),4);
 mesh.name=id;
 mesh.rotation.y=angle;
 mesh.position.set(x,y,z);
 mesh.scale.setScalar(size);
 mesh.boundingSphere=new T.Sphere(new T.Vector3(),.5);
 const blade=new T.Object3D();
 const parts=[
  [0xff9461,-60,213,8],[0xffedb5,-20,182,9],[0xffdf95,-9,104,15],[0xfff3ce,-10,10,20]
 ];
 parts.forEach(([colour],i)=>mesh.setColorAt(i,new T.Color(colour)));
 scene.add(mesh);
 function sample(t){
  const dt=(t-1)*Math.PI/30;
  const angles=[dt,dt/60,dt/720,Math.PI/4];
  for(let i=0;i<4;i++){
   const [,base,tip,width]=parts[i],r=(tip+base)/1024,a=angles[i];
   blade.position.set(Math.sin(a)*r,Math.cos(a)*r,.004+.001*i);
   blade.rotation.z=-a;
   blade.scale.set(width/512,(tip-base)/512,1);
   blade.updateMatrix();mesh.setMatrixAt(i,blade.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
 if(field)field.register({id,position:anchor??{x,y,z},range:anchor?18:undefined,sample});
 else sample(0);
 return mesh;
}

export function makeSigns(scene,field) {
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 for(let i=0;i<4;i++){
  g.save();g.translate(i%2*512,(i>>1)*512);
  if(i<3)shop(g,i);else dial(g,false);
  g.restore();
 }
 let watches=0;
 const pos=[],uv=[];
 function stamp(x,y,z,a,w,h,id,far=false){
  const geo=id===3?new T.CircleGeometry(.5,48):new T.PlaneGeometry(1,1);
  geo.scale(w,h,1).rotateY(a).translate(x,y,z);
  const st=geo.attributes.uv;
  for(let i=0;i<st.count;i++){
   st.setXY(i,(id%2+st.getX(i)*.99+.005)*.5,(1-(id>>1)+st.getY(i)*.99+.005)*.5);
  }
  if(id===3&&!far)clockHands(scene,x,y,z,a,w,field,'watch'+watches++);
  if(far){
   const dialMat=new T.MeshBasicMaterial({map:texture,fog:false,toneMapped:false});
   dialMat.addEventListener('dispose',()=>texture.dispose());
   scene.add(new T.Mesh(geo,dialMat));
  }else{
   const tri=geo.toNonIndexed();
   pos.push(...tri.attributes.position.array);uv.push(...tri.attributes.uv.array);
   geo.dispose();tri.dispose();
  }
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide})));
 }
 return {stamp,finish};
}
