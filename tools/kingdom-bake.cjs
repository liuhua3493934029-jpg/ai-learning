/* Bake the town in the same local coordinates as the flight and apertures in space.js.
   node tools/kingdom-bake.cjs /path/to/prepared-kit space-world-assets/kingdom */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
const {pathToFileURL}=require('node:url');

const [input,output]=process.argv.slice(2);
if (!input || !output) throw Error('Usage: node tools/kingdom-bake.cjs kit-directory output-directory');
const {models,atlas}=JSON.parse(fs.readFileSync(path.join(input,'kit.json')));
const implementation=fs.readFileSync(path.join(__dirname,'../space.js'),'utf8');
const setup=implementation.indexOf("  if (typeof spaceWorlds!=='undefined') worldSequence=");
if (setup<0) throw Error('Could not locate the end of the Space renderer definitions');
const helpers=vm.runInNewContext(implementation.slice(0,setup)+`
  globalThis.modeling={createWorld,modelFrame,facet,box,turnedProfile,ellipsoid,randomGenerator,
    riverAt,villageGround,buildValleyGround,buildCastle,buildThroneHall,castleFrame,buildWorkshop,
    buildObservatory,buildObservatoryGarden,groundRoad,villageRoad,groundShadow,valleyHouse,
    carrierProjector,workshop,terrainGrid};
})();globalThis.modeling;`,{
  document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]}, addEventListener:()=>{},
  courses:[{id:'old-1'},{id:'old-2'},{id:'old-3'}], matchMedia:()=>({matches:false}), innerWidth:1080,innerHeight:720
});
const {createWorld,modelFrame,facet,box,turnedProfile,ellipsoid,randomGenerator,riverAt,villageGround,
  buildCastle,buildThroneHall,castleFrame,buildWorkshop,buildObservatory,buildObservatoryGarden,
  groundRoad,villageRoad,groundShadow,valleyHouse,workshop,terrainGrid}=helpers;
