// The basin is cut from an isolated V1 copy. Reuse the very same indexed
// vertices for the translucent meniscus; never blend the whole globe.
import * as T from '../phase1/vendor/three.module.js';
import {build,dispose,anchored,sites,basis} from './model.js';
import {makeShoal} from './shoal.js';
const V=T.Vector3, M=T.Matrix4, {sin,cos,PI}=Math;
const axis=new V(0,1,0).transformDirection(basis(sites.reef));
// Separate function scopes: detached source buffers must not survive tiling.
function capture(g){
  const I=g.index,original=I.array.slice(),range={...g.drawRange};
  return ()=>{I.array.set(original);I.needsUpdate=true;g.setDrawRange(range.start,range.count)};
}
function cutShelf(world,restoreSource,coastal){
  const floor=world.getObjectByName('Lagoon & tidal shelves');
  if(!floor)throw Error('Missing tidal shelf geometry');

  const g=floor.geometry,p=g.attributes.position,I=g.index,outer=[],inner=[],v=new V();
  const clipped=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
    const dot=axis.dot(v.fromBufferAttribute(p,i).normalize());
    clipped[i]=dot>cos(.178)?1:0;
  }
  for(let i=0;i<I.count;i+=3){
    const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);
    ((clipped[a]+clipped[b]+clipped[c]>=2)?inner:outer).push(a,b,c);
  }
  const restore=restoreSource?capture(g):null;
  I.array.set(outer);I.needsUpdate=true;g.setDrawRange(0,outer.length);
  const patch=new T.BufferGeometry(),idx=Array.from(new Set(inner)),remap=new Map(idx.map((k,i)=>[k,i]));
  for(const [name,attr] of Object.entries(g.attributes)){
    const data=idx.flatMap(j=>Array.from(attr.array.subarray(j*attr.itemSize,(j+1)*attr.itemSize)));
    patch.setAttribute(name,new T.Float32BufferAttribute(data,attr.itemSize));
  }
  patch.setIndex(inner.map(j=>remap.get(j)));
  // Use a graded opacity rim instead of exposing an angular seam.
  const rgba=[],edge=[],shores=[],toLocal=coastal?basis(sites.reef).invert():null;
  idx.forEach((j,k)=>{
    const phi=axis.angleTo(v.fromBufferAttribute(p,j));
    edge.push(T.MathUtils.smoothstep(phi,.113,.161));
    if(coastal){
      const {x,z}=v.applyMatrix4(toLocal);
      const cross=Math.abs(z+.14-.38*x-.27*x*x);
      const across=T.MathUtils.smoothstep(cross,.51,1.22);
      // The physical edge must remain opaque. Open more over the west jetty
      // and southeast channel; close sooner over their outer slopes.
      shores.push(Math.max(T.MathUtils.smoothstep(phi,.091,.161),.76*across));
    }
    rgba.push(...v.fromBufferAttribute(patch.attributes.color,k).toArray(),1)
  });
  const tint=new T.Float32BufferAttribute(rgba,4);
  patch.setAttribute('color',tint);
  const water=new T.Mesh(patch,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  water.renderOrder=2;world.add(water);
  return {water,tint,edge,shores,restore};
}

