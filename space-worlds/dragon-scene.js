/* Painted scenery and registered sprite cels for the fourth Space lesson. */
const spaceDragonScene = (() => {
  const {start,cave,gate,den,princess,tablet,end,ground,fireY,clamp,ease,mix} = spaceDragonGame;
  const images = ['balcony','vale','cave','turf','stone','oak','flowers','mouth','moss','moss-braced',
    'moss-lunge','wing','wing-fold','gate','sign','slate','hero','dragon','princess'];
  const trees = [[415,225],[865,172],[1040,253],[1590,226],[1780,298],[2055,183],[2550,177],
    [2760,315],[3040,232],[3290,265],[3510,233]];
  const flowers=[15,285,610,820,1130,1480,1675,1990,2230,2490,2730,3085,3350,3510];
  const torches=[3900,4205,4510,4825,5455,5650,5975];
  const ink='#40302d';
  function paintedImage(src) {
    const image=new Image();
    image.src=src;
    return image.decode().then(()=>image);
  }
  async function load(asset) {
    const request=fetch(asset('dragon-assets/actors.json')).then(response=>{
      if (!response.ok) throw Error('Missing sprite atlas');
      return response.json();
    });
    const art={};
    await Promise.all(images.map(async name=>{art[name]=await paintedImage(asset('dragon-assets/'+name+'.webp'));}));
    return {art,atlas:await request};
  }

  function create(canvas,{art,atlas},reduced) {
    const ctx=canvas.getContext('2d',{alpha:false});
    const turf=ctx.createPattern(art.turf,'repeat');
    const stone=ctx.createPattern(art.stone,'repeat');
    let width=0,height=0,dpr=1, cameraX=start+210,cameraY=430,zoom=1, transform, sealBox;
    let sparks=[];
    const visible=(x,padding=100)=>x>transform.left-padding && x<transform.right+padding;

    function viewport() {
      const w=Math.round(canvas.clientWidth), h=Math.round(canvas.clientHeight);
      if (!w || !h) return false;
      const ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1550000/(w*h)));
      if (w!==width || h!==height || ratio!==dpr) {
        width=w;
        height=h;
        dpr=ratio;
        canvas.width=Math.round(w*dpr);
        canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.imageSmoothingQuality='medium';
      return true;
    }

    function back(image,pan,tall,alpha=1) {
      const scale=Math.max(width/image.width,height/image.height)*(tall||1);
      const x=(width-image.width*scale)*pan;
      const y=(height-image.height*scale)*.43;
      ctx.globalAlpha=alpha;
      ctx.drawImage(image,x,y,image.width*scale,image.height*scale);
      ctx.globalAlpha=1;
      return {x,y,w:image.width*scale,h:image.height*scale};
    }

    function prop(name,x,y,h,flipped=false) {
      const image=art[name];
      const w=image.width*h/image.height;
      if (flipped) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(-1,1);
        ctx.drawImage(image,-w/2,-h,w,h);
        ctx.restore();
      } else ctx.drawImage(image,x-w/2,y-h,w,h);
    }

    function sprite(name,move,t,x,y,h,face=1,opts={}) {
      const data=atlas[name];
      const action=data.actions[move]||data.actions.idle;
      const portion=opts.hold?clamp(t,0,.999):((t%1)+1)%1;
      const frame=Math.min(action.count-1,Math.floor(portion*action.count));
      const index=action.start+frame;
      const size=h/data.standing;
      const w=data.width*size, height=data.height*size;
      const sole=opts.pin ? clamp(action.sole[frame],-13,33) : 0;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(face,1);
      if (opts.tilt) ctx.rotate(opts.tilt);
      if (opts.squash) ctx.scale(1+opts.squash*.57,1-opts.squash);
      if (opts.flash) ctx.filter='brightness(1.65) saturate(.64)';
      if (opts.alpha!==undefined) ctx.globalAlpha=opts.alpha;
      ctx.drawImage(art[name],index%data.cols*data.width,Math.floor(index/data.cols)*data.height,
        data.width,data.height,-data.x*size,-(data.y-sole)*size,w,height);
      ctx.restore();
    }

    function shadow(x,y,r,opacity=.46) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,.24);
      const fade=ctx.createRadialGradient(0,0,0,0,0,r);
      fade.addColorStop(0,'rgba(40,24,20,'+opacity+')');
      fade.addColorStop(1,'#34231e00');
      ctx.fillStyle=fade;
      ctx.fillRect(-r,-r,r*2,r*2);
      ctx.restore();
    }

    function wing(x,y,h,face,t,rest=false) {
      const phase=Math.sin(t);
      const image=art[rest||phase<-.27?'wing-fold':'wing'];
      const w=image.width*h/image.height;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(face,1);
      ctx.rotate(rest ? .15+phase*.07 : phase*.39+.07);
      ctx.scale(rest ? .79 : .78+phase*.20,rest?.84:1+.12*phase);
      ctx.drawImage(image,-w*.89,-h*.93,w,h);
      ctx.restore();
    }

    function paintDragon(x,y,h,face,time,phase,age,hit) {
      const airborne=phase==='flight';
      const attacking=phase==='windup'||phase==='rain';
      const down=phase==='down';
      const low=phase==='exposed';
      const breathe=(1+Math.sin(time*3.9))*.013;
      const raise=attacking?.25*ease(0,.8,age)*(phase==='rain' ? 1-ease(.05,.48,age):1):0;
      const flaps=airborne?time*14:time*(phase==='arrival'?13:5);
      if (!down || age<.38) {
        wing(x-face*h*.06,y-h*(low?.64:.71),h*(airborne?.97:.71),face,flaps,low||(!airborne&&!attacking&&phase!=='arrival'));
      }
      sprite('dragon',down?'die':airborne?'fly':attacking?'breath':'idle',
        down?age/.91:airborne?time*2.6:attacking?Math.min(.93,age/.94):time*.55,
        x,y,h,face,{hold:down||attacking,pin:!airborne&&!down,
          tilt:airborne?-.05*Math.sin(time*6):raise-(low?.074:0),
          squash:low?.06+breathe:breathe,flash:hit>.14&&Math.floor(hit*32)%2===0});
    }

    function trace(left,right,y) {
      ctx.beginPath();
      ctx.moveTo(left,ground(left)+y);
      for (let x=left+10;x<right;x+=10) ctx.lineTo(x,ground(x)+y);
      ctx.lineTo(right,ground(right)+y);
    }

    function terrain(dark) {
      const {left,right,bottom}=transform;
      const fill = texture => {
        ctx.fillStyle=texture;
        ctx.fill();
      };
      trace(left-20,right+20,0);
      ctx.lineTo(right+20,bottom+20);
      ctx.lineTo(left-20,bottom+20);
      ctx.closePath();
      fill(dark>.98?stone:turf);
      if (dark>.01) {
        ctx.globalAlpha=dark;
        fill(stone);
        ctx.globalAlpha=1;
      }
      ctx.fillStyle=dark>.5?'#3c243969':'#46432945';
      ctx.fill();
      ctx.lineJoin='round';
      trace(left-20,right+20,11);
      ctx.lineWidth=24;
      ctx.strokeStyle=dark>.5?'#57414a':'#8c7947';
      ctx.stroke();
      trace(left-20,right+20,8);
      ctx.lineWidth=11;
      ctx.strokeStyle=dark>.5?'#93756a':'#e3c881';
      ctx.stroke();
      trace(left-20,right+20,1);
      ctx.lineWidth=3.25;
      ctx.strokeStyle=dark>.5?'#51383e':'#5a522f';
      ctx.stroke();
      for (let i=Math.floor((left-20)/24);i<(right+20)/24;i++) {
        const x=i*24+6*Math.sin(i*6.3);
        const y=ground(x)+18+((i%7+7)%7)*5;
        ctx.fillStyle=dark>.5?(i%2?'#bc8b7679':'#35242b96'):(i%2?'#efd48eaa':'#40441d80');
        ctx.beginPath();
        ctx.ellipse(x,y,3.5+(i%3+3)%3,.95,i*.6,0,Math.PI*2);
        ctx.fill();
      }
    }

    function flame(x,y,s,time,rain=false) {
      const turn=Math.sin(time*18);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(s,s);
      const light=ctx.createRadialGradient(0,-7,2,0,-7,rain?39:58);
      light.addColorStop(0,rain?'#ffb333a2':'#ffb74158');
      light.addColorStop(1,'#ff961300');
      ctx.fillStyle=light;
      ctx.fillRect(-62,-74,124,129);
      ctx.fillStyle='#bd4e26';
      ctx.strokeStyle='#58362a';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(-11,2);
      ctx.bezierCurveTo(-20,-12,-1,-19,-4+turn*4,-31);
      ctx.bezierCurveTo(11,-25,4,-14,12,-18);
      ctx.bezierCurveTo(19,-5,11,10,-1,11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle='#ffd883';
      ctx.beginPath();
      ctx.moveTo(-6,3);
      ctx.quadraticCurveTo(-11,-4,1,-20);
      ctx.quadraticCurveTo(11,-8,5,5);
      ctx.quadraticCurveTo(0,10,-6,3);
      ctx.fill();
      ctx.restore();
    }

    function paintTorch(x,time) {
      const y=ground(x)-125;
      ctx.strokeStyle='#4a2e2e';
      ctx.lineWidth=9;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(x-11,y+34);
      ctx.lineTo(x+2,y);
      ctx.stroke();
      ctx.strokeStyle='#ac7152';
      ctx.lineWidth=4;
      ctx.stroke();
      flame(x+2,y-3,.81,time+x*.007);
    }

    function marker(x,y,t) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,.33);
      ctx.fillStyle='rgba(198,57,28,'+(Math.sin(t*14)*.09+.31)+')';
      ctx.strokeStyle='#ffe299';
      ctx.lineWidth=3.4;
      ctx.setLineDash([8,4,5,4]);
      ctx.beginPath();
      ctx.ellipse(0,0,47,34,-.13,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle='#ffd782';
      ctx.lineWidth=2.5;
      ctx.beginPath();
      ctx.moveTo(x-8,y-6);
      ctx.lineTo(x,y-12);
      ctx.lineTo(x+8,y-6);
      ctx.stroke();
    }

    function shock(name,data,time) {
      if (!data || !['swipe','hit','hurt','guard','step','jump','land','moss-tell','moss-down',
        'window','warning','impact','release','rescue','dragon-down'].includes(name)) return;
      const live=name==='warning'?.56:name==='swipe'?.27:name==='window'?1.45:
        name==='step'?.32:name==='rescue'?1.42:.63;
      if (sparks.length>36) sparks.shift();
      sparks.push({...data,name,born:time,live});
    }

    function effects(time) {
      sparks=sparks.filter(f=>time-f.born<f.live);
      for (const f of sparks) {
        if (!visible(f.x,160)) continue;
        const t=clamp((time-f.born)/f.live,0,1);
        ctx.save();
        ctx.translate(f.x,f.y);
        ctx.globalAlpha=(1-t)*.92;
        if (f.name==='swipe') {
          ctx.scale(f.face,1);
          ctx.rotate(-.25+t*.35);
          ctx.fillStyle='#fff3bd';
          ctx.strokeStyle='#9a642e';
          ctx.lineWidth=2;
          ctx.beginPath();
          ctx.moveTo(46,-69);
          ctx.bezierCurveTo(134,-77,186,6,85,51);
          ctx.bezierCurveTo(132,17,131,-22,46,-69);
          ctx.fill();
          ctx.stroke();
        } else if (f.name==='warning') {
          for(let i=0;i<7;i++) flame(-21+i*9+(i%2)*4,-10-t*(190+i*18),.5+t*.45,time+i);
        } else {
          const dust=['step','jump','land','release'].includes(f.name);
          const color=dust?'#d8bd7c':f.name==='hurt'?'#e67e46':'#ffdf9b';
          const count=f.name==='step'?4:dust?6:11;
          for (let i=0;i<count;i++) {
            const angle=i*2.399;
            const x=Math.sin(angle)*(13+i*4.4)*t*1.6;
            const y=Math.cos(angle)*(14+i*4)*t-(dust?17:26)*t;
            ctx.fillStyle=color;
            ctx.strokeStyle='#91583f';
            ctx.lineWidth=1.2;
            ctx.beginPath();
            if (dust) ctx.ellipse(x,y,2.5+3*t,1.6+t,angle,0,Math.PI*2);
            else {
              const r=(2.2+i%3)*(1-t*.39);
              ctx.moveTo(x,y-r*1.7);
              ctx.lineTo(x+r,y);
              ctx.lineTo(x,y+r*1.7);
              ctx.lineTo(x-r,y);
              ctx.closePath();
            }
            ctx.fill();
            if (!dust) ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    function world(game,dt,options) {
      const {hero,moss,dragon}=game;
      const time=options.time ?? game.time;
      const dark=ease(cave-18,cave+270,hero.x);
      const portrait=width/height<.81;
      back(art.vale,mix(.14,.90,ease(180,3375,hero.x)),portrait?1.02:1.20);
      if (hero.x>2660 && dark<1) {
        ctx.fillStyle='rgba(67,52,80,'+ease(2660,3920,hero.x)*.48*(1-dark)+')';
        ctx.fillRect(0,0,width,height);
      }
      if (dark) back(art.cave,mix(.20,.92,ease(cave,end,hero.x)),1.12,dark);
      const base=Math.min(height/545,width/655);
      const active=dragon.phase!=='sleeping'&&!dragon.cleared;
      const close=options.closeup||0;
      const ending=options.ending||0;
      const framing=ending?1+ease(.25,2.8,ending)*.14:active?.87:1+close*.39;
      zoom=mix(zoom,framing,1-Math.exp(-dt*6));
      const scale=base*zoom;
      const look=width/scale;
      const focus=ending?mix(princess-28,tablet-18,ease(.98,3.3,ending)):
        active?clamp(hero.x+look*.20,gate+look*.32,dragon.x-25):hero.x+look*.185;
      const high=ending?ground(princess)-37*ease(1.65,3,ending):ground(hero.x) - close*27;
      if (options.snap) {cameraX=focus;cameraY=high;zoom=framing;}
      else {
        cameraX=mix(cameraX,focus,1-Math.exp(-dt*5));
        cameraY=mix(cameraY,high,1-Math.exp(-dt*4));
      }
      const ox=width/2-cameraX*scale;
      const oy=height*(portrait?.755:.78)-cameraY*scale;
      transform={scale,ox,oy,left:-ox/scale,right:(width-ox)/scale,bottom:(height-oy)/scale};
      ctx.save();
      ctx.translate(ox,oy);
      ctx.scale(scale,scale);
      if(dark<.96) {
        ctx.globalAlpha=1-dark;
        for (const [x,h] of trees) {
          const parallax=x+(cameraX-x)*.094;
          if (visible(parallax,h)) prop('oak',parallax,ground(x)+6,h,x%3===0);
        }
        if(visible(cave+111,280)) prop('mouth',cave+111,ground(cave+111)+7,278);
        ctx.globalAlpha=1;
      }
      if (dark>.10) for(const x of torches) if(visible(x,92)) paintTorch(x,time);
      terrain(dark);
      if (dark<.90) {
        ctx.globalAlpha=1-dark;
        for(const x of flowers) if(visible(x,106)) prop('flowers',x,ground(x)+23,36+(x%5)*5,x%2===0);
        for(const x of [528,1840,2659,3450]) if(visible(x)) prop('sign',x,ground(x)+5,62);
        ctx.globalAlpha=1;
      }
      if (visible(gate,180) && dragon.phase!=='sleeping') {
        const shut=dragon.phase==='arrival'?ease(0,.69,dragon.age):
          dragon.cleared?1-ease(.96,2.05,dragon.age):1;
        if(shut>.01) prop('gate',gate,ground(gate)-282*(1-shut),274);
      }
      for (const b of game.balls) {
        if(!visible(b.x) || b.impact) continue;
        marker(b.x,ground(b.x)+1,time+b.x*.012);
        if (b.age>=.98) {
          const y=fireY(b);
          flame(b.x,y+9,1.12,time+b.x*.019,true);
          ctx.save();
          ctx.globalAlpha=.65;
          flame(b.x+6,y-26,.67,time*.8,true);
          ctx.restore();
        }
      }
      if ((moss.hp||moss.age<1.6) && visible(moss.x,150)) {
        const y=ground(moss.x), dead=!moss.hp;
        const bob=dead?0:moss.phase==='chase'||moss.phase==='patrol' ? Math.abs(Math.sin(time*13))*3:0;
        const move=moss.phase==='windup'?'moss-braced':moss.phase==='lunge'?'moss-lunge':'moss';
        const scale=dead?1-ease(.12,.55,moss.age)*.34:moss.phase==='windup'?1-.08*ease(0,.65,moss.age):1;
        shadow(moss.x,y,57,.35);
        ctx.save();
        ctx.translate(moss.x,y-bob+1);
        if (dead) ctx.rotate(-.68*ease(0,.45,moss.age));
        if (moss.hit>.08) ctx.filter='brightness(1.5)';
        if (dead) ctx.globalAlpha=1-ease(.79,1.6,moss.age);
        prop(move,0,0,88*scale,moss.face>0);
        ctx.restore();
        if(moss.phase==='windup') marker(moss.x+47*moss.face,y-3,time);
      }
      if (visible(dragon.x,360) && (dragon.hp||dragon.age<3.1)) {
        shadow(dragon.x,ground(dragon.x),166,.53);
        ctx.save();
        if (!dragon.hp) ctx.globalAlpha=1-ease(1.72,3.1,dragon.age);
        paintDragon(dragon.x,ground(dragon.x)+1,216,-1,time,dragon.phase,dragon.age,dragon.hit);
        ctx.restore();
      }
      if (visible(princess,125)) {
        const y=ground(princess);
        shadow(princess,y,37);
        sprite('princess',ending&&ending<.55?'walk':'idle',time*.83,princess,y,110,ending>1.22?1:-1,{pin:true});
        const trapped=1-ease(.05,.69,ending);
        if (trapped) {
          ctx.globalAlpha=trapped*.69;
          ctx.strokeStyle='#67505e';
          ctx.lineWidth=5.5;
          ctx.beginPath();
          ctx.moveTo(princess-54,y);
          ctx.quadraticCurveTo(princess-65,y-138,princess,y-148);
          ctx.quadraticCurveTo(princess+67,y-138,princess+54,y);
          for (const dx of [-28,0,28]) {
            ctx.moveTo(princess+dx,y-3);
            ctx.lineTo(princess+dx,y-135+Math.abs(dx)*.23);
          }
          ctx.stroke();
          ctx.globalAlpha=1;
        }
      }
      const slabHeight=195;
      const slabWidth=art.slate.width*slabHeight/art.slate.height;
      sealBox={left:ox+(tablet-slabWidth*.5)*scale,top:oy+(ground(tablet)-slabHeight)*scale,
        width:slabWidth*scale,height:slabHeight*scale};
      if (visible(tablet,180) && !options.hideSlate) {
        shadow(tablet,ground(tablet),104,.61);
        prop('slate',tablet,ground(tablet),slabHeight);
      }
      const jump=ground(hero.x)-hero.y;
      shadow(hero.x,ground(hero.x)+1,Math.max(22,43-jump*.11),Math.max(.10,.43-jump*.002));
      let move='idle', t=time*.75;
      if (options.dead!==undefined) {move='die';t=options.dead/.73;}
      else if (hero.strike>=0) {move='strike';t=hero.strike/.43;}
      else if (!hero.grounded) {move='jump';t=clamp(.48+(hero.vy/1060),.035,.973);}
      else if (Math.abs(hero.vx)>28 && !ending) {move='run';t=time*2.65;}
      const face=ending&&ending<.40?1:hero.face;
      const recoil=hero.stagger?.11*(hero.vx>0?1:-1):0;
      sprite('hero',move,t,hero.x,hero.y,113,face,{
        hold:move==='strike'||move==='jump'||move==='die',pin:move!=='die',
        tilt:recoil,squash:hero.land?hero.land*.75:0,flash:hero.invincible>.05&&!options.dead&&Math.floor(time*19)%3===0
      });
      effects(time);
      ctx.restore();
      const edges=ctx.createLinearGradient(0,0,0,height);
      edges.addColorStop(0,dark>.4?'#170e2138':'#fff3cc11');
      edges.addColorStop(.65,'#291c1700');
      edges.addColorStop(1,dark>.4?'#170f24a0':'#35291f42');
      ctx.fillStyle=edges;
      ctx.fillRect(0,0,width,height);
    }

    function intro(game,shot,age,dt) {
      if (shot===2) {
        world(game,dt,{time:age,closeup:1-ease(.18,2.8,age),snap:age<.055});
      } else {
        // Map the actor's feet to the painted ledge, including when the book is tall.
        const tight=shot===1;
        const pan=width/height<.8 ? (tight ? .15 : .12) : (tight ? .52 : .43);
        const src=back(art.balcony,pan,tight?1.145:1.035);
        const px=clamp(src.x+src.w*.377,width*.15,width*.59);
        const py=src.y+src.h*.614;
        const pHeight=Math.min(height*.259,width*.37);
        const grab=shot===1?ease(.36,1.83,age):0;
        const leave=shot===1?ease(1.88,4.17,age):0;
        const dive=Math.sin(grab*Math.PI*.49);
        const fx=mix(width*1.17,px+width*.036,dive)+width*1.13*leave;
        const fy=mix(-height*.075,py-pHeight*.47,dive)-height*.65*leave;
        const carrying=shot===1&&age>=1.83;
        shadow(px,py+1,pHeight*.32,carrying?.02:.37);
        if (carrying) {
          sprite('princess','carry',.48+Math.sin(age*11)*.12,fx-width*.036,fy+pHeight*.47,pHeight,
            1,{hold:true,pin:true,tilt:-.14+Math.sin(age*12)*.07});
        } else sprite('princess','idle',age*.41,px,py,pHeight,1,{pin:true,
          tilt:Math.sin(age*3.2)*.022+(shot===1?-.07*ease(.42,1.6,age):0)});
        if (shot===1) {
          const turn=ease(1.72,2.08,age);
          ctx.save();
          ctx.translate(fx,fy);
          ctx.scale(.56+.44*Math.abs(2*turn-1),1);
          paintDragon(0,0,pHeight*1.55,turn>.5?1:-1,age+1,'flight',age,0);
          ctx.restore();
        }
        for(let i=0;i<14;i++) {
          const t=(age*(.09+i*.006)+i*.107)%1;
          const x=(t*1.21-.11)*width, y=(.12+(i%9)*.083)*height+Math.sin(t*15+i)*11;
          ctx.save();
          ctx.translate(x,y);
          ctx.rotate(t*9+i);
          ctx.fillStyle=i%3?'#fff5cb9a':'#fffdf1ba';
          ctx.beginPath();
          ctx.ellipse(0,0,2+(i%3),1.15,i*.18,0,Math.PI*2);
          ctx.fill();
          ctx.restore();
        }
      }
      const margin=Math.max(5,Math.min(width,height)*.019);
      ctx.strokeStyle='#4f362dd4';
      ctx.lineWidth=1.7;
      ctx.strokeRect(margin,margin,width-2*margin,height-2*margin);
      const wipe=reduced?0:1-ease(0,.34,age);
      if (wipe) {
        ctx.fillStyle='rgba(231,207,159,'+wipe*.86+')';
        ctx.fillRect(0,0,width,height);
      }
    }

    return {
      render(game,dt,options={}) {
        if (!viewport()) return;
        if (options.shot!==undefined) intro(game,options.shot,options.age,dt);
        else world(game,dt,options);
      },
      cue:shock,
      reset(){sparks=[];cameraX=start+190;cameraY=ground(start);zoom=1;},
      get tabletBox(){return sealBox;}
    };
  }
  return {load,create};
})();