const world=createWorld('old-3',2);
world.site.basis=new Float32Array([1,0,0,0,1,0,0,0,1]);
world.site.origin=[0,0,0]; world.site.scale=1;
const at=(x,z)=>villageGround(world,x,z);
const river=z=>riverAt(z,world.hue);
const identity=p=>p;
const empty=()=>({vertices:[],indices:[],kingdomBake:true});
const rgb=hex=>[16,8,0].map(shift=>((hex>>shift)&255)/255);
const unit=p=>{const l=Math.hypot(...p)||1;return p.map(x=>x/l);};
const mix=(a,b,w)=>a+(b-a)*w;
const lerp=(a,b,w)=>a.map((v,i)=>mix(v,b[i],w));
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const sun=unit([-.76,.76,-.40]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const plain=[atlas.plain[0]+.025,atlas.plain[1]+.025];
const colors={ivory:rgb(0xffe3aa),shell:rgb(0xe4a978),night:rgb(0x394661),wood:rgb(0x845847),
  lilac:rgb(0xbeb0cb),mint:rgb(0x60978a),jade:rgb(0x267980),cobalt:rgb(0x526593),wine:rgb(0xa44d69),
  slate:rgb(0x8998ad),gold:rgb(0xefb75c),grass:rgb(0x9ebe63),pine:rgb(0x2f786f),brick:rgb(0xb66a54)};
const batches=new Map();

function group(region,mode,c,cell=region==='town'?7.75:12,range=0) {
  const key=[region,mode,range,Math.floor(c[0]/cell),Math.floor(c[2]/cell)].join('/');
  let value=batches.get(key);
  if (!value) {value={region,mode,range,vertices:[],indices:[]};batches.set(key,value);}
  return value;
}
function light(albedo,n,p,region,kind) {
  if (kind===2) return albedo.map(v=>clamp(v*1.07));
  const inside=region==='hall'||region==='home';
  const intensity=smooth(-.40,.70,dot(n,sun));
  const bounce=clamp(n[1]*.50+.56);
  const roof=kind===29?.05:0;
  const cool=region==='home'?[.51,.543,.64]:inside?[.64,.66,.74]:[.73,.82,.91];
  const warm=region==='home'?[.96,.85,.75]:inside?[1.08,.98,.86]:[1.16,1.087,.977];
  const sunPatch=region==='home' ? .115*Math.exp(-((p[1]-.28)**2*.87+(p[2]-7.29)**2*.40+(p[0]+.21)**2*.125)) : 0;
  const depth=p[1]<-.18 && region==='home' ? .94 : 1;
  return albedo.map((v,k)=>clamp(v*(mix(cool[k],warm[k],intensity)*depth+sunPatch*(1-k*.31)+roof)+.024*bounce));
}
function vertex(buffer,p,tint,uv=plain,opacity=1) {buffer.push(...p,...tint,opacity,...uv);}
function addPart(part,region,mode,c,options={}) {
  if (!part.indices.length) return;
  const target=options.target ?? group(region,mode,c,options.cell,options.range);
  const offset=target.vertices.length/9;
  if (offset+part.vertices.length/9>=65535) throw Error('Split the mesh section before it exceeds WebGL 1 indices');
  for (const value of part.vertices) target.vertices.push(value);
  for (const value of part.indices) target.indices.push(value+offset);
}

function localUV(raw,n,tile,index) {
  if (!tile) return plain;
  const magnitude=n.map(Math.abs);
  const axes=magnitude[1]>.5?[0,2]:magnitude[0]>magnitude[2]?[2,1]:[0,1];
  return axes.map((axis,k)=>{
    const points=raw.map(p=>p[axis]);
    const a=Math.min(...points), b=Math.max(...points);
    return tile[k]+tile[2]*(b-a>.0001 ? (points[index]-a)/(b-a) : .5);
  });
}
function legacy(source,region,center,options={}) {
  // Faceted geometry from the accepted route retains real windows, ceilings and doorframes.
  // Partition the large terrain batch by triangle position. Props stay grouped by block.
  for (let i=0;i<source.indices.length;i+=3) {
    const triangle=source.indices.slice(i,i+3).map(i=>source.vertices.slice(i*10,i*10+10));
    const centerOf=axis=>(triangle[0][axis]+triangle[1][axis]+triangle[2][axis])/3;
    const c=center ?? [centerOf(0),centerOf(1),centerOf(2)];
    const kind=triangle[0][9];
    const mode=kind<0 ? 4 : kind===17 ? 2 : 0;
    const batch=group(region,mode,c,options.cell,options.range);
    const base=batch.vertices.length/9;
    const tile=atlas['paint:'+({18:'road',24:'grass',26:'plaster',27:'stone',28:'wood',29:'roof',30:'road',31:'wood',32:'cloth'}[kind])];
    for (const [j,a] of triangle.entries()) {
      const p=a.slice(0,3), n=a.slice(3,6), pigment=a.slice(6,9);
      const color=kind<0 ? rgb(0x173c42) : light(pigment,n,p,region,kind);
      vertex(batch.vertices,p,color,localUV(triangle,n,tile,j),kind<0 ? clamp(-1-a[9],0,.4) : 1);
    }
    batch.indices.push(base,base+1,base+2);
  }
}
function authored(region,c,build,options) {
  const source=empty(); build(source); legacy(source,region,c,options);
}
// Trim the source shell at the flight aperture. Color and UVs follow the cut
// so the authored timber, plaster and roof remain joined around the window.
function cutApertures(vertices,indices,local,apertures) {
  const corners=local.map((point,i)=>[...point,...vertices.slice(i*9,i*9+9)]);
  const result={vertices:[],indices:[]};
  const openings=apertures.map(box=>box.flatMap((bound,side)=>bound.map((limit,axis)=>[axis,limit,side?-1:1])));
  const distance=(point,[axis,limit,sign])=>(point[axis]-limit)*sign;
  function trim(polygon,planes) {
    if (planes.some(plane=>polygon.every(point=>distance(point,plane)<=0))) return [polygon];
    const kept=[];
    let piece=polygon;
    for (const plane of planes) {
      if (!piece.length) break;
      const outside=[],inside=[];
      let a=piece.at(-1);
      for (const b of piece) {
        const da=distance(a,plane), db=distance(b,plane);
        if ((da>=0)!==(db>=0)) {
          const cut=lerp(a,b,da/(da-db));
          inside.push(cut);outside.push(cut);
        }
        (db>=0?inside:outside).push(b);
        a=b;
      }
      if (outside.length>=3) kept.push(outside);
      piece=inside;
    }
    return kept;
  }
  for (let i=0;i<indices.length;i+=3) {
    let pieces=[[corners[indices[i]],corners[indices[i+1]],corners[indices[i+2]]]];
    for (const planes of openings) pieces=pieces.flatMap(polygon=>trim(polygon,planes));
    for (const piece of pieces) {
      const start=result.vertices.length/9;
      for (const point of piece) result.vertices.push(...point.slice(3));
      for (let j=1;j<piece.length-1;j++) result.indices.push(start,start+j,start+j+1);
    }
  }
  return result;
}

function model(name,region,center,size,yaw=0,tint=[1,1,1],options={}) {
  const asset=models[name];
  if (!asset) throw Error(`Unknown kingdom model ${name}`);
  const span=asset.min.map((v,i)=>asset.max[i]-v);
  const scale=span.map((v,i)=>size[i]/Math.max(v,.0001));
  const pivot=[(asset.min[0]+asset.max[0])*.50,asset.min[1],(asset.min[2]+asset.max[2])*.50];
  const lay=modelFrame(center,yaw);
  const turn=modelFrame([0,0,0],yaw);
  for (const {name:part,vertices,indices,cutout} of asset.parts) {
    const values=[], local=options.apertures?[]:null;
    const color=options.parts?.[part] ?? tint;
    for (let i=0;i<vertices.length;i+=11) {
      const point=scale.map((v,j)=>(vertices[i+j]-pivot[j])*v);
      local?.push(point);
      const p=lay(point);
      const n=unit(turn(scale.map((v,j)=>vertices[i+3+j]/v)));
      const shade=light(color.map((v,j)=>v*vertices[i+6+j]),n,p,region,23);
      vertex(values,p,shade,vertices.slice(i+9,i+11));
    }
    addPart(local ? cutApertures(values,indices,local,options.apertures) : {vertices:values,indices},
      region,cutout?1:0,center,options);
  }
}
const random=randomGenerator(0x46288e2d);

function countryside() {
  const {west,south,dx,dz,rows,columns}=terrainGrid;
  const meadow=rgb(0x86ae59), shade=rgb(0x62935c), moss=rgb(0xaac46a), mount=rgb(0x516e84);
  const terrainColor=(p,n)=>{
    const [x,y,z]=p;
    const patch=.51+.25*Math.sin(x*.22+z*.13)+.20*Math.sin(x*.39-z*.32+2.3);
    const patch2=smooth(.25,.85,.50+.32*Math.sin(x*.64-z*.23)*Math.cos(x*.24+z*.31));
    let color=lerp(lerp(shade,meadow,patch),moss,patch2*.43);
    const mossy=smooth(2.9,12.7,y)*smooth(.18,.76,1-n[1]);
    const rock=smooth(4,12.8,y)*.63+mossy*.36;
    color=lerp(color,lerp(mount,rgb(0x7e8a91),patch2*.26),rock);
    if (Math.abs(x-river(z))<4.25) color=lerp(color,rgb(0x8ab281),.45);
    return light(color,n,p,'land',24);
  };
  const tile=atlas['paint:grass'];
  for (let row=0;row<rows;row++) for (let col=0;col<columns;col++) {
    const x=west+col*dx,z=south+row*dz;
    const terrain=group('land',0,[x,0,z],15);
    const base=terrain.vertices.length/9;
    for (const [u,v] of [[0,0],[0,1],[1,0],[1,1]]) {
      const xx=x+u*dx,zz=z+v*dz;
      const p=[xx,at(xx,zz),zz];
      const n=unit([(at(xx-.19,zz)-at(xx+.19,zz))/.38,1,(at(xx,zz-.19)-at(xx,zz+.19))/.38]);
      vertex(terrain.vertices,p,terrainColor(p,n),[tile[0]+tile[2]*u,tile[1]+tile[2]*v]);
    }
    terrain.indices.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  // A second angular ridge sits beyond the forest and catches the sky's cooler colors.
  for (const [radius,offset,base,tint] of [[140,0,-6,0x729bb3],[108,.35,-8,0x678da6]]) {
    const ring=[];
    const bands=53;
    for (let i=0;i<=bands;i++) {
      const a=i/bands*Math.PI*2;
      const peak=14+15*Math.sin(a*4.0+offset)**2+8*Math.sin(a*11.0+1.5)**2+2*Math.sin(a*23);
      ring.push([Math.sin(a)*radius,peak,Math.cos(a)*radius+14]);
    }
    for (let i=0;i<bands;i++) {
      const [p,q]=[ring[i],ring[i+1]], middle=[.5*(p[0]+q[0]),.5*(p[1]+q[1])*.56,.5*(p[2]+q[2])];
      middle[0]*=.82;middle[2]=14+(middle[2]-14)*.82;
      const low=[middle[0]*.94,base,14+(middle[2]-14)*.94];
      const tone=rgb(tint);
      authored('land',middle,s=>{
        facet(s,identity,[p,q,middle],lerp(tone,rgb(0xa6b8c5),(i%4)*.09),24);
        facet(s,identity,[p,middle,low,[p[0]*.82,base,14+(p[2]-14)*.82]],tone,24);
        facet(s,identity,[middle,q,[q[0]*.82,base,14+(q[2]-14)*.82],low],tone.map(x=>x*.96),24);
      },{cell:26});
    }
  }
}

function riverAndRoad() {
  const banks=[[0,0x77c5a9],[.13,0x4a9aae],[.43,0x287e9e],[.75,0x348c9b],[1,0x77c0a6]];
  const edge=(z,f)=>river(z)+(2*f-1)*(3.37+.56*Math.sin(z*.23));
  for (let z=-33;z<81;z+=1.18) {
    const target=group('land',2,[river(z),-2.02,z],14);
    for (let i=0;i<banks.length-1;i++) {
      const start=target.vertices.length/9;
      for (const [zz,r] of [[z,banks[i]],[z+1.18,banks[i]],[z,banks[i+1]],[z+1.18,banks[i+1]]]) {
        vertex(target.vertices,[edge(zz,r[0]),-2.035,zz],rgb(r[1]));
      }
      target.indices.push(start,start+1,start+2,start+2,start+1,start+3);
    }
  }
  const paths=[
    [1.63,[[-10.4,-10.2],[-8.45,-2.2],[-7.7,3.08],[-6.45,8.2],[-5.4,12.2],[-3.0,15.22],[-.35,16.48]]],
    [1.75,[[-16.8,24.2],[-13.9,25.4],[-11.35,24.8],[-11.1,21.84],[-10.96,19.8],[-11.0,16.03],[-8.75,13.58],[-5.7,10.48]]],
    [1.34,[[-18.1,21.5],[-15.5,19.18],[-12,17.0],[-8.6,14.85],[-4.9,15.4],[-1,16.1],[3.4,16.15],[river(15.9)-4.4,15.9]]],
    [1.62,[[3.4,16.15],[2.3,20.5],[3.1,23.4],[5,24.5],[7.6,24.98]]],
    [1.30,[[-14.1,19.78],[-11.1,19.90],[-8.2,20.0],[-5,21.8],[-1.3,23.0],[2.82,24.6]]],
    [.87,[[-6.47,9.31],[-4.80,8.52],[-3.1,7.6],[-2.5,7.39]]],
    [1.22,[[river(15.9)+4.2,15.93],[22,16.2],[23.3,18.2],[24.7,21.9],[23.4,24.1]]]
  ];
  for (const [width,points] of paths) authored('land',null,s=>{
    const refined=[points[0]];
    for (let i=1;i<points.length;i++) {
      const [a,b]=[points[i-1],points[i]];const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.66);
      for (let j=1;j<=n;j++) refined.push(lerp(a,b,j/n));
    }
    groundRoad(s,identity,(x,z)=>at(x,z)+.037,refined,width+.17,rgb(0x8a9672),23);
    groundRoad(s,identity,(x,z)=>at(x,z)+.063,refined,width,rgb(0xcac1a2),30);
  });
  const center=river(15.9);
  authored('town',[center,-1.5,15.9],s=>{
    for (let i=0;i<25;i++) {
      const t=(i-12)/12,x=center+t*4.44;
      const y=-1.46+.40*(1-t*t);
      box(s,identity,[x,y,15.9],[.37,.23,1.89],lerp(colors.slate,colors.ivory,(i%5)*.14),27);
      for (const side of [-1,1]) {
        box(s,identity,[x,y+.26,15.9+side*.90],[.374,.33,.22],rgb(0x8b9eaa),27);
        box(s,identity,[x,y+.445,15.9+side*.90],[.376,.069,.29],rgb(0xadc0bc),27);
        if (i%4===0) box(s,identity,[x,y+.44,15.9+side*.90],[.26,.45,.28],rgb(0xdfc9a1),27);
      }
    }
    for (const x of [center-2.4,center+2.4])
      box(s,identity,[x,-1.83,15.9],[.80,.90,1.68],rgb(0x90a2ad),27);
  });
}

function house(x,z,width,depth,eave,yaw,roof,variant) {
  const origin=[x,at(x,z)-.13,z];
  const name=variant===9||variant===13?'storyCottage':variant%5===4?'timberInn':'timberHome';
  const tint=variant%3===0?[.91,.88,1]:variant%3===1?[1.02,.98,.91]:[.95,1,1];
  const roofTint=roof.map((v,i)=>.70+v*(i===0?.35:.85));
  model(name,'town',origin,[width+.05,eave+width*.40,depth+.05],yaw+(variant%2===0?Math.PI:0),tint,
    {parts:{PaintRed:roofTint}});
  authored('town',origin,s=>groundShadow(s,world,identity,x,z,width*.65,depth*.65,.26));
}

function streets() {
  const homes=[
    [-4.60,3.01,2.67,2.88,2.52,-.12,0xffd9a4,0x646fa8],[-9.02,8.27,2.63,2.54,2.78,.18,0xf2dcc8,0xc76b73],
    [-11.92,2.03,2.74,3.09,2.36,.13,0xeedcae,0x5e928e],[-12.37,11.18,3.06,2.9,2.76,-.15,0xd8e4bf,0xb7646e],
    [-13.83,17.56,2.96,2.72,2.64,.22,0xffdea6,0x67959c],[-7.17,17.22,2.65,2.74,2.46,-.26,0xf8c9ab,0x756d9a],
    [-6.94,24.71,3.31,2.56,2.92,-.06,0xf3e0bb,0x546f9b],[-.70,22.11,2.59,2.43,2.24,.34,0xe7ccb3,0xb46379],
    [4.84,12.16,2.82,2.52,2.51,.20,0xd3dcb9,0x558a97],[9.15,26.42,2.65,2.48,2.44,-.26,0xe7dbd0,0x6b899b],
    [-13.55,26.51,3.09,2.84,2.95,.16,0xffdbad,0xc07070],[-17.94,19.80,2.83,2.76,2.41,.34,0xe4ccc1,0x746f9f],
    [-16.15,13.5,2.64,2.73,2.46,-.3,0xffdfbb,0x7086a9],[1.67,-2.19,2.77,2.93,2.53,-.32,0xe7d6a8,0x6e9a88]
  ];
  homes.forEach(([x,z,w,d,e,a,_wall,roof],i)=>house(x,z,w,d,e,a,rgb(roof),i));
  for (const [name,x,z,w,h,d,y] of [
    ['timberInn',-3.4,25.03,3.27,4.28,3.17,2.75],['mill',22.76,17.4,4.15,3.76,3.72,-.79],
    ['windmill',-23.2,26.8,6.10,7.93,4.32,Math.PI*.88],['towerHouse',-8.19,22.6,2.50,4.68,2.94,2.78],
    ['townhouse',22.74,25.3,3.82,4.75,3.08,.37],['cottage',24.02,7.19,3.23,3.23,3.06,-.38],
    ['cottage',-15.5,8.22,2.8,3.05,2.75,.65]
  ]) {
    const p=[x,at(x,z)-.18,z];
    model(name,'town',p,[w,h,d],y,[1.03,.98,1]);
    authored('town',p,s=>groundShadow(s,world,identity,x,z,w*.65,d*.73,.26));
  }
  authored('workshop',[workshop.x,0,workshop.z],s=>buildWorkshop(s,world,identity));
  const workshopFrame=modelFrame([workshop.x,at(workshop.x,workshop.z)-.065,workshop.z],workshop.yaw);
  const place=(name,p,size,yaw)=>model(name,'workshop',workshopFrame(p),size,yaw+workshop.yaw,[1.04,.99,.95]);
  model('forgeExterior','workshop',workshopFrame([0,-.18,0]),[5.18,5.31,6.11],workshop.yaw,[1.06,1.01,.95],
    {apertures:[[[-1.29,1.21,-3.10],[1.29,3.47,3.10]]]});
  place('workbench',[-1.60,.14,.94],[.83,.96,1.30],Math.PI*.5);
  place('jar',[1.76,1.36,.81],[.31,.32,.31],0);
  place('stool',[1.76,.14,-1.54],[.43,.48,.42],0);
  for (const [i,x,z,yaw] of [[0,-14.78,21.05,.76],[1,-8.90,19.24,-.12],[2,-1.65,17.75,.4],
    [3,3.54,15.19,1.52],[4,-9.06,12.67,.13],[5,22.30,19.87,2.73],[6,-7.96,6.96,1.63]]) {
    const p=[x,at(x,z),z];
    if (i===0) model('wagon','town',p,[1.65,1.42,2.52],yaw,[1,.99,.94]);
    else if (i===1) model('stall','town',p,[1.28,1.55,1.33],yaw,[1.05,1.02,1.03]);
    else if (i===2) model('fountain','town',p,[1.56,.65,1.56],yaw,[.98,1,1.03]);
    else if (i===3 || i===5) model('barrel','town',p,[.46,.60,.53],yaw,[1.0,.97,1.05]);
    else model('crossFence','town',p,[.98,.73,.38],yaw,[1,.96,.97]);
  }
  for (const [x,z] of [[-6.32,1.02],[-8.04,5.30],[-4.55,10.12],[-12.45,21.64],[-10.25,14.60],
    [-6.31,13.05],[.25,17.95],[-6.62,23.12],[5.79,24.19],[2.42,18.63],[-4.96,9.14]]) {
    const p=[x,at(x,z),z];
    authored('town',p,s=>{
      turnedProfile(s,identity,p,[[.13,0],[.128,.11],[.055,.22],[.048,1.23],[.095,1.29]],colors.night,23,8);
      turnedProfile(s,identity,[x,p[1]+1.27,z],[[.09,0],[.115,.156],[.08,.22]],rgb(0xfadc93),2,8);
      turnedProfile(s,identity,[x,p[1]+1.46,z],[[.16,0],[.112,.076],[.025,.14]],colors.night,23,8);
    });
  }
  authored('town',[-3,0,7.3],s=>buildObservatoryGarden(s,world,identity));
}

function castle() {
  // The keep and hall share their authored apertures with the original flight.
  const frame=castleFrame(world,identity);
  const location=frame([0,3.5,0]);
  authored('castle',location,s=>buildCastle(s,world,identity),{cell:24});
  model('castleGate','castle',frame([0,-.10,-4.27]),[5.75,3.68,2.36],0,[1.08,1.00,.93],{cell:24});
  model('chandelier','hall',frame([-.63,5.46,.04]),[1.63,.61,1.63],0,[1.12,.98,.86],{cell:24});
  authored('hall',location,s=>buildThroneHall(s,frame),{cell:24});
  // Embroidered banners and fluted columns add scale along both sides of the camera path.
  for (const side of [-1,1]) {
    const p=frame([side*2.34,3.10,2.89]);
    model('candles','hall',p,[.33,.52,.31],side*.24,[1.06,1.02,.94]);
    model('banner','hall',frame([side*2.92,3.51,.43]),[.26,1.48,.87],side*Math.PI*.5,[.90,.88,1]);
  }
  authored('hall',location,s=>{
    for (const side of [-1,1]) for (const z of [-.83,.70,2.29]) {
      facet(s,frame,[[side*3.04,5.83,z-.52],[side*2.42,6.025,z-.44],
        [side*2.46,6.055,z+.44],[side*3.04,5.83,z+.52]],rgb(0xdbcdaa),32);
      box(s,frame,[side*2.97,3.09,z],[.23,.12,.44],rgb(0x6a7398),27);
    }
    for (let k=0;k<5;k++) {
      const z=-1.06+k*.84,x=-.48,y=2.806;
      const outer=[[x-.12,y,z],[x,y,z+.18],[x+.12,y,z],[x,y,z-.18]];
      facet(s,frame,outer,rgb(0xdeaf6d),23);
      facet(s,frame,outer.map(([a,b,c])=>[x+(a-x)*.71,b+.005,z+(c-z)*.72]),rgb(0x5b365c),23);
    }
  });
}

function flora() {
  for (const [kind,x,z,h,yaw] of [
    ['oak',-13.80,5.9,3.82,.54],['birch',-4.48,10.18,2.84,1.7],['birch',.45,10.95,3.97,2.86],
    ['oak',-15.77,26.4,4.10,.28],['birch',6.97,21.26,2.89,1.2],['oak',11.25,22.35,3.55,.92],
    ['oak',17.14,10.9,4.23,1.4],['birch',-6.68,26.55,3.16,.88],['oak',-12.61,13.66,3.14,2.6],
    ['pine',-16.62,5.49,4.1,1.57],['oak',23.36,13.27,3.62,.80],['birch',-15.24,18.06,2.86,.53]
  ]) {
    const p=[x,at(x,z)-.12,z];
    model(kind,'flora',p,[h*.98,h,h*.92],yaw,[.97,1,.92],{range:42,cell:10});
    authored('land',p,s=>groundShadow(s,world,identity,x,z,h*.55,h*.47,.21));
  }
  for (const [name,x,z,w] of [
    ['fern',-8.95,11.56,.9],['flower',-7.72,5.19,.96],['flower',-5.57,3.85,.82],['flower',-3.12,8.74,.84],
    ['flower',-4.49,13.93,.75],['fern',.70,16.04,.74],['flower',-12.58,21.17,.66],['fern',-12.65,22.50,.79],
    ['flower',-10.28,20.77,.74],['flower',-12.32,17.45,.94],['fern',4.32,11.34,.68],['flower',-4.32,6.51,.75],
    ['flower',-3.22,5.64,.79],['fern',-.60,11.18,.64],['fern',8.85,24.01,.77],['flower',3.72,16.80,.81]
  ]) model(name,'flora',[x,at(x,z)-.035,z],[w,w*.50,w*.82],random()*6.28,[1,1,.982],{range:21,cell:8});
  for (let i=0;i<46;i++) {
    const z=-.7+random()*27;
    const x= i%2===0 ? river(z)+(random()-.50)*12.3 : -6.3+(random()-.5)*8.3;
    const y=at(x,z); if (y< -1.98) continue;
    const p=[x,y-.035,z];
    if(i%9===0) model('rock','flora',p,[.55+.86*random(),.40+.37*random(),.67],random()*6.28,[.96,1.0,1.07],{range:24});
    else {
      const width=.30+random()*.37;
      model('grass','flora',p,[width,.14+random()*.15,width*.74],random()*6.28,[1,1.0,1.10],{range:17,cell:8});
    }
  }
  for (const [x,z,height] of [[3.6,38.9,2.2],[5.9,41.8,2.4],[6.4,43.7,3.2],[8.1,40.9,2.8],
    [10.2,43.4,2.65],[12.1,41.2,3.0],[14.6,43.0,2.85],[4.15,46.6,3.4],[9.4,47.2,3.1]]) {
    model('oak','forest',[x,at(x,z)-.33,z],[height*.81,height,height*.80],random()*6.28,[.87,1.02,.86],{cell:9});
  }
  // Coarse, solid treetops make up the forest seen from the air. Their apparent
  // width stays consistent with the trees at street level.
  for (let i=0;i<425;i++) {
    const x=-58+random()*123,z=-31+random()*112;
    if (x> -20 && x<26 && z>-10 && z<42) continue;
    if (Math.abs(x-river(z))<4.4) continue;
    const n=.5+.5*Math.sin(x*.23+z*.25)*Math.cos(x*.316-z*.21);
    if (n<.23 && random()<.7) continue;
    const y=at(x,z), base=[x,y-.26,z];
    const h=1.55+random()**1.62*4.8,w=h*(.16+random()*.12);
    const green=lerp(rgb(0x2d7063),rgb(0x90b669),random());
    authored('forest',base,s=>{
      turnedProfile(s,identity,base,[[w*.108,0],[w*.076,h*.53]],rgb(0x77604b),23,4);
      if (i%4===0) {
        for (let level=0;level<3;level++) {
          const t=.33+level*.19,k=1-level*.17;
          turnedProfile(s,identity,base,[[w*k,h*t],[w*.82*k,h*(t+.045)],[.016,h*(t+.44)]],
            lerp(green,colors.pine,.36),23,5);
        }
      } else ellipsoid(s,identity,[x,y+h*.72,z],[w,h*.38,w*.86],green,23,6,4);
    },{cell:20});
  }
}

function study() {
  authored('home',[.37,.24,7.27],s=>buildObservatory(s,identity),{cell:24});
  for (const [name,p,size,yaw] of [
    ['shelf',[2.84,-1.37,9.38],[1.20,2.28,.56],-Math.PI*.5],['books',[2.67,-.69,9.37],[.38,.32,.31],-Math.PI*.5],
    ['books',[2.67,.02,9.54],[.36,.39,.23],-Math.PI*.5],['chair',[2.22,-1.37,5.27],[.71,1.17,.72],.99],
    ['jar',[2.75,-1.37,5.81],[.42,1.01,.46],-.28],['lantern',[2.87,.48,6.19],[.31,.48,.27],-Math.PI*.5]
  ]) model(name,'home',p,size,yaw,[1.06,1.02,1.01],{cell:24});
  model('studyExterior','home',[.425,-1.67,7.30],[6.24,5.96,7.60],0,[.98,1.01,.91],
    {cell:24,apertures:[
      [[-3.24,1.47,-1.15],[-2.43,3.77,1.13]],
      [[-2.70,.22,-3.10],[2.70,4.28,3.10]]
    ]});
  const lightColor=rgb(0xffce80), near=[-2.33,1.72,7.94], far=[1.17,-.190,7.25];
  const cross=(p,w,angle)=>[p[0],p[1]+w*Math.sin(angle)*.47,p[2]+w*Math.cos(angle)];
  const beam=group('sun',5,near,24);
  // Open-ended, soft light is painted into the air. The tabletop has its own
  // lit patch; an opacity falloff keeps the moving camera from seeing hard cones.
  for (let r=0;r<2;r++) {
    const n=.62-r*.22,f=1.02-r*.32;
    for (let i=0;i<14;i++) {
      const a=i*Math.PI/7,b=(i+1)*Math.PI/7;
      const first=beam.vertices.length/9;
      vertex(beam.vertices,cross(near,n,a),lightColor,plain,.176+r*.115);
      vertex(beam.vertices,cross(near,n,b),lightColor,plain,.176+r*.115);
      vertex(beam.vertices,cross(far,f,b),lightColor,plain,.088);
      vertex(beam.vertices,cross(far,f,a),lightColor,plain,.088);
      beam.indices.push(first,first+1,first+2,first,first+2,first+3);
    }
  }
  const floorLight=group('sun',5,[1,-1.307,7.77],24);
  for (const [distance,opacity] of [[0,.28],[.7,.22],[1,0]]) for (const [x,z] of [[.19,7.07],[.33,8.11],[2.24,8.64],[1.98,7.17]]) {
    vertex(floorLight.vertices,[mix(1.20,x,distance),-1.30,mix(7.83,z,distance)],lightColor,plain,opacity);
  }
  for (let j=0;j<8;j++) {
    const base=Math.floor(j/4)*4, n=base+(j+1)%4;
    floorLight.indices.push(j,n,j+4,n,n+4,j+4);
  }
}

function cloudSilhouette(seed) {
  const rng=randomGenerator(seed);
  // Sample and merge eight irregular lobes, then extract their exterior.
  const puffs=[];
  for (let i=0;i<12;i++) {
    const a=i*.966, spread=i===0?0:.34+rng()*.71;
    puffs.push({x:Math.sin(a)*spread,y:rng()*.74-.17,z:Math.cos(a)*spread*.73,
      w:.34+rng()*.47,h:.28+rng()*.49,d:.43+rng()*.32});
  }
  const N=15, points=[], values=[];
  const field=p=>{
    let amount=0;
    for (const q of puffs) {
      const a=(p[0]-q.x)/q.w,b=(p[1]-q.y)/q.h,c=(p[2]-q.z)/q.d;
      const r=(a*a+b*b+c*c)*.64;
      if (r<1) amount+=(1-r)**3;
    }
    return amount-.23;
  };
  for (let k=0;k<N;k++) for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
    const p=[-1.8+3.6*i/(N-1),-.95+2.4*j/(N-1),-1.7+3.4*k/(N-1)];
    points.push(p);values.push(field(p));
  }
  const faces=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
  const vertices=[],indices=[],lookup=new Map();
  function intersection(a,b) {
    const key=a<b ? a+':'+b : b+':'+a;
    if (!lookup.has(key)) {
      const p=lerp(points[a],points[b],values[a]/(values[a]-values[b]));
      const d=.018;
      const n=unit(p.map((v,i)=>field(p.map((x,j)=>x-(i===j?d:0)))-field(p.map((x,j)=>x+(i===j?d:0)))));
      lookup.set(key,vertices.length);vertices.push([p,n]);
    }
    return lookup.get(key);
  }
  function triangle(a,b,c) {
    const A=vertices[a][0], B=vertices[b][0], C=vertices[c][0];
    const u=B.map((v,i)=>v-A[i]), w=C.map((v,i)=>v-A[i]);
    const facing=dot([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],vertices[a][1]);
    if (facing>0) indices.push(a,b,c);
    else indices.push(a,c,b);
  }
  for (let k=0;k<N-1;k++) for (let j=0;j<N-1;j++) for (let i=0;i<N-1;i++) {
    const b=(k*N+j)*N+i,t=b+N*N;
    const corners=[b,b+1,b+N+1,b+N,t,t+1,t+N+1,t+N];
    if (corners.every(i=>values[i]<0)||corners.every(i=>values[i]>=0)) continue;
    for (const tetrahedron of faces) {
      const v=tetrahedron.map(i=>corners[i]);
      const inside=v.filter(i=>values[i]>=0),outside=v.filter(i=>values[i]<0);
      if (!inside.length||!outside.length) continue;
      if (inside.length===1||outside.length===1) {
        const [single,others]=inside.length===1?[inside[0],outside]:[outside[0],inside];
        triangle(...others.map(i=>intersection(single,i)));
      } else {
        const [a,b]=inside,[c,d]=outside;
        const w=intersection(a,c),x=intersection(a,d),y=intersection(b,c),z=intersection(b,d);
        triangle(w,x,y);triangle(y,x,z);
      }
    }
  }
  return {vertices,indices};
}
function clouds() {
  const forms=[0x5167381,0x578ecc,0x77fe891].map(cloudSilhouette);
  const puffs=[[-19.8,14.55,-8.1,7.2,3.65,6.8],[-34,14.90,-12,10.2,3.72,7.82],[-19,15.15,3.5,8.96,3.33,7.1],
    [-4.87,15.82,2.0,10,3.06,8.9],[-1.17,15.68,-13.74,10.75,3.42,8.63],[-23.17,16.71,16.7,12.2,3.38,9.8],
    [-33.2,16.64,27.5,11.1,3.1,10.8],[2.84,17.8,38.84,12.05,3.28,10.66],[18.23,18.61,8.2,12.62,4.02,9.92],
    [26.25,18.32,31.6,14.15,3.14,10.96],[-43.0,19.2,8.91,15.2,4.10,11.8],[-1.29,21.4,58.8,15.81,4.39,12.65],
    [29.34,22.3,55.47,16.91,5.02,11.07],[45.35,21.21,-10.59,18.81,5.67,14.19],[-47,21,43.9,16.1,4.18,11.6],
    [-61,19.4,69.81,16.8,5.18,14.95],[57.5,25.8,49.63,18.1,4.56,13.6],[-18.9,28.9,91.19,19.64,5.87,19.3],
    [26.3,27.39,92.09,19.94,5.14,16.8],[-45,5,144,21,6.7,25],[70,14,129,22,8.4,18],[-64,22,-69,21.5,6.2,17.3]];
  for (const [i,[x,y,z,sx,sy,sz]] of puffs.entries()) {
    const shape=forms[i%forms.length], verts=[];
    const bottom=rgb(0x9db6de), top=rgb(0xfff8eb);
    for (const [p,n] of shape.vertices) {
      const glow=smooth(-.55,1.0,dot(n,unit([-.68,.74,-.39])));
      const tint=lerp(bottom,top,.09+.53*glow+.38*smooth(-.48,.48,p[1]));
      const surface=unit([n[0]/sx,n[1]/sy,n[2]/sz]);
      const fold=surface.map(v=>v/surface.reduce((sum,a)=>sum+Math.abs(a),0));
      const oct=fold[2]<0?[(1-Math.abs(fold[1]))*Math.sign(fold[0]),(1-Math.abs(fold[0]))*Math.sign(fold[1])]:fold;
      vertex(verts,[x+p[0]*sx,y+p[1]*sy,z+p[2]*sz],tint,oct.slice(0,2).map(v=>.5+.5*v));
    }
    addPart({vertices:verts,indices:shape.indices},'cloud',3,[x,y,z],{cell:8});
  }
}

