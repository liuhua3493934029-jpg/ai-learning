/* Three wordless shots. The first of these frames also travels on the envelope. */
const spaceDragonFilm = (() => {
  const {clamp,ease,mix,ground}=spaceDragonGame;
  const times=[3.50,5.25,3.40];
  const cues=[
    [['wind',.27],['step',.87],['step',1.23],['wind',2.52]],
    [['flap',.27],['flap',.99],['flap',1.71],['land',2.05],['flap',2.43],['flap',3.15],['flap',3.87]],
    [['wind',.09],['swipe',.55],['step',1.49],['step',1.77],['step',2.04],['step',2.29]]
  ];
  const reach=[.145,.145,.15,.16,.19,.20,.19,.17,.16,.15];
  const clawLift=[.13,.12,.15,.19,.28,.35,.36,.30,.15,.11];

  function create(canvas,{art},scene,reduced) {
    const ctx=scene.ctx;

    function landscape(width,height,time,panic) {
      const image=art.balcony;
      const isTall=width/height<.86;
      const push=1+.047*ease(0,times[0],time)+(isTall?.072:.117)*ease(.40,1.70,panic);
      const camera=Math.max(width/image.width,height/image.height)*push;
      const w=image.width*camera,h=image.height*camera;
      const drift=ease(0,times[0],time);
      const subject=isTall?mix(.80,.77,drift):mix(.33,.36,drift);
      const lx=width*(subject+.042*ease(2.70,4.52,panic))-w*.365;
      const ly=height*(.699-.034*drift+.075*ease(2.48,4.56,panic))-h*.708;
      scene.paper();
      ctx.save();
      ctx.globalCompositeOperation='multiply';
      ctx.drawImage(image,lx,ly,w,h);
      ctx.restore();
      scene.ruling();
      return {x:lx+w*.365,y:ly+h*.708,w,h};
    }

    function swallows(w,h,time,panic) {
      const scatter=ease(.11,1.35,panic);
      const travel=time*.018+scatter*.49;
      ctx.save();
      ctx.strokeStyle='#4c657584';
      ctx.lineWidth=Math.max(1.1,Math.min(w,h)*.0031);
      ctx.lineJoin=ctx.lineCap='round';
      for (let i=0;i<3;i++) {
        const x=w*(.71+i*.036+travel),y=h*(.32-i*.036)+Math.sin(time*2+i)*6-h*.23*scatter;
        const span=Math.min(w,h)*(.014-i*.0018), flap=Math.sin(time*8+i*.97)*span*.19;
        ctx.beginPath();
        ctx.moveTo(x-span,y+flap);
        ctx.quadraticCurveTo(x-span*.47,y-span*.51,x,y+span*.16);
        ctx.quadraticCurveTo(x+span*.52,y-span*.53,x+span,y+flap-2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function windMarks(w,h,time,gust,groundY) {
      ctx.save();
      ctx.lineCap='round';
      for (let i=0;i<17;i++) {
        const speed=.094+(i%6)*.014+gust*.1;
        const progress=(i*.193+time*speed)%1;
        const x=w*(1.14-progress*1.31),y=h*(.20+i%9*.069)-Math.sin(progress*6.4+i)*13-gust*progress*h*.28;
        const span=Math.min(w,h)*(.015+(i%4)*.008+gust*.023);
        const alpha=Math.sin(progress*Math.PI)*(.13+gust*.37);
        ctx.globalAlpha=alpha;
        ctx.strokeStyle=i%4===1?'#94764a':'#65838f';
        ctx.lineWidth=i%4===1?2:1.1;
        ctx.beginPath();
        ctx.moveTo(x-span,y+2);
        ctx.quadraticCurveTo(x-span*.48,y+Math.cos(progress*8)*5,x+span*.42,y-2);
        ctx.stroke();
      }
      for (let i=0;i<8;i++) {
        const progress=(i*.314+time*(.16+gust*.15))%1;
        const x=w*(1.17-progress*1.31),y=groundY+(i-6)*11-28*Math.sin(progress*7.7+i)-gust*50;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(progress*8+i*.67);
        ctx.fillStyle=i%3?'#89916e':'#be8148';
        ctx.strokeStyle='#656447';
        ctx.globalAlpha=Math.sin(progress*Math.PI)*.63;
        ctx.beginPath();
        ctx.moveTo(-7.2,1.7);
        ctx.bezierCurveTo(-1.8,-4.3,3.5,-3.2,7.6,-1.1);
        ctx.bezierCurveTo(3.6,1.3,-2.4,4.2,-7.2,1.7);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function wing(x,y,height,face,stroke,facingCamera) {
      const wing=art.wing;
      const width=wing.width*height/wing.height;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(face,1);
      ctx.rotate(.12+stroke*.54);
      ctx.scale(.87+stroke*.13,(.75+stroke*.25)*(facingCamera?1:.83));
      if(!facingCamera) ctx.globalAlpha=.73;
      ctx.drawImage(wing,-width*.937,-height*.916,width,height);
      ctx.restore();
    }

    function princess(perch,height,time,panic) {
      const walking=ease(.67,1.55,time);
      const step=height*(1-walking)*.35;
      const recoiling=ease(.36,1.55,panic);
      const crouch=ease(1.53,2.02,panic);
      const px=perch.x-step-height*.39*recoiling;
      const py=perch.y-6+crouch*height*.055;
      scene.shadow(px,py+1,height*.35,.39);
      const walk=time>.67&&time<1.55 || panic>.47&&panic<1.43;
      const lean=mix(.027*Math.sin(time*2.4),-.19,recoiling);
      scene.sprite('princess',walk?'walk':'idle',time*(walk?1.92:.48),px,py,height,1,
        {pin:true,tilt:lean,squash:crouch*.06});
    }

    function flight(width,height,perch,princessHeight,age) {
      const retreat=perch.x-princessHeight*.39;
      const toes=perch.y-6+princessHeight*.055;
      const pickup=2.05;
      const arrive=ease(.26,pickup,age);
      const departure=ease(2.65,5.04,age);
      const climb=ease(pickup,2.82,age);
      const turn=ease(2.30,2.94,age);
      const profile=mix(1,.53,Math.sin(turn*Math.PI));
      const face=turn<.5?-1:1;
      const flapPhase=(age-.27)*Math.PI*2/.72;
      const bodyPhase=age<pickup ? ((age*1.7+.17)%1) : .105+(1+Math.sin(flapPhase))*.045;
      const cell=Math.min(9,Math.floor(bodyPhase*10));
      const bodyH=princessHeight*mix(.92,1.67,arrive)*(1-.51*departure);
      const princessScale=bodyH/(princessHeight*1.67);
      const roll=(1-arrive)*.28-.13*climb+.16*Math.sin(turn*Math.PI);
      const talonX=face*reach[cell]*bodyH, talonY=-clawLift[cell]*bodyH;
      const gripX=profile*(talonX*Math.cos(roll)-talonY*Math.sin(roll));
      const gripY=talonX*Math.sin(roll)+talonY*Math.cos(roll);
      // The talon reaches the shoulder before the lift. Both then use the same flight path.
      const contactX=retreat-gripX;
      const contactY=toes-princessHeight*.80-gripY;
      const fx=mix(width+bodyH*.93,contactX,arrive)+departure*(width*.95+bodyH);
      const fy=mix(height*.23,contactY,arrive)-climb*princessHeight*.65-departure*height*.53;
      const onPerch=1-ease(pickup,2.42,age);
      if(fx>width+bodyH*2 || fy<-bodyH*2) return;
      if(onPerch>.07) scene.shadow(mix(perch.x,fx,arrive),perch.y+1,
        princessHeight*(.98+.36*(1-arrive)),.19*onPerch*arrive);
      const stroke=Math.sin(flapPhase);
      const wingY=-bodyH*(.53+(clawLift[cell]-.12)*.87);
      function flightBody() {
        ctx.translate(fx,fy);
        ctx.scale(profile,1);
        ctx.rotate(roll);
      }
      ctx.save();
      flightBody();
      wing(-face*bodyH*.07,wingY+bodyH*.03,bodyH*.83,face,Math.sin(flapPhase+.61),false);
      wing(-face*bodyH*.16,wingY,bodyH*1.06,face,stroke,true);
      ctx.restore();
      const carried=age>=pickup;
      if(carried) {
        const k=princessHeight*princessScale;
        const kick=Math.sin((age-pickup)*13.3)*ease(2.12,2.34,age);
        scene.sprite('princess','carry',clamp(.15+(1+kick)*.27,0,.90),
          fx+gripX+kick*k*.07,fy+gripY+k*.80,k,1,
          {hold:true,tilt:roll+.15*kick,pin:true});
      }
      ctx.save();
      flightBody();
      scene.sprite('dragon','fly',bodyPhase,0,0,bodyH,face,{hold:true});
      ctx.restore();
    }

    function opening(width,height,shot,age) {
      const pain=shot===1?age:0;
      const time=shot===1?times[0]+age:age;
      const place=landscape(width,height,time,pain);
      const figure=Math.min(height*.247,width*.395);
      swallows(width,height,time,pain);
      // The castle shot shares its camera and stage with the dragon's entry.
      if(shot===0 || age<2.05) princess(place,figure,time,pain);
      if(shot===1) flight(width,height,place,figure,age);
      const gust=shot===1 ? ease(.91,2.18,age)*(1-ease(3.31,4.92,age)) : 0;
      windMarks(width,height,time,gust,place.y);
    }

    function honor(game,dt,age) {
      const advance=ease(1.06,2.46,age);
      const x=game.hero.x-114*(1-advance);
      const swing=age>=.35&&age<1.04;
      const march=age>=1.06&&age<2.43;
      scene.world(game,dt,{
        time:times[0]+times[1]+age,
        snap:age<.057,
        closeup:.79*(1-ease(.73,3.05,age)),
        procession:{x,y:ground(x),face:1,move:swing?'strike':march?'run':'idle',
          t:swing?(age-.35)/.69:march?age*2.45:(times[0]+times[1]+age)*.75}
      });
    }

    return {
      times,cues,
      cover(width,height) {
        if(scene.viewport(width,height)) opening(width,height,0,0);
      },
      render(game,dt,shot,age) {
        if(!scene.viewport()) return;
        if(shot===2) honor(game,dt,age);
        else opening(canvas.clientWidth,canvas.clientHeight,shot,reduced?0:age);
      }
    };
  }

  function cover(canvas,resources,width,height) {
    const scene=spaceDragonScene.create(canvas,resources,false);
    create(canvas,resources,scene,false).cover(width,height);
  }

  return {cover,create};
})();
