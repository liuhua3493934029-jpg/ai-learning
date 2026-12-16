// 星盘驿 • A sandstone caravanserai on the line from the west.
// Local +x east / +z south. Both ornament and silhouette bake into regional batches.
import * as T from './phase1/vendor/three.module.js';
import {sphereNormal} from './zones.js';
const {sin,cos,PI}=Math, TAU=PI*2;
const axis=sphereNormal(128,-47),east=sphereNormal(218,0),south=east.clone().cross(axis);
const normal=(x,z,v)=>v.copy(axis).multiplyScalar(10.18).addScaledVector(east,x).addScaledVector(south,z).normalize();
export function desertLook(u,out){
 return normal(-1.25+2.16*u, .75-1.41*u+.24*sin(PI*u*1.4),out);
}
export function desertLens(n,p,a){
 const s=T.MathUtils.smoothstep;
 return 1+.92*(1-s(a,.92,1.42))*s(n.dot(axis),.72,.985)*s(p,.824,1);
}

export function buildDesert({at,draw,box,peb,drum,beam,detail,footprint,shape,pick,rnd,rails}){
 // Warm ambient bounce: the sun is on the other side of the globe.
 const warm=(c,r=2.0,g=1.58,b=1.22)=>{const v=new T.Color(c);v.r*=r;v.g*=g;v.b*=b;return v;};
 const ivory=warm(0xffebba,1.63,1.42,1.18),ochre=warm(0xc46228),honey=warm(0xffb749),sand=warm(0xffce78),deep=0x83411c,
  tile=warm(0x039994,1,1.57,1.7),turquoise=warm(0x16d6bc,1,1.6,1.75),ink=0x113c50,blue=0x146983,red=warm(0xd53a23),gilt=warm(0xffc323,2.6,2.0,1);
 const point=new T.Vector3(),ahead=new T.Vector3();
 // Radial mesh for a scalloped apron that disappears into the ground at
 // the outermost ring. Rail radius is 10.22: the bed must stay below it.
 function skirt(key,tint,x,z,w,d,h,outer,warp){
  const g=shape('sand-'+key,()=>{
    const xyz=[],indices=[],N=54,M=9;
    for(let i=0;i<=N;i++){
     const t=i*TAU/N;
     for(let j=0;j<=M;j++){
       const r=(j/M)*(1+warp*(.58*sin(5*t)+.35*cos(8*t)+.26*cos(3*t)+.13*sin(13*t)));
       const u=r*cos(t);
       normal(x+w*(r*sin(t)+.17*u+.12*u*u),z+d*u,point).multiplyScalar(10.18+(j===M?outer:h));
       xyz.push(point.dot(east),point.dot(axis)-10.18,point.dot(south));
       const k=xyz.length/3-1;
       if(i&&j){indices.push(k-M-2,k-M-1,k);if(j>1)indices.push(k-M-2,k,k-1)}
     }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  });
  at(0,0,0,0,10.18);
  draw(g,tint,0,0,0,1,1,1);
 }
 skirt('apron',warm(0xf19e45),-.18,.005,3.34,2.95,.014,-.027,.137);
 skirt('basin',warm(0xffbe5b),-.03,.021,2.66,2.39,.025,.002,.097);
 // A long windward slope, sharp slip face, no floating flat strips.
 const strata=[warm(0xf9ad53),warm(0xffd879),warm(0xd97428),warm(0xe6923b)];
 function dune(x,z,yaw,w,d,h,k){
  const N=12, sections=[[-1,-.04],[-.57,.35],[.19,1],[.52,.55],[1,-.04]];
  const ridge=sections.map(([dz,dy])=>Array.from({length:N+1},(_,i)=>{
   const l=2*i/N-1,a=1-l*l,b=l*w,c=(dz*(a*.81+.19)+.65*l*l+.1*sin(5*l))*d;
   normal(x+b*cos(yaw)+c*sin(yaw),z+c*cos(yaw)-b*sin(yaw),point).multiplyScalar(10.189+h*dy*a*(1+.14*l));
   if(rails?.[2]?.clearBed){
    // Reserve only the short service cutting, not the whole western dune.
    const r=point.length();point.setLength(10.22);
    let d2=Infinity;for(const q of rails[2].samples)d2=Math.min(d2,q.distanceToSquared(point));
    const k=T.MathUtils.smoothstep(Math.sqrt(d2),.16,.43);
    point.setLength(T.MathUtils.lerp(Math.min(r,10.204),r,k));
   }
   return [point.dot(east),point.dot(axis)-10.18,point.dot(south)];
  }));
  for(let j=0;j<4;j++){
   const g=shape('dune'+k+'-'+j,()=>{
    const p=ridge[j].concat(ridge[j+1]).flat(),idx=[];
    for(let i=0;i<N;i++)idx.push(i,i+N+1,i+1,i+1,i+N+1,i+N+2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
   });
   draw(g,strata[j],0,0,0,1,1,1);
  }
 }
 [
  [-2.08,-1.01,.18,.83,.25,.34],[-.95,-2.13,.23,1.28,.46,.34],[.6,-2.18,-.27,1.2,.45,.52],
  [1.76,-1.75,-.66,.75,.37,.34],[2.42,-.52,-1.08,1.08,.52,.4],[2.31,.65,-1.3,.76,.41,.26],
  [1.85,1.43,.54,.59,.28,.14],[1.46,2.03,.47,1.25,.44,.27],
  [-.48,2.33,-.15,1.69,.46,.24],[-2.1,1.37,-.67,1.03,.41,.4],[-2.53,.13,1.1,.78,.39,.2]
 ].forEach((args,i)=>dune(...args,i));
 // Shallow blue-green spring.
 at(-1.04,.77,-.28);
 const lens=shape('wadi',()=>new T.CircleGeometry(.5,22).rotateX(-PI/2));
 draw(lens,ochre,0,.036,0,1.65,1,1.21);
 draw(lens,ivory,0,.04,.015,1.54,1,1.16);
 draw(lens,warm(0x46e7ca),0,.045,.025,1.46,1,1.083);
 draw(lens,turquoise,-.078,.049,.013,1.17,1,.91);
 draw(lens,warm(0x087f96,1,1.76,2),-.145,.053,.006,.89,1,.71);
 detail(()=>{
  for(const [x,z,w] of [[-.35,.08,.17],[-.22,.14,.12],[.12,-.22,.23],[.16,-.16,.1],[-.27,-.09,.08]])
   box(0x75ffdc,x,.062,z,w,.008,.018);
  for(let i=0;i<9;i++){
   const t=i*TAU/9;
   peb(pick([ochre,sand,honey]),.733*cos(t),.075,.534*sin(t),.18,.108+rnd()*.08,.146);
  }
 });
 // Folded, ridged leaves instead of flat sticks.
 const frond=shape('desert-frond',()=>{
  const g=new T.BufferGeometry();
  const xyz=[0,0,0,-.22,.20,.39,0,.35,.43,.22,.20,.39,-.15,.08,.73,0,.18,.75,.15,.08,.73,0,-.22,1];
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex([0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6]);g.computeVertexNormals();return g;
 });
 const greens=[warm(0x649b25),warm(0x279955),warm(0xaaba33)];
 const rot=new T.Quaternion(),euler=new T.Euler();
 function palm(x,z,h,r){
  at(x,z,r);
  footprint(0xd28634,h*.44,h*.38,.033);
  beam(deep,[0,.006,0],[.082,h*.63,0],h*.116,h*.095);
  beam(0xb45f2b,[.081,h*.595,0],[.083,h,0],h*.078);
  for(let i=0;i<7;i++){
    rot.setFromEuler(euler.set(-.15*cos(i*4),TAU*i/7,0,'YXZ'));
    const a=i%3===2?.54:.437;
    draw(frond,greens[i%3],.083,h,0,h*a,h*.47,h*a,rot);
  }
  detail(()=>{
    for(const s of [-1,1])peb(0xc54414,.082+.057*s,h-.061,.046,.075,.117,.081);
    for(let i=1;i<=3;i++)box(0xe19333,.128*i/4,h*.177*i,0,.13*h,.046*h,.115*h);
  });
 }
 [[-1.82,.81,.76,-1.84],[-1.67,1.19,.53,.42],[-1.69,.18,.68,.03],[-.6,1.29,.5,2.5],
 [-.336,.677,.72,.2],[.593,1.18,.52,2.19],[1.82,.86,.77,1.25],[1.67,-.61,.63,2.15],[-1.907,-.16,.41,.51]].forEach(a=>palm(...a));
 // Weathered sandstone monuments with paired stairs and capstones.
 function pyramid(x,z,s,a){
  at(x,z,a);
  footprint(0xbd6828,1.63*s,1.45*s,.035);
  for(let j=0;j<6;j++){
   const w=.823-.108*j;
   drum(j%2?strata[3]:honey,0,(.117+j*.182)*s,0,w*s,.19*s,(w-.078)/w,4,PI/4);
   drum(j===5?tile:ochre,0,(.205+j*.182)*s,0,(w-.065)*s,.024*s,1,4,PI/4);
  }
  drum(gilt,0,1.234*s,0,.224*s,.29*s,0,4,PI/4);
  detail(()=>{
   for(let j=0;j<12;j++){
    const z=.713-j*.047;
    box(j%3===0?ivory:sand,0,(.053+.086*j)*s,z*s,.194*s,.103*s,.103*s);
   }
   for(const sign of [-1,1])beam(ochre,[sign*.107*s,.052*s,.77*s],[sign*.107*s,1.11*s,.174*s],.047*s);
  });
 }
 pyramid(-.958,-1.24,.947,.11);pyramid(-1.787,-1.63,.539,-.052);
 // The observatory: sandstone terraces, a glazed azimuth band, an open brass
 // armillary with inclined orbits. The hole stays open from both sides.
 at(.592,-.91,-.19);
 footprint(0xc67529,1.87,1.71,.041);
 drum(ochre,0,.096,0,.885,.192,.964,8,PI/8);
 drum(sand,0,.243,0,.81,.138,.971,8,PI/8);
 drum(tile,0,.336,0,.755,.063,1,8,PI/8);
 drum(ivory,0,.392,0,.805,.052,.989,8,PI/8);
 drum(0xad5123,0,.581,0,.418,.38,1,8,PI/8);
 for(let i=0;i<8;i++){
   const a=i*PI/4+PI/8,x=.578*cos(a),z=.578*sin(a);
   drum(sand,x,.612,z,.091,.426,.89,6);drum(honey,x,.804,z,.124,.081,1,6);
   detail(()=>{
    drum(tile,x,.473,z,.104,.061,1,6);drum(gilt,x,.757,z,.1,.048,1,6);
    for(let j=0;j<2;j++){
      const t=a+j*PI/8;
      box(ochre,.505*cos(t),.979,.505*sin(t),.048,.074,.056,0,-t);
    }
   });
 }
 drum(ochre,0,.868,0,.72,.091,1.05,12);
 drum(gilt,0,.937,0,.763,.063,1,12);
 drum(blue,0,1.002,0,.566,.086,.948,16);
 drum(turquoise,0,1.062,0,.42,.068,.83,12);
 const ring=shape('desert-bronze',()=>new T.TorusGeometry(1,.074,5,32));
 const sun=shape('desert-sun',()=>new T.IcosahedronGeometry(.196,1));
 draw(ring,gilt,0,1.565,0,.557,.557,.557,rot.setFromEuler(euler.set(-.18,.12,.114)));
 draw(ring,ochre,0,1.565,0,.517,.517,.517,rot.setFromEuler(euler.set(.81,-.92,.08)));
 draw(sun,warm(0xffae18,3,2,1),0,1.565,0,1,1,1);
 beam(gilt,[-.313,1.116,-.071],[.313,2.013,.071],.032);
 detail(()=>{
   draw(ring,turquoise,0,1.565,0,.442,.442,.442,rot.setFromEuler(euler.set(-1.08,.17,.08)));
   for(let j=0;j<8;j++){
    const a=j*TAU/8;
    peb(ivory,.546*cos(a),1.565+.533*sin(a),-.09*sin(a)-.069*cos(a),.109,.1,.109);
   }
   for(let j=0;j<5;j++)box(j%2?sand:honey,0,.069+j*.07,.991-j*.072,.348,.097,.119);
 });
 // Arched colonnades with open spandrels.
 const arch=shape('desert-arch',()=>{
  const s=new T.Shape();
  s.moveTo(-.5,0);s.lineTo(-.5,.51);s.lineTo(.5,.51);s.lineTo(.5,0);
  s.lineTo(.414,0);s.absarc(0,0,.414,0,PI,false);s.lineTo(-.5,0);
  return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:5}).translate(0,0,-.5);
 });
 function gallery(x,z,a,w,count){
  at(x,z,a);
  const left=-w*count*.5;
  for(let i=0;i<count;i++){
    const px=left+w*i;
    draw(arch,i%2===0?sand:honey,px+.5*w,.354,0,w,w,.151);
    detail(()=>{
      box(red,px+.5*w,.37+w*.421,0,.064,.059,.17);
      box(0xbd5829,px+.5*w,.362+w*.51,0,w,.023,.177);
    });
  }
  for(let i=0;i<=count;i++){
    const px=left+w*i;
    box(sand,px,.18,0,.086,.379,.126);
    box(ivory,px,.333,0,.11,.057,.159);
    detail(()=>box(ochre,px,.07,0,.123,.12,.16));
  }
 }
 gallery(-.733,-.58,-.245,.405,3);
 gallery(1.247,.124,-1.375,.385,3);
 // The platform runs alongside the real rail spline; cross-ties are made from
 // its local tangent, so the line stays continuous without a second train.
 const route=rails?.find(r=>r.samples.at(-1).clone().normalize().dot(axis)>.9999999);
 if(route){
   function track(d){
     const u=1-d/route.len;
     route.point(u,point);route.point(u+.001,ahead);ahead.sub(point);
     const x=10.18*point.dot(east)/point.dot(axis),z=10.18*point.dot(south)/point.dot(axis);
     at(x,z,-Math.atan2(ahead.dot(south),ahead.dot(east)));
   }
   for(let i=0;i<6;i++){
     track(.097+.17*i);
     box(ochre,0,.057,-.259,.172,.097,.245);
     box(ivory,0,.11,-.259,.173,.03,.252);
   }
   detail(()=>{
    for(let i=0;i<29;i++){
     track(.061+.117*i);box(deep,0,.031,0,.049,.013,.223);
     for(const sign of [-1,1])box(ink,0,.041,.066*sign,.13,.016,.016);
    }
    for(const d of [.212,.506,.875]){track(d);box(red,0,.181,-.198,.076,.107,.068);box(ivory,0,.24,-.198,.087,.02,.079);}
    track(.121);box(deep,.306,.093,0,.044,.14,.223);box(red,.306,.169,0,.057,.054,.258);
   });
 }
 // Limewashed houses and spice stalls around the sun mosaic.
 function house(x,z,yaw,w,h,d,dome,c){
   at(x,z,yaw);
   footprint(0xbd6828,w*1.34,d*1.48,.035);
   box(c,0,h*.5,0,w,h,d);
   box(ivory,0,h,0,w+.04,.056,d+.04);
   if(dome){
    drum(tile,0,h+.061,0,d*.437,.094,1,12);
    draw(shape('sanctum',()=>new T.SphereGeometry(1,12,5,0,TAU,0,PI/2)),dome,0,h+.099,0,.46*d,.435*d,.46*d);
    drum(gilt,0,h+.117+.486*d,0,.021,.15,.63,6);
   }
   detail(()=>{
    box(ink,0,h*.295,d*.5,.187*w,h*.588,.028);
    for(const sign of [-1,1]){
      box(blue,sign*.293*w,h*.642,0,.148*w,.156*h,d+.016);
      box(tile,sign*(.5*w+.004),h*.63,0,.018,.276*h,d*.436);
    }
    if(!dome){
      for(const side of [-1,1])box(sand,0,h+.052,.47*side*d,w,.064,.047);
      box(red,.114,h+.077,-.07,.119,.141,.093);
    }
   });
 }
 house(1.706,-.128,-1.29,.633,.698,.534,turquoise,ivory);
 house(1.625,.456,-1.33,.41,.427,.462,0,honey);
 house(.977,1.031,-2.961,.693,.383,.458,tile,ivory);
 house(.342,1.664,2.885,.594,.289,.456,0,honey);
 house(-.186,1.617,2.932,.423,.327,.471,0,ivory);
 house(1.511,-1.09,-.27,.461,.318,.391,tile,sand);
 at(.466,.556);
 drum(ochre,0,.032,0,.423,.023,1,16);
 drum(ivory,0,.049,0,.375,.016,1,16);
 drum(tile,0,.065,0,.226,.019,1,12);
 detail(()=>{
   for(let i=0;i<8;i++){
    const t=i*PI/4;
    box(i%2?blue:gilt,.213*sin(t),.079,.213*cos(t),.054,.016,.192,0,t);
   }
   drum(gilt,0,.08,0,.088,.025,1,8);
   for(let i=0;i<=10;i++){
    at(i*.134-.54,.317+.795*i/10,.44);
    footprint(0xeba858,.13,.1,.032);
   }
   for(const [x,z,t,c] of [[.297,1.296,2.98,red],[.961,.714,-2.97,blue],[1.026,.107,-1.33,red]]){
     at(x,z,t);
     for(const sign of [-1,1])box(deep,.173*sign,.119,.14,.019,.211,.019);
     for(let i=-2;i<=2;i++)box(i%2?ivory:c,i*.077,.262,.026,.076,.023,.349,.226);
     box(ochre,0,.079,.083,.34,.106,.135);
     for(let i=-1;i<=1;i++)peb([red,gilt,0x9cbd47][i+1],i*.109,.149,.094,.112,.086,.112);
   }
 });
}