function pack(simplifier) {
  const vertexData=[],indexData=[],ranges=[];
  let vertexSize=0,indexSize=0;
  for (const {region,mode,range,vertices,indices} of batches.values()) {
    if (!indices.length) continue;
    if (vertices.length/9>=65535) throw Error(`${region} exceeds a 16-bit mesh batch`);
    // Repeated panel corners share the same packed vertex bytes.
    const compact=[], dedupe=new Map(), remap=[];
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for (let i=0;i<vertices.length;i+=9) {
      const v=vertices.slice(i,i+9);
      for (let j=0;j<3;j++) {low[j]=Math.min(low[j],v[j]);high[j]=Math.max(high[j],v[j]);}
      const p=v.slice(0,3).map(v=>Math.round(v*128));
      if (p.some(v=>Math.abs(v)>32767)) throw Error(`Out of bounds vertex in ${region}`);
      const color=v.slice(3,7).map(v=>Math.round(clamp(v)*255));
      const uv=v.slice(7).map(v=>Math.round(clamp(v)*65535));
      const values=[...p,...color,...uv];
      const key=values.join(',');
      if (!dedupe.has(key)) {dedupe.set(key,compact.length);compact.push(values);}
      remap.push(dedupe.get(key));
    }
    const vb=Buffer.alloc(compact.length*16);
    const full=indices.map(id=>remap[id]);
    const shapes=Float32Array.from(compact.flatMap(v=>v.slice(0,3).map(x=>x/128)));
    const shading=Float32Array.from(compact.flatMap(v=>v.slice(3,9).map((x,i)=>x/(i<4?255:65535))));
    const budget=region==='cloud'?.23:region==='forest'?.15:region==='flora'?.14:region==='town'?.11:region==='workshop'?.19:region==='castle'?.33:region==='home'?.17:1;
    const target=Math.max(18,Math.floor(full.length*budget/3)*3);
    let detail=[];
    if (budget<1 && full.length>target*1.35 && mode<4) {
      const current=Uint32Array.from(full);
      const [coarse]=simplifier.simplifyWithAttributes(current,shapes,3,shading,6,
        [.26,.26,.26,.20,.30,.30],null,target,region==='cloud'?.085:.12,['Permissive']);
      detail=(region==='town'||region==='workshop'||coarse.length<=target*1.68) ? coarse :
        simplifier.simplifySloppy(current,shapes,3,null,target,region==='cloud'?.085:.155)[0];
      if (detail.length<9 || detail.length>full.length*.79) detail=[];
    }
    const ib=Buffer.alloc((full.length+detail.length)*2);
    for (let i=0;i<compact.length;i++) {
      const p=compact[i], offset=i*16;
      for (let j=0;j<3;j++) vb.writeInt16LE(p[j],offset+j*2);
      for (let j=0;j<4;j++) vb[offset+6+j]=p[3+j];
      vb.writeUInt16LE(p[7],offset+10);vb.writeUInt16LE(p[8],offset+12);
    }
    full.forEach((id,i)=>ib.writeUInt16LE(id,i*2));
    detail.forEach((id,i)=>ib.writeUInt16LE(id,(full.length+i)*2));
    const center=lerp(low,high,.5);
    const radius=Math.hypot(...high.map((v,i)=>v-center[i]))+.03;
    const extents=high.map((v,i)=>+(v-center[i]+.08).toFixed(3));
    ranges.push({region,mode,range,extents,v:vertexSize,i:indexSize,count:full.length,lod:detail.length,c:center.map(v=>+v.toFixed(3)),r:+radius.toFixed(3)});
    vertexSize+=vb.length;indexSize+=ib.length;vertexData.push(vb);indexData.push(ib);
  }
  const meta=Buffer.from(JSON.stringify({vertexSize,indexSize,batches:ranges}));
  const header=Buffer.alloc((8+meta.length+3)&~3);
  header.writeUInt32LE(0x31574b,0);header.writeUInt32LE(meta.length,4);meta.copy(header,8);
  const file=Buffer.concat([header,...vertexData,...indexData]);
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'world.bin.gz'),zlib.gzipSync(file,{level:9}));
  fs.copyFileSync(path.join(input,'atlas.webp'),path.join(output,'atlas.webp'));
  console.log(`${ranges.length} batches, ${indexSize/6} triangles, ${vertexSize/16} packed vertices`);
}

