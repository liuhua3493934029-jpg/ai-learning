import * as T from '../preflight/package/build/three.module.js';
import {balanceTiles,rackFace} from './puzzle-art.mjs';
import {CZ} from './gravity.mjs';
import {batch,halos,tau} from './station-art.mjs';
import {BASE,RISE,PERIOD,banks,stages,radius,railHeight,makeWorks} from './works.mjs';

const ink=0x111831,stone=0x34446a,steel=0x7186aa,bronze=0xb47439,
 gold=0xffc56c,lit=0xffefbd,glass=0x77e6ff;
const sides=[-1,1];
export function clocktower(scene,R,world,field,puzzles=false,finale=false){
 const works=makeWorks(R,world,field,puzzles,finale);
 const root=new T.Group();root.position.set(0,BASE,CZ);root.rotation.x=Math.PI;scene.add(root);
 const art=batch(root),{box,beam,disc,round}=art,lights=[];
 const marks=batch(root),inlay=batch(root);
 function rail(x,y,z,w,d,H=1.1){
  box(ink,x,y+.12,z,w,.24,d);
  box(gold,x,y+H-.04,z,w,.085,d);
  const n=Math.ceil(Math.max(w,d)/.55);
  for(let j=0;j<=n;j++){
   const X=x+(w>d?w*(j/n-.5):0),Z=z+(w>d?0:d*(j/n-.5));
   box(steel,X,y+.06+H/2,Z,.065,H-.21,.065);
   box(bronze,X,y+.13+H/2,Z,.11,.19,.11,0,0,.67);
  }
 }
 // Pairs of notches at each joint continue across the moving surface.
 for(const [a,b,h,r] of banks){
  const x=(a+b)/2,w=b-a,n=Math.ceil(w/.88);
  box(ink,x,h-2.56,0,w,5,r*2);
  for(let i=0;i<n;i++)for(let j=-2;j<=2;j++)
   box((i+j)%2?stone:0x40517a,a+(i+.5)*w/n,h-.051,j*.4*r,w/n-.012,.1,r*.4-.02);
  for(const s of sides){
   rail(x,h,s*(r-.08),w,.16);
   box(gold,x,h+.01,s*.19,w,.014,.044);
   box(bronze,x,h+.01,s*1.52,w,.015,.088);
   for(const X of [a+.09,b-.09]){
    if(X>86&&X<111){
     rail(X,h,s*(r+radius)/2,.18,r-radius,railHeight(X,puzzles));
     round(ink,X,h+.77,s*1.91,.14,1.54);
     round(lit,X,h+1.45,s*1.91,.135,.55);
     round(bronze,X,h+1.94,s*1.91,.23,.48,true);
     lights.push([X,h+1.47,s*1.91,1.57]);
     for(let i=0;i<5;i++)marks.box(lit,X,h+.021,s*(.42+i*.24),.17,.03,.136);
    }
    round(stone,X,h-6,s*(r-.28),.34,12);
    for(const H of [-.4,-.69,-4.85])round(bronze,X,h+H,s*(r-.28),.4,.11);
   }
  }
 }
 if(!finale)rail(111.84,RISE,0,.32,7.6);
 // A double height gauge sits flush in the masonry. Its two lit enamel
 // blocks travel with the hoist. At the rim they meet the gilded landing.
 for(const s of sides){
  for(const z of [.19,1.52])box(gold,103.976,1.49,s*z,.042,3,.056);
  for(let j=0;j<12;j++){
   const h=.12+.25*j;
   box(j%3?stone:steel,103.96,h,s*.856,.057,.212,1.12);
   box(gold,103.91,h,s*1.26,.06,.047,j%3?.2:.4);
  }
  for(let j=0;j<4;j++){
   const z=s*(1.88+j*.55);
   box(stone,103.97,1.4,z,.08,3.02,.43);
   box(bronze,103.9,1.44,z,.074,2.42-j*.24,.13);
  }

 }
 for(const h of [.035,2.92])box(gold,103.926,h,0,.098,.088,3.61);
 for(let i=0;i<30;i++){
  const a=i*tau/30;
  const at=r=>[108.34+Math.cos(a)*r,RISE+.029,Math.sin(a)*r];
  beam(bronze,at(.64),at(i%5?1.34:1.88),i%5?.051:.089);
  inlay.box(lit,...at(1.55),.32,.032,.102,0,-a);
  inlay.box(glass,...at(.62),.092,.032,.123,0,-a);
 }
 const medallion=inlay.finish();
 // The tower's open lancets leave the night sky visible behind the works.
 for(const X of [95.2,104.9,111.4]){
  const z=X<100?3.38:4.23,H=X<100?5.9:9.4;
  for(const s of sides){
   box(ink,X,H-10,z*s,1.22,20,1.04);
   for(const k of [-.34,.34])box(steel,X-.62,H-8,s*z+k,.16,16,.14);
   for(const h of [H,H-.42,H-4.68,H-8.52])box(bronze,X,h,z*s,1.61,.18,1.3);
   for(let i=0;i<10;i++){
    const point=a=>[X,H+z*Math.sin(a),s*z*Math.cos(a)];
    const a=i*tau/40,b=(i+1)*tau/40;
    beam(i%2?stone:0x40547a,point(a),point(b),.91,.58);
    beam(gold,...[a,b].map(t=>[X-.47,...point(t).slice(1)]),.068);
   }
   for(let j=0;j<3;j++)box(j===1?lit:gold,X-.62,H-2.63,s*z+(j-1)*.17,.04,2.7-Math.abs(j-1),.086);
   lights.push([X-.78,H-2.5,s*z,2.5]);
  }
 }
 for(const s of sides){
  for(const y of [8.93,9.41,10.8])box(y===9.41?bronze:stone,106,y,s*4.22,12,.31,.95);
  for(let j=0;j<12;j++)box(steel,100.6+j,10.1,s*4.22,.13,1.27,.14);
  // Piston grooves continue down into the visible shaft.
  for(const X of [90,93,100.1,102.9]){
   box(ink,X,-2,s*2.14,.31,17,.37);
   box(bronze,X-.17,-2,s*2.14,.055,17,.15);
   for(let j=0;j<13;j++)box(steel,X,-4+j*.73,s*2.14,.42,.085,.42);
  }
 }
 const tiles=puzzles?balanceTiles(root,art):null;
 const decks=stages.map(([a,b],i)=>{
  const deck=batch(root),x=(a+b)/2,w=b-a-.04;
  if(puzzles)rackFace(deck,a,b);
  deck.box(ink,x,-.27,0,w,.42,radius*2);
  for(let j=0;j<12;j++){
   const X=a+.02+w*(j+.5)/12;
   deck.box(j%2?0x704831:0x805539,X,-.065,0,w/12-.016,.13,3.35);
   for(const s of sides){
    deck.box(gold,X,-.13,s*1.69,w/12-.026,.26,.16);
    deck.round(lit,X,.009,s*1.34,.042,.02);
   }
  }
  for(const s of sides){
   deck.box(gold,x,.009,s*.19,w,.018,.055);
   deck.box(lit,x,.009,s*1.52,w,.018,.055);
   for(const X of [a+.12,b-.12]){
    deck.box(gold,X,-.2,0,.15,.41,3.49);
    for(let j=0;j<5;j++)deck.box(lit,X,.019,s*(.42+j*.24),.15,.018,.136);
   }
   if(i){
    deck.box(glass,103.873,.024,s*.86,.041,.124,1.16);
    deck.box(lit,103.866,.024,s*1.52,.045,.19,.19,.785);
   }
   deck.box(bronze,x,-2.68,s*1.43,.52,4.4,.52);
   for(let j=0;j<9;j++)deck.box(gold,x-.29,-.69-j*.47,s*1.43,.16,.16,.48);
  }
  for(let j=0;j<24;j++){
   const a=tau*j/24;
   deck.box(j%2?bronze:lit,x+.9*Math.cos(a),.02,.9*Math.sin(a),.22,.022,.07,0,-a);
  }
  return deck.finish();
 });
 function wheel(x,y,z,r,n){
  const b=batch(root);
  for(const f of [.24,.72,.89,1])b.disc(f===1?gold:bronze,0,0,0,r*f,true);
  for(let j=0;j<n;j++){
   const a=tau*j/n,c=Math.cos(a),s=Math.sin(a);
   b.box(j%3?bronze:gold,0,r*c,r*s,.35,r*.24,r*.135,a);
   if(j%3===0){
    b.beam(bronze,[0,.16*r*c,.16*r*s],[0,.89*r*c,.89*r*s],r*.076);
    b.box(lit,-.08,r*.81*c,r*.81*s,.08,.11,.11,a);
   }
  }
  b.disc(ink,-.03,0,0,.21*r);b.disc(gold,-.05,0,0,.125*r);
  const mesh=b.finish();mesh.material.side=T.DoubleSide;mesh.position.set(x,y,z);return mesh;
 }
 const gears=sides.map(s=>wheel(92.28,1.42,s*4.18,1.92,24));
 // The clock body is supported behind the pendulum, beyond the playable balcony.
 for(const s of sides)for(const z of (finale?[10,18]:[2,10,18])){
  round(stone,121.5,-9,s*z,1.28,22);
  for(const y of [-1.2,-5.4])round(bronze,121.5,y,s*z,1.4,.23);
 }
 const crown=wheel(112.18,finale?16.4:12.4,0,2.26,30);
 // The pendulum swings beyond the balustrade. Nothing crosses the walkable lane.
 const bob=batch(root);
 for(const s of sides)bob.box(gold,0,-3.24,s*.102,.14,6.48,.071);
 bob.disc(ink,0,-6.54,0,1.04);
 for(const r of [1,.82,.35])bob.disc(gold,-.06,-6.54,0,r,true);
 for(let j=0;j<12;j++){
  const a=tau*j/12;
  bob.box(lit,-.1,-6.54+.57*Math.cos(a),.57*Math.sin(a),.1,.29,.09,a);
 }
 bob.box(glass,-.15,-6.54,0,.18,.41,.41,.785);
 const pendulum=bob.finish();pendulum.position.set(112.36,finale?16.4:12.4,0);
 art.finish();halos(root,lights);
 const teeth=marks.finish();
 // Free escapement behind the safety rail. Power still reaches it at either rack stop.
 let spin=0;
 if(finale)field.register({id:'escapement',position:{x:102,y:BASE-2,z:CZ},range:16,
  sample(t){spin=t;}});
 let previous=-1,tick=-1,arrived=false;
 function render(p,audio,remote=false){
  root.visible=!remote&&p.up<0&&p.x>60;
  if(!root.visible)return;
  const state=works.state(p);
  tiles?.(state,audio);
  const {time,levels,phase,direction,near,saved}=state;
  decks.forEach((d,i)=>d.position.y=levels[i]);
  gears.forEach((g,i)=>g.rotation.x=(i?1:-1)*(phase*2.1+spin*.7));
  crown.rotation.x=(time+spin)*tau/PERIOD;
  pendulum.rotation.x=.48*Math.sin((time+spin)*tau*3/PERIOD);
  const dock=phase===1?1:phase===0?0:-1;
  teeth.material.color.set(dock<0?0x796776:0xffffff);
  if(near){
   document.body.classList.add('resonate');
   document.body.style.setProperty('--held',100*(p.x<99?phase:1-phase)+'%');
   if(dock!==previous&&dock>=0)audio.chime(dock?494:659);
   if(direction&&tick!==Math.floor(time*3))audio.ratchet();
  }
  medallion.material.color.set(saved===3?0xffffff:0x72596a);
  if(saved===3&&!arrived){audio.chime(784);audio.chime(988);arrived=true;}
  previous=dock;tick=Math.floor(time*3);
 }
 function hint(p){
  const {phase,support,plate}=works.state(p);
  if(puzzles&&p.x<104){
   if(support===1)return phase===0?'松手，踏上高台':'在吊台上恢复流动，随它上升';
   if(phase===1)return '保持冻结，走过铜桥，站到远端吊台上';
   if(plate>=0)return '站稳后按住流动，等台面接平再松手';
   return '看天平下的金线，试试踩住脚印';
  }
  if(p.x>=104)return '塔基上层 · 沿金线可原路折返';
  if(support===1)return phase===0?'松手定格，走上高台':'按住流动，让吊台载你升高';
  return phase===1?'松手定格，沿金线走上吊台':'按住流动，让两端的金线接平';
 }
 return {...works,render,hint};
}
