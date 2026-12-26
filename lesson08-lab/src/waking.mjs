// Small figures in the *playable* square. Local clocks keep the moment of
// interruption until the bells release each track. +Z is a person's forward.
import * as T from '../preflight/package/build/three.module.js';
const {sin,cos,PI,atan2,hypot}=Math;
const tau=2*PI, sides=[-1,1], ease=T.MathUtils.smoothstep;
const brass=0xe5ab61,ink=0x27263d,linen=0xffe5bc,skin=0xffc79c,leather=0x4c3034;
const node=(parent,x=0,y=0,z=0)=>{
 const o=new T.Object3D();o.position.set(x,y,z);parent.add(o);return o;
};

// A single painted head shared by the four residents. Taper the jaw below
// the cheek and bake the amber bounce from the shop windows into the face.
function portrait(){
 const geo=new T.SphereGeometry(1,24,16),p=geo.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  p.setX(i,x*(1-.16*ease(-y,.23,.96)));
  const cheek=Math.exp(-28*((Math.abs(x)-.55)**2+(y+.31)**2))*Math.max(0,z);
  const bounce=ease(z,0,1)*(1-ease(y,.08,.56));
  const underBrim=1-.28*ease(y,.1,.49);
  colors.push((1+.47*bounce)*underBrim,(1+.13*bounce-.43*cheek)*underBrim,
   (1+.04*bounce-.26*cheek)*underBrim);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 return geo;
}

