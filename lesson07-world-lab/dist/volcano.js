// Ember Cape • a continuous lava lake, three spillways and a cliff mail station.
// Local east +x, south +z. All facets enter the existing two landmark batches.
import * as T from './phase1/vendor/three.module.js';
import {sphereNormal} from './zones.js';
const {sin,cos,PI}=Math, R=10.18,axis=sphereNormal(-168,-32),east=sphereNormal(-78,0),south=east.clone().cross(axis);
const normal=(x,z,v)=>v.copy(axis).multiplyScalar(R).addScaledVector(east,x).addScaledVector(south,z).normalize();
export function volcanoLook(u,out){
  // Arc from the landing pad to the pool, then follow the bend out to sea.
  const along=T.MathUtils.smoothstep(u,.49,1);
  return normal(-1.69+2.76*u,1.64-2.37*sin(PI*u)+1.12*along,out);
}
export function volcanoLens(n,p,a){
  const s=T.MathUtils.smoothstep;
  return 1+.89*(1-s(a,.92,1.42))*s(n.dot(axis),.72,.978)*s(p,.816,1);
}
export function buildVolcano({at,draw,box,peb,drum,beam,detail,shape,pick,rnd}){
  // Artist-tinted, linear colours keep the orange core readable under the
  // blue southern fill light. No light source, bloom or extra shader pass.
  const hot=(colour,gain=3)=>new T.Color(colour).multiplyScalar(gain);
  const rock=[0x54455a,0x634755,0x463d54,0x726277,0x5d526a].map(c=>hot(c,2.27)),
    coal=[0x43344b,0x42344b,0x51374b,0x673448].map(c=>hot(c,2.73)),clinker=[0xbd433c,0xa73535,0x964049].map(c=>hot(c,2.92)),
    cream=0xffedc7,glass=0x216776,brass=0xffac32,red=0xe7482d,iron=0x32405e,
    glow=[hot(0xff5510,6),hot(0xfa4011,6),hot(0xff6816,6)],
    heart=[hot(0xff9910,7.2),hot(0xffb723,7.2),hot(0xffaa15,7.2)],
    halo=[hot(0xff6e10),hot(0xff8621),hot(0xff771b)],
    toast=[hot(0xff4213),hot(0xff4908),hot(0xe94e0e)],
    light=hot(0xffc442,2.8);
  // Reuse one triangle buffer. The batching toolkit copies each facet immediately.
  const face=shape('ember-tri',()=>{
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9),3));return g;
  });
  function tri(c,a,b,d){
    const data=face.attributes.position.array;
    data.set(a);data.set(b,3);data.set(d,6);face.computeVertexNormals();
    draw(face,c,0,0,0,1,1,1);
  }
  // Sample a folded mountain profile along the same rays as the rivers. No
  // ribbons hovering over the cone, no coplanar overlay at the shoreline.
  at(0,0,0,0,R);
  const rings=[
    // radius, elevation, ridge noise, primary stream bearing, lava half-width
    [.19,1.55,.00,.04,.058],[.37,1.55,.00,.03,.101],[.475,1.55,.00,.01,.131],
    [.53,1.63,.052,0,.134],[.602,1.669,.093,.012,.145],[.68,1.628,.11,.051,.132],
    [.771,1.427,.12,.117,.148],[.854,1.318,.123,.128,.136],[.941,1.173,.12,.109,.112],
    [1.03,.998,.122,.034,.113],[1.152,.866,.123,-.024,.117],[1.223,.812,.111,-.024,.122],
    [1.34,.622,.115,.032,.119],[1.545,.474,.103,.143,.128],[1.74,.311,.075,.197,.139],
    [1.906,.211,.062,.180,.159],[2.049,.152,.038,.131,.153],[2.203,.097,.031,.129,.144],
    [2.39,.066,.023,.166,.161],[2.64,.057,.022,.245,.179],[2.86,.057,.014,.274,.138],
    [3.124,.055,.011,.285,.126],[3.36,.036,.008,.272,.108],[3.57,.015,.011,.29,.095],
    [3.79,-.016,.009,.31,.083],[3.95,-.11,.014,.322,.064],[4.075,-.251,.012,.334,.052]
  ];
  const channels=[
    {rate:1,theta:0,width:1.12,stop:26},
    {rate:-.52,theta:2.36,width:.73,stop:16},
    {rate:.54,theta:4.39,width:.69,stop:14}
  ];
  const strips=[];
  for(let i=0;i<3;i++)for(let j=0;j<14;j++)strips.push({i,j,noise:rnd()*2-1,fold:rnd()*2-1});
  const centre=[-.036,1.552,-.12],hearth=hot(0xffb644,3.8);
  let last;
  for(let k=0;k<rings.length;k++){
    const [r,h,rough,angle,width]=rings[k];
    const path=channels.map(({rate,theta,width:w,stop})=>{
      const a=theta+angle*rate;
      return {a,b:width*w/r*(k>stop-3?Math.max(.48,(stop+1-k)/4):1)};
    });
    const row=strips.map(({i,j,noise,fold})=>{
      const {a,b}=path[i],next=path[(i+1)%3],gap=next.a+(i===2?2*PI:0)-a;
      const t=j<5?a+b*[-1,-.48,.055,.53,1][j]:
        a+b+(gap-b-next.b)*((j-4)+noise*.28)/10;
      const surface=j<5&&k<=channels[i].stop;
      const ridge=sin(t*5+.3)+cos(t*8);
      const coast=k>=18?1-.036*(k-18)*Math.min(.87,2.5*(1-cos(t-.29))):1;
      const len=r*coast*(1+(surface ? .012 : k<5 ? .042 : .093)*(noise*.63+ridge*.21+(.5-rnd())*.27));
      const y=surface?(k<=4?1.55:Math.min(1.54,h-.25*rough)+(j===0||j===4 ? .016 : 0)):
        h+rough*(.48*ridge+.75*fold+.44*(2*rnd()-1));
      const x=len*sin(t)+.042*len,z=len*cos(t)-.12;
      const v=normal(x,z,new T.Vector3()).multiplyScalar(R+y);
      return [v.dot(east),v.dot(axis)-R,v.dot(south)];
    });
    for(let m=0;m<row.length;m++){
      const next=(m+1)%row.length,{i,j}=strips[m];
      let palette;
      if(k===0){tri(hearth,centre,row[m],row[next]);continue;}
      if(k<=2)palette=k===1?halo:toast;
      else if(j<4&&k<=channels[i].stop){
        const cool=k>channels[i].stop-2;
        palette=j===0||j===3?cool?clinker:glow:cool?toast:heart;
      } else if((j===4||j===13)&&k<14)palette=clinker;
      else if(k===3)palette=glow;
      else if(k<=5)palette=clinker;
      else palette=k>15||k===11?coal:rock;
      tri(pick(palette),last[m],row[m],row[next]);
      tri(pick(palette),last[m],row[next],last[next]);
    }
    last=row;
  }
  // Islands of cooling crust break up the bright caldera.
  for(const [x,z,size] of [[-.18,-.18,.151],[.123,-.366,.084],[.246,-.248,.115],[-.31,.04,.075],[.08,.063,.045]]){
    peb(0xb53829,x,1.549,z,size,.039,size*.6);
    detail(()=>peb(0x652d37,x,1.565,z,size*.73,.025,size*.45));
  }
  // Graduated columnar basalt buttresses. Lower stacks continue out into the sea.
  function stacks(x,z,n,angle,H,r){
    const dx=r*1.59*cos(angle),dz=r*1.59*sin(angle);
    for(let i=0;i<n;i++){
      const t=(i-(n-1)*.5),w=r*(.89+.18*rnd()),h=H*(.56+.27*sin(PI*(i+.5)/n)+rnd()*.29);
      at(x+dx*t,z+dz*t,0,0,R);
      drum(pick(rock),0,h*.5-.152,0,w,h+.304,.976,6,.22);
      detail(()=>{
        drum(pick([0x938495,0x806e84,0x9d6a73]),0,h-.018,0,w*.992,.041,.945,6,.22);
        if(i%2===1)drum(pick(rock),0,h*.22-.153,r*1.38,w*.74,h*.44+.306,.949,6,.22);
      });
    }
  }
  for(const ridge of [
    [1.72,-.55,5,1.17,.82,.166],[2.12,-.67,4,1.17,.64,.159],[2.49,-.57,5,1.17,.42,.138],
    [2.85,-.29,5,1.26,.237,.14],[3.43,.1,4,1.47,.047,.143],[3.865,.143,3,1.27,-.09,.13],
    [-1.37,-1.12,5,-.77,.713,.169],[-1.81,-1.46,4,-.72,.447,.173],[-2.112,-1.735,4,-.81,.169,.15],
    [-2.41,-2.16,3,-.46,-.01,.161],[-2.62,-.41,4,-1.68,.297,.151],[-2.988,-.62,5,-1.52,.177,.11],
    [.157,-1.833,4,.074,.441,.163],[-.138,-2.231,5,-.142,.313,.142],
    [.197,2.904,3,.7,.191,.135],[.296,3.13,4,.61,.127,.136],[.502,3.441,4,.61,.003,.149],
    [.886,3.453,3,.34,-.042,.124],[1.73,3.577,3,-.27,-.095,.145],
    [1.285,2.49,5,.83,.238,.148],[1.59,2.784,5,.553,.124,.149],[1.95,3.065,3,.61,-.023,.151]
  ])stacks(...ridge);
  // Research mail drop: flight endpoint 179.18 E, 38.15 S.
  at(-1.817,1.224,-.04,0,R);
  drum(iron,0,.063,0,.469,.423,1,8);
  drum(brass,0,.267,0,.486,.055,1,8);
  drum(iron,0,.302,0,.433,.034,1,8);
  for(const sign of [-1,1])box(cream,sign*.094,.324,0,.05,.008,.268);
  box(cream,0,.324,0,.16,.008,.043);
  detail(()=>{
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      drum(light,.438*sin(a),.332,.438*cos(a),.029,.067,1,5);
    }
  });
  // Southern rim boardwalk: each run shares the same endpoint and
  // world-space deck height as its neighbour. Rails remain in the near batch.
  const walk=[[-1.765,1.577,.302],[-1.69,1.815,.26],[-1.392,2.16,.209],[-.954,2.404,.209],
    [-.51,2.63,.256],[-.382,2.982,.297],[-.406,3.356,.297]];
  const project=([x,z,h])=>{
    const v=normal(x,z,new T.Vector3()).multiplyScalar(R+h);
    return [v.dot(east),v.dot(axis)-R,v.dot(south)];
  };
  const edge=(i,s,h)=>{
    const A=walk[Math.max(0,i-1)],B=walk[Math.min(walk.length-1,i+1)],P=walk[i];
    const d=Math.atan2(B[0]-A[0],B[1]-A[1]);
    return project([P[0]+s*cos(d),P[1]-s*sin(d),P[2]+h]);
  };
  at(0,0,0,0,R);
  for(let i=1;i<walk.length;i++){
    const A=walk[i-1],B=walk[i],d=Math.atan2(B[0]-A[0],B[1]-A[1]);
    const mix=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u);
    const span=Math.hypot(B[0]-A[0],B[1]-A[1]);
    for(let j=0;j<6;j++){
      const [x,z,y]=mix(A,B,(j+.5)/6);
      at(x,z,d,y,R);
      box(j%2?0xffbb77:0xf2a061,0,0,0,.31,.041,span/6*.935);
    }
    at(0,0,0,0,R);
    for(const s of [-1,1]){
      beam(iron,edge(i-1,s*.098,-.037),edge(i,s*.098,-.037),.052);
      beam(iron,edge(i-1,s*.129,-.56),edge(i-1,s*.129,.167),.031);
      detail(()=>{
        beam(cream,edge(i-1,s*.129,.155),edge(i,s*.129,.155),.027);
        peb(light,...edge(i-1,s*.129,.176),.065,.063,.065);
      });
    }
  }
  at(-.406,3.356,.1,0,R);
  for(const x of [-.222,.222])for(const z of [-.179,.179])drum(iron,x,.024,z,.043,.667,1,6);
  box(iron,0,.252,0,.64,.093,.559);
  box(brass,0,.315,0,.644,.056,.566);
  for(const i of [-1,1]){
    for(const z of [-.248,.248])box(iron,.3*i,.437,z,.034,.231,.034);
    box(cream,.3*i,.557,0,.04,.03,.515);
  }
  box(cream,0,.557,.248,.63,.03,.037);
  drum(iron,0,.481,0,.056,.28,1,7);
  beam(brass,[-.164,.64,.064],[.175,.608,-.056],.093);
  detail(()=>beam(glass,[.15,.609,-.049],[.203,.605,-.067],.11));
  // Weather station and striped signal mast flanking the landing pad.
  at(-2.314,.563,.633,0,R);
  drum(iron,0,.017,0,.468,.404,.98,8);
  box(cream,0,.409,0,.497,.413,.474);
  box(light,0,.488,0,.517,.17,.498);
  box(red,0,.621,0,.625,.089,.58);
  box(brass,0,.679,0,.572,.043,.521);
  drum(cream,0,.758,0,.144,.169,.585,8);
  drum(iron,0,.91,0,.023,.166,1,6);
  peb(red,0,1.005,0,.091,.091,.091);
  box(iron,0,.312,.242,.141,.18,.024);
  detail(()=>{
    for(const x of [-.223,0,.223])for(const z of [-.241,.241]){
      box(cream,x,.49,z*1.023,.026,.176,.027);
      box(cream,z*1.046,.49,x,.027,.176,.026);
    }
    box(brass,0,.429,.271,.217,.022,.096);
  });
  for(let i=0;i<4;i++)box(cream,0,.212+i*.03,.25+i*.083,.237,.036,.1);
  at(-2.166,1.33,.5,0,R);
  drum(iron,0,.446,0,.023,.72,1,7);
  for(let i=0;i<4;i++)box(i%2?cream:red,-.05-i*.083,.762-.01*i,0,.086,.115-i*.012,.108-i*.012,0,0,.12);
  // Tide marks follow the southern toe rather than a screen-space effect.
  detail(()=>{
    for(const [x,z,w] of [[.584,3.907,.37],[.98,3.871,.192],[1.423,3.967,.313],[1.728,3.747,.214],[1.291,3.821,.179],[1.977,3.644,.17]]){
      at(x,z,.39,0,9.981);
      peb(0xb3f7eb,0,0,0,w,.036,.078);
      peb(0x75e4e6,-.036,.002,.051,w*.57,.029,.039);
    }
    for(let j=0;j<88;j++){
      const a=-1.21+4.31*rnd(),r=1.68+1.35*rnd();
      if((a<0&&a>-.976)||Math.abs(a-.159)<.236||Math.abs(a-2.31)<.186)continue;
      at(r*sin(a),r*cos(a),a,0,R);const y=.086+.35*(3.04-r)/1.36;
      const w=.079+.22*rnd();
      peb(pick(rock),0,y*.48,0,w,y*.86,w);
    }
  });
}