// Small custom faces for billowing sail cloth, seagrass, fins and the bowl.
// Their normals face the water, so solid inclusions still use one front-face pass.
function append(g,draw){
  const p=Array.from(g.attributes.position.array),n=Array.from(g.attributes.normal.array),
    c=Array.from(g.attributes.color.array),i=Array.from(g.index.array),normal=new V(),v=new V(),e=new V(),rgb=new T.Color();
  function face(a,b,d,color,reverse=false){
    normal.fromArray(b).sub(v.fromArray(a)).cross(v.fromArray(d).sub(e.fromArray(a))).normalize();
    rgb.set(color);const k=p.length/3;
    for(const q of [a,b,d]){p.push(...q);n.push(...normal);c.push(rgb.r,rgb.g,rgb.b)}
    i.push(k,k+1,k+2);
    if(reverse)face(d,b,a,color);
  }
  draw(face);
  g.setIndex(i);
  for(const [name,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.computeBoundingSphere();return g;
}

// Compact cross-sectioned surgeonfish. Both cheeks carry an iris; paired
// translucent-looking ivory bands come from the body itself, not decal meshes.
function shoal(count){
  const f=build();
  for(const side of [-1,1]){
    f.rock(0x0e1e39,.041,.009,side*.016,.021,.021,.012);
    f.rock(0xffffff,.043,.012,side*.021,.008,.008,.004);
  }
  const geometry=append(f.flush(),face=>{
    const rings=[[-.05,.007],[-.033,.023],[-.024,.03],[.008,.036],[.016,.035],[.043,.025],[.065,.008],[.066,0]];
    const point=(k,i)=>[rings[k][0],rings[k][1]*cos(i*PI/3),rings[k][1]*.695*sin(i*PI/3)];
    for(let j=0;j<rings.length-1;j++)for(let k=0;k<6;k++){
      const a=point(j,k),b=point(j+1,k),c=point(j+1,k+1),d=point(j,k+1);
      const color=new T.Color(j===3?0x142e50:j===1?0x374671:0xffffff).multiplyScalar([.83,1,1.4,1.4,1,.86][k]);
      face(a,d,c,color);if(j<6)face(a,c,b,color)
    }
    const s=[-.049,0,0],tail=[-.074,0,0];
    for(const sign of [-1,1]){
      const tip=[-.091,sign*.031,0],root=[-.043,sign*.008,0];
      face(s,tail,tip,0xffe19c,true);face(s,tip,root,0xffffff,true);
      face([0,0,sign*.02],[-.021,-.019,sign*.035],[-.014,0,sign*.017],0xffdf99,true);
    }
    face([-.037,.017,0],[-.028,.049,0],[.016,.032,0],0xffe3ae,true);
    face([-.034,-.016,0],[-.021,-.041,0],[.007,-.031,0],0xffddb5,true);
  });
  const material=new T.MeshBasicMaterial({vertexColors:true}),wave={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.tideTime=wave;
    shader.vertexShader='uniform float tideTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.z += .016 * smoothstep(.04,.09,-position.x) * sin(tideTime*10. + instanceMatrix[3].x*8.);');
  };
  material.customProgramCacheKey=()=>'postal-reef-fin-1';
  const fish=new T.InstancedMesh(geometry,material,count);
  fish.name='潮下 · 蝴蝶鱼';fish.frustumCulled=false;
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<count;i++)fish.setColorAt(i,new T.Color([0xffc32b,0xff7741,0x51eddc][i%3]));
  const m=new M(),scale=new V(),turn=new M();
  const velocity=[.89,-.53,.415],radius=[.192,.472,.654],level=[-1.175,-.695,-.537];
  return {fish,move(t){
    wave.value=t;
    for(let j=0;j<count;j++){
      const k=j%3,q=Math.floor(j/3),speed=velocity[k],a=t*speed+2.11*k+q*(k===0?.431:.375)+.056*sin(q*.924)+.026*cos(t*.68+q*1.66);
      const l=radius[k]+(k===0?.036:.061)*sin(q*3.7+1.58*k+t*.293),phase=a*4+j*2;
      m.makeRotationY(a+(speed<0?PI:0)+.062*sin(phase)).multiply(turn.makeRotationZ(.16*cos(phase))).scale(scale.setScalar((k===0?.497:.636)+.112*sin(j*2.39)));
      m.setPosition(l*sin(a),level[k]+.043*sin(phase)+(k===0?.033*sin(a*1.18+q):0),l*cos(a)+(k===0?.047:0));
      fish.setMatrixAt(j,m);
    }
    fish.instanceMatrix.needsUpdate=true;
  }};
}