// Keep a light hierarchy for posing. Render the entire cast with one draw
// per primitive; don't upload any matrices while the plaza is frozen.
function troupe(scene){
 const rig=new T.Object3D(), visible=node(scene),masonry=new T.Object3D();
 const buckets=[];
 const cloth=new T.MeshLambertMaterial({emissive:0x120e1a});
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 function shape(geo,mat=cloth){
  const parts=[],bucket={parts,geo,mat};buckets.push(bucket);
  return (parent,col,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   const o=node(parent,x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);
   o.updateMatrix();o.matrixAutoUpdate=false;
   parts.push({o,col,fixed:parent.parent===masonry});return o;
  };
 }
 const ball=shape(new T.SphereGeometry(1,8,5));
 const detail=shape(portrait(),new T.MeshLambertMaterial({vertexColors:true,emissive:0x482321}));
 const taper=shape(new T.CylinderGeometry(.73,1,1,10));
 const band=shape(new T.CylinderGeometry(1,1,1,10));
 const box=shape(new T.BoxGeometry());
 const glow=shape(new T.BoxGeometry(),lit);
 const rim=shape(new T.TorusGeometry(.31,.033,5,22));
 const disc=new T.CircleGeometry(1,16);
 const mask=disc.attributes.position;
 const colors=[1,1,1,.61];
 for(let i=1;i<mask.count;i++)colors.push(1,1,1,0);
 disc.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 const shade=shape(disc,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
 function bake(){
  masonry.updateMatrixWorld();
  for(const b of buckets){
   // Bake fixed shop fittings into the tail of each existing buffer. Only
   // the moving prefix needs a matrix upload while people are walking.
   b.parts.sort((a,b)=>a.fixed-b.fixed);
   const mesh=b.mesh=new T.InstancedMesh(b.geo,b.mat,b.parts.length);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   b.parts.forEach(({col,o,fixed},i)=>{
    mesh.setColorAt(i,new T.Color(col));
    if(fixed)mesh.setMatrixAt(i,o.matrixWorld);
   });
   b.parts=b.parts.filter(p=>!p.fixed);
   // All props stay between the platform and the gate, including birds.
   mesh.boundingSphere=new T.Sphere(new T.Vector3(0,5,0),17);
   visible.add(mesh);
  }
 }
 function pose(){
  rig.updateMatrixWorld();
  for(const {mesh,parts} of buckets){
   for(let i=0;i<parts.length;i++)mesh.setMatrixAt(i,parts[i].o.matrixWorld);
   if(parts.length<mesh.count){
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0,parts.length*16);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {rig,masonry,visible,detail,ball,band,taper,box,glow,rim,shade,bake,pose};
}

function resident({rig,detail,ball,band,taper,box,shade},index){
 const [coat,trim,hair,size]=[
  [0x9c3452,0xe99461,0x683533,1],[0x27787a,0xeec07a,0x342637,.91],
  [0x344b78,0xb6d2cb,0x513535,1.04],[0x945b37,0x64bfae,0x28233b,.97]
 ][index];
 const base=node(rig);base.scale.setScalar(size);
 shade(base,0x0a091e,0,.006,0,.47,.38,1,-PI/2);
 shade(base,0x140d26,.025,.005,-.23,.32,.65,1,-PI/2);
 const pelvis=node(base,0,.82,0),chest=node(pelvis);
 taper(chest,coat,0,-.017,0,.237,.39,.185);
 band(chest,brass,0,-.198,0,.234,.014,.183);
 taper(chest,coat,0,.307,0,.205,.384,.142,PI);
 band(chest,leather,0,.136,0,.182,.071,.14);
 if(index%2===0){
  taper(chest,coat,0,-.106,0,.274,.398,.212);
  band(chest,trim,0,-.294,0,.277,.019,.213);
  band(chest,brass,0,-.267,0,.271,.009,.211);
 }
 box(chest,brass,0,.131,.146,.079,.055,.016);
 box(chest,leather,0,.131,.155,.055,.033,.008);
 box(chest,brass,0,.131,.163,.019,.019,.009,0,0,PI/4);
 for(const s of sides){
  // Lapels follow the curved chest and tuck under the mantle.
  box(chest,trim,s*.077,.341,.125,.031,.249,.019,-.062,s*.23,-s*.34);
  box(chest,brass,s*.062,.337,.137,.007,.231,.008,-.062,s*.23,-s*.34);
  for(let i=0;i<3;i++)ball(chest,brass,s*(.025+i*.009),.246+i*.065,.131,.009,.01,.011);
  box(chest,trim,s*.104,.313,-.118,.013,.295,.019,.1,-s*.3,-s*.31);
 }
 ball(chest,coat,0,.448,0,.256,.092,.164);
 band(chest,skin,0,.561,0,.069,.15,.065);
 ball(chest,linen,0,.502,0,.154,.052,.148);
 band(chest,trim,0,.534,0,.113,.05,.107);
 for(const s of sides)ball(chest,trim,s*.065,.487,.13,.072,.03,.022,0,s*.36,s*.32);
 ball(chest,brass,0,.481,.151,.041,.05,.023);
 ball(chest,0x48cada,0,.483,.17,.022,.031,.012);
 ball(chest,linen,-.006,.494,.181,.005,.007,.003);
 const neck=node(chest,0,.566,0),head=node(neck,0,.113,0);
 detail(head,skin,0,.005,0,.136,.161,.138);
 ball(head,hair,0,.062,-.047,.157,.148,.139);
 ball(head,hair,0,.127,.024,.151,.085,.117);
 ball(head,0xf2b18c,0,-.031,.133,.009,.017,.009,-.26);
 // Part the fringe off-centre. The swept locks keep the brow and lids
 // readable during the slow head tilt, even under the wide brim.
 const highlight=index===0?0x914e3e:index===2?0x784543:0x513848;
 for(const s of sides){
  ball(head,hair,s*.122,.009,.065,.027,.095,.036,.19,s*.37,s*.14);
  ball(head,hair,s*.136,.023,.021,.031,.117,.036,-.14,0,-s*.115);
  ball(head,highlight,s*.125,.019,.089,.007,.064,.009,.19,s*.33,s*.14);
 }
 for(const [x,y,z,w,a,col] of [[-.071,.098,.101,.063,.61,hair],
   [.043,.095,.107,.091,-.39,hair],[.02,.113,.112,.073,-.52,highlight],
   [.028,.126,.103,.079,-.52,hair]]){
  ball(head,col,x,y,z,w,.036,.037,0,x*3.8,a);
 }
 const lips=node(head,0,-.082,.117),smile=[];
 ball(lips,0x813643,0,0,0,.016,.0042,.007);
 for(const s of sides){
  const corner=node(head,s*.017,-.08,.116);
  ball(corner,0x813643,0,0,0,.012,.0033,.006,0,s*.14);
  smile.push(corner);
 }
 const eyes=[];
 for(const s of sides){
  ball(head,skin,s*.133,-.025,.005,.021,.029,.018);
  if(index===0){
   ball(head,brass,s*.142,-.057,.018,.009,.016,.009);
   ball(head,linen,s*.142,-.074,.018,.011,.013,.011);
  }
  const eye=node(head,s*.052,-.011,.127),iris=node(eye),brow=node(head,s*.054,.032,.123);
  eye.rotation.y=s*.39;brow.rotation.y=s*.4;eyes.push({s,eye,iris,brow});
  ball(eye,0xfff3dd,0,0,0,.033,.016,.008);
  ball(iris,ink,0,0,.006,.015,.016,.006);
  ball(iris,index%2?0xbe8557:0x309199,0,-.005,.011,.011,.009,.003);
  ball(iris,ink,0,.002,.012,.008,.009,.003);
  ball(iris,0xffffff,-.004,.006,.015,.004,.004,.002);
  ball(eye,hair,0,.014,.006,.032,.004,.005,0,0,s*.085);
  ball(eye,hair,s*.028,.011,.005,.009,.003,.004,0,0,s*.79);
  ball(brow,hair,-s*.006,0,0,.024,.005,.006);
  ball(brow,hair,s*.02,-.003,0,.013,.003,.005,0,0,-s*.33);
 }
 if(index%2===0){
  const hat=node(head,0,.157,-.016);hat.rotation.z=-.13;
  band(hat,coat,0,0,0,.245,.021,.213);
  band(hat,brass,0,.009,0,.246,.004,.214);
  taper(hat,coat,0,.077,0,.162,.143,.16);
  band(hat,trim,0,.043,0,.156,.033,.155);
  band(hat,brass,0,.062,0,.152,.005,.151);
  for(const s of sides)ball(hat,linen,-.146,.073,.053+s*.025,.042,.039,.029,0,.27,s*.46);
  for(let j=0;j<3;j++)ball(hat,0xf8dbb6,-.167,.119,-j*.037,.018,.09-j*.011,.022,-.84,0,.29);
  ball(hat,brass,-.161,.066,.096,.029,.033,.028);
 }else{
  ball(head,hair,0,.089,-.175,.101,.107,.098);
  band(head,trim,0,.113,0,.153,.023,.156);
  ball(head,brass,-.116,.121,.099,.026,.028,.024);
 }
 const limbs=sides.map(s=>{
  const arm=node(chest,s*.21,.445,0),elbow=node(arm,0,-.262,0);
  ball(arm,coat,0,-.079,0,.079,.124,.082);
  band(arm,trim,0,-.154,0,.065,.014,.068);
  taper(arm,coat,0,-.173,0,.061,.212,.061);
  taper(elbow,coat,0,-.099,0,.073,.231,.071);
  band(elbow,trim,0,-.196,0,.074,.034,.074);
  ball(elbow,skin,0,-.266,.011,.048,.078,.054);
  ball(elbow,skin,-s*.039,-.242,.031,.022,.044,.026);
  const thigh=node(pelvis,s*.097,0,0),shin=node(thigh,0,-.392,0);
  taper(thigh,ink,0,-.196,0,.084,.412,.084,PI);
  taper(shin,leather,0,-.168,0,.073,.367,.074,PI);
  band(shin,brass,0,-.065,0,.074,.016,.075);
  const ankle=node(shin,0,-.368,0);
  ball(ankle,leather,0,0,.044,.077,.066,.137);
  return {s,arm,elbow,thigh,shin,ankle};
 });
 return {base,move(time,walk,look,focus,talk){
  const phase=time*5.82+index*1.56,gesture=(.5+.5*sin(time*2.38+index*PI))*talk;
  const dx=focus.x-base.position.x,dz=focus.z-base.position.z;
  const angle=atan2(dx,dz)-base.rotation.y;
  const turn=atan2(sin(angle),cos(angle));
  base.rotation.y+=turn*ease(look,0,.82);
  // Keep the support boot planted as the stride shortens the leg.
  pelvis.position.y=.826-.76*(1-cos(.377*sin(phase)*walk));
  chest.position.y=.003*sin(time*3);
  chest.rotation.y=.084*sin(phase)*walk+.086*gesture;
  neck.rotation.y=.092*sin(time*2)*(1-look)+turn*(ease(look,0,.57)-ease(look,0,.82));
  neck.rotation.x=(.079+.08*gesture*sin(time*4.3))*(1-look)-
    atan2(focus.y-1.495*size,hypot(dx,dz))*ease(look,.19,1);
  neck.rotation.z=.093*gesture;
  const relief=ease(look,.61,1);
  lips.scale.y=1+2*gesture*(.5+.5*sin(time*14))+.9*(look-relief);
  for(const corner of smile){
   corner.rotation.z=Math.sign(corner.position.x)*(.09+.32*relief);
   corner.position.y=-.081+.0028*relief;
  }
  for(const {s,eye,iris,brow} of eyes){
   eye.scale.y=.89+.21*look-.82*ease(cos(time*1.76+index*2),.988,1)*(1-look);
   iris.position.y=.0035*ease(look,0,.44)-.0015*relief;
   brow.position.y=.027+.005*look-.003*relief;
   brow.rotation.z=s*(.03-.15*look+.08*relief);
  }
  for(const {s,arm,elbow,thigh,shin,ankle} of limbs){
   const stride=s*sin(phase)*walk;
   thigh.rotation.x=-.377*stride;
   shin.rotation.x=Math.max(0,s*cos(phase))*.39*walk;
   ankle.rotation.x=-thigh.rotation.x-shin.rotation.x*.47;
   const lift=s===(index?1:-1)?gesture:0;
   arm.rotation.z=s*(.13+.18*lift);
   arm.rotation.x=.28*stride-.43*lift;
   elbow.rotation.x=-.164-1.24*lift;
  }
 }};
}

function pigeon({rig,ball,box},i){
 const body=node(rig);
 ball(body,0xe7f6ff,0,0,0,.169,.091,.075);
 ball(body,0xf4faff,.119,.073,0,.073,.086,.063);
 box(body,brass,.195,.065,0,.075,.023,.023,0,0,-.17);
 const wings=sides.map(s=>{
  ball(body,ink,.148,.09,s*.056,.01,.01,.01);
  const wing=node(body,0,.028,s*.048);
  ball(wing,0xdeeeee,0,0,.134*s,.122,.033,.169);
  for(let j=0;j<5;j++)ball(wing,j%2?0xdef3ff:0xfffaf1,
   .042-j*.048,0,s*(.279-j*.017),.035,.013,.154,0,-s*(.13+j*.078));
  ball(body,0xc5deeb,-.176,.022,s*.029,.118,.018,.04,0,s*.22,-.215);
  return wing;
 });
 return (time,flight)=>{
  const a=i*tau/4, f=Math.max(0,flight-i*.073), rise=ease(f,0,3.85);
  const orbit=f*.49;
  body.position.set(-4.63+cos(a)*.58+sin(orbit)*4.5,
   1.24+.24*i+.092*sin(time*4+a)+rise*7.6,
   -1.04+.38*sin(a)+(1-cos(orbit))*1.97);
  body.rotation.y=-atan2(1.97*sin(orbit),4.5*cos(orbit));
  body.rotation.z=.44*sin(PI*rise)+.09;
  wings.forEach((wing,k)=>wing.rotation.x=sides[k]*(.84*sin(time*15+i)-.27));
 };
}

// A closed coach crosses the mended bridge and draws up by the far curb.
function carriage({rig,shade,ball,band,box,rim,glow}){
 const cart=node(rig),red=0x8e3043;
 shade(cart,0x0a091e,.74,.005,0,2.54,.84,1,-PI/2);
 box(cart,ink,0,.499,0,1.83,.177,.87);
 box(cart,red,0,.781,0,1.54,.44,.83);
 glow(cart,0xffbb65,0,1.215,0,1.39,.433,.74);
 ball(cart,ink,0,1.506,0,.958,.203,.573);
 box(cart,brass,0,1.45,0,1.72,.045,.957);
 const wheels=[],legs=[];
 const horse=node(cart,1.884,.85,0);
 ball(horse,leather,0,0,0,.58,.266,.231);
 ball(horse,0x68413d,.391,.219,0,.183,.407,.159,0,0,-.377);
 ball(horse,ink,.28,.295,0,.128,.372,.159,0,0,-.35);
 ball(horse,leather,.614,.469,0,.254,.133,.125,0,0,-.529);
 ball(horse,ink,.799,.348,0,.102,.089,.108,0,0,-.56);
 ball(horse,ink,-.592,-.153,0,.081,.381,.072,0,0,-.34);
 for(const s of sides){
  box(cart,brass,0,.96,s*.424,1.54,.042,.037);
  box(cart,leather,1.322,.76,s*.237,1.61,.059,.049,0,0,.109);
  ball(horse,leather,.535,.631,s*.067,.032,.092,.04,0,0,.17);
  ball(horse,ink,.624,.525,.117*s,.024,.024,.015);
  ball(horse,linen,.636,.533,.128*s,.009,.009,.009);
  box(horse,brass,.408,.076,s*.197,.083,.494,.033,0,0,.27);
  box(horse,brass,.705,.423,s*.121,.033,.252,.013,0,0,-.57);
  glow(cart,0xffcf8a,.846,1.095,.461*s,.112,.185,.108);
  for(const j of [-1,1]){
   for(const k of [.258,.714])box(cart,red,k*j,1.218,.377*s,.073,.506,.065);
   const wheel=node(cart,.587*j,.347,.489*s);
   rim(wheel,brass,0,0,0,1,1,1);
   for(let k=0;k<5;k++)box(wheel,leather,0,0,0,.033,.601,.037,0,0,k*PI/5);
   band(wheel,brass,0,0,0,.071,.102,.071,PI/2);wheels.push(wheel);
   const leg=node(horse,.379*j,-.037,.137*s);
   ball(leg,leather,0,-.165,0,.098,.25,.078);
   const ankle=node(leg,0,-.388,0);
   ball(ankle,leather,0,-.151,0,.062,.222,.06);
   ball(ankle,ink,.016,-.368,0,.092,.062,.067);
   legs.push({leg,ankle,sign:s*j});
  }
 }
 return elapsed=>{
  const d=19.7*ease(elapsed,0,9.8),a=ease(d,0,7.4),b=ease(d,17,19.7);
  cart.position.set(-10.8+d,0,1.42*(1-a)+2.13*b);
  cart.rotation.y=.28*sin(a*PI)-.76*sin(b*PI);
  for(const wheel of wheels)wheel.rotation.z=-d/.347;
  const phase=d*3.99,power=Math.min(1,d*3,19.7-d);
  horse.position.y=.85+.04*power*sin(2*phase);
  for(const {leg,ankle,sign} of legs){
   leg.rotation.z=.504*sign*sin(phase)*power;
   ankle.rotation.z=-.61*Math.max(0,sign*cos(phase))*power;
  }
  return cart.position.x;
 };
}

// Match the clear opening and setback of each painted shopfront. Folding
// leaves reveal the warm interior, then the dark lancets above light by floor.
function shops({rig,masonry,box,glow,shade}){
 const hinges=[],panes=[],pools=[];
 for(const side of sides){
  for(const [i,w,h] of [[0,4,5.8],[1,3.35,7.3],[2,3.68,5.15]]){
   const house=node(rig,-10.7+i*3.9,0,side*(4.86+(i%2)*.16));
   house.rotation.y=side>0?PI:0;
   const frame=node(masonry);
   frame.position.copy(house.position);frame.rotation.copy(house.rotation);
   const paint=[0x28514f,0x733343,0x294460][(i+(side>0?0:1))%3];
   // The existing shop paintings are flush with z=0. Give the cornice,
   // pillars and display shelves actual reveals without moving the walls.
   box(frame,ink,0,2.317,.08,w-.22,.064,.22);
   for(const s of sides){
    const post=s*(w*.5-.19),shelf=s*w*.29;
    box(frame,paint,shelf,.085,.045,w*.285,.105,.11);
    box(frame,brass,post,1.19,.096,.021,1.91,.012);
    for(const y of [.297,2.14])box(frame,paint,post,y,.053,.154,.103,.138);
    box(frame,brass,shelf,.507,.166,w*.26,.017,.025);
    for(const k of sides)box(frame,paint,shelf+k*w*.095,.379,.086,.049,.189,.062,.65);
    shade(frame,0x140f29,shelf,.004,.083,w*.216,.29,1,-PI/2);
    if(side>0&&i!==2){
     // Slender brass stays support the projecting striped canvas.
     box(frame,brass,s*(w*.5-.277),1.724,.392,.028,.029,.82,-.47);
    }
   }
   if(i===1&&side===1||i===0&&side===-1){
    const door=w*.118,start=side>0?5:7;
    const pool=node(house,0,.004,.094);
    shade(pool,0xffb869,0,0,.29,.83,1.73,1,-PI/2);
    pools.push({pool,start});
    box(frame,brass,0,.026,.082,door*2+.05,.032,.18);
    glow(house,0xffd28c,0,.959,.008,door*2,1.834,.012);
    // The flush interior reads in silhouette under the striped awning.
    for(const [x,y,w,h,col] of [[0,1.67,.014,.39,0x562832],[0,1.48,.185,.075,0x70333a],
     [0,1.415,.131,.052,0xfff1bd],[0,.49,door*2,.071,0x6a3032],
     [0,.285,door*2,.337,0x98473a],[0,.078,door*2,.092,0x402530]]){
     glow(house,col,x,y,.018,w,h,.005);
    }
    for(let j=-2;j<=2;j++){
     const ht=j%2?.135:.19;
     glow(house,j%2?0x61303c:0xac5636,j*.124,.52+ht*.5,.021,.087,ht,.005);
     glow(house,0x6a3032,j*.124,.55+ht,.021,.035,.07,.005);
    }
    for(const s of sides){
     const leaf=node(house,s*door,.955,.039);
     box(leaf,0x673348,-s*door*.5,0,0,door,1.85,.041);
     glow(leaf,0xc48259,-s*door*.5,.273,.023,door*.76,1.09,.009);
     // The reverse face is what the residents see once the doors open.
     box(leaf,paint,-s*door*.5,-.571,-.024,door*.76,.498,.018);
     glow(leaf,0xe6a461,-s*door*.5,.285,-.024,door*.74,1.064,.009);
     for(const y of [-.28,.23,.84])box(leaf,brass,-s*door*.5,y,-.033,door*.85,.022,.016);
     box(leaf,brass,-s*door*.5,.282,-.034,.023,1.09,.016);
     box(leaf,brass,-s*door*.5,-.567,-.038,.095,.095,.012,0,0,PI/4);
     for(const y of [.72,.278,-.307,-.773])box(leaf,brass,-s*door*.5,y,.03,door*.86,.023,.027);
     box(leaf,brass,-s*door*.5,.316,.03,.021,.943,.021);
     box(leaf,brass,-s*door*.79,-.182,.046,.034,.196,.059);
     hinges.push({leaf,s,start});
    }
   }
   for(const floor of [1,2]){
    const bottom=2.68+(floor-1)*(h-2.67)*.5;
    for(const k of (i===1&&floor===2?[-.58,.58]:[-1,0,1])){
     if((i+k+floor)%4===0)continue;
     const light=node(house,k*w*.285,bottom+.44,-.095);
     if(floor===1){
      box(frame,0x433f52,k*w*.285,bottom-.085,-.046,w*.21,.055,.171);
      box(frame,0xb9946b,k*w*.285,bottom-.035,.026,w*.197,.018,.053);
     }
     // Stay behind the bronze mullion at front+.057.
     for(const s of sides){
      glow(light,0xffc277,s*w*.038,.006,0,w*.061,.767,.003);
      glow(light,0xffde95,s*w*.024,.427,0,w*.032,.078,.003);
     }
     panes.push({light,start:8+((i+(side===1?0:2)+floor-1)%5),delay:(1+k)*.24});
    }
   }
  }
 }
 return timers=>{
  for(const {leaf,s,start} of hinges)leaf.rotation.y=s*1.91*ease(timers[start],0,1.18);
  for(const {pool,start} of pools)pool.scale.z=.015+.985*ease(timers[start],.09,1.18);
  let n=0;
  for(const {light,start,delay} of panes){
   const fraction=ease(timers[start],delay,.47+delay);
   light.scale.y=Math.max(.0001,fraction);
   if(fraction>.5)n++;
  }
  return n;
 };
}

export function makeWaking(scene,field){
 const art=troupe(scene),coach=carriage(art),lights=shops(art);
 const people=Array.from({length:4},(_,i)=>resident(art,i));
 const birds=Array.from({length:4},(_,i)=>pigeon(art,i));
 const mast=new T.Vector3(29.2,18,-.85);
 const timers=new Float64Array(14),local=new Float64Array(5);
 let previous=0,gaze=0,lit=0,coachX=-10.8,dirty=true;
 art.bake();
 function update({count=0,dt=0,look=0,focus=mast,camera}={}){
  if(count<previous)timers.fill(0);
  // A reload into the awakened city or skip may elide entire beats.
  // In that case sample their elapsed phases without replaying entrances.
  if(count>previous+1){
   // A saved twelfth stroke denotes the end of its interval. Include the
   // last row of lights even on the very first frame back in the square.
   const boundary=count===12?13:count;
   for(let i=3;i<boundary;i++)timers[i]=Math.max(timers[i],(boundary-i)*1.5);
  }
  if(count!==previous){previous=count;dirty=true;}
  // Absolute elapsed times allow immediate resampling after the camera
  // returns from the tower. A replay starts at the same local frozen pose.
  gaze=count===13?look:0;
  const still=ease(gaze,0,.24);
  for(let i=3;i<=count;i++)timers[i]+=dt*(i===4?1-still:1);
  art.visible.visible=!camera||camera.position.x<43;
  if(!art.visible.visible){dirty=true;return;}
  if(!dirty&&count<3)return;
  dirty=false;
  birds.forEach((bird,i)=>bird(local[4]+timers[3],timers[3]));
  people.forEach(({base,move},i)=>{
   const t=local[i]+timers[4];
   let walk,talk=0;
   if(i<2){
    // The two strangers meet outside the café. Their gestures alternate,
    // then both fall silent. The same close-up works after a long detour.
    // Local time lets them wave in recognition. Only the fourth bell
    // carries them across the square, even after a long first visit.
    const u=ease(timers[4],0,2.45);
    base.position.set(i?-4.6-1.46*u:-8.17+1.19*u,0,i?3.59-.44*u:2.14+.26*u);
    base.rotation.y=i?-1.8-.47*u:1.43-.54*u;
    walk=.84*sin(PI*Math.min(1,timers[4]/2.45))*(1-still);
    talk=((1-u)*.55+ease(timers[4],2.17,2.95))*(1-still);
   }else{
    const a=t*.84+i,rx=i===2?1.31:.79;
    base.position.set((i===2?-8.79:-2.26)+rx*sin(a),0,-1.94+.565*cos(a));
    base.rotation.y=atan2(rx*cos(a),-.565*sin(a));
    walk=(1-still)*hypot(rx*cos(a),.565*sin(a));
   }
   move(t,walk,gaze,focus,talk);
  });
  coachX=coach(timers[6]);lit=lights(timers);
  art.pose();
 }
 for(let i=0;i<5;i++)field.register({
  id:i===4?'doves':'resident'+i,position:i===4?{x:-4.6,y:1.45,z:-1.19}:people[i].base.position,
  sample(t){if(previous===0){local[i]=t;dirty=true;}}
 });
 update();
 return {update,state:()=>({count:previous,look:gaze,windows:lit,coachX,
  flight:timers[3],walk:timers[4],residents:people.map(p=>p.base.position.toArray())})};
}