const budgets={timberHome:.61,timberInn:.62,storyCottage:.56,castleGate:.73,forgeExterior:.54,studyExterior:.64,chandelier:.53,oak:.63,birch:.62,pine:.36,wagon:.48,crossFence:.62,flower:.52,fern:.54,grass:.44,rock:.39,
  shelf:.51,chair:.66,candles:.53,jar:.62,workbench:.50,stool:.53,
  stall:.61,banner:.57,barrel:.66,fountain:.61};
async function simplifyModels() {
  const module=process.env.KINGDOM_MESHOPT ? pathToFileURL(process.env.KINGDOM_MESHOPT).href : 'meshoptimizer';
  const {MeshoptSimplifier}=await import(module);
  await MeshoptSimplifier.ready;
  for (const [name,ratio] of Object.entries(budgets)) for (const part of models[name].parts) {
    const target=Math.max(36,Math.floor(part.indices.length/3*ratio)*3);
    if (target>=part.indices.length) continue;
    const data=new Float32Array(part.vertices), attributes=new Float32Array(data.length/11*5);
    for (let i=0;i<data.length/11;i++) {
      attributes.set(data.subarray(i*11+3,i*11+6),i*5);
      attributes.set(data.subarray(i*11+9,i*11+11),i*5+3);
    }
    const [indices]=MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(part.indices),data,11,attributes,5,
      [.075,.075,.075,1.2,1.2],null,target,.042,['Permissive']);
    const [remap,count]=MeshoptSimplifier.compactMesh(indices);
    const flat=new Float32Array(count*11);
    remap.forEach((n,i)=>{if (n<count) flat.set(data.subarray(i*11,i*11+11),n*11);});
    part.vertices=flat;part.indices=indices;
  }
  return MeshoptSimplifier;
}
(async()=>{
  const simplify=await simplifyModels();
  countryside();riverAndRoad();streets();castle();flora();study();clouds();pack(simplify);
})().catch(error=>{console.error(error);process.exitCode=1;});
