/* Three pieces of paper with held panels and the strokes that draw their world open. */
const spaceDragonFilm = (() => {
  const {clamp,ease,mix,ground}=spaceDragonGame;
  const paperEntry=.36, brushStarts=[0,paperEntry,paperEntry], brushLengths=[1.31,1.10,1.18];
  const seeds=[127,266,405], action=[1.79,4.07,1.95], holds=[.30,.43,.48];
  const actionStarts=brushStarts.map((start,i)=>start+brushLengths[i]);
  const times=actionStarts.map((start,i)=>start+action[i]+holds[i]), spreadTime=2.05;
  const actionCues=[
    [['wind',.02],['step',.63]],
    [['flap',.55],['flap',1.24],['land',2.05],['flap',2.43],['flap',3.14]],
    [['swipe',.61],['step',1.17],['step',1.53],['step',1.76]]
  ];
  const cues=actionCues.map((sounds,i)=>[
    ...(i?[['page',i===1?.23:.25]]:[]),
    ...spaceDragonPencil.hatchBeats(seeds[i]).map(({start})=>['brush',brushStarts[i]+start*brushLengths[i]]),
    ...sounds.map(([name,at])=>[name,actionStarts[i]+at])
  ]);
  const talonReach=[.145,.145,.15,.16,.19,.20,.19,.17,.16,.15];
  const talonLift=[.13,.12,.15,.19,.28,.35,.36,.30,.15,.11];
  const rates=[9,12,11];
  const exposure = (time,fps=10) => Math.floor(Math.max(0,time)*fps+.0001)/fps;
  const restingAngles=[-.017,.022,-.014];

  function copy(canvas) {
    const shot=document.createElement('canvas');
    shot.width=canvas.width;
    shot.height=canvas.height;
    shot.getContext('2d').drawImage(canvas,0,0);
    return shot;
  }

  function view(resources,width,height) {
    const canvas=document.createElement('canvas');
    const scene=spaceDragonScene.create(canvas,resources,false);
    scene.viewport(width,height);
    return {canvas,scene,ctx:scene.ctx,w:scene.width,h:scene.height};
  }

  function boxes(w,h) {
    const portrait=w/h<.88;
    const wide=[
      [.085,.116,.361,.421],
      [.441,.098,.474,.443],
      [.150,.558,.731,.344]
    ];
    const tall=[
      [.115,.091,.788,.254],
      [.080,.348,.830,.262],
      [.123,.614,.758,.273]
    ];
    return (portrait?tall:wide).map(([x,y,width,height])=>({
      x:Math.round(x*w),y:Math.round(y*h),w:Math.round(width*w),h:Math.round(height*h)
    }));
  }

  function corners({x,y,w,h},index) {
    const edge=Math.min(w,h);
    const lean=(index===1?-1:1)*edge*.015;
    return [[x+3,y+lean],[x+w-2,y-lean*.60],[x+w,y+h-lean],[x,y+h+lean*.68]];
  }

  function paperEdge(box,index) {
    const {x,y,w,h}=box,pad=clamp(Math.min(w,h)*.047,7,17);
    const points=[
      [x-pad+2,y-pad+1],[x+w*.32,y-pad-1],[x+w*.72,y-pad+index*.48],[x+w+pad-2,y-pad+2],
      [x+w+pad+1,y+h*.29],[x+w+pad-1,y+h*.76],[x+w+pad-4,y+h+pad+1],
      [x+w*.72,y+h+pad-1.4],[x+w*.30,y+h+pad+1],[x-pad+1,y+h+pad-1],
      [x-pad-1,y+h*.66],[x-pad,y+h*.23]
    ];
    const edge=new Path2D();
    edge.moveTo(...points[0]);
    for(const point of points.slice(1)) edge.lineTo(...point);
    edge.closePath();
    return edge;
  }

  function placePaper(ctx,stock,box,index,paint,{entry=1,weight=1,turn=restingAngles[index]}={}) {
    const {x,y,w,h}=box, lift=1-entry;
    const originX=x+w*.5,originY=y+h*.4;
    ctx.save();
    ctx.translate(originX+lift*w*.12,originY+lift*h*(index===1?-.12:.17));
    ctx.rotate(turn+lift*(index===1?.075:-.088));
    ctx.scale(1,mix(.18,1,entry));
    ctx.translate(-originX,-originY);
    if(weight>.01) {
      const edge=paperEdge(box,index);
      ctx.save();
      ctx.globalAlpha*=weight;
      ctx.shadowColor='#65483465';
      ctx.shadowBlur=5+9*lift;
      ctx.shadowOffsetX=1+8*lift;
      ctx.shadowOffsetY=3+12*lift;
      ctx.fillStyle=['#f9edd3','#fff3da','#faf0d7'][index];
      ctx.fill(edge);
      ctx.shadowColor='transparent';
      ctx.strokeStyle='#987c59bd';
      ctx.lineWidth=.86;
      ctx.stroke(edge);
      ctx.clip(edge);
      ctx.globalCompositeOperation='multiply';
      ctx.globalAlpha*=.32;
      ctx.fillStyle=stock;
      ctx.fillRect(x-22,y-22,w+44,h+44);
      ctx.restore();
    }
    paint();
    ctx.restore();
  }

  function inkFrame(ctx,box,index,trace=1) {
    ctx.save();
    ctx.strokeStyle='#70819823';
    ctx.lineWidth=.65;
    ctx.beginPath();
    const pitch=clamp(box.h/18,11,17);
    for(let y=box.y+pitch*.66;y<box.y+box.h;y+=pitch) {
      ctx.moveTo(box.x,y);
      ctx.lineTo(box.x+box.w,y);
    }
    ctx.stroke();
    const edge=corners(box,index);
    spaceDragonPencil.frame(ctx,[...edge,edge[0]],trace,101+index*29);
    ctx.restore();
  }

  function ghostPaper(ctx,box,index) {
    const {x,y,w,h}=box;
    const length=Math.min(w,h)*.065;
    ctx.save();
    ctx.lineWidth=1;
    ctx.strokeStyle='#8b71603b';
    ctx.lineCap='round';
    ctx.beginPath();
    for(const [px,py,dx,dy] of [[x,y,1,1],[x+w,y,-1,1],[x+w,y+h,-1,-1],[x,y+h,1,-1]]) {
      ctx.moveTo(px-dx*2,py+dy*length);
      ctx.quadraticCurveTo(px,py+dy*length*.42,px+dx,py);
      ctx.quadraticCurveTo(px+dx*length*.49,py+index-1,px+dx*length,py+dy*.8);
    }
    ctx.stroke();
    ctx.restore();
  }

  function picture(ctx,img,box) {
    ctx.drawImage(img,box.x,box.y,box.w,box.h);
  }

  function create(canvas,resources,scene,reduced) {
    const {art}=resources;
    const ctx=scene.ctx;
    const stock=ctx.createPattern(art.paper,'repeat');
    let comic, next;

    function composition(width,height) {
      if (comic?.width===width&&comic.height===height&&comic.pixels===canvas.width && comic.rows===canvas.height) return comic;
      next=null;
      comic={width,height,pixels:canvas.width,rows:canvas.height,boxes:boxes(width,height),layers:[],drafts:[],held:[],live:null,cutout:null};
      return comic;
    }

    function balcony(layer,index) {
      const {w,h,ctx}=layer;
      const image=art.balcony;
      const subject=w*(index===0?.592:.404);
      const ledge=h*(index===0?.786:.838);
      const ratio=Math.max(w/image.width,h/image.height,(subject+w*.018)/(image.width*.365));
      const width=image.width*ratio,height=image.height*ratio;
      ctx.fillStyle='#f8efd8';
      ctx.fillRect(0,0,w,h);
      ctx.save();
      ctx.globalCompositeOperation='multiply';
      ctx.globalAlpha=.43;
      ctx.fillStyle=ctx.createPattern(art.paper,'repeat');
      ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
      ctx.drawImage(image,subject-width*.365,ledge-height*.708,width,height);
      ctx.restore();
      return {x:subject,y:ledge};
    }

    function wind(layer,t,punch=0) {
      const {ctx,w,h}=layer;
      ctx.save();
      ctx.lineCap='round';
      for(let i=0;i<11;i++) {
        const slide=(i*.177+t*(.116+punch*.09))%1;
        const x=w*(1.09-slide*1.20),y=h*(.19+i%6*.099)-Math.sin(slide*5.7+i)*7;
        const span=Math.min(w,h)*(.018+i%4*.009+punch*.044);
        const alpha=Math.sin(slide*Math.PI)*(.20+punch*.36);
        ctx.globalAlpha=alpha;
        ctx.strokeStyle=i%3?'#587983':'#927140';
        ctx.lineWidth=i%3?1.22:1.6;
        ctx.beginPath();
        ctx.moveTo(x-span,y+1.7);
        ctx.quadraticCurveTo(x-span*.39,y+5.2,x+span*.26,y-2);
        ctx.stroke();
        if(i%3===1) {
          ctx.beginPath();
          ctx.moveTo(x-span*.56,y+4.4);
          ctx.quadraticCurveTo(x-span*.32,y+5.3,x+span*.15,y+2.2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function flutter(layer,t,attention) {
      const {ctx,w,h}=layer;
      ctx.save();
      ctx.strokeStyle='#415b65a0';
      ctx.lineJoin=ctx.lineCap='round';
      ctx.lineWidth=1.45;
      for(let i=0;i<3;i++) {
        const x=w*(.72+i*.067+t*.026+attention*.19),y=h*(.30-i*.059+Math.sin(t*2+i)*.018-attention*.23);
        const span=Math.min(w,h)*(.019-i*.0033);
        const wing=[-.24,.25,.55,.04][Math.floor((t*8+i)%4)]*span;
        ctx.beginPath();
        ctx.moveTo(x-span,y+wing);
        ctx.quadraticCurveTo(x-span*.44,y-span*.50,x,y+span*.12);
        ctx.quadraticCurveTo(x+span*.48,y-span*.61,x+span,y+wing-1.0);
        ctx.stroke();
      }
      ctx.restore();
    }

    function princess(layer,p,h,t,panic) {
      const retreat=ease(.42,1.32,panic);
      const stride=ease(.22,1.18,t);
      const x=p.x-(1-stride)*h*.43-retreat*h*.26;
      const y=p.y-4+ease(1.32,1.81,panic)*h*.027;
      const walking=panic>.42&&panic<1.28||panic===0&&t>.21&&t<1.20;
      const tilt=[-.008,.012,.022,.004][Math.floor(t*5)%4]-retreat*.12;
      layer.scene.shadow(x,y+1,h*.33,.36);
      layer.scene.sprite('princess',walking?'walk':'idle',
        walking?t*1.62:t*.63,x,y,h,1,{pin:true,tilt,squash:panic>1.32?.025:0});
    }

    function wing(ctx,x,y,height,face,beat,far,alpha) {
      const lifted=beat===0||beat===3;
      const leaf=lifted?art.wing:art['wing-fold'];
      const width=leaf.width*height/leaf.height;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(face,1);
      ctx.rotate([.28,.43,.07,-.32][beat]);
      ctx.scale(far?.82:1,far?.88:1);
      ctx.globalAlpha*=alpha;
      ctx.drawImage(leaf,-width*.924,-height*.903,width,height);
      ctx.restore();
    }

    function liftMarks(layer,x,y,bodyH,time) {
      const ctx=layer.ctx;
      ctx.save();
      ctx.strokeStyle='#725444b4';
      ctx.lineWidth=Math.max(1.1,bodyH*.009);
      ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<6;i++) {
        const d=(i+1)*(.10+(Math.floor(time*10+i)%3)*.016);
        const y0=y-bodyH*(.13+i*.091);
        ctx.moveTo(x-bodyH*d,y0+bodyH*.18);
        ctx.quadraticCurveTo(x-bodyH*(d+.21),y0+bodyH*.19,
          x-bodyH*(d+.38),y0+bodyH*.35);
      }
      ctx.stroke();
      ctx.restore();
    }

    function flight(layer,perch,princessHeight,age) {
      const {w,h,ctx,scene}=layer;
      const grab=1.98;
      const arrive=ease(.21,grab,age),climb=ease(grab,2.83,age);
      const departure=ease(2.62,4.03,age);
      const turn=ease(2.35,2.94,age);
      const profile=[1,.85,.64,.61,.79,1][Math.min(5,Math.round(turn*5))];
      const facing=turn<.48?-1:1;
      const flap=Math.floor(age*6.25)%4;
      const cell=age<grab?(Math.floor(age*14.5)+2)%10:[2,3,4,3][flap];
      const silhouette=princessHeight*mix(.98,1.58,arrive)*(1-.35*departure);
      const turnTilt=[.19,.13,.06,.015,-.07,-.11][Math.min(5,
        Math.round(ease(.16,2.86,age)*5))];
      const tx=facing*talonReach[cell]*silhouette,ty=-talonLift[cell]*silhouette;
      const gripX=profile*(tx*Math.cos(turnTilt)-ty*Math.sin(turnTilt));
      const gripY=tx*Math.sin(turnTilt)+ty*Math.cos(turnTilt);
      const contactX=perch.x-princessHeight*.26-gripX;
      const contactY=perch.y-1-princessHeight*.80-gripY;
      const x=mix(w*1.17,contactX,arrive)+w*.36*departure;
      const y=mix(h*.42,contactY,arrive)-climb*h*.116-departure*h*.17;
      if(age<grab+.25) scene.shadow(mix(perch.x,x,arrive),perch.y,
        princessHeight*(.55+.59*arrive),.31*arrive*(1-climb));
      if(age>2.40) liftMarks(layer,x,y,silhouette,age);
      if(age>=grab) {
        const child=princessHeight*(1-.35*departure);
        const kick=[-3,2,5,0][Math.floor((age-grab)*10)%4];
        scene.sprite('princess','carry',.14+(kick+3)*.080,
          x+gripX+kick*.63,y+gripY+child*.80,child,1,{hold:true,pin:true,tilt:kick*.024});
      }
      const feather=-silhouette*(.49+(talonLift[cell]-.11)*.78);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(profile,1);
      ctx.rotate(turnTilt);
      wing(ctx,-facing*silhouette*.10,feather+silhouette*.059,silhouette*.65,
        facing,(flap+1)%4,true,.75);
      wing(ctx,-facing*silhouette*.13,feather,silhouette*.82,
        facing,flap,false,1);
      scene.sprite('dragon','fly',(cell+.14)/10,0,0,silhouette,facing,{hold:true});
      ctx.restore();
    }

    function castleAct(layer,index,time) {
      const t=exposure(time,rates[index]);
      const p=balcony(layer,index);
      const figure=Math.min(layer.h*(index===0?.374:.36),layer.w*.35);
      const pressure=index===1?ease(.19,1.29,t):0;
      flutter(layer,t,pressure);
      if(index===0||t<1.98) princess(layer,p,figure,t,index===0?0:t);
      if(index===1) flight(layer,p,figure,t);
      wind(layer,t,pressure*(1-ease(2.6,4.05,t)));
    }

    function thirdView(page) {
      if(page.live) return page.live;
      const full=view(resources,page.width,page.height),box=page.boxes[2];
      const aspect=box.w/box.h;
      // Crop with equal source and destination aspect. The same projection is inverted during the spread.
      const sw=Math.min(page.width,page.height*aspect)*(page.width/page.height<.9?.98:.87);
      const sh=sw/aspect;
      const sx=Math.max(0,(page.width-sw)*.48);
      const feet=page.height*(page.width/page.height<.81?.755:.78);
      const sy=clamp(feet-sh*.82,0,page.height-sh);
      page.cutout={x:sx,y:sy,w:sw,h:sh};
      page.live=full;
      return full;
    }

    function third(game,page,time,final=false) {
      const full=thirdView(page),t=exposure(time,rates[2]);
      const step=ease(.82,1.73,t);
      const x=game.hero.x-68*(1-step);
      const stroke=t>=.17&&t<.74,walking=t>=.83&&t<1.73;
      full.scene.world(game,0,{
        time:t,
        snap:true,
        plainPaper:!final,
        procession:{x:final?game.hero.x:x,y:ground(final?game.hero.x:x),face:1,
          focusX:game.hero.x,move:stroke?'strike':walking?'run':'idle',
          t:stroke?(t-.17)/.57:walking?(t-.82)*2.75:t*.75}
      });
      return full;
    }

    function cut(source,page,ctx,x,y,w,h) {
      const c=page.cutout,scale=source.width/page.width;
      ctx.drawImage(source,c.x*scale,c.y*scale,c.w*scale,c.h*scale,x,y,w,h);
    }

    function layerFor(page,index) {
      const box=page.boxes[index];
      return page.layers[index] ||= view(resources,box.w,box.h);
    }

    function portraitOf(page,index,time,game) {
      const layer=layerFor(page,index);
      if(index<2) castleAct(layer,index,time);
      else {
        const full=third(game,page,time);
        cut(full.canvas,page,layer.ctx,0,0,layer.w,layer.h);
      }
      return layer.canvas;
    }

    function frozen(page,index,game) {
      if(!page.held[index]) page.held[index]=copy(portraitOf(page,index,action[index],game));
      return page.held[index];
    }

    function draft(page,index,game) {
      if(!page.drafts[index]) {
        const source=portraitOf(page,index,0,game);
        page.drafts[index]=spaceDragonPencil.create(source,{seed:seeds[index],sweep:true,cover:index===0});
      }
      return page.drafts[index];
    }

    function rail(page,index,box,age,game) {
      const trace=index===0?mix(.72,1,ease(0,.63,age)):ease(0,.58,age);
      const entry=index===0?1:ease(0,paperEntry,age);
      placePaper(ctx,stock,box,index,()=>{
        if(age>=actionStarts[index]) {
          const t=age-actionStarts[index];
          picture(ctx,t>=action[index]?frozen(page,index,game):portraitOf(page,index,t,game),box);
        } else if(age>=brushStarts[index]) {
          const strength=clamp((age-brushStarts[index])/brushLengths[index],0,1);
          draft(page,index,game).draw(ctx,box.x,box.y,box.w,box.h,strength);
        }
        inkFrame(ctx,box,index,trace);
      },{entry,weight:page.mount===index?0:1});
    }

    function pageDraw(page,shot,age,game) {
      // The three acts already expose at 9/12/11 cels per second. Hold
      // identical pictures, but keep the paper and pencil sweeps continuous.
      const local=age-actionStarts[shot];
      if(local>=0) {
        const cel=local>=action[shot]?-1:exposure(local,rates[shot]);
        if(page.shot===shot && page.cel===cel) return;
        page.shot=shot;
        page.cel=cel;
      }
      // Once a sheet has landed, the stock, its shadow, and every
      // earlier panel stay fixed. Repaint only the active illustration.
      if(page.mount===shot) {
        ctx.save();
        ctx.resetTransform();
        ctx.drawImage(page.underlay,0,0);
        ctx.restore();
      } else {
        scene.paper();
        for(let index=shot+1;index<page.boxes.length;index++) ghostPaper(ctx,page.boxes[index],index);
        for(let index=0;index<shot;index++) {
          const box=page.boxes[index];
          placePaper(ctx,stock,box,index,()=>{
            picture(ctx,frozen(page,index,game),box);
            inkFrame(ctx,box,index);
          });
        }
        if(game && (!shot || age>=paperEntry)) {
          placePaper(ctx,stock,page.boxes[shot],shot,()=>{});
          page.mount=shot;
          page.underlay=copy(canvas);
        }
      }
      rail(page,shot,page.boxes[shot],age,game);
      if(local>=0) page.drafts[shot]=null;
      if(local>=action[shot]) {
        if(shot<2) draft(page,shot+1,game);
        // The third cel is held for 480 ms. Use the hold for the full-size
        // registration instead of blocking the first moving frame.
        else if(!next && !page.queued) {
          page.queued=true;
          requestAnimationFrame(()=>{
            if(comic===page && !next) arriving(page,game);
          });
        }
      }
      canvas.dataset.panelCount=String(shot+1);
      const brushAge=age-brushStarts[shot];
      canvas.dataset.inkStage=age>=actionStarts[shot]?'cel':brushAge<0?'paper':
        brushAge>brushLengths[shot]*.26?'pigment':'graphite';
    }

    function arriving(page,game) {
      if(next) return next;
      const plain=third(game,page,action[2],true);
      const snapshot=copy(plain.canvas);
      next={snapshot,pigment:spaceDragonPencil.create(snapshot,{seed:501,immutable:true})};
      return next;
    }

    function spread(game,dt,age,time=0) {
      if(!scene.viewport()) return;
      const page=composition(scene.width,scene.height);
      if(age>=spreadTime) {
        canvas.dataset.panelCount='0';
        canvas.dataset.inkStage='complete';
        scene.world(game,dt,{time,snap:true});
        return;
      }
      const study=arriving(page,game),old=page.boxes[2],sel=page.cutout;
      const p=clamp(age/spreadTime,0,1);
      const move=ease(.06,.89,p);
      const startScale=old.w/sel.w;
      const scale=mix(startScale,1,move);
      const x=mix(old.x-sel.x*startScale,0,move);
      const y=mix(old.y-sel.y*startScale,0,move);
      const outline={x:x+sel.x*scale,y:y+sel.y*scale,w:sel.w*scale,h:sel.h*scale};
      const fill=ease(.095,.97,p);
      scene.paper();
      study.pigment.draw(ctx,x,y,page.width*scale,page.height*scale,fill);
      const drift=ease(0,.43,p);
      if(drift<1) {
        for(let i=0;i<2;i++) {
          const original=page.boxes[i];
          const away={...original,y:original.y-(original.y+original.h+32)*drift};
          placePaper(ctx,stock,away,i,()=>{
            picture(ctx,frozen(page,i,game),away);
            inkFrame(ctx,away,i);
          });
        }
      }
      if(fill<1) {
        const weight=1-ease(.25,.66,p);
        placePaper(ctx,stock,outline,2,()=>{
          if(p===0) picture(ctx,frozen(page,2,game),outline);
          else cut(study.snapshot,page,ctx,outline.x,outline.y,outline.w,outline.h);
          if(weight>.01) {
            ctx.globalAlpha*=weight;
            inkFrame(ctx,outline,2,1-ease(.31,.73,p));
          }
        },{weight,turn:restingAngles[2]*(1-move)});
      }
      canvas.dataset.panelCount=drift<1?'3':'1';
      canvas.dataset.inkStage=fill>=1?'complete':fill>.46?'shade-out':'draft-out';
    }

    return {
      times,cues,spreadTime,spread,
      release(){comic=next=null;},
      cover(width,height) {
        if(scene.viewport(width,height)) pageDraw(composition(width,height),0,0);
      },
      render(game,dt,shot,age) {
        if(scene.viewport()) pageDraw(composition(scene.width,scene.height),shot,age,game);
      }
    };
  }

  function cover(canvas,resources,width,height) {
    const scene=spaceDragonScene.create(canvas,resources,false);
    create(canvas,resources,scene,false).cover(width,height);
  }

  return {cover,create};
})();
