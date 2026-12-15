// The basin is cut from an isolated V1 copy. Reuse the very same indexed
// vertices for the translucent meniscus; never blend the whole globe.
import * as T from '../phase1/vendor/three.module.js';
import {build,mesh,dispose,anchored,sites,basis} from './model.js';
const V=T.Vector3, M=T.Matrix4, {sin,cos,PI}=Math;
const axis=new V(0,1,0).transformDirection(basis(sites.reef));
export function createReef(world,{count=32}={}){
  const floor=world.getObjectByName('Lagoon & tidal shelves');
  if(!floor)throw Error('Missing tidal shelf geometry');
  const root=anchored('reef');world.add(root);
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
  const original=I.array.slice(),range={...g.drawRange};
  I.array.set(outer);I.needsUpdate=true;g.setDrawRange(0,outer.length);
  const patch=new T.BufferGeometry(),idx=Array.from(new Set(inner)),remap=new Map(idx.map((k,i)=>[k,i]));
  for(const [name,attr] of Object.entries(g.attributes)){
    const data=idx.flatMap(j=>Array.from(attr.array.subarray(j*attr.itemSize,(j+1)*attr.itemSize)));
    patch.setAttribute(name,new T.Float32BufferAttribute(data,attr.itemSize));
  }
  patch.setIndex(inner.map(j=>remap.get(j)));
  // Use a graded opacity rim instead of exposing an angular seam.
  const rgba=[],edge=[];
  idx.forEach((j,k)=>{
    const phi=axis.angleTo(v.fromBufferAttribute(p,j));
    edge.push(T.MathUtils.smoothstep(phi,.113,.161));
    rgba.push(...v.fromBufferAttribute(patch.attributes.color,k).toArray(),1)
  });
  const tint=new T.Float32BufferAttribute(rgba,4);
  patch.setAttribute('color',tint);
  const water=new T.Mesh(patch,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  water.renderOrder=2;world.add(water);
  const deep=new T.Group();root.add(deep);
  const aqua=0x167c9e,ink=0x163d65,lapis=0x194f75,mint=0x47b7ae,shell=0xffdb9a,scarlet=0xe85364,amber=0xffae45,cyan=0x9ae7d8;
  const {box,rock,ball,line,drum,flush}=build();
  // An inward-facing, closed reef wall runs under the unchanged shelf.
  // Shrink radius down the wall; darken the top lip to hide the horizon.
  const wall=new T.CylinderGeometry(2.235,1.55,1.74,48,8,true),wp=wall.attributes.position,colors=[];
  for(let i=0;i<wp.count;i++){
    const t=(wp.getY(i)+.87)/1.74;
    const color=new T.Color(ink).lerp(new T.Color(aqua),t).multiplyScalar(.77+.13*Math.sin(5*wp.getX(i)+wp.getZ(i)*7));
    colors.push(color.r,color.g,color.b);
  }
  wall.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const curtain=mesh(wall);curtain.material.side=T.BackSide;curtain.position.y=-1.16;deep.add(curtain);
  drum(0x377f8d,0,-1.742,0,1.686,1.65,.096,48);
  drum(0x9dc6ac,0,-1.686,0,.997,.997,.023,32);
  // Sunken post gate: three successive round archways, broken columns.
  for(const [x,y,z,r] of [[0,-1.66,-.36,.324],[-.615,-1.675,-.514,.196],[.615,-1.675,-.514,.196]]){
    const top=y+1.24*r;
    for(const sign of [-1,1]){
      const u=x+sign*r;
      drum(lapis,u,y+.55*r,z,.155*r,.195*r,1.3*r,8);
      for(const h of [.066,.24,1.23])drum(mint,u,y+r*h,z,.24*r,.25*r,.119*r,8);
    }
    for(let k=0;k<11;k++){
      const a=(k+.5)*PI/11;
      box(k===5?shell:(k%2?0x47999d:0x58a5a0),x+cos(a)*r,top+sin(a)*r,z,r*(k===5?.54:.385),.298*r,r*.45,[0,0,a]);
    }
  }
  for(const [x,z,h] of [[-.75,-.95,.88],[.69,-1.02,.74],[.99,-.57,.45],[-.26,-1.31,.64]]){
    drum(lapis,x,-1.7+h*.5,z,.132,.19,h,8);
    for(const p of [.45,.82,.99])drum(mint,x,-1.7+h*p,z,.172,.172,.043,8);
    drum(cyan,x,-1.7+h+.118,z,0,.17,.231,8);
  }
  // Shipwreck portside with crooked mast and a fractured keel.
  for(let j=0;j<8;j++){
    const x=-.77+j*.072;
    box(j%2?0x984d47:0xbc7050,x,-1.568,.175,.067,.135+.055*cos(j*.74),.267,[0,0,.16]);
    box(0x714248,x,-1.485,.304,.048,.196,.033,[.23,0,-.14]);
  }
  line(shell,[-.536,-1.531,.178],[-.8,-.978,.139],.018);
  line(amber,[-.932,-1.201,.178],[-.477,-1.085,.178],.019);
  let seed=421;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<115;j++){
    const a=j*2.39996,l=.92+r()*.7,u=sin(a)*l,z=cos(a)*l,rad=.177+r()*.48;
    rock([0x27617d,0x19678a,0x3b9095,0x286880][j%4],u,-1.545+r()*.235,z,rad,rad*(1+.74*r()),rad);
  }
  for(let j=0;j<29;j++){
    const a=j*2.39996,l=.93+r()*.46,x=sin(a)*l,z=cos(a)*l;
    const col=[scarlet,amber,0xed8a85,0xc47abe,0xf98a39][j%5],h=.22+r()*.443;
    const y=-1.498;
    line(col,[x,y-.14,z],[x,y+h,z],.026);
    for(let k=0;k<4;k++){
      const v=k%2?1:-1,h0=y+h*(.11+.14*k),d=v*(.086+.13*r());
      line(col,[x,h0,z],[x+d,h0+.112,z+.016],.023);
      line(col,[x+d,h0+.112,z+.016],[x+d,h0+.211,z],.017);
      rock(k%2?shell:col,x+d,h0+.208,z,.037,.06,.037);
    }
  }
  for(let i=0;i<74;i++){
    const a=i*2.4,l=r()*.92;
    rock(i%3?0x7fbdb4:shell,sin(a)*l,-1.666,cos(a)*l,.074,.03,.048);
  }

  // Short coral gardens along the two sides of the arch. Leave the
  // interior turning cylinder clear at the camera and fish cruising level.
  for(const [x,z,c,h] of [[.36,.17,scarlet,.28],[.26,.21,0xff9974,.2],[.59,.09,amber,.37],[-.29,-.09,0xe57d95,.24],[-.38,-.08,scarlet,.19]]){
    rock(mint,x,-1.65,z,.19,.13,.18);
    for(let j=-1;j<=1;j++){
      const stem=x+j*.047,start=-1.62,tip=start+h-.04*Math.abs(j);
      line(c,[x,start,z],[stem,tip,z],.017);
      for(const k of [-1,1]){
        const off=stem+.033*k;
        line(c,[stem,tip-.041,z],[off,tip-.012,z+.025],.011);
        line(c,[off,tip-.012,z+.025],[off,tip+.027,z+.025],.011);
      }
    }
  }
  const ruins=mesh(flush());ruins.name='潮下旧邮局';deep.add(ruins);
  const f=build();f.ball(0xfff8f1,0,0,0,.145,.073,.048);f.rock(0xffffff,-.074,0,0,.077,.083,.018);
  f.drum(ink,.01,0,0,.037,.037,.015,9,[0,0,PI/2]);f.rock(ink,.043,.011,.018,.012,.014,.011);
  const fish=new T.InstancedMesh(f.flush(),new T.MeshBasicMaterial({vertexColors:true}),count);
  fish.frustumCulled=false;deep.add(fish);
  for(let i=0;i<count;i++)fish.setColorAt(i,new T.Color([0xffbe31,0xff815b,0x65e8d6][i%3]));
  const m=new M(),scale=new V();
  let previous=1;
  function update(t,dive,submerged=false){
    const opacity=1-T.MathUtils.smoothstep(dive,.43,.78);
    if(Math.abs(previous-opacity)>.0003){
      for(let k=0;k<edge.length;k++)tint.setW(k,opacity+(1-opacity)*edge[k]);
      tint.needsUpdate=true;previous=opacity;
    }
    water.visible=!submerged;
    deep.visible=dive>.422;
    if(!deep.visible)return;
    for(let j=0;j<count;j++){
      const k=j%3,a=t*(.46+k*.062)+2.04*k+Math.floor(j/3)*.174,l=.466+.081*sin(j*3.7)+.112*k;
      m.makeRotationY(a).scale(scale.setScalar(.62+.24*sin(j*2.39)));
      m.setPosition(l*sin(a),-.887+.104*k+.055*sin(a*3+j*2),l*cos(a));
      fish.setMatrixAt(j,m);
    }
    fish.instanceMatrix.needsUpdate=true;
  }
  update(0,0);
  return {root,water,deep,fish,update,dispose(){I.array.set(original);I.needsUpdate=true;g.setDrawRange(range.start,range.count);dispose(water);dispose(root)}};
}
