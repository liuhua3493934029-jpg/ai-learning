/* Ruled notebook stock, crayon scenery and registered sprite cels. */
const spaceDragonScene = (() => {
  const {start,cave,gate,princess,tablet,end,ground,fireY,clamp,ease,mix} = spaceDragonGame;
  const images = ['paper','balcony','vale','cave','oak','flowers','mouth','moss','moss-braced',
    'moss-lunge','wing','wing-fold','gate','sign','slate','hero','dragon','princess'];
  const trees = [[477,212],[1040,236],[1615,177],[1949,267],[2515,183],[2820,259],[3356,204]];
  const flowers=[82,339,610,842,1160,1480,1740,1974,2227,2491,2770,3075,3338,3509];
  const torches=[3920,4310,4510,4850,5455,5610,5985];
  const notebook='dragon-assets/notebook/';

  function grain(x,y) {
    let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0) / 4294967296;
  }

  function flecks() {
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=192;
    const c=sheet.getContext('2d');
    const pixels=c.createImageData(sheet.width,sheet.height);
    for (let y=0;y<sheet.height;y++) for (let x=0;x<sheet.width;x++) {
      const index=(y*sheet.width+x)*4;
      const v=grain(x,y);
      const light=v<.26;
      pixels.data[index]=light?255:106;
      pixels.data[index+1]=light?250:83;
      pixels.data[index+2]=light?223:67;
      pixels.data[index+3]=(light?19:22)*Math.abs(v-.26);
    }
    c.putImageData(pixels,0,0);
    for(let i=0;i<93;i++) {
      const x=grain(i,300)*192,y=grain(i,13)*192;
      c.strokeStyle=i%3?'#8769501b':'#ffffe77b';
      c.lineWidth=.55+grain(i,90)*.7;
      c.beginPath();
      c.moveTo(x,y);
      c.quadraticCurveTo(x+1.1,y-.55,x+1.5+grain(i,6)*4,y+.7);
      c.stroke();
    }
    return sheet;
  }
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
    await Promise.all(images.map(async name=>{art[name]=await paintedImage(asset(notebook+name+'.webp'));}));
    return {art,atlas:await request};
  }

  function create(canvas,{art,atlas}) {
    const ctx=canvas.getContext('2d',{alpha:false});
    const stock=ctx.createPattern(art.paper,'repeat');
    const fiber=ctx.createPattern(flecks(),'repeat');
    let width=0,height=0,dpr=1, cameraX=start+210,cameraY=430,zoom=1, transform, sealBox;
    let sparks=[];
    const visible=(x,padding=100)=>x>transform.left-padding && x<transform.right+padding;

    function viewport(viewWidth=canvas.clientWidth,viewHeight=canvas.clientHeight) {
      const w=Math.round(viewWidth), h=Math.round(viewHeight);
      if (!w || !h) return false;
      const ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1550000/(w*h)));
      if (w!==width || h!==height || ratio!==dpr || !canvas.width || !canvas.height) {
        width=w;
        height=h;
        dpr=ratio;
        canvas.width=Math.round(w*dpr);
        canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.imageSmoothingQuality='high';
      return true;
    }

    function ruling(opacity=.23) {
      const pitch=Math.round(clamp(width*.018,14,20));
      const margin=clamp(width*.074,26,104);
      ctx.save();
      ctx.globalAlpha=opacity;
      ctx.strokeStyle='#6b87a6';
      ctx.lineWidth=.82;
      ctx.beginPath();
      for (let y=pitch*.72;y<height;y+=pitch) {
        ctx.moveTo(0,y);
        ctx.lineTo(width,y);
      }
      ctx.stroke();
      ctx.strokeStyle='#b45d57';
      ctx.lineWidth=.9;
      ctx.beginPath();
      ctx.moveTo(margin,0);
      ctx.lineTo(margin,height);
      ctx.moveTo(margin+3,0);
      ctx.lineTo(margin+3,height);
      ctx.stroke();
      ctx.restore();
    }

    function paper() {
      ctx.fillStyle='#f8efd8';
      ctx.fillRect(0,0,width,height);
      const tint=ctx.createLinearGradient(0,0,width*.57,height);
      tint.addColorStop(0,'#b98b5419');
      tint.addColorStop(.25,'#fff8e55f');
      tint.addColorStop(.67,'#fffae025');
      tint.addColorStop(1,'#bb8d5320');
      ctx.fillStyle=tint;
      ctx.fillRect(0,0,width,height);
      ctx.save();
      ctx.globalCompositeOperation='multiply';
      ctx.globalAlpha=.50;
      ctx.fillStyle=stock;
      ctx.fillRect(0,0,width,height);
      ctx.restore();
      ctx.fillStyle=fiber;
      ctx.fillRect(0,0,width,height);
      ruling(.30);
    }

    function back(image,pan,tall,alpha=1) {
      const scale=Math.max(width/image.width,height/image.height)*(tall||1);
      const x=(width-image.width*scale)*pan;
      const y=(height-image.height*scale)*.43;
      ctx.save();
      ctx.globalAlpha*=alpha;
      ctx.globalCompositeOperation='multiply';
      ctx.drawImage(image,x,y,image.width*scale,image.height*scale);
      ctx.restore();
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
      if (opts.flash) ctx.filter='brightness(1.23) saturate(.77)';
      if (opts.alpha!==undefined) ctx.globalAlpha=opts.alpha;
      ctx.drawImage(art[name],index%data.cols*data.width,Math.floor(index/data.cols)*data.height,
        data.width,data.height,-data.x*size,-(data.y-sole)*size,w,height);
      ctx.restore();
    }

    function shadow(x,y,r,opacity=.46) {
      ctx.save();
      ctx.translate(x,y);
      ctx.strokeStyle='#5c483f';
      ctx.lineCap='round';
      for(let i=0;i<8;i++) {
        const shade=grain(i,32);
        const radius=r*(.77-Math.abs(i-3.5)*.13);
        const dy=(i-3.5)*r*.035;
        ctx.globalAlpha=opacity*(.34+shade*.55);
        ctx.lineWidth=.8+shade*1.6;
        ctx.beginPath();
        ctx.moveTo(-radius,dy+2);
        ctx.quadraticCurveTo(-.08*r,dy-1.65,radius,dy+.7);
        ctx.stroke();
      }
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

    function trace(left,right,y,roughness=0) {
      ctx.beginPath();
      ctx.moveTo(left,ground(left)+y);
      for (let x=Math.ceil(left/9)*9;x<right;x+=9) {
        const pressure=(grain(x,81)-.5)*roughness;
        ctx.lineTo(x,ground(x)+y+pressure);
      }
      ctx.lineTo(right,ground(right)+y);
    }

    function stroke(x,y,x2,y2) {
      ctx.moveTo(x,y);
      ctx.lineTo(x2,y2);
    }

    function terrain(dark) {
      const {left,right,bottom}=transform;
      const startX=left-32, endX=right+32;
      const caveFloor=dark>.49;
      ctx.save();
      trace(startX,endX,1,2);
      ctx.lineTo(endX,bottom+20);
      ctx.lineTo(startX,bottom+20);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle=caveFloor?'#726a8149':'#a79b5541';
      ctx.fillRect(startX,0,endX-startX,bottom+20);
      ctx.lineCap='round';
      ctx.lineJoin='round';
      for (const [offset,weight,strokeInk] of [
        [6,14,caveFloor?'#5b526763':'#65744868'],
        [11,3.1,caveFloor?'#6b607884':'#8b79498e'],
        [24,3.5,caveFloor?'#55546b57':'#9c82414c'],
        [40,1.7,caveFloor?'#6254746b':'#87633c45']
      ]) {
        trace(startX,endX,offset,4.5+offset*.09);
        ctx.lineWidth=weight;
        ctx.strokeStyle=strokeInk;
        ctx.stroke();
      }
      for(let group=0;group<3;group++) {
        ctx.strokeStyle=(caveFloor?['#5f546f67','#655b7b51','#a5726572']:['#57764f71','#9473406c','#88724365'])[group];
        ctx.lineWidth=group===0?1.64:1.2;
        ctx.beginPath();
        for(let i=Math.floor(startX/8);i<endX/8;i++) {
          const x=i*8+grain(i,15+group)*11;
          const dy=grain(i,54+group)*(group===2?153:83)+5;
          const y=ground(x)+dy;
          const length=(grain(i,77)*17+4)*(group===2?1.7:1);
          stroke(x,y,x+length,y-(5+grain(i,101)*8));
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle=caveFloor?'#535063db':'#485e45df';
      ctx.lineWidth=2.6;
      trace(startX,endX,0,3);
      ctx.stroke();
      if(!caveFloor) {
        ctx.strokeStyle='#5f794baf';
        ctx.lineWidth=1.48;
        ctx.beginPath();
        for(let i=Math.floor(startX/28);i<endX/28;i++) {
          const x=i*28+grain(i,441)*22;
          const y=ground(x)+1;
          const size=grain(i,29)*8+2;
          stroke(x,y,x-2,y-size);
          if(i%3===0) stroke(x+2,y,x+7,y-size*1.38);
          if(i%2===0) stroke(x-4,y,x-7,y-size*.62);
        }
        ctx.stroke();
      }
    }

    function flame(x,y,s,time,rain=false) {
      const turn=Math.sin(time*18);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(s,s);
      ctx.lineJoin='round';
      ctx.strokeStyle=rain?'#a24d3ad9':'#b6703b7f';
      ctx.lineCap='round';
      ctx.lineWidth=rain?2.3:1.3;
      ctx.beginPath();
      if(rain) {
        stroke(-15,-21,-11,-46-turn*6);
        stroke(3,-27,2,-59+turn*5);
        stroke(14,-16,18,-41);
      } else for(let i=0;i<8;i++) {
        const angle=i*Math.PI*.25+turn*.07;
        const r=22+(i%3)*2;
        stroke(Math.cos(angle)*r,Math.sin(angle)*r-7,Math.cos(angle)*(r+6),Math.sin(angle)*(r+6)-5);
      }
      ctx.stroke();
      ctx.fillStyle='#cb663ed5';
      ctx.strokeStyle='#8f4a37';
      ctx.lineWidth=2.1;
      ctx.beginPath();
      ctx.moveTo(-11,2);
      ctx.bezierCurveTo(-20,-12,-1,-19,-4+turn*4,-31);
      ctx.bezierCurveTo(11,-25,4,-14,12,-18);
      ctx.bezierCurveTo(19,-5,11,10,-1,11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle='#e9b85e';
      ctx.beginPath();
      ctx.moveTo(-6,3);
      ctx.quadraticCurveTo(-11,-4,1,-20);
      ctx.quadraticCurveTo(11,-8,5,5);
      ctx.quadraticCurveTo(0,10,-6,3);
      ctx.fill();
      ctx.strokeStyle='#f9e0a0be';
      ctx.lineWidth=1.4;
      ctx.beginPath();
      for(let i=0;i<5;i++) stroke(-9+i*3,1-i*.5,-4+i*2,-8-i*2);
      ctx.stroke();
      ctx.restore();
    }

    function paintTorch(x,time) {
      const y=ground(x)-125;
      ctx.strokeStyle='#4d4351';
      ctx.lineWidth=6.2;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(x-11,y+34);
      ctx.lineTo(x+2,y);
      ctx.stroke();
      ctx.strokeStyle='#a67f62';
      ctx.lineWidth=2.5;
      ctx.stroke();
      flame(x+2,y-3,.81,time+x*.007);
    }

    function marker(x,y,t) {
      ctx.save();
      ctx.translate(x,y);
      ctx.lineCap='round';
      ctx.fillStyle='rgba(191,67,48,'+(Math.sin(t*14)*.08+.16)+')';
      ctx.strokeStyle='#a33b31';
      ctx.lineWidth=2.45;
      ctx.beginPath();
      for(let i=0;i<=40;i++) {
        const a=i*Math.PI/20;
        const r=1+(grain(i%40,96)-.5)*.12;
        ctx.lineTo(Math.cos(a)*46*r,Math.sin(a)*12*r);
      }
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle='#8f332e91';
      ctx.lineWidth=1.47;
      ctx.beginPath();
      for(let i=-3;i<=3;i++) stroke(i*10,-3,i*10-7,5);
      ctx.stroke();
      ctx.strokeStyle='#89322b';
      ctx.lineWidth=2.8;
      ctx.beginPath();
      ctx.moveTo(-6,-10);
      ctx.lineTo(0,-17);
      ctx.lineTo(6,-10);
      ctx.stroke();
      ctx.restore();
    }

    function shock(name,data,time) {
      if (!data || !['swipe','hit','hurt','guard','step','jump','land','moss-tell','moss-down',
        'window','warning','impact','release','rescue','dragon-down','roar','lunge','gate'].includes(name)) return;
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
        ctx.lineCap='round';
        ctx.lineJoin='round';
        if (f.name==='swipe') {
          ctx.scale(f.face,1);
          ctx.rotate(-.25+t*.35);
          for(let i=0;i<5;i++) {
            ctx.strokeStyle=i%2?'#c57c44':'#e7b451';
            ctx.lineWidth=i===0?3.4:1.6;
            ctx.beginPath();
            ctx.moveTo(38+i*4,-68+i*3.5);
            ctx.bezierCurveTo(140-i*5,-84+i*5,174-i*3,5-i,88+i*5,51-i*3);
            ctx.stroke();
          }
        } else if (f.name==='warning') {
          for(let i=0;i<5;i++) flame(-21+i*11+(i%2)*4,-10-t*(203+i*23),.46+t*.45,time+i,true);
        } else {
          const dust=['step','jump','land','release','gate'].includes(f.name);
          const color=dust?'#927b59':f.name==='hurt'||f.name==='impact'?'#ba553a':'#a47639';
          const count=f.name==='step'?4:dust?6:11;
          ctx.strokeStyle=color;
          ctx.lineWidth=dust?1.5:2.35;
          ctx.beginPath();
          for (let i=0;i<count;i++) {
            const angle=i*2.399;
            const x=Math.sin(angle)*(13+i*4.4)*t*1.6;
            const y=Math.cos(angle)*(14+i*4)*t-(dust?17:26)*t;
            if (dust) stroke(x-2,y,x+4*t,y-3);
            else {
              const r=(4+i%3)*(1-t*.39);
              stroke(x-r,y+1,x+r,y-1);
              stroke(x-.5,y-r*1.27,x+.5,y+r*1.14);
            }
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function sparrows(time,alpha) {
      if(alpha<.03) return;
      ctx.save();
      ctx.globalAlpha=alpha;
      ctx.strokeStyle='#576c81';
      ctx.lineCap='round';
      ctx.lineWidth=1.18;
      ctx.beginPath();
      for(let i=0;i<4;i++) {
        const x=width*(.63+i*.061+Math.sin(time*.24+i*.82)*.025);
        const y=height*(.25-i*.022+Math.sin(time*.89+i)*.015);
        const rise=4.0+Math.sin(time*7+i*.7)*1.8;
        ctx.moveTo(x-6,y-rise);
        ctx.quadraticCurveTo(x-2,y-rise*1.14,x,y);
        ctx.quadraticCurveTo(x+3,y-rise*.95,x+7,y-rise+.3);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawCage(x,y,opening) {
      ctx.save();
      ctx.translate(x,y);
      ctx.globalAlpha=.81*(1-opening);
      ctx.transform(1-opening*.49,0,-opening*.35,1,-opening*83,0);
      ctx.strokeStyle='#605368';
      ctx.lineWidth=4.2;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(-53,0);
      ctx.quadraticCurveTo(-64,-135,0,-148);
      ctx.quadraticCurveTo(66,-141,54,1);
      for (const x of [-29,-1,27]) {
        ctx.moveTo(x,-3);
        ctx.quadraticCurveTo(x+grain(x,18)*4,-83,x,-138+Math.abs(x)*.20);
      }
      ctx.stroke();
      ctx.strokeStyle='#afa0a4';
      ctx.lineWidth=1.24;
      ctx.beginPath();
      for (const x of [-52,-29,-1,27,52]) stroke(x+2,-4,x+3,-111+Math.abs(x)*.19);
      ctx.stroke();
      ctx.restore();
    }

    function slateAttention(strength,x,y,time) {
      if(strength<.01) return;
      ctx.save();
      ctx.globalAlpha=strength;
      ctx.strokeStyle='#947547cf';
      ctx.lineWidth=1.9;
      ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<8;i++) {
        const angle=(i*.112+.557)*Math.PI*2;
        const rx=105+6*Math.sin(i+time*1.7),ry=104;
        const length=12+grain(i,232)*13;
        const x0=x+Math.cos(angle)*rx;
        const y0=y+Math.sin(angle)*ry;
        stroke(x0,y0,x0+Math.cos(angle)*length,y0+Math.sin(angle)*length);
      }
      ctx.stroke();
      ctx.restore();
    }

    function world(game,dt,options) {
      const {hero,moss,dragon}=game;
      const time=options.time ?? game.time;
      const pose=options.procession;
      const actorX=pose?.x??hero.x, actorY=pose?.y??hero.y;
      const dark=ease(cave-18,cave+270,hero.x);
      const portrait=width/height<.81;
      paper();
      const active=dragon.phase!=='sleeping'&&!dragon.cleared;
      const close=options.closeup||0;
      const ending=options.ending||0;
      const base=Math.min(height/563,width/655);
      const framing=ending?1+ease(.25,2.8,ending)*.14:active?.87:1+close*.39;
      zoom=options.snap?framing:mix(zoom,framing,1-Math.exp(-dt*6));
      const scale=base*zoom;
      const look=width/scale;
      const anchor=pose?.focusX??actorX;
      const focus=ending?mix(princess-28,tablet-18,ease(.98,3.3,ending)):
        active?clamp(anchor+look*.20,gate+look*.32,dragon.x-25):anchor+look*mix(.185,.065,close);
      const high=ending?ground(princess)-37*ease(1.65,3,ending):ground(anchor)-close*27;
      if (options.snap) {cameraX=focus;cameraY=high;}
      else {
        cameraX=mix(cameraX,focus,1-Math.exp(-dt*5));
        cameraY=mix(cameraY,high,1-Math.exp(-dt*4));
      }

      if(dark<1) back(art.vale,mix(.13,.92,ease(260,3600,cameraX)),portrait?1.04:1.13,1-dark*.88);
      if(dark) back(art.cave,mix(.19,.88,ease(cave,end,cameraX)),portrait?1.06:1.08,dark);
      sparrows(time,(1-dark)*.52);
      const ox=width/2-cameraX*scale;
      const oy=height*(portrait?.755:.78)-cameraY*scale;
      transform={scale,ox,oy,left:-ox/scale,right:(width-ox)/scale,bottom:(height-oy)/scale};
      ctx.save();
      ctx.translate(ox,oy);
      ctx.scale(scale,scale);
      if(dark<.96) {
        ctx.globalAlpha=1-dark;
        for (const [x,h] of trees) {
          const parallax=x+(cameraX-x)*.084;
          if (visible(parallax,h)) prop('oak',parallax,ground(parallax)+2,h,x%3===0);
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
        if (moss.hit>.08) ctx.filter='brightness(1.25) saturate(.8)';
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
        const door=ease(.08,.69,ending);
        const rescuedX=princess-20*ease(.36,.89,ending);
        const relaxed=ending>.9&&ending<1.25?.035*Math.sin(ending*9):0;
        const going=ending>.35&&ending<.89;
        shadow(rescuedX,ground(rescuedX),37);
        sprite('princess',going?'walk':'idle',going?ending*2.1:time*.58,
          rescuedX,ground(rescuedX),110,ending>1.22?1:-1,{pin:true,tilt:relaxed});
        if(door<1) drawCage(princess,ground(princess),door);
      }
      const slabHeight=195;
      const slabWidth=art.slate.width*slabHeight/art.slate.height;
      sealBox={left:ox+(tablet-slabWidth*.5)*scale,top:oy+(ground(tablet)-slabHeight)*scale,
        width:slabWidth*scale,height:slabHeight*scale};
      if (visible(tablet,180) && !options.hideSlate) {
        shadow(tablet,ground(tablet),104,.44);
        slateAttention(ease(1.45,2.6,ending)*.47,tablet,ground(tablet)-96,time);
        prop('slate',tablet,ground(tablet),slabHeight);
      }
      const jump=ground(actorX)-actorY;
      shadow(actorX,ground(actorX)+1,Math.max(22,43-jump*.11),Math.max(.10,.43-jump*.002));
      let move='idle', t=time*.75;
      if (options.dead!==undefined) {move='die';t=options.dead/.73;}
      else if (hero.strike>=0) {move='strike';t=hero.strike/.43;}
      else if (!hero.grounded) {move='jump';t=clamp(.48+(hero.vy/1060),.035,.973);}
      else if (Math.abs(hero.vx)>28 && !ending) {move='run';t=time*2.65;}
      if (pose?.move) {move=pose.move;t=pose.t??t;}
      const face=pose?.face??(ending&&ending<.40?1:hero.face);
      const recoil=hero.stagger?.11*(hero.vx>0?1:-1):0;
      sprite('hero',move,t,actorX,actorY,113,face,{
        hold:move==='strike'||move==='jump'||move==='die',pin:move!=='die',
        tilt:pose?.tilt??recoil,squash:hero.land?hero.land*.75:0,
        flash:hero.invincible>.05&&!options.dead&&Math.floor(time*19)%3===0
      });
      effects(time);
      ctx.restore();
      ruling(.15);
    }

    return {
      render(game,dt,options={}) {
        if(viewport()) world(game,dt,options);
      },
      viewport,paper,ruling,back,sprite,prop,paintDragon,shadow,world,
      cue:shock,
      reset(){sparks=[];cameraX=start+190;cameraY=ground(start);zoom=1;},
      get tabletBox(){return sealBox;},
      get ctx(){return ctx;},
      get width(){return width;},
      get height(){return height;}
    };
  }
  return {load,create};
})();
