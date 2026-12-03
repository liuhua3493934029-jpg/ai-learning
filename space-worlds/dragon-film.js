/* Three held notebook panels and the strokes that draw their world open. */
const spaceDragonFilm = (() => {
  const {clamp,ease,mix,ground}=spaceDragonGame;
  const drawing=[1.12,.96,1.08], action=[1.79,4.07,1.95];
  const times=[3.40,5.46,3.51], spreadTime=2.55;
  const cues=[
    [['pencil',.10],['pencil',.59],['wind',1.24],['step',1.82]],
    [['pencil',.08],['pencil',.57],['flap',1.51],['flap',2.20],['land',3.01],['flap',3.39],['flap',4.10]],
    [['pencil',.06],['pencil',.61],['swipe',1.69],['step',2.25],['step',2.61],['step',2.84]]
  ];
  const talonReach=[.145,.145,.15,.16,.19,.20,.19,.17,.16,.15];
  const talonLift=[.13,.12,.15,.19,.28,.35,.36,.30,.15,.11];
  const exposure = (time,fps=10) => Math.floor(Math.max(0,time)*fps+.0001)/fps;
  const coverPigment=.38;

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
      [.080,.112,.353,.438],
      [.458,.094,.480,.461],
      [.132,.584,.751,.338]
    ];
    const tall=[
      [.101,.084,.802,.265],
      [.082,.372,.838,.264],
      [.126,.661,.748,.262]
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

  function underlines(ctx,box,index) {
    const {x,y,w,h}=box;
    ctx.save();
    ctx.lineWidth=.80;
    ctx.strokeStyle='#a282584d';
    ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(x-4,y+h+7);
    ctx.quadraticCurveTo(x+w*.57,y+h+9+index,x+w+4,y+h+6);
    ctx.moveTo(x+w+5,y+4);
    ctx.quadraticCurveTo(x+w+3,y+h*.58,x+w+6,y+h-3);
    ctx.stroke();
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
    let comic, next;

    function composition(width,height) {
      if (comic?.width===width&&comic.height===height) return comic;
      next=null;
      comic={width,height,boxes:boxes(width,height),layers:[],drafts:[],held:[],live:null,cutout:null};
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
      const t=exposure(time,index===0?9:12);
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
      const full=thirdView(page),t=exposure(time,11);
      const step=ease(.82,1.73,t);
      const x=game.hero.x-68*(1-step);
      const stroke=t>=.17&&t<.74,walking=t>=.83&&t<1.73;
      full.scene.world(game,0,{
        time:final?0:t,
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
        const source=copy(portraitOf(page,index,0,game));
        page.drafts[index]=spaceDragonPencil.create(source,{seed:127+index*139});
      }
      return page.drafts[index];
    }

    function rail(page,index,box,age,game) {
      const edge=corners(box,index);
      const trace=index===0?mix(.72,1,ease(0,.63,age)):ease(0,.58,age);
      const start=index===0?coverPigment:0;
      if(age<drawing[index]) {
        const strength=mix(start,1,ease(0,drawing[index],age));
        draft(page,index,game).draw(ctx,box.x,box.y,box.w,box.h,strength);
      } else {
        const t=age-drawing[index];
        picture(ctx,t>=action[index]?frozen(page,index,game):portraitOf(page,index,t,game),box);
      }
      spaceDragonPencil.frame(ctx,[...edge,edge[0]],trace,101+index*29);
      if(trace>.82) underlines(ctx,box,index);
    }

    function pageDraw(page,shot,age,game) {
      scene.paper();
      page.boxes.forEach((box,index)=>{
        if(index<shot) {
          const edge=corners(box,index);
          picture(ctx,frozen(page,index,game),box);
          underlines(ctx,box,index);
          spaceDragonPencil.frame(ctx,[...edge,edge[0]],1,101+index*29);
        } else if(index===shot) rail(page,index,box,reduced?0:age,game);
        else ghostPaper(ctx,box,index);
      });
      scene.ruling(.12);
      canvas.dataset.panelCount=String(shot+1);
      const fill=mix(shot===0?coverPigment:0,1,ease(0,drawing[shot],age));
      canvas.dataset.inkStage=age>=drawing[shot]?'cel':fill>.49?'pigment':'graphite';
    }

    function arriving(page,game,time) {
      if(next) return next;
      const plain=third(game,page,0,true);
      const snapshot=copy(plain.canvas);
      next={snapshot,pigment:spaceDragonPencil.create(snapshot,{seed:501}),time};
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
      const study=arriving(page,game,time),old=page.boxes[2],sel=page.cutout;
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
      if(fill<1) {
        cut(study.snapshot,page,ctx,outline.x,outline.y,outline.w,outline.h);
        const perimeter=corners(outline,2);
        const trace=1-ease(.28,.75,p);
        spaceDragonPencil.frame(ctx,[...perimeter,perimeter[0]],trace,159);
      }
      const drift=ease(0,.43,p);
      if(drift<1) {
        for(let i=0;i<2;i++) {
          const original=page.boxes[i];
          const away={...original,y:original.y-(original.y+original.h+15)*drift};
          const edge=corners(away,i);
          picture(ctx,frozen(page,i,game),away);
          spaceDragonPencil.frame(ctx,[...edge,edge[0]],1,101+i*29);
        }
      }
      canvas.dataset.panelCount=drift<1?'3':'1';
      canvas.dataset.inkStage=fill>=1?'complete':fill>.46?'shade-out':'draft-out';
    }

    return {
      times,cues,spreadTime,spread,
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