export function createReef(world,{count=32,restoreSource=true,coastal=false,surfaceOnly=false}={}){
  const {water,tint,edge,shores,restore}=cutShelf(world,restoreSource,coastal);
  const root=anchored('reef');world.add(root);
  const deep=new T.Group();root.add(deep);
  const shallow=coastal?makeShoal(root):null;
  const {fish,move}=surfaceOnly?{}:buildDeep(deep,count);
  let previous=1,prevGlint=0;
  function update(t,dive,submerged=false,camera,height=600){
    const glint=shallow?.(t,dive,submerged,camera,height)??0;
    const opacity=1-T.MathUtils.smoothstep(dive,.43,.78);
    if(Math.abs(previous-opacity)>.0003||Math.abs(prevGlint-glint)>.0003){
      for(let k=0;k<edge.length;k++){
        const film=opacity+(1-opacity)*edge[k];
        tint.setW(k,glint?Math.min(film,1-glint*(1-shores[k])):film);
      }
      prevGlint=glint;
      tint.needsUpdate=true;previous=opacity;
    }
    water.visible=!submerged;
    deep.visible=!surfaceOnly&&dive>.422;
    if(deep.visible)move(t);
  }
  update(0,0);
  return {root,water,deep,fish,shallow:shallow?.root,update,dispose(){restore?.();dispose(water);dispose(root)}};
}

