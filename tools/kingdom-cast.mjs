// Sample intact CC0 Quaternius rigs offline. The browser blends adjacent joint poses
// so the coronation can follow the camera in either direction.
import fs from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [input,output]=process.argv.slice(2);
if (!input || !output) throw Error('Usage: node tools/kingdom-cast.mjs extracted-glTF-directory cast.bin.gz');
const three=process.env.KINGDOM_THREE;
const loaderUrl=three ? pathToFileURL(resolve(three,'examples/jsm/loaders/GLTFLoader.js')).href :
  'three/addons/loaders/GLTFLoader.js';
const T=await import(three ? pathToFileURL(resolve(three,'build/three.module.js')).href : 'three');
const {GLTFLoader}=await import(loaderUrl);
const {MeshoptSimplifier}=await import(process.env.KINGDOM_MESHOPT ?
  pathToFileURL(resolve(process.env.KINGDOM_MESHOPT)).href : 'meshoptimizer');
await MeshoptSimplifier.ready;
globalThis.ProgressEvent ??= class {constructor(_type,properties) {Object.assign(this,properties);}};

const v=(x,y,z)=>new T.Vector3(x,y,z);
const world=o=>o.getWorldPosition(v());
const q=()=>new T.Quaternion();
const radians=Math.PI/180;
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const kingOrigin=v(-1.58,2.950,1.24);
const kingYaw=Math.PI-.13;
const princessYaw=-1.65;
const princessStart=v(-.763,2.794,1.29);
const vertical=v(0,1,0);
const actorToHall=(p,origin,yaw)=>p.clone().applyAxisAngle(vertical,yaw).add(origin);
const hallToActor=(p,origin,yaw)=>p.clone().sub(origin).applyAxisAngle(vertical,-yaw);
const palette={
  king:{Skin:0xe6ab86,Blue:0x943e58,Metal:0xb57a85,Beige:0xe4d6bb,Metal_Dark:0x5b4a68,Hair_White:0xffe6cc,Eye:0x392a43,DarkBrown:0x5c4450},
  princess:{Skin:0xf1b99a,Brown:0x426575,Brown2:0x334b65,Purple:0x3f9f9c,Hair_Black:0x794b49,Gold:0xf2bd65},
  walker:{Skin:0xd9a47b,LightBlue:0x55838c,Brown:0x866053,Beige:0xd9b07c,Brown2:0x483f44,Eyebrows:0x674752,Red:0xac6672,Eye:0x503c4f}
};
const tint=(value)=>[16,8,0].map(shift=>(value>>shift)&255);
const data=[];
let bytes=0;
function keep(buffer){
  const padding=(4-bytes%4)%4;
  if (padding) {data.push(Buffer.alloc(padding));bytes+=padding;}
  const offset=bytes;
  data.push(buffer);
  bytes+=buffer.length;
  return offset;
}

