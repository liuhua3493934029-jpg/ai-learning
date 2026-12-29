/* Ruled notebook stock, crayon scenery and registered sprite cels. */
const spaceDragonScene = (() => {
  const {start,cave,gate,princess,tablet,end,ground,fireY,clamp,ease,mix,
    bossTiming,bossEntrance,bossArt,bossPose,bossMouth,frontFlame,flameProfiles,hurtGrace} = spaceDragonGame;
  const images = ['paper','balcony','vale','cave','oak','flowers','mouth','moss','moss-braced',
    'moss-lunge','moss-step-a','moss-step-b','moss-hit','wing','wing-fold','gate','sign','slate','hero','dragon','princess'];
  const trees = [[477,212],[1040,236],[1615,177],[1949,267],[2515,183],[2820,259],[3356,204]];
  const flowers=[82,339,610,842,1160,1480,1740,1974,2227,2491,2770,3075,3338,3509];
  const torches=[3920,4310,4510,4850,5455,5610,5985];
  const notebook='dragon-assets/notebook/';
  const marksByImage=new WeakMap();
  const runCels=[0,1,2,4,5,6,7,9];
  const restCels=[0,0,2,4,6,7,8,0];
  const jumpCels=[[0,1],[.06,2],[.18,3],[.37,4],[.64,5],[.92,6]];
  // The blade arrives on the same cel that starts the existing contact window.
  const strikeCels=[[0,2],[.036,4],[.072,9],[.105,10],[.159,12],[.219,13],[.309,15],[.39,0]];
  const fallCels=[[0,0],[.075,1],[.165,2],[.295,3],[.42,4],[.58,5]];
  // Time, existing pencil cel, lean into the knockback, and compression.
  const hurtCels={
    moss:[[0,2,.22,.03],[.075,5,.16,.04],[.15,6,.07,.04],[.23,0,.02,0]],
    'front-fire':[[0,1,.30,.02],[.065,2,.32,.04],[.155,5,.24,.07],[.235,6,.13,.04],[.29,0,.03,0]],
    fireball:[[0,6,.07,.12],[.065,6,.12,.21],[.135,5,.09,.13],[.22,6,.04,.06],[.29,0,.02,0]]
  };
  const mossCels=['moss-step-a','moss','moss-step-b','moss'];
  const fireCels=[
    [[-13,4],[-16,-3],[-14,-14],[-7,-22],[-7,-34],[4,-27],[8,-16],[13,-21],[17,-9],[13,5],[3,12],[-6,10]],
    [[-12,5],[-17,-5],[-12,-16],[-3,-23],[0,-37],[11,-25],[7,-14],[15,-17],[18,-7],[12,6],[0,12],[-8,8]],
    [[-12,4],[-18,-3],[-15,-14],[-7,-19],[-13,-28],[0,-25],[7,-34],[10,-19],[18,-12],[15,2],[6,10],[-6,12]],
    [[-10,6],[-17,-4],[-11,-15],[-6,-24],[-2,-35],[8,-29],[6,-19],[16,-20],[19,-6],[12,4],[4,11],[-5,12]]
  ];

  function heldCel(sheet,time) {
    let cel=sheet[0][1];
    for (const [at,index] of sheet) {
      if (time<at) break;
      cel=index;
    }
    return cel;
  }

  function grain(x,y) {
    let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0) / 4294967296;
  }

  function frameMarks(image,left,top,width,height) {
    let frames=marksByImage.get(image);
    if(!frames) {
      frames=new Map();
      marksByImage.set(image,frames);
    }
    const key=top*image.width+left;
    if(frames.has(key)) return frames.get(key);

    const sampling=document.createElement('canvas');
    sampling.width=width;
    sampling.height=height;
    const draw=sampling.getContext('2d',{willReadFrequently:true});
    draw.drawImage(image,left,top,width,height,0,0,width,height);
    const {data}=draw.getImageData(0,0,width,height);
    const {edge,shade,tooth}={edge:new Path2D(),shade:new Path2D(),tooth:new Path2D()};
    const seed=1+Math.floor(left*.17+top*.73);
    const alpha=(x,y)=>data[(y*width+x)*4+3];
    const step=Math.max(3,Math.round(width/83));
    for(let row=4;row<height-4;row+=step) {
      for(let column=4;column<width-4;column+=step) {
        const pick=grain(row+column*27,seed);
        const x=column+Math.floor(pick*step)-1;
        const y=row+Math.floor(grain(column+row*31,seed+2)*step)-1;
        if(x>=width-3||y>=height-3) continue;
        const offset=(y*width+x)*4;
        if(data[offset+3]<160) continue;
        const west=alpha(x-3,y),east=alpha(x+3,y),north=alpha(x,y-3),south=alpha(x,y+3);
        if(Math.min(west,east,north,south)<100) {
          const dx=east-west,dy=south-north;
          const length=Math.hypot(dx,dy);
          if(length<35 || pick<.24) continue;
          const reach=2.7+3.9*grain(x+y,seed);
          const tx=-dy/length*reach,ty=dx/length*reach;
          const drift=(pick-.43)*3.8;
          edge.moveTo(x-tx,y-ty);
          edge.quadraticCurveTo(x+drift,y-drift,x+tx*.66,y+ty*.66);
        } else {
          const red=data[offset],green=data[offset+1],blue=data[offset+2];
          const light=(red*2+green*6+blue*2)/10;
          const length=2+5*grain(x+y*53,seed+5);
          if (light>48&&light<149&&pick>.83) {
            shade.moveTo(x,y);
            shade.lineTo(x+length,y-length*.79);
          } else if (light>77&&light<201&&pick<.071) {
            tooth.moveTo(x,y);
            tooth.lineTo(x+length*.82,y-length*.48);
          }
        }
      }
    }
    const marks={edge,shade,tooth};
    frames.set(key,marks);
    return marks;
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

  function create(canvas,{art,atlas},reduced=false) {
    const ctx=canvas.getContext('2d',{alpha:false});
    const stock=ctx.createPattern(art.paper,'repeat');
    const fiber=ctx.createPattern(flecks(),'repeat');
    let width=0,height=0,dpr=1, cameraX=start+210,cameraY=430,zoom=1, transform, sealBox;
    let sparks=[];
    let entranceDrawing;
    let sheet, scenery, previousPan, panorama;
    const visible=(x,padding=100)=>x>transform.left-padding && x<transform.right+padding;

    function viewport(viewWidth=canvas.clientWidth,viewHeight=canvas.clientHeight) {
      const w=Math.round(viewWidth), h=Math.round(viewHeight);
      if (!w || !h) return false;
      const ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1550000/(w*h)));
      if (w!==width || h!==height || ratio!==dpr || !canvas.width || !canvas.height) {
        width=w;
        height=h;
        dpr=ratio;
        sheet=scenery=previousPan=panorama=null;
        canvas.width=Math.round(w*dpr);
        canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.imageSmoothingQuality='high';
      return true;
    }

    function ruling(opacity=.23,target=ctx) {
      const pitch=Math.round(clamp(width*.018,14,20));
      const margin=clamp(width*.074,26,104);
      target.save();
      target.globalAlpha=opacity;
      target.strokeStyle='#6b87a6';
      target.lineWidth=.82;
      target.beginPath();
      for (let y=pitch*.72;y<height;y+=pitch) {
        target.moveTo(0,y);
        target.lineTo(width,y);
      }
      target.stroke();
      target.strokeStyle='#b45d57';
      target.lineWidth=.9;
      target.beginPath();
      target.moveTo(margin,0);
      target.lineTo(margin,height);
      target.moveTo(margin+3,0);
      target.lineTo(margin+3,height);
      target.stroke();
      target.restore();
    }

    function paintPaper(ctx,ruled) {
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
      if(ruled) ruling(.30,ctx);
    }

    // Compose paper stock once at the actual backing resolution. Blit 1:1,
    // including when fractional DPR rounds one of the viewport dimensions.
    function pageLayer() {
      const layer=document.createElement('canvas');
      layer.width=canvas.width;
      layer.height=canvas.height;
      const draw=layer.getContext('2d',{alpha:false});
      draw.setTransform(dpr,0,0,dpr,0,0);
      draw.imageSmoothingQuality='high';
      return draw;
    }

    function blit(target,layer) {
      target.save();
      target.resetTransform();
      target.drawImage(layer.canvas,0,0);
      target.restore();
    }

    function paper(ruled=true,target=ctx) {
      if(!sheet || sheet.ruled!==ruled) {
        sheet={draw:pageLayer(),ruled};
        paintPaper(sheet.draw,ruled);
      }
      blit(target,sheet.draw);
    }

    function back(image,pan,tall,alpha=1,target=ctx,scrolling=false) {
      const scale=Math.max(width/image.width,height/image.height)*(tall||1);
      const x=(width-image.width*scale)*pan;
      const y=(height-image.height*scale)*.43;
      target.save();
      target.globalAlpha*=alpha;
      target.globalCompositeOperation='multiply';
      // Full-resolution, single-panorama cache. Use the source directly
      // through dissolves and on ultra-wide/tall viewports.
      const pixels=Math.ceil(image.width*scale*dpr);
      if(scrolling && alpha===1 && pixels<=4096 && pixels*canvas.height<=3000000) {
        if(panorama?.image!==image) {
          const strip=document.createElement('canvas');
          strip.width=pixels;
          strip.height=canvas.height;
          const pen=strip.getContext('2d');
          pen.imageSmoothingQuality='high';
          pen.drawImage(image,0,y*dpr,image.width*scale*dpr,image.height*scale*dpr);
          panorama={image,strip};
        }
        target.resetTransform();
        target.drawImage(panorama.strip,Math.round(x*dpr),0);
      } else target.drawImage(image,x,y,image.width*scale,image.height*scale);
      target.restore();
      return {x,y,w:image.width*scale,h:image.height*scale};
    }

    function backdrop(dark,portrait,ruled,scrolling) {
      const vale=mix(.13,.92,ease(260,3600,cameraX));
      const cavePan=mix(.19,.88,ease(cave,end,cameraX));
      // During a pan or crossfade, draw straight to the stage. Only keep
      // a composite when the camera settles within 1/8 of a device pixel.
      const image=dark?art.cave:art.vale;
      const tall=dark?(portrait?1.06:1.08):(portrait?1.04:1.13);
      const span=image.width*Math.max(width/image.width,height/image.height)*tall-width;
      const key=dark>0&&dark<1?null:
        [ruled,dark,scrolling,Math.round((dark?cavePan:vale)*span*dpr*8)].join('/');
      if(key && key===scenery?.key) {
        blit(ctx,scenery.draw);
        return;
      }
      const hold=key && key===previousPan;
      previousPan=key;
      const target=hold?(scenery?.draw||pageLayer()):ctx;
      paper(ruled,target);
      if(dark<1) back(art.vale,vale,portrait?1.04:1.13,1-dark*.88,target,scrolling);
      if(dark) back(art.cave,cavePan,portrait?1.06:1.08,dark,target,scrolling);
      if(hold) {
        scenery={key,draw:target};
        blit(ctx,target);
      }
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

    function inked(image,left,top,w,h,pressed=false, target=ctx) {
      target.drawImage(image,left,top,w,h,0,0,w,h);
      const marks=frameMarks(image,left,top,w,h);
      target.lineCap='round';
      target.strokeStyle=pressed?'#8e4038bb':'#39373a9f';
      target.lineWidth=pressed?2.8:1.65;
      target.stroke(marks.edge);
      target.strokeStyle='#493b4568';
      target.lineWidth=1.35;
      target.stroke(marks.shade);
      target.strokeStyle='#f9e9c69c';
      target.lineWidth=1.26;
      target.stroke(marks.tooth);
    }

    function sprite(name,move,t,x,y,h,face=1,opts={},target=ctx) {
      const data=atlas[name];
      const action=data.actions[move]||data.actions.idle;
      const portion=opts.hold?clamp(t,0,.999):((t%1)+1)%1;
      const frame=clamp(opts.cel??Math.floor(portion*action.count),0,action.count-1);
      const index=action.start+frame;
      const size=h/data.standing;
      const sole=opts.pin ? clamp(action.sole[frame],-13,33) : 0;
      target.save();
      target.translate(x,y);
      target.scale(face,1);
      if (opts.tilt) target.rotate(opts.tilt);
      if (opts.squash) target.scale(1+opts.squash*.57,1-opts.squash);
      if (opts.alpha!==undefined) target.globalAlpha=opts.alpha;
      target.scale(size,size);
      target.translate(-data.x,-(data.y-sole));
      inked(art[name],index%data.cols*data.width,Math.floor(index/data.cols)*data.height,
        data.width,data.height,opts.flash,target);
      target.restore();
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

    function wing(x,y,h,face,cel,rest=false,target=ctx) {
      const poses=[
        ['wing-fold',.09,.79,.87],['wing',-.33,.88,.84],['wing',-.15,1.01,1.04],
        ['wing',.15,.97,1],['wing-fold',.4,.96,.86]
      ];
      const [name,tilt,span,lift]=poses[rest?0:cel];
      const image=art[name];
      const size=h/image.height;
      target.save();
      target.translate(x,y);
      target.scale(face,1);
      target.rotate(tilt);
      target.scale(size*span,size*lift);
      target.translate(-image.width*.89,-image.height*.93);
      inked(image,0,0,image.width,image.height,false,target);
      target.restore();
    }

    function waxShape(shape,[left,top,w,h],fill,shade,rim,seed) {
      ctx.fillStyle=fill;
      ctx.fill(shape);
      ctx.save();
      ctx.clip(shape);
      for(let i=0;i<37;i++) {
        const x=left+grain(i,seed)*w, y=top+grain(i,seed+14)*h;
        const length=3+grain(i,seed+31)*15;
        ctx.strokeStyle=i%4===0?'#f0c68488':shade;
        ctx.lineWidth=.55+grain(i,seed+6)*1.37;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x+length*.44,y-length*.26,x+length,y-length*.61);
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth=1.65;
      ctx.strokeStyle=rim;
      ctx.stroke(shape);
    }

    function raisedClaw(lift) {
      const x=112+42*lift,y=188-49*lift;
      const arm=new Path2D();
      arm.moveTo(94,167);
      arm.quadraticCurveTo(109,157,x-13,y-10);
      arm.quadraticCurveTo(x+5,y-19,x+13,y-1);
      arm.quadraticCurveTo(x+16,y+13,132,194);
      arm.quadraticCurveTo(113,210,98,202);
      arm.quadraticCurveTo(87,194,94,167);
      waxShape(arm,[89,y-11,69,214-y],'#bf634d','#973e3689','#694137',53);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.26-lift*.43);
      waxShape(new Path2D('M-14 5 Q-18-1-11-9 Q-4-17 5-14 L14-8 Q20 0 13 8 L8 13 L-3 15 Q-13 14-14 5Z'),
        [-17,-16,36,31],'#937a48','#665737ba','#584533',67);
      ctx.fillStyle='#f5d398';
      ctx.strokeStyle='#745239';
      ctx.lineWidth=1.15;
      for(const tip of [-6,1,8]){
        const nail=new Path2D();
        nail.moveTo(8,tip-3);
        nail.quadraticCurveTo(18,tip-7,19,tip-1);
        nail.quadraticCurveTo(15,tip+5,10,tip+4);
        nail.closePath();
        ctx.fill(nail);
        ctx.stroke(nail);
      }
      ctx.restore();
    }

    function openJaw(amount) {
      ctx.save();
      ctx.translate(bossArt.mouthX,bossArt.mouthY);
      ctx.scale(1,amount);
      waxShape(new Path2D('M-68-5 Q-49 6-25-1 L-6-7 L4-6 Q8 5 1 12 L-10 20 L-25 22 L-37 18 L-55 15 Q-67 5-68-5Z'),
        [-68,-6,76,29],'#b65e4a','#8a443b9c','#684037',71);
      waxShape(new Path2D('M-68-6 L-53-3 L-36-4 L-21-6 L-10-6 L3-10 L4 3 L-3 9 L-17 13 L-28 12 L-41 10 Q-56 7-68-6Z'),
        [-68,-10,73,23],'#61403c','#3e293085','#673e37',97);
      ctx.fillStyle='#e4a16e';
      ctx.fill(new Path2D('M-42 8 Q-27 1-14 9 L-21 12 Q-32 13-42 8Z'));
      ctx.fillStyle='#f6ddb0';
      ctx.fill(new Path2D('M-32-5 L-22-6 Q-23 2-28 3Z M-15-7 L-6-8 Q-7 0-11 2Z M-8 10 L-5 3 L-1 7Z'));
      ctx.restore();
    }

    function paintEntrance(x,y,face,age) {
      const w=418,h=332,originX=185,originY=323;
      if (!entranceDrawing) {
        const board=document.createElement('canvas');
        board.width=w;
        board.height=h;
        const target=board.getContext('2d');
        const height=bossArt.height;
        wing(originX-face*height*.06,originY-height*.71,height*.71,face,0,true,target);
        sprite('dragon','idle',0,originX,originY,height,face,{cel:0,pin:true},target);
        entranceDrawing=spaceDragonPencil.create(board,{
          seed:528,sweep:true,pencilLead:.32,
          guides:[
            {points:[[.11,.51],[.20,.46],[.27,.46],[.37,.39]],color:'#785d55a0'},
            {points:[[.46,.55],[.54,.39],[.66,.25],[.74,.23]],color:'#785d5596'},
            {points:[[.43,.78],[.49,.86],[.60,.89],[.68,.86]],color:'#785d557b'}
          ]
        });
      }
      const progress=clamp((age-bossEntrance.drawStart)/(bossEntrance.drawEnd-bossEntrance.drawStart),0,1);
      entranceDrawing.draw(ctx,x-originX,y-originY,w,h,progress);
    }

    function paintDragon(dragon,time) {
      const {x,face,phase,age,hit}=dragon;
      const y=ground(x)+1, h=bossArt.height;
      const attack=bossPose(dragon);
      if (phase==='arrival'&&!attack) {
        paintEntrance(x,y,face,age);
        return;
      }
      const down=phase==='down';
      const low=phase==='exposed';
      const wings=[0,1,2,2,3,4,4,1];
      const flap=attack?.wing??wings[Math.floor(age*9)%wings.length];
      const openWings=phase==='arrival'&&(flap===2||flap===3);
      if (!down || age<.31) {
        wing(x-face*h*.06,y-h*(low?.64:.71),h*(openWings?.86:.71),face,flap,!attack);
      }
      if (attack) {
        const {width,height,cols,actions}=atlas.dragon;
        const index=actions.breath.start+attack.cel;
        ctx.save();
        ctx.translate(attack.x,attack.y);
        ctx.scale(face,1);
        ctx.rotate(attack.tilt);
        ctx.scale(bossArt.scale,bossArt.scale);
        ctx.translate(-attack.foot,-bossArt.footY);
        inked(art.dragon,index%cols*width,Math.floor(index/cols)*height,width,height,hit>.15&&!reduced);
        if(attack.claw) raisedClaw(attack.claw);
        if(attack.jaw) openJaw(attack.jaw);
        ctx.restore();
        return;
      }
      let move='idle', cel=restCels[Math.floor(time*6)%restCels.length];
      if(down) {
        move='die';
        cel=heldCel([[0,0],[.09,1],[.19,3],[.31,4],[.43,5],[.54,6],[.69,7]],age);
      }
      sprite('dragon',move,0,x,y,h,face,{cel,pin:!down,tilt:low?-.066:0,squash:low?.065:0,
        flash:hit>.15&&!reduced});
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
      const cel=reduced?1:Math.floor(time*(rain?12:8))%fireCels.length;
      const outline=new Path2D();
      for(const [px,py] of fireCels[cel]) outline.lineTo(px,py);
      outline.closePath();
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(s,s);
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.fillStyle='#d7834a53';
      ctx.fill(outline);
      ctx.save();
      ctx.clip(outline);
      for (const [ink,weight,start,step] of [
        ['#bd563bd0',2.7,-36,4.2],['#d3833baa',1.9,-32,5.2],['#f5c36cd8',2.2,-24,4.3]
      ]) {
        ctx.strokeStyle=ink;
        ctx.lineWidth=weight;
        ctx.beginPath();
        for(let i=0;i<13;i++) {
          const skew=(grain(i,cel+12)-.5)*8;
          const rank=start+i*step;
          ctx.moveTo(-20+skew,rank+4);
          ctx.quadraticCurveTo(skew*.28,rank-3,18+skew,rank-13-grain(i,cel+35)*7);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle='#854735bb';
      ctx.lineWidth=2.0;
      ctx.stroke(outline);
      ctx.strokeStyle=rain?'#a94e3bd9':'#b6703b8b';
      ctx.lineWidth=rain?2.5:1.3;
      ctx.beginPath();
      if(rain) {
        const extra=[0,5,-4,3][cel];
        ctx.moveTo(-15,-21);
        ctx.quadraticCurveTo(-11,-27,-12+extra,-51);
        ctx.moveTo(5,-30);
        ctx.quadraticCurveTo(7,-44,3-extra,-64+extra);
        stroke(16,-19,19,-44+extra);
        stroke(-18,-13,-25,-35+extra*2);
      } else for(let i=0;i<8;i++) {
        const angle=i*Math.PI*.25+(cel-1)*.052;
        const r=22+grain(i,cel+44)*5;
        stroke(Math.cos(angle)*r,Math.sin(angle)*r-7,Math.cos(angle)*(r+6),Math.sin(angle)*(r+6)-5);
      }
      ctx.stroke();
      ctx.strokeStyle='#ffe4a7ba';
      ctx.lineWidth=1.75;
      ctx.beginPath();
      for(let i=0;i<6;i++) stroke(-9+i*3,1-i*.5,-4+i*2,-8-i*2+(cel-1)*2);
      ctx.stroke();
      ctx.restore();
    }

    function fireStream({x,y,face,length,profile},cel,angle=0,opacity=1) {
      function edge(spread) {
        const outline=new Path2D();
        for(const [at,top,bottom] of profile) {
          outline.lineTo(at*length,mix((top+bottom)*.5,top,spread));
        }
        for(let i=profile.length-1;i>=0;i--) {
          const [at,top,bottom]=profile[i];
          outline.lineTo(at*length,mix((top+bottom)*.5,bottom,spread));
        }
        outline.closePath();
        return outline;
      }
      const outline=edge(1);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(face,1);
      ctx.rotate(angle);
      if(angle) ctx.scale(1,.74);
      ctx.globalAlpha*=opacity;
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.fillStyle='#d47c4cc4';
      ctx.fill(outline);
      ctx.fillStyle='#e6a054d4';
      ctx.fill(edge(.72));
      ctx.fillStyle='#f3c777c9';
      ctx.fill(edge(.42));
      ctx.save();
      ctx.clip(outline);
      for(const [ink,weight,seed] of [['#a94c38c9',2.6,89],['#c36336e0',2.1,127],['#ffe5a2db',2.5,149]]) {
        ctx.strokeStyle=ink;
        ctx.lineWidth=weight;
        ctx.beginPath();
        for(let i=0;i<47;i++) {
          const x=grain(i,seed+cel)*length;
          const y=(grain(i,seed+cel*3+6)-.45)*97;
          const span=7+grain(i,seed+cel+19)*Math.min(57,length*.28);
          ctx.moveTo(x,y);
          ctx.quadraticCurveTo(x+span*.43,y-5-grain(i,seed)*9,x+span,y-4);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth=1.9;
      ctx.strokeStyle='#a451388f';
      ctx.stroke(outline);
      ctx.restore();
    }

    function paintBreath(dragon) {
      const cel=Math.floor(dragon.age*12);
      const jet=frontFlame(dragon);
      if(jet) fireStream(jet,reduced?1:cel%4);
      if(dragon.phase!=='sky-fire') return;
      const frame=bossPose(dragon), mouth=bossMouth(dragon,frame);
      const angle=frame.tilt-.43;
      const distance=(mouth.y-transform.top+80)/-Math.sin(angle);
      const time=cel/12;
      const head=distance*ease(0,.43,time), tail=head*ease(.43,bossTiming.skyFire,time)*.86;
      if(head-tail<2) return;
      fireStream({
        x:mouth.x+mouth.face*Math.cos(angle)*tail,y:mouth.y+Math.sin(angle)*tail,
        face:mouth.face,length:head-tail,profile:flameProfiles[cel%flameProfiles.length]
      },reduced?1:cel%4,angle,1-ease(.49,bossTiming.skyFire,time));
    }

    function paintFallingFire(balls,time,afterHit,opacity) {
      if (!balls.length||!opacity) return;
      ctx.save();
      ctx.globalAlpha*=opacity;
      for (const b of balls) {
        if(!visible(b.x)||b.impact||b.burst) continue;
        const age=b.age+afterHit;
        if (age>=bossTiming.warning+bossTiming.fall) continue;
        marker(b.x,ground(b.x)+1,time+b.x*.012);
        if (age>=bossTiming.warning) {
          const y=fireY(afterHit?{...b,age}:b);
          flame(b.x,y+9,1.12,time+b.x*.019,true);
          ctx.save();
          ctx.globalAlpha*=.65;
          flame(b.x+6,y-26,.67,time*.8,true);
          ctx.restore();
        }
      }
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
      const cel=reduced?0:Math.floor(t*8)%4;
      ctx.save();
      ctx.translate(x,y);
      ctx.lineCap='round';
      ctx.fillStyle=['#c147332b','#c1473338','#c1473349','#c1473333'][cel];
      ctx.strokeStyle='#ac473b';
      ctx.lineWidth=3;
      ctx.beginPath();
      for(let i=0;i<=40;i++) {
        const a=i*Math.PI/20;
        const r=1+(grain(i%40,96+cel)-.5)*.12;
        ctx.lineTo(Math.cos(a)*46*r,Math.sin(a)*12*r);
      }
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle='#da9d50cd';
      ctx.lineWidth=1.65;
      ctx.beginPath();
      for(let i=0;i<24;i++) {
        const a=i*Math.PI/12;
        if(grain(i,44+cel)>.32) stroke(Math.cos(a)*44,Math.sin(a)*11,Math.cos(a+.16)*44,Math.sin(a+.16)*11);
      }
      for(let i=-3;i<=3;i++) stroke(i*10+cel-2,-5,i*10-7,5);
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
        'window','impact','release','rescue','dragon-down','lunge','gate','roar'].includes(name)) return;
      const live=name==='roar'?.66:name==='hurt'?(data.source==='moss'?.37:.57):name==='swipe'?.27:name==='window'?1.45:
        name==='step'?.32:name==='rescue'?1.42:.63;
      if (sparks.length>36) sparks.shift();
      sparks.push({...data,name,born:time,live});
    }

    function hurtInk({source,force},t) {
      ctx.scale(force,1);
      if(source==='front-fire') {
        for(let i=0;i<16;i++) {
          const x=grain(i,404)*31+90*t, y=(grain(i,214)-.48)*(54+54*t);
          const span=(15+grain(i,341)*46)*(1-.48*t);
          ctx.strokeStyle=['#a54b38','#dc8647','#ffe2a3','#71534a'][i%4];
          ctx.lineWidth=1.5+grain(i,6)*2.6;
          ctx.beginPath();
          ctx.moveTo(x-span,y+5);
          ctx.quadraticCurveTo(x-span*.48,y+grain(i,16)*8-8,x,y);
          ctx.stroke();
        }
      } else if(source==='fireball') {
        for(let i=0;i<14;i++) {
          const lane=i/13, raise=Math.sin(lane*Math.PI);
          const x=(lane-.5)*(95+112*t), y=-raise*(30+39*t)+(grain(i,611)-.25)*22;
          const reach=(8+grain(i,29)*24)*(1-.55*t);
          ctx.strokeStyle=['#b24e37','#e8a755','#ffe4a2','#76514c'][i%4];
          ctx.lineWidth=1.8+grain(i,7)*2.45;
          ctx.beginPath();
          ctx.moveTo(x*.5,y+reach);
          ctx.lineTo(x*.75,y+reach*.36);
          ctx.lineTo(x,y);
          ctx.stroke();
        }
        ctx.strokeStyle='#a75c4499';
        ctx.lineWidth=2.3;
        ctx.beginPath();
        ctx.ellipse(0,20+13*t,24+t*47,5+4*t,-.06,.07,Math.PI*.9);
        ctx.stroke();
      } else {
        for(let i=0;i<9;i++) {
          const angle=(i-4)*.31, reach=(18+grain(i,403)*21)*(1+.52*t);
          const x=Math.cos(angle)*reach+18*t,y=Math.sin(angle)*reach;
          ctx.strokeStyle=['#64503b','#c18749','#ecca80'][i%3];
          ctx.lineWidth=1.55+grain(i,7)*2.75;
          ctx.beginPath();
          ctx.moveTo(x*.21,y*.42);
          ctx.lineTo(x*.55,y*.58+4-grain(i,9)*8);
          ctx.lineTo(x,y);
          ctx.stroke();
        }
      }
    }

    function graceMarks(x,y,remaining) {
      if(remaining<=0) return;
      const age=hurtGrace-remaining;
      const frame=reduced?0:Math.floor(age*9);
      ctx.save();
      ctx.translate(x,y-54);
      ctx.globalAlpha=ease(.075,.23,age)*(1-ease(.76,hurtGrace,age))*.78;
      for(const side of [-1,1]) {
        for(let i=0;i<3;i++) {
          const x=side*(29+grain(i,60+frame)*13), y=-37+i*29+grain(i,82+frame)*10;
          ctx.strokeStyle=i%2?'#e9c684':'#8d6a52';
          ctx.lineWidth=i%2?2.7:2;
          ctx.beginPath();
          ctx.moveTo(x-3*side,y-7);
          ctx.quadraticCurveTo(x+3*side,y-1,x+2*side,y+9+grain(i,24)*7);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function effects(time) {
      if(!sparks.length) return;
      sparks=sparks.filter(f=>time-f.born<f.live);
      for (const f of sparks) {
        if (!visible(f.x,160)) continue;
        const age=time-f.born;
        const t=clamp(Math.floor(age*12)/12/f.live,0,1);
        ctx.save();
        ctx.translate(f.x,f.y);
        ctx.globalAlpha=Math.max(.14,1-t)*.91;
        ctx.lineCap='round';
        ctx.lineJoin='round';
        if (f.name==='swipe') {
          if(age<.07) {ctx.restore();continue;}
          ctx.scale(f.face,1);
          ctx.rotate(age<.155?-.18:age<.225?-.01:.12);
          for(let i=0;i<9;i++) {
            const sway=grain(i,43)*9;
            ctx.strokeStyle=i%3===0?'#774f45':i%3===1?'#ca7d42':'#ebbc63';
            ctx.lineWidth=i%3===0?2.15:1.65;
            ctx.beginPath();
            ctx.moveTo(36+i*4+sway,-68+i*4.9);
            ctx.bezierCurveTo(124-i*2,-87+i*3.6,164-i*2+i%2*sway,-11+i*2,91+i*4,49-i*4);
            ctx.stroke();
          }
        } else if (f.name==='roar') {
          ctx.scale(f.face,1);
          const push=25+t*108;
          for(let i=0;i<7;i++) {
            const spread=(i-3)*(.15+t*.09);
            const x=push+grain(i,82)*12, y=x*spread-14;
            ctx.lineWidth=1.6+grain(i,44)*2.3;
            ctx.strokeStyle=i%3?'#8f5a46':'#d09860';
            ctx.beginPath();
            ctx.moveTo(x,y);
            ctx.lineTo(x+12,y+spread*10-4);
            ctx.lineTo(x+34+grain(i,61)*31,y+spread*52);
            ctx.stroke();
          }
        } else if (f.name==='hurt') {
          hurtInk(f,t);
        } else {
          const dust=['step','jump','land','release','gate'].includes(f.name);
          const color=dust?'#927b59':f.name==='impact'?'#ba553a':'#a47639';
          const count=f.name==='step'?5:dust?8:11;
          ctx.strokeStyle=color;
          ctx.lineWidth=dust?1.8:2.5;
          ctx.beginPath();
          for (let i=0;i<count;i++) {
            const angle=i*2.399+(dust?.23:0);
            const ray=Math.sin(angle), rise=Math.cos(angle);
            const x=ray*(14+i*4.4)*(t+.095)*1.6;
            const y=rise*(14+i*4)*(t+.095)-(dust?17:26)*t;
            if (dust) {
              ctx.moveTo(x-4,y+1);
              ctx.quadraticCurveTo(x+rise*3,y-5,x+ray*6,y-3);
              if(i%2===0) stroke(x-3,y+3,x+4,y+1);
            } else if(i%3===0) {
              const reach=(12+i%5)*(1-t*.39);
              ctx.moveTo(x-ray*reach*.34,y-rise*reach*.36);
              ctx.lineTo(x+rise*1.9,y-ray*2.2);
              ctx.lineTo(x+ray*reach,y+rise*reach);
            } else {
              const reach=(3+i%5)*(1-t*.49);
              stroke(x-rise*reach,y-ray*reach,x+rise*reach,y+ray*reach);
            }
          }
          ctx.stroke();
          if(!dust&&t<.51) {
            ctx.strokeStyle='#f7ce87';
            ctx.lineWidth=2.4;
            ctx.beginPath();
            for(let i=0;i<7;i++) {
              const a=i*Math.PI*.286;
              stroke(Math.cos(a)*11,Math.sin(a)*11,Math.cos(a+.12)*(16+i),Math.sin(a)*(14+i));
            }
            ctx.stroke();
          }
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
      const {hero,mosses,dragon}=game;
      const time=options.time ?? game.time;
      const pose=options.procession;
      const actorX=pose?.x??hero.x, actorY=pose?.y??hero.y;
      const dark=ease(cave-18,cave+270,hero.x);
      const portrait=width/height<.81;
      const active=dragon.phase!=='sleeping'&&!dragon.cleared;
      const arriving=dragon.phase==='arrival';
      const entranceFocus=arriving?ease(0,.40,dragon.age)*(1-ease(2.91,bossEntrance.end,dragon.age)):0;
      const close=options.closeup||0;
      const ending=options.ending||0;
      const defeat=options.dead??0;
      const hazardOpacity=1-ease(.06,.34,defeat);
      const visibleDragon=defeat&&active?{
        ...dragon,phase:hazardOpacity?dragon.phase:'exposed',age:dragon.age+defeat
      }:dragon;
      const base=Math.min(height/563,width/655);
      const framing=ending?1+ease(.25,2.8,ending)*.14:active?mix(.87,portrait?1.06:1.02,entranceFocus):1+close*.39;
      zoom=options.snap?framing:mix(zoom,framing,1-Math.exp(-dt*6));
      const scale=base*zoom;
      const look=width/scale;
      const anchor=pose?.focusX??actorX;
      const mainFocus=ending?mix(princess-28,tablet-18,ease(.98,3.3,ending)):
        active?clamp(anchor+look*(portrait?.32:.20),gate+look*.32,dragon.x-25):anchor+look*mix(.185,.065,close);
      const focus=mix(mainFocus,dragon.x+look*(portrait?.065:-.055),entranceFocus);
      const high=ending?ground(princess)-37*ease(1.65,3,ending):ground(anchor)-close*27;
      if (options.snap) {cameraX=focus;cameraY=high;}
      else {
        cameraX=mix(cameraX,focus,1-Math.exp(-dt*(arriving?10:5)));
        cameraY=mix(cameraY,high,1-Math.exp(-dt*4));
      }

      backdrop(dark,portrait,!options.plainPaper,!options.snap);
      sparrows(time,(1-dark)*.52);
      const roarAge=dragon.age-bossEntrance.roar;
      const shiver=arriving&&!reduced&&roarAge>=0&&roarAge<.39?
        [2,-4,3,-2,1][Math.floor(roarAge*20)%5]*(1-ease(.09,.39,roarAge)):0;
      const ox=width/2-cameraX*scale+shiver;
      const oy=height*(portrait?.755:.78)-cameraY*scale;
      transform={scale,ox,oy,left:-ox/scale,right:(width-ox)/scale,top:-oy/scale,bottom:(height-oy)/scale};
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
      paintFallingFire(game.balls,time,defeat,hazardOpacity);
      for (const moss of mosses) {
        if ((!moss.hp&&moss.age>=1.6) || !visible(moss.x,150)) continue;
        const y=ground(moss.x), dead=!moss.hp;
        const walking=moss.phase==='chase'||moss.phase==='patrol';
        const stride=Math.floor(moss.age*(moss.phase==='chase'?11:7))%mossCels.length;
        let pose=walking?mossCels[stride]:'moss';
        if(moss.phase==='windup') pose='moss-braced';
        else if(moss.phase==='lunge') pose='moss-lunge';
        else if(moss.phase==='hurt') pose='moss-hit';
        else if(dead) pose=moss.age<.18?'moss-hit':'moss-braced';
        const image=art[pose];
        const size=88/image.height;
        shadow(moss.x,y,57,.35);
        ctx.save();
        ctx.translate(moss.x,y+1);
        ctx.scale(moss.face>0?-size:size,size);
        if(dead) {
          ctx.rotate(moss.age<.13?-.06:moss.age<.30?-.22:-.49);
          ctx.globalAlpha=moss.age<1.04?1:moss.age<1.28?.58:.24;
        }
        ctx.translate(-image.width*.5,-image.height);
        inked(image,0,0,image.width,image.height,moss.hit>.08&&!reduced);
        ctx.restore();
        if(moss.phase==='windup') marker(moss.x+47*moss.face,y-3,time);
      }
      if (dragon.phase!=='sleeping' && visible(dragon.x,360) && (dragon.hp||dragon.age<3.1)) {
        shadow(dragon.x,ground(dragon.x),166,.53*(arriving?ease(.69,bossEntrance.drawEnd,dragon.age):1));
        ctx.save();
        if (!dragon.hp) ctx.globalAlpha=1-ease(1.72,3.1,dragon.age);
        paintDragon(visibleDragon,time);
        ctx.restore();
      }
      if(hazardOpacity) {
        ctx.save();
        ctx.globalAlpha*=hazardOpacity;
        paintBreath(visibleDragon);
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
      const alive=options.dead===undefined;
      const reaction=alive?hero.reaction:null;
      const flinch=reaction?hurtCels[reaction.source].findLast(([at])=>reaction.age>=at):null;
      if(alive) graceMarks(actorX,actorY,hero.invincible);
      let move='idle', t=0, cel=restCels[Math.floor(time*7)%restCels.length];
      if (!alive) {
        move='die';cel=heldCel(fallCels,options.dead);
      } else if (flinch) {
        cel=flinch[1];move=cel?'jump':'idle';
      } else if (hero.strike>=0) {
        move='strike';cel=heldCel(strikeCels,hero.strike);
      } else if (!hero.grounded||hero.land>.034) {
        move='jump';cel=hero.grounded?6:heldCel(jumpCels,(hero.vy+475)/950);
      } else if (Math.abs(hero.vx)>28 && !ending) {
        move='run';
        const step=Math.floor((hero.face>0?actorX:end-actorX)/25);
        cel=runCels[step%runCels.length];
      }
      if (pose?.move) {move=pose.move;t=pose.t??0;cel=pose.cel;}
      const face=pose?.face??(ending&&ending<.40?1:hero.face);
      sprite('hero',move,t,actorX,actorY,113,face,{
        cel,hold:move==='strike'||move==='jump'||move==='die',pin:move!=='die',
        tilt:pose?.tilt??(flinch?flinch[2]*reaction.force*face:0),
        squash:flinch?.[3],
        flash:alive&&hero.stagger>0&&!reduced
      });
      effects(time);
      ctx.restore();
      if(!options.plainPaper) ruling(.15);
    }

    return {
      render(game,dt,options={}) {
        if(viewport()) world(game,dt,options);
      },
      viewport,paper,ruling,back,sprite,prop,shadow,world,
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