function buildDeep(deep,count){
  const aqua=0x167c9e,ink=0x163d65,lapis=0x194f75,mint=0x47b7ae,shell=0xffdb9a,
    scarlet=0xf05066,amber=0xffad3b,cyan=0x9ae7d8,brass=0xd98c37;
  const {box,rock,line,drum,flush}=build();
  // A turquoise mail hall beneath the breakwater. Widen from the centre
  // outwards to preserve the view under the central arch.
  drum(0x377f8d,0,-1.757,0,1.716,1.66,.096,48);
  drum(0xcdd6b2,0,-1.696,0,.997,.997,.039,32);
  for(const [x,y,z,r] of [[0,-1.66,-.385,.31],[-.615,-1.675,-.548,.196],[.615,-1.675,-.548,.196]]){
    const top=y+1.24*r;
    for(const sign of [-1,1]){
      const u=x+sign*r;
      drum(lapis,u,y+.55*r,z,.155*r,.195*r,1.3*r,8);
      for(const h of [.066,.24,1.23])drum(mint,u,y+r*h,z,.24*r,.25*r,.119*r,8);
      drum(brass,u,y+r*1.14,z,.18*r,.175*r,.057*r,8);
      drum(0x639e9d,u,-1.669,z,.108,.124,.02,7);
    }
    for(let k=0;k<11;k++){
      const a=(k+.5)*PI/11;
      box(k===5?shell:(k%2?0x459395:0x68bbae),x+cos(a)*r,top+sin(a)*r,z,r*(k===5?.54:.385),.298*r,r*.45,[0,0,a]);
    }
  }
  for(const [x,z,h] of [[-.805,-.998,.87],[.69,-1.02,.781],[1.14,-.66,.59],[-.26,-1.31,.65]]){
    drum(lapis,x,-1.7+h*.5,z,.126,.16,h,8);
    for(const p of [.45,.82,.99])drum(mint,x,-1.7+h*p,z,.167,.167,.04,8);
    drum(cyan,x,-1.7+h+.11,z,0,.154,.22,8);
    drum(brass,x,-1.7+h+.239,z,.016,.03,.066,6);
    for(let j=0;j<8;j++){
      const a=PI*j/4;box(shell,x+.137*sin(a),-1.7+h*.66,z+.137*cos(a),.035,.13,.018,[0,a,0]);
    }
  }
  // A warm enamel envelope medallion on both faces of the gateway.
  for(const s of [-1,1]){
    const z=-.385+s*.092;
    drum(0x0e4d64,0,-.975,z,.123,.123,.032,12,[PI/2,0,0]);
    drum(brass,0,-.975,z+s*.019,.112,.114,.017,12,[PI/2,0,0]);
    box(0xffedae,0,-.97,z+s*.032,.149,.089,.011);
    for(const sign of [-1,1])line(0x8f5036,[.072*sign,-.93,z+s*.039],[0,-.984,z+s*.039],.005);
  }
  // Concentric paving, stepping stones and cast shadows baked into the floor.
  for(let j=0;j<26;j++){
    const a=j*PI/13;box(j%3?0x7bbbb0:0xf4daa0,.417*sin(a),-1.675,.417*cos(a),.091,.008,.072,[0,a,0]);
  }
  for(let j=0;j<11;j++)box(j%2?0x85bca9:0x96c8ac,.008*sin(j),-1.669,-.83+j*.082,.283,.01,.074,[0,.055*sin(j),0]);
  // Wreck, bow, ribs and a split gaff sail leaning to port.
  const timber=0x763f3b;
  for(let j=0;j<9;j++){
    const x=-.788+j*.07,up=.047*((j-4)/4)**2;
    box(0xc0814d,x,-1.58+up,.165,.069,.037,.184);
    for(const side of [-1,1]){
      const w=.11-.037*((j-4)/4)**2;
      box(j%2?0x984d47:0xad6341,x,-1.583+up,.165+side*w,.068,.183,.038,[side*.23,0,.02*j]);
      box(0xeeb868,x,-1.489+up,.165+side*(w+.02),.073,.019,.038);
    }
  }
  box(timber,-.191,-1.547,.165,.05,.202,.161,[0,0,-.38]);
  line(timber,[-.496,-1.565,.17],[-.671,-.954,.165],.015);
  line(shell,[-.777,-1.103,.17],[-.342,-1.046,.17],.012);
  line(shell,[-.641,-1.049,.17],[-.197,-1.442,.17],.004);
  for(let j=0;j<4;j++)for(const side of [-1,1]){
    const x=-.718+.14*j,z=.165+side*(.145-.037*((j-1.5)/2)**2);
    drum(brass,x,-1.542,z,.026,.026,.018,8,[PI/2,0,0]);
    drum(ink,x,-1.542,z+.01*side,.017,.017,.012,8,[PI/2,0,0]);
  }
  let seed=421;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<96;j++){
    const a=j*2.39996,l=1.074+r()*.558,u=sin(a)*l,z=cos(a)*l,rad=.198+r()*.372;
    rock([0x27617d,0x19678a,0x3b9095,0x286880][j%4],u,-1.568+r()*.24,z,rad,rad*(1+.81*r()),rad);
  }
  for(let i=0;i<63;i++){
    const a=i*2.4,l=.31+r()*.637;
    rock(i%3?0x7fbdb4:shell,sin(a)*l,-1.673,cos(a)*l,.025+r()*.065,.023,.037);
  }
  // Fans grow towards open water. The centres of the three shoal paths
  // remain clear of masonry, sails and the silhouette of the largest fan.
  function fan(x,z,h,col,angle,y=-1.643){
    const pt=(d,u,k=0)=>[x+h*(d*cos(angle)-k*sin(angle)),y+h*u,z+h*(d*sin(angle)+k*cos(angle))];
    for(let j=-2;j<=2;j++){
      const stem=j*.174,top=.91-.078*Math.abs(j)+.13*r();
      const base=pt(0,0),elbow=pt(stem*.845,.42,.035*j),tip=pt(stem,top);
      line(col,base,elbow,.059*h);line(col,elbow,tip,.037*h);
      const side=j%2?-1:1;
      const fork=pt(stem+side*.122,top-.093,-.11);
      line(col,pt(stem*.916,.547),fork,.027*h);
      rock(shell,...tip,h*.072,h*.116,h*.072);
    }
  }
  for(let j=0;j<16;j++){
    const a=j*2.39996,l=1.021+r()*.38,x=sin(a)*l,z=cos(a)*l;
    fan(x,z,.28+r()*.442,[scarlet,amber,0xff9b89,0xcb77c4,0xff8b31][j%5],-a,-1.446);
  }
  for(const [x,z,c,h,a] of [[.36,.17,scarlet,.28,0],[.26,.21,0xff9974,.2,1.37],[.59,.09,amber,.37,-.45],[-.29,-.09,0xe57d95,.22,1.19],[-.38,-.08,scarlet,.19,.214],[-.53,.552,amber,.234,.47],[.61,.525,0xeba2bc,.311,-.87]]){
    rock(mint,x,-1.65,z,.19,.13,.18);
    fan(x,z,h,c,a);
  }
  // Contact colour pads, embedded in the sand. No shadow render target.
  for(const [x,z,w,d] of [[-.512,.173,.8,.375],[.028,-.382,.88,.213],[.351,.178,.334,.152],[.592,.11,.19,.135],[-.514,.532,.154,.123],[.622,.531,.195,.202]]){
    rock(0x6cae9e,x,-1.677,z,w,.018,d);
  }
  const masonry=append(flush(),face=>{
    // Irregular, inward-facing walls joined to the same opaque draw.
    const point=(a,k)=>{
      const radius=1.57+.215*k+.06*sin(a*7+k*.8);
      return [radius*sin(a),-1.873+k*.492,radius*cos(a)];
    };
    for(let j=0;j<48;j++)for(let k=0;k<3;k++){
      const a=j*PI/24,b=(j+1)*PI/24,c=new T.Color(ink).lerp(new T.Color(aqua),(k+1)/3).multiplyScalar(.79+.109*cos(j*2.17));
      face(point(a,k),point(a,k+1),point(b,k+1),c);face(point(a,k),point(b,k+1),point(b,k),c);
    }
    for(let j=0;j<7;j++){
      const p=(k,y)=>[-.608+k*.037+.048*y,-1.081+k*.0048-.261*y,.178+.054*sin(y*PI)];
      const color=j%3?0xf9d8a6:0xef7753,base=.95-.26*(j%3===0);
      face(p(j,0),p(j,.5),p(j+1,.5),color,true);
      face(p(j,0),p(j+1,.5),p(j+1,0),color,true);
      face(p(j,.5),p(j,base),p(j+1,base-.049),color,true);face(p(j,.5),p(j+1,base-.049),p(j+1,.5),color,true);
    }
    // Bent kelp fronds, coloured from darker foot to back-lit tip.
    for(let j=0;j<33;j++){
      const a=j*2.4,l=.71+.47*r(),x=l*sin(a),z=l*cos(a);
      for(let k=-2;k<=2;k++){
        const h=.151+r()*.224,b=a+.77*k,t=k*.047;
        const u=(f,d)=>[x+cos(b)*(t*f+d),-1.688+h*f,z+sin(b)*(t*f+d)+.036*f*f];
        const L=u(.55,-.024),R=u(.55,.024);
        face(u(0,0),L,R,0x268580,true);face(L,u(1,0),R,j%2?0x57c697:0x86d882,true);
      }
    }
  });
  // Keep the shade of the sunken courtyard independent of the day-side
  // sun. Baked shaft of turquoise light and mottled caustic on upward faces.
  const {position,color,normal}=masonry.attributes;
  const light=new V(-.57,1,.51).normalize(),n=new V();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    n.fromBufferAttribute(normal,i);
    const top=Math.max(0,n.y),slope=Math.max(0,n.dot(light)),radial=Math.min(1,(x*x+z*z)/2.4);
    const sheen=.22*sin(x*14+y*3)*sin(z*21-x*5)*top;
    const lum=(.53+.75*slope+.28*top+sheen)*(1-.46*radial);
    color.setXYZ(i,color.getX(i)*lum,color.getY(i)*lum*1.06,color.getZ(i)*lum*1.15);
  }
  const ruins=new T.Mesh(masonry,new T.MeshBasicMaterial({vertexColors:true}));
  ruins.name='潮下旧邮局';deep.add(ruins);
  const school=shoal(count);deep.add(school.fish);
  return school;
}