async function rig(name,role,clipName) {
  const gltf=await new GLTFLoader().parseAsync(await fs.readFile(resolve(input,name+'.gltf'),'utf8'),'');
  const scene=gltf.scene, mixer=new T.AnimationMixer(scene);
  const rest=[];
  scene.traverse(object=>{if(object.isBone)rest.push([object,object.position.clone(),object.quaternion.clone(),object.scale.clone()]);});
  const clip=T.AnimationClip.findByName(gltf.animations,clipName);
  if (!clip) throw Error('Missing '+clipName+' on '+name);
  mixer.clipAction(clip).play();
  const pieces=[];
  scene.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    // The carried crown takes the place of this removable accessory.
    if (role==='king' && mesh.material.name==='Gold') return;
    if (role==='princess' && mesh.name==='Cube014_1') return; // Wide-brimmed hat only.
    pieces.push(mesh);
  });
  const bones=pieces[0].skeleton.bones;
  const used=new Set();
  for (const mesh of pieces) {
    const {skinIndex,skinWeight}=mesh.geometry.attributes;
    for (let i=0;i<skinIndex.count;i++) for (let j=0;j<4;j++) {
      if (skinWeight.getComponent(i,j)>.000001) used.add(mesh.skeleton.bones[skinIndex.getComponent(i,j)].name);
    }
  }
  const joints=bones.filter(bone=>used.has(bone.name));
  if (joints.length>59) throw Error('A palette must fit the WebGL 1 vertex uniform budget');
  const mapping=new Map(joints.map((bone,i)=>[bone.name,i]));
  const vertices=[], lookup=new Map(), elements=[];
  for (const mesh of pieces) {
    const {position,normal,skinWeight,skinIndex}=mesh.geometry.attributes;
    const color=tint(palette[role][mesh.material.name] ?? 0xffffff);
    const remap=[];
    for (let i=0;i<position.count;i++) {
      const vertex=Buffer.alloc(20);
      for (let d=0;d<3;d++) {
        vertex.writeInt16LE(Math.round(position.getComponent(i,d)*4096),d*2);
        vertex.writeInt8(Math.round(normal.getComponent(i,d)*127),6+d);
        vertex[9+d]=color[d];
      }
      const weights=Array.from({length:4},(_,j)=>[j,skinWeight.getComponent(i,j)]).sort((a,b)=>b[1]-a[1]);
      let weightSum=0;
      for (let j=0;j<4;j++) {
        const [index,weight]=weights[j];
        vertex[12+j]=mapping.get(mesh.skeleton.bones[skinIndex.getComponent(i,index)].name) ?? 0;
        vertex[16+j]=Math.round(weight*255);
        weightSum+=vertex[16+j];
      }
      vertex[16]+=255-weightSum;
      const key=vertex.toString('base64');
      if (!lookup.has(key)) {lookup.set(key,vertices.length);vertices.push(vertex);}
      remap.push(lookup.get(key));
    }
    for (let i=0;i<mesh.geometry.index.count;i++) elements.push(remap[mesh.geometry.index.getX(i)]);
  }
  if (!vertices.length || vertices.length>65535) throw Error('Invalid character vertex count for '+name);
  const positions=new Float32Array(vertices.length*3), shading=new Float32Array(vertices.length*10);
  vertices.forEach((vertex,i)=>{
    for(let d=0;d<3;d++){
      positions[i*3+d]=vertex.readInt16LE(d*2)/4096;
      shading[i*10+d]=vertex.readInt8(6+d)/127;
      shading[i*10+3+d]=vertex[9+d]/255;
    }
    for(let d=0;d<4;d++) shading[i*10+6+d]=vertex[16+d]/255;
  });
  const ratio={king:.66,princess:.70,walker:.54}[role];
  const [reduced]=MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(elements),positions,3,shading,10,
    [.14,.14,.14,.61,.61,.61,.20,.20,.15,.15],null,Math.floor(elements.length*ratio/3)*3,.028,['Permissive']);
  const [remap,count]=MeshoptSimplifier.compactMesh(reduced);
  const body=Buffer.alloc(count*20), indices=Buffer.alloc(reduced.length*2);
  remap.forEach((index,i)=>{if(index<count)vertices[i].copy(body,index*20);});
  reduced.forEach((index,i)=>indices.writeUInt16LE(index,i*2));
  const bone=n=>{
    const found=scene.getObjectByName(n);
    if (!found?.isBone) throw Error('Missing '+n+' on '+name);
    return found;
  };
  function aim(joint,next,point,weight=1) {
    const a=bone(joint), p=world(a);
    const rotation=q().setFromUnitVectors(world(bone(next)).sub(p).normalize(),point.clone().sub(p).normalize());
    const basis=a.parent.getWorldQuaternion(q());
    const target=basis.clone().invert().multiply(rotation).multiply(basis).multiply(a.quaternion);
    a.quaternion.slerp(target,weight);
    scene.updateMatrixWorld(true);
  }
  function rotate(joint,axis,angle) {
    const a=bone(joint), parent=a.parent.getWorldQuaternion(q());
    a.quaternion.premultiply(q().setFromAxisAngle(axis.clone().applyQuaternion(parent.invert()),angle*radians));
    scene.updateMatrixWorld(true);
  }
  function limbs(upper,lower,end,target,pole,weight=1) {
    const a=world(bone(upper)), b=world(bone(lower)), c=world(bone(end));
    const length1=a.distanceTo(b), length2=b.distanceTo(c);
    const outward=target.clone().sub(a).normalize();
    const length=T.MathUtils.clamp(a.distanceTo(target),Math.abs(length1-length2)+.001,length1+length2-.006);
    const along=(length1**2+length**2-length2**2)/(2*length);
    const aside=pole.clone().addScaledVector(outward,-pole.dot(outward)).normalize();
    const elbow=a.clone().addScaledVector(outward,along).addScaledVector(aside,Math.sqrt(Math.max(0,length1**2-along**2)));
    aim(upper,lower,elbow,weight);
    aim(lower,end,target,weight);
  }
  const reference=pieces[0], translation=v(), rotation=q(), scale=v();
  function pose() {
    const result=Buffer.alloc(joints.length*8*4);
    let offset=0;
    for (const bone of joints) {
      const transform=reference.matrixWorld.clone().multiply(reference.bindMatrixInverse)
        .multiply(bone.matrixWorld).multiply(reference.skeleton.boneInverses[bones.indexOf(bone)]).multiply(reference.bindMatrix);
      transform.decompose(translation,rotation,scale);
      if (Math.max(...scale.toArray().map(value=>Math.abs(1-value)))>.007) throw Error('A joint is not rigid');
      for (const component of [...rotation.toArray(),...translation.toArray(),0]) {
        result.writeFloatLE(component,offset);
        offset+=4;
      }
    }
    return result;
  }
  function seek(seconds) {
    for (const [bone,p,r,s] of rest) {
      bone.position.copy(p);
      bone.quaternion.copy(r);
      bone.scale.copy(s);
    }
    mixer.setTime(seconds);
    scene.updateMatrixWorld(true);
  }
  return {scene,bone,rotate,aim,limbs,seek,pose,body,joints:joints.length,clip,indices};
}

