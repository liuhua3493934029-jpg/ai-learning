import {buildDesert} from './desert.js';
import {buildVolcano} from './volcano.js';
import {buildPolar} from './polar.js';
import {buildCanal} from './canal.js';
import {buildKingdom} from './story-kingdom.js';
import {buildFutureCity,buildLanding} from './future-city.js';
// Tiny Planet II — original architectural silhouettes, 1 unit ≈ 5.7° on the surface.
// Same radial frame as Tidepost. Nothing creates a render loop, global cache or light.
// Each district owns two baked vertex-colour meshes: outline and removable ornament.
export function buildLandmarks(T, group, regions, {load=1,sampleRadius,story=false,railLines,living=false}={}) {
  const pieces=[], π=Math.PI,τ=2*π, rad=π/180, {sin,cos,abs}=Math;
  const density=Math.max(1,Math.min(3,Math.round(+load)||1));
  const S=new T.MeshLambertMaterial({vertexColors:true}), V=T.Vector3;
  const beige=0xffeac2, gold=0xffbb3d,red=0xd64834,ink=0x24374a,slate=0x315b73,wood=0x90513a,white=0xfff9e8,teal=0x278b8d,cyan=0x66f6eb;
  const defs={kingdom:'童话王国',east:'东方古镇',future:'未来都市',desert:'沙漠文明',volcano:'火山禁区',polar:'极地雪境'};
  const palette=new Map(),cache=new Map();
  const shape=(id,make)=>{if(!cache.has(id))cache.set(id,make());return cache.get(id)};
  const b=shape('b',()=>new T.BoxGeometry(1,1,1)), stone=shape('i',()=>new T.IcosahedronGeometry(.5,0));
  const p=new V(),n=new V(),pos=new V(),s=new V(),m=new T.Matrix4(),q=new T.Quaternion(),nm=new T.Matrix3(),f=new T.Matrix4();
  const up=new V(0,1,0),qAxis=new T.Quaternion(),tmp=new T.Matrix4(),angle=new T.Euler();
  const xyz=(l,a)=>new V(sin(l*rad)*cos(a*rad),sin(a*rad),cos(l*rad)*cos(a*rad));
  const batch=()=>({position:[],normal:[],color:[],index:[]});
  const future=regions.find(r=>r.id==='future');
  if(future)defs['future-pier']='西岸轮渡站';
  for(const zone of future?[...regions,{...future,id:'future-pier',name:'西岸轮渡站'}]:regions){
    const id=defs[zone.id]?zone.id:Object.keys(defs).find(k=>defs[k]===zone.name);
    if(!id)continue;
    const {lon,lat}=zone,U=xyz(lon,lat),E=new V(cos(lon*rad),0,-sin(lon*rad)),Z=new V().crossVectors(E,U);
    const root=new T.Group();root.name=zone.name;group.add(root);
    const hi=batch(),lo=batch();let a=lo;
    let seed=413519+id.charCodeAt(0)*1167;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const pick=x=>x[Math.floor(rnd()*x.length)];
    function detail(fn){const hold=a;a=hi;fn();a=hold;}
    function at(x=0,z=0,yaw=0,lift=0,fixedRadius){
      const u=U.clone().multiplyScalar(10.18).addScaledVector(E,x).addScaledVector(Z,z).normalize();
      const south=new V().crossVectors(E,u).normalize(),east=new V().crossVectors(u,south);
      const radius=sampleRadius?.(Math.atan2(u.x,u.z)/rad,Math.asin(Math.min(1,Math.max(-1,u.y)))/rad)??10.181;
      f.makeBasis(east,u,south).multiply(tmp.makeRotationY(yaw)).setPosition(u.multiplyScalar((fixedRadius??radius)+lift));
    }
    function draw(g,c,x,y,z,w,h,d,rot){
      if(!palette.has(c))palette.set(c,new T.Color(c));
      const C=palette.get(c),A=g.attributes,base=a.position.length/3;
      if(rot)tmp.compose(pos.set(x,y,z),rot,s.set(w,h,d));
      else tmp.makeScale(w,h,d).setPosition(x,y,z);
      m.multiplyMatrices(f,tmp);nm.getNormalMatrix(m);
      for(let i=0;i<A.position.count;i++){
        p.fromBufferAttribute(A.position,i).applyMatrix4(m);
        n.fromBufferAttribute(A.normal,i).applyNormalMatrix(nm);
        const k=(1-.16*Math.max(0,.5-A.position.getY(i)))*(id.startsWith('future')?1.38:id==='east'&&story?1.19:id==='polar'&&story?1.31:id==='desert'&&story?1.28:id==='volcano'&&story?1.3:1);
        a.position.push(p.x,p.y,p.z);a.normal.push(n.x,n.y,n.z);a.color.push(C.r*k,C.g*k,C.b*k);
      }
      if(g.index){const I=g.index.array;for(let i=0;i<I.length;i++)a.index.push(base+I[i])}
      else for(let i=0;i<A.position.count;i++)a.index.push(base+i);
    }
    const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>draw(b,c,x,y,z,w,h,d,(rx||ry||rz)?q.setFromEuler(angle.set(rx,ry,rz)):null);
    const peb=(c,x,y,z,w,h,d)=>draw(stone,c,x,y,z,w,h,d);
    function drum(c,x,y,z,r,h,ratio=1,k=8,yaw=0){
      draw(shape('dr'+k+':'+ratio+':'+yaw,()=>new T.CylinderGeometry(ratio,1,1,k,1,false,yaw)),c,x,y,z,r,h,r);
    }
    // Baked contact tone, 8 triangles per plot. Does not add shadow passes.
    function footprint(c,width,depth,height=.009){
      const shape2=shape('contact',()=>new T.CircleGeometry(.5,8).rotateX(-π/2));
      draw(shape2,c,.013,height,.009,width,1,depth);
    }
    function beam(c,A,B,w,h=w){
      const dir=new V(...B).sub(new V(...A)),len=dir.length();
      draw(b,c,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,w,len,h,qAxis.setFromUnitVectors(up,dir.normalize()));
    }
    // Low triangular skirts hug the underlying sphere. No floating planar biome disks.
    function patch(c,r,depth,irregularity=0.1){
      const segs=28;
      for(let i=0;i<=segs;i++){
        const t=τ*i/segs,scale=(1+irregularity*(.62*sin(t*5)+.38*cos(t*8)));
        for(let j=0;j<5;j++){
          const R=r*j/4*scale,d=U.clone().multiplyScalar(10.18).addScaledVector(E,R*sin(t)).addScaledVector(Z,R*cos(t)).normalize();
          const tint=new T.Color(c).multiplyScalar(.985+.06*sin(t*4+j*2)),start=a.position.length/3;
          a.color.push(tint.r,tint.g,tint.b);a.normal.push(d.x,d.y,d.z);
          const v=d.multiplyScalar(10.181+(j===4?.005:depth));a.position.push(v.x,v.y,v.z);
          if(i&&j){const h=start;if(j>1)a.index.push(h-6,h-5,h-1);a.index.push(h-5,h,h-1)}
        }
      }
    }
    function turret(x,z,r,H){
      drum(beige,x,H/2,z,r,H,.94,10);drum(white,x,H-.02,z,r*1.14,.095,1,10);
      drum(0x26588f,x,H+r*1.25,z,r*1.24,r*2.65,.04,10);
      peb(gold,x,H+r*2.6,z,.088,.118,.088);
      detail(()=>{for(let i=0;i<5;i++){
        const t=τ*i/5;box(slate,x+sin(t)*r*.928,H*.68,z+cos(t)*r*.928,r*.27,H*.21,.019,0,t);
      }});
    }
    function chalet(W,H,roof,body){
      box(body,0,H*.49,0,W,H,W*.75);
      for(const i of [-1,1])box(roof,0,H+.103*W,i*.225*W,W*1.11,.055,W*.58,i*.55);
      detail(()=>{
        box(wood,W*.29,H+.10*W,.03,W*.12,H*.8,W*.155);
        box(ink,0,H*.29,W*.382,W*.21,H*.61,.02);
        for(const i of [-1,1])box(0xffd667,i*W*.30,H*.56,.0,W*.15,H*.315,W*.78);
      });
    }
    function mill(x,z){
      at(x,z,-.23);footprint(0x689669,.59,.53);drum(white,0,.263,0,.228,.574,.65);drum(red,0,.648,0,.209,.258,.05);
      for(let j=0;j<4;j++){
        const t=.4+j*π/2;
        box(wood,-sin(t)*.237,.522+cos(t)*.237,.194,.026,.482,.023,0,0,t);
        box(0xffeec0,-sin(t)*.316+.037*cos(t),.522+cos(t)*.316+.037*sin(t),.201,.085,.285,.019,0,0,t);
      }
      peb(gold,0,.522,.234,.112,.11,.115);
    }
    function pagoda(N,r,scale){
      box(0xa59a87,0,.035,0,r*1.86,.125,r*1.86);
      for(let i=0;i<N;i++){
        const y=.07+i*.327*scale,w=r*(1-i*.075);
        box(beige,0,y+.135*scale,0,w*1.22,.287*scale,w*1.22);
        for(const j of [-1,1])for(const k of [-1,1])box(red,w*j*.592,y+.135*scale,w*k*.592,.056,.29*scale,.056);
        box(red,0,y+.253*scale,0,w*1.60,.066*scale,w*1.60);
        drum(story?0x34787a:0x174f58,0,y+.333*scale,0,w*1.42,.194*scale,.43,4,π/4);
        detail(()=>{
          for(const j of [-1,1]){
            box(ink,w*j*.245,y+.129*scale,0,w*.24,.165*scale,w*1.238);
            box(ink,0,y+.129*scale,w*j*.245,w*1.238,.165*scale,w*.24);
            for(const k of [-1,1]){
              beam(slate,[j*w*.67,y+.302*scale,k*w*.67],[j*w*1.067,y+.363*scale,k*w*1.067],.044);
              peb(gold,j*w*.918,y+.24*scale,k*w*.918,.071,.116,.071);
            }
          }
        });
      }
      const top=.07+N*.327*scale;
      drum(gold,0,top+.17*scale,0,.037,.31*scale,.14);peb(gold,0,top+.307*scale,0,.085,.099,.085);
    }
    function rotor(x,y,z,build){
      const old=a,origin=f.clone();
      a=batch();f.identity();build();
      const part=bake(a,'turning sails');
      part.applyMatrix4(origin.clone().multiply(tmp.makeTranslation(x,y,z)));
      f.copy(origin);a=old;return part;
    }
    if(id==='kingdom'&&story){
      buildKingdom({T,root,box,at,drum,peb,footprint,beam,detail,rotor,pick,rnd,patch});
    } else if(id==='kingdom'){
      at();drum(0x92ac99,0,.036,0,.813,.178,.9,12);
      box(beige,0,.437,0,.906,.727,.744);box(red,0,.705,0,.99,.098,.82);
      for(const i of [-1,1])for(const j of [-1,1])turret(i*.468,j*.373,.169,j<0?1.04:.791);
      turret(0,-.084,.274,1.305);
      box(red,.118,2.013,-.084,.225,.107,.018);
      box(white,0,.316,.423,.386,.551,.153);
      box(wood,0,.205,.506,.216,.354,.03);
      detail(()=>{
        for(let i=-3;i<=3;i++)box(white,i*.119,.794,.372,.064,.143,.074);
        for(const i of [-1,1]){
          box(gold,i*.176,.416,.519,.058,.345,.029);
          for(const j of [-1,1])box(ink,i*.296,.52,j*.372,.085,.202,.024);
        }
      });
      mill(-1.032,.338);mill(1.146,-.342);
      for(let i=0;i<6;i++){at(.047*sin(i),.623+i*.163);box(0xd4ba88,0,.026,0,.289,.047,.18)}
    } else if(id==='east'&&story){
      buildCanal({root,box,at,drum,peb,footprint,beam,detail,rotor,pick,rnd,pagoda,draw,shape});
    } else if(id==='east'){
      at(-.212,-.39,.16);footprint(0x769e72,1.34,1.27);pagoda(4,.48,1.01);
      at(.877,-.197,-.32);footprint(0x769e72,.873,.845);pagoda(2,.302,.88);
      for(let i=-8;i<=8;i++){
        const x=i*.178;at(x,.48+.078*cos(x*3),.21*sin(x*3));box(0x41bac6,0,.017,0,.219,.029,.398);
      }
      for(const side of [-1,1]){
        at(1.513*side,.413);
        drum(0x41bac6,0,.015,0,.319,.034,.98,12);
        drum(0x53c8cb,.029,.033,-.029,.206,.006,.99,9);
        detail(()=>{for(let k=-2;k<=2;k++){
          const x=.288*side*cos(k*.641),z=.288*sin(k*.641);
          peb(k%2?0x618478:0xa0a786,x,.059,z,.15,.14,.158);
        }});
      }
      at(0,.556);
      for(let i=-4;i<=4;i++){
        const z=.106*i,y=.16-.525*z*z;
        box(wood,0,y,z,.361,.073,.132,z);
        for(const s of [-1,1]){
          box(red,s*.178,y+.107,z,.025,.181,.027);
          box(red,s*.178,y+.20,z,.041,.038,.139,z);
        }
      }
      at(.018,1.117);
      for(const i of [-1,1])box(red,i*.236,.235,0,.063,.49,.067);
      box(red,0,.361,0,.676,.052,.076);box(ink,0,.497,0,.788,.069,.119);
    } else if(id==='future'||id==='future-pier'){
      // Bake carriages once in the same radial coordinate frame as the viaduct.
      const carriage=fn=>{const hold=a,data=batch();a=data;at();fn();a=hold;return geometry(data)};
      const fn=id==='future'?buildFutureCity:buildLanding;
      fn({T,root,density,at,draw,box,peb,drum,beam,detail,footprint,patch,shape,carriage,axis:U,material:S});
    } else if(id==='polar'&&story&&railLines){
      buildPolar({living,at,draw,box,peb,drum,beam,detail,footprint,shape,pick,rnd,rails:railLines});
    } else if(id==='polar'){
      patch(0xc1e5ed,2.027,.022,.096);
      for(const [x,z,H,W] of [[0,-.37,1.675,.654],[-.837,-.552,1.34,.52],[.797,-.244,1.187,.575],[-.57,.103,.937,.361]]){
        at(x,z);drum(0x7298ba,0,H*.266,0,W,H*.59,.49,7);
        drum(white,0,H*.754,0,W*.53,H*.495,.032,7);
      }
      for(let i=0;i<6;i++){
        at(.117+i*.159,.396+.229*sin(i*.681),i*.625);drum(i%2?0xa2dce9:0x54b2d5,0,.159,0,.115,.39+rnd()*.273,.815,5);
      }
    } else if(id==='desert'&&story){
      buildDesert({at,draw,box,peb,drum,beam,detail,footprint,shape,pick,rnd,rails:railLines});
    } else if(id==='volcano'&&story){
      buildVolcano({at,draw,box,peb,drum,beam,detail,footprint,shape,pick,rnd});
    } else if(id==='desert'){
      patch(0xe0ab65,2.074,.025,.101);
      for(const [x,z,H,W] of [[-.436,-.365,1.297,.919],[.415,-.615,.798,.546]]){
        at(x,z,.122);drum(0xf1b756,0,H/2,0,W,H,.008,4,π/4);drum(gold,0,H*.928,0,W*.168,H*.157,.015,4,π/4);
        detail(()=>{for(let j=0;j<3;j++)drum(0xcc8244,0,.073+j*.065,0,W*(1-j*.04),.069,.957,4,π/4)});
      }
      at(.676,.334,-.40);
      box(beige,0,.271,0,.644,.524,.553);drum(teal,0,.641,0,.29,.268,.42,12);
      for(const s of [-1,1]){drum(beige,s*.346,.421,.244,.094,.852,.81);drum(gold,s*.346,.949,.244,.1,.234,.058)}
      for(let j=-1;j<=1;j++)box(ink,.154*j,.181,.277,.097,.285,.032);
      at(-.388,.721);drum(0x21b5c4,0,.021,0,.406,.058,.99,14);
    } else {
      patch(0x6f5151,2.002,.026,.084);
      at();
      const basalt=0x47384a;
      drum(basalt,0,.594,0,1.215,1.412,.326,13);
      drum(0xff5b0c,0,1.312,0,.387,.037,.98,13);
      drum(0xffcb43,0,1.335,0,.231,.024,.95,12);
      for(let i=0;i<10;i++){
        const t=i*τ/10;peb(i%2?0x372f44:0x664751,.405*sin(t),1.275,.405*cos(t),.262,.224+rnd()*.094,.286);
      }
      detail(()=>{for(let j=0;j<17;j++){
        const t=τ*j/17+.1;
        peb(j%3===0?0xff8d32:0x774546,.342*sin(t),1.352,.342*cos(t),.099,.039,.043);
      }});
      for(const t of [0,2.29,4.27]){
        for(let i=0;i<13;i++){
          const xy=(j)=>{const d=.248+.108*j,s=t+.107*sin(.691*j);return [d*sin(s),Math.min(1.34,Math.max(.054-d*d/20.4,1.314-(d-.365)*1.73)),d*cos(s)]};
          beam(i%2?0xff571c:0xff8a18,xy(i),xy(i+1),.089);
        }
      }
    }
    // Spiral growth preserves every lower-tier plot when stress loads rise.
    const offset={kingdom:.482,east:.58,polar:.485,future:.601,volcano:.822,desert:.551}[id];
    for(let j=0;!id.startsWith('future')&&!(story&&(id==='kingdom'||id==='east'||id==='desert'||id==='volcano'||id==='polar'&&railLines))&&j<density;j++){
      const count=[12,18,24][j],r=[1.402,1.741,2.012][j];
      for(let i=0;i<count;i++){
        const t=(i+offset)*τ/count+j*.096, x=r*sin(t),z=r*cos(t);
        if(id==='kingdom'&&(j===0&&abs(x)>1.137||z>0&&abs(x)<.32))continue;
        if(id==='east'&&abs(z-.42)<.379)continue;

        const snowy=id==='polar', sandy=id==='desert',rocky=id==='volcano';
        at(x,z,t+(rnd()-.5)*.132,snowy||sandy||rocky?.015:0);
        const W=[.365,.286,.228][j],H=W*(.611+rnd()*.473);
        if(!rocky)footprint(snowy?0x88b4cc:sandy?0xbd884b:0x709b6b,W*1.43,W*1.22,snowy||sandy?.019:.009);
        if(id==='volcano'){
          for(let k=0;k<3;k++)drum(pick([0x503648,0x795253,0x362c44]),(k-1)*.079,.066,0,.067,.161+rnd()*.396,.97,6);
        }
        else if(i%3===0||id==='east'&&i%2===0){
          box(wood,0,.134,0,.044,.31,.039);
          if(id==='polar'||id==='kingdom'){
            drum(0x276052,0,.258,0,.143,.277,0,7);drum(id==='polar'?white:0x449666,0,.395,0,.102,.266,0,7);
          }else if(id==='desert'){
            for(let l=0;l<5;l++){const u=τ*l/5;box(0x618b54,.123*sin(u),.348,.123*cos(u),.079,.029,.271,-.081,u)}
          }else for(let l=0;l<4;l++)peb(pick([0xec6f92,0xffb2ad,0xf69ac6]),.094*sin(l*1.83),.273+.047*l,.085*cos(l*1.82),.291,.24,.265);
        }else if(id==='desert'){
          box(0xe8b774,0,H*.5,0,W,H,W*.827);box(beige,0,H,0,W*1.08,.04,W*.938);
          detail(()=>{for(let k=-1;k<=1;k++)box(slate,k*W*.303,H*.695,W*.411,W*.164,H*.246,.021)});
        }else if(id==='east'){
          box(white,0,H/2,0,W,H,W*.678);box(red,0,H*.824,0,W*1.054,.047,W*.821);
          drum(0x314456,0,H+.041,0,W*.83,.142,.393,4,π/4);
          detail(()=>{for(let k=-1;k<=1;k++)box(wood,k*W*.405,H/2,W*.346,.034,H,.031)});
        }else chalet(W,H,id==='polar'?white:pick([red,0x548ea2,0xe48c34]),id==='polar'?wood:beige);
      }
    }
    function geometry(data){
      const g=new T.BufferGeometry();
      for(const k of ['position','normal','color'])g.setAttribute(k,new T.Float32BufferAttribute(data[k],3));
      g.setIndex(data.index);g.computeBoundingSphere();
      return g;
    }
    function bake(data,name){
      const mesh=new T.Mesh(geometry(data),S);mesh.name=id+': '+name;root.add(mesh);return mesh;
    }
    const base=bake(lo,'silhouette'),details=bake(hi,'ornament');
    const center=U.clone().multiplyScalar(10.181);
    let boundRadius=0,maxRadius=0;
    for(const mesh of [base,details]){
      const position=mesh.geometry.attributes.position;
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i);boundRadius=Math.max(boundRadius,p.distanceTo(center));maxRadius=Math.max(maxRadius,p.length());
      }
    }
    pieces.push({root,lon,lat,id,center,boundRadius,base,details,maxRadius});
  }
  for(const g of cache.values())g.dispose();
  return {pieces,dispose(){for(const {root,base,details} of pieces){root.userData.disposeTransit?.();group.remove(root);base.geometry.dispose();details.geometry.dispose()} S.dispose()}};
}