const king=await rig('King','king','Idle_Neutral');
const princess=await rig('Witch','princess','Idle_Neutral');
const walker=await rig('Farmer','walker','Walk');
king.scene.updateMatrixWorld(true);
const crownOnHead=king.bone('Head').worldToLocal(v(.002,1.790,.084));
const ranges={};
function save(role,actor,frames) {
  ranges[role]={count:actor.indices.length/2,vertices:actor.body.length/20,joints:actor.joints,frames:frames.length,
    body:keep(actor.body),indices:keep(actor.indices),poses:keep(Buffer.concat(frames))};
}

const frames=25, kings=[], princesses=[], props=[];
for (let i=0;i<frames;i++) {
  const t=i/(frames-1);
  const lift=ease(.05,.38,t), place=ease(.38,.72,t), handsOff=ease(.73,1,t), bow=ease(.07,.65,t);
  king.seek(.024+t*.68);
  const body=king.bone('Body');
  body.position.add(v(0,-.243,-.012).applyQuaternion(body.parent.getWorldQuaternion(q()).invert()));
  king.scene.updateMatrixWorld(true);
  king.rotate('Abdomen',v(1,0,0),3+9*bow);
  king.rotate('Head',v(1,0,0),7+23*bow);
  for (const [side,sign] of [['L',1],['R',-1]]) {
    const foot=king.bone('Foot'+side), feet=foot.getWorldQuaternion(q());
    king.limbs('UpperLeg'+side,'LowerLeg'+side,'Foot'+side,v(sign*.176,-.051,.460),v(sign*.22,.58,1));
    foot.quaternion.copy(foot.parent.getWorldQuaternion(q()).invert().multiply(feet));
    king.scene.updateMatrixWorld(true);
    king.limbs('UpperArm'+side,'LowerArm'+side,'Wrist'+side,v(sign*.215,.745,.362),v(sign*.7,-1,-.3));
  }
  const onHead=actorToHall(king.bone('Head').localToWorld(crownOnHead.clone()),kingOrigin,kingYaw);
  const prince=princessStart.clone();
  prince.x-=.27*ease(.07,.55,t)-.058*handsOff;
  prince.z-=.015*lift;
  const crown=actorToHall(v(0,1.18,.265),prince,princessYaw).lerp(onHead.clone().add(v(.11,.25,.027)),lift).lerp(onHead,place);
  const pitch=(7-36*place)*radians;
  props.push([crown.toArray(),pitch,prince.toArray()]);
  princess.seek(.019+t*.51);
  princess.rotate('Abdomen',v(1,0,0),2+9*lift*(1-handsOff));
  princess.rotate('Head',v(1,0,0),-2-9*lift*(1-place)+7*place);
  princess.rotate('Head',v(0,1,0),-17+9*place);
  for (const [side,sign] of [['L',1],['R',-1]]) {
    const center=hallToActor(crown,prince,princessYaw);
    const grip=center.clone().add(v(sign*.145,-.043,-.054));
    const wrist='Wrist'+side, middle='Middle2'+side;
    princess.limbs('UpperArm'+side,'LowerArm'+side,wrist,grip,v(sign*.8,-.8,.12),1-handsOff);
    princess.aim(wrist,middle,center.clone().add(v(sign*.120,-.030,.001)),1-handsOff);
    for (const [finger,shift] of [['Index',-.025],['Middle',-.010],['Ring',.007],['Pinky',.021]]) {
      princess.aim(finger+'2'+side,finger+'3'+side,center.clone().add(v(sign*.055,-.039,shift)),.64*(1-handsOff));
      princess.aim(finger+'3'+side,finger+'4'+side,center.clone().add(v(sign*.035,-.06,shift)),.54*(1-handsOff));
    }
  }
  kings.push(king.pose());
  princesses.push(princess.pose());
}
save('king',king,kings);
save('princess',princess,princesses);
const walk=[];
for (let i=0;i<=16;i++){
  walker.seek(walker.clip.duration*i/16);
  walk.push(walker.pose());
}
save('walker',walker,walk);
const header=Buffer.from(JSON.stringify({ranges,props,kingOrigin:kingOrigin.toArray(),kingYaw,princessYaw}));
const prefix=Buffer.alloc((8+header.length+3)&~3);
prefix.write('KCA1');
prefix.writeUInt32LE(header.length,4);
header.copy(prefix,8);
await fs.writeFile(output,gzipSync(Buffer.concat([prefix,...data]),{level:9}));
console.log(Object.fromEntries(Object.entries(ranges).map(([name,{count,vertices,frames}])=>[name,{triangles:count/3,vertices,frames}])),bytes);
