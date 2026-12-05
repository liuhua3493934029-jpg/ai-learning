/* The reading tablet remains live until the painted cavern is hidden by dust. */
const spaceRoomHandoff = (() => {
  const full={
    rumble:.055,chips:[.24,.49,.87],hit:1.70,ground:2.37,covered:2.49,clear:2.60,end:3.68
  };
  const still={rumble:0,chips:[],hit:.26,ground:0,covered:.43,clear:.53,end:1.03};
  const clamp=value=>Math.max(0,Math.min(1,value));
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,value) {
    const t=clamp((value-a)/(b-a));
    return t*t*(3-2*t);
  }

  function randomStream(initial) {
    let seed=initial;
    return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  }

  function dustSprite(random,tint) {
    const canvas=document.createElement('canvas');
    const size=104,grid=11;
    canvas.width=canvas.height=size;
    const context=canvas.getContext('2d');
    const image=context.createImageData(size,size);
    const grain=Array.from({length:grid*grid},random);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const offset=(x+y*size)*4;
      const u=x/size*(grid-1),v=y/size*(grid-1);
      const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      const cell=i+j*grid;
      const noise=(grain[cell]*(1-a)+grain[cell+1]*a)*(1-b)+
        (grain[cell+grid]*(1-a)+grain[cell+grid+1]*a)*b;
      const dx=2*x/size-1,dy=2*y/size-1;
      const density=clamp(1-Math.hypot(dx,dy)-(noise-.5)*.43)**1.64;
      const shade=(noise-.5)*23+(random()-.5)*10;
      image.data[offset]=tint[0]+shade;
      image.data[offset+1]=tint[1]+shade;
      image.data[offset+2]=tint[2]+shade;
      image.data[offset+3]=density*(205+37*noise);
    }
    context.putImageData(image,0,0);
    return canvas;
  }

  // Screen pixels at rest define the photographed set. Depth is in the same units.
  function makeSet(slab,width,height) {
    const bounds=slab.getBoundingClientRect();
    const left=bounds.left-.5*width,top=bounds.top-.5*height;
    const focal=.79*bounds.height;
    const floor=bounds.bottom-.5*height;
    const seam=width<height?.814:.838;
    return {
      width,height,focal,floor,left,top,slabWidth:bounds.width,slabHeight:bounds.height,
      contact:Math.asin(.79*.90),seam,
      wall:floor*focal/(height*(seam-.5))
    };
  }

  function lens(set,time) {
    const {width,height,focal,floor}=set;
    const after=Math.max(0,time-full.hit);
    const groundAge=Math.max(0,time-full.ground);
    const fall=clamp(after/(full.ground-full.hit));
    const strike=Math.sin(after*35)*Math.exp(-10*after);
    const stop=Math.sin(groundAge*34)*Math.exp(-15*groundAge);
    const roll=-.29*smooth(0,.87,fall)-strike*.09+stop*.056;
    const pitch=.35*smooth(.1,.84,fall)-.21*smooth(.79,1,fall)+strike*.07+stop*.071;
    const x=-width*.063*smooth(0,1,fall)+width*.012*strike;
    const y=(floor-height*.09)*Math.pow(fall,1.76)-height*.03*strike+height*.024*stop;
    const z=-focal*.28*smooth(0,.65,fall)-focal*.18*smooth(0,.17,fall);
    const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    function direction(x,y,z) {
      const down=y*cp-z*sp;
      return [x*cr+down*sr,down*cr-x*sr,z*cp+y*sp];
    }
    const view=point=>direction(point[0]-x,point[1]-y,point[2]-z);
    return {
      view,direction,position:[x,y,z],
      project(point) {
        const [across,down,depth]=view(point);
        if(depth<=focal*.028) return null;
        return [width*.5+across*focal/depth,height*.5+down*focal/depth,depth];
      }
    };
  }

  function tablet(set,time) {
    const {focal,left,floor,slabHeight,slabWidth,contact}=set;
    const untilHit=clamp((time-.40)/(full.hit-.40));
    const loosen=smooth(0,.17,time)*(1-smooth(.56,1.38,time));
    const hingeShift=(Math.sin(time*48)+Math.sin(time*27)*.39)*1.24*loosen;
    const tip=contact*(.16*untilHit**1.55+.84*untilHit**3.95)+.0048*Math.sin(time*36)*loosen;
    const follow=clamp((time-full.hit)/.49);
    const angle=tip+.62*Math.sin(follow*Math.PI/2);
    const c=Math.cos(angle),s=Math.sin(angle);
    const twist=-.017*smooth(.6,full.hit,time)-.074*smooth(1.78,2.26,time)+.006*Math.cos(time*40)*loosen;
    const pivot=left+slabWidth*.5;
    const cross=[Math.cos(twist),0,Math.sin(twist)];
    const down=[-s*Math.sin(twist),c,s*Math.cos(twist)];
    const depth=[-c*Math.sin(twist),-s,c*Math.cos(twist)];
    const point=(u,v,d=0)=>[
      pivot+hingeShift+(u-slabWidth*.5)*cross[0]+(v-slabHeight)*down[0]+d*depth[0],
      floor+(v-slabHeight)*down[1]+d*depth[1],
      focal+(u-slabWidth*.5)*cross[2]+(v-slabHeight)*down[2]+d*depth[2]
    ];
    return {point,cross,down,depth};
  }

  function applyTablet(dialog,set,camera,stone,time) {
    const {left,top,focal,slabWidth,slabHeight}=set;
    const start=camera.view(stone.point(0,0));
    const across=camera.direction(...stone.cross);
    const down=camera.direction(...stone.down);
    if (time>=full.hit+.47) {
      dialog.style.setProperty('--room-handoff-face','hidden');
      return;
    }
    dialog.style.removeProperty('--room-handoff-face');
    if(down[2]>0) {
      const crop=z=>Math.min(slabHeight,Math.max(0,(focal*.13-z)/down[2]));
      const a=crop(start[2]),b=crop(start[2]+slabWidth*across[2]);
      dialog.style.setProperty('--room-handoff-crop',
        a||b?`polygon(0 ${a}px,100% ${b}px,100% 100%,0 100%)`:'none');
    }
    dialog.style.setProperty('--room-handoff-flatten',String(1-smooth(full.hit+.28,full.hit+.47,time)));
    // Each column holds the projected numerator and depth of one local basis vector.
    // Dividing by w turns the original DOM face and its text into one rigid plane.
    const column=([x,y,z])=>[x-left*z/focal,y-top*z/focal,0,z/focal];
    const matrix=[...column(across),...column(down),0,0,1,0,...column(start)];
    dialog.style.setProperty('--room-handoff-tablet',
      `matrix3d(${matrix.map(value=>value.toFixed(7)).join(',')})`);
  }

  function paperBackdrop(source) {
    if(!source?.width) return null;
    const factor=Math.min(1,700/Math.max(source.width,source.height));
    const width=Math.round(source.width*factor),height=Math.round(source.height*factor);
    const horizontal=Math.round(width*.57),vertical=Math.round(height*.74);
    const paper=document.createElement('canvas');
    paper.width=width+2*horizontal;
    paper.height=height+2*vertical;
    const context=paper.getContext('2d');
    // Mirrored overscan supplies paper and pencil scenery outside the original frame.
    context.fillStyle='#caaf91';
    context.fillRect(0,0,paper.width,paper.height);
    for(let row=-1;row<=1;row++) for(let col=-1;col<=1;col++) {
      context.save();
      context.translate(horizontal+(col<0?0:col*2*width),vertical+(row<0?0:row*2*height));
      context.scale(col===0?1:-1,row===0?1:-1);
      context.drawImage(source,0,0,width,height);
      context.restore();
    }
    return {image:paper,marginX:horizontal/width,marginY:vertical/height};
  }

  function triangle(context,image,source,first,across,down,reversed) {
    if(!first||!across||!down) return;
    const sign=reversed?-1:1;
    const ax=(across[0]-first[0])*sign,ay=(across[1]-first[1])*sign;
    const bx=(down[0]-first[0])*sign,by=(down[1]-first[1])*sign;
    const middleX=(first[0]+across[0]+down[0])/3;
    const middleY=(first[1]+across[1]+down[1])/3;
    context.save();
    context.beginPath();
    for(const [x,y] of [first,across,down]) {
      const length=Math.max(.1,Math.hypot(x-middleX,y-middleY));
      context.lineTo(x+(x-middleX)*.64/length,y+(y-middleY)*.64/length);
    }
    context.closePath();
    context.clip();
    context.transform(ax,ay,bx,by,first[0],first[1]);
    context.drawImage(image,...source,reversed?-1:0,reversed?-1:0,1,1);
    context.restore();
  }

  function texturedPlane(context,image,{x=0,y=0,w=image.width,h=image.height},project,cols,rows) {
    const points=Array.from({length:(cols+1)*(rows+1)},(_,index)=>
      project(index%(cols+1)/cols,Math.floor(index/(cols+1))/rows));
    for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
      const index=row*(cols+1)+col;
      const a=points[index],b=points[index+1],c=points[index+cols+1],d=points[index+cols+2];
      const source=[x+w*col/cols,y+h*row/rows,w/cols,h/rows];
      triangle(context,image,source,a,b,c,false);
      triangle(context,image,source,d,c,b,true);
    }
  }

  function paintedCavern(context,set,camera,backdrop) {
    const {width,height,focal,floor,wall,seam}=set;
    const {image,marginX,marginY}=backdrop;
    const reachX=width*wall/focal*(1+2*marginX);
    const ceiling=-(.5+marginY)*height*wall/focal;
    const wallBand=image.height*(marginY+seam)/(1+2*marginY);
    const floorBand=image.height*(1-seam)/(1+2*marginY);
    const restBottom=focal*floor/(height*.5);
    const near=camera.position[2]+focal*(camera.position[1]>floor-height*.22?.065:.16);
    context.fillStyle='#927966';
    context.fillRect(0,0,width,height);
    texturedPlane(context,image,{h:wallBand+1},(u,v)=>
      camera.project([(u-.5)*reachX,mix(ceiling,floor,v),wall]),6,4);
    // Only the lower strip of the drawing is on the floor plane. The wall cannot
    // repeat below it as the lens drops, and the near edge stays in front of the eye.
    texturedPlane(context,image,{y:wallBand,h:floorBand},(u,v)=>
      camera.project([(u-.5)*reachX,floor,focal*floor/(height*(mix(seam,1,v)-.5))]),6,3);
    const apronBand=floorBand*.56*clamp((restBottom-near)/(restBottom+focal*.40));
    texturedPlane(context,image,{y:wallBand+floorBand,h:apronBand},(u,v)=>
      camera.project([(u-.5)*reachX,floor,mix(restBottom,near,v)]),6,4);
  }

  function drawTabletEdge(context,set,camera,stone) {
    const {slabWidth,slabHeight}=set;
    const edge=slabHeight*.068;
    const trace=[[.050,.071],[.105,.043],[.273,.035],[.393,.046],[.588,.028],[.747,.027],[.870,.034],[.95,.065]];
    const points=trace.map(([u,v])=>[u*slabWidth,v*slabHeight]);
    function polygon(front,back,color) {
      const near=front.map(([u,v])=>camera.project(stone.point(u,v)));
      const far=back.map(([u,v])=>camera.project(stone.point(u,v,edge)));
      const outline=[...near,...far.reverse()];
      if(outline.some(point=>!point)) return;
      context.beginPath();
      for(const [x,y] of outline) context.lineTo(x,y);
      context.closePath();
      context.fillStyle=color;
      context.fill();
    }
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      polygon([a,b],[a,b],i%2?'#aa967c':'#baaa90');
      polygon([[a[0],a[1]-.6],[b[0],b[1]-.6]],
        [[mix(a[0],b[0],.06),a[1]-1.8],[mix(a[0],b[0],.94),b[1]-1.5]],'#81736666');
    }
  }

  function run({dialog,slab,reduced=false,signal,onCovered,cue=()=>{}}) {
    if(signal?.aborted) return Promise.reject(new DOMException('Room handoff cancelled','AbortError'));
    const schedule=reduced?still:full;
    const overlay=document.createElement('canvas');
    overlay.className='room-handoff-dust';
    overlay.setAttribute('aria-hidden','true');
    const context=overlay.getContext('2d',{alpha:true});
    const depth=document.createElement('canvas');
    depth.className='room-handoff-depth';
    depth.setAttribute('aria-hidden','true');
    const stage=dialog.querySelector('.dragon-stage');
    const landscape=stage?.querySelector('.dragon-canvas');
    const depthContext=reduced?null:depth.getContext('2d',{alpha:true});
    const random=randomStream(17380);
    const sprites=context&&!reduced?[[198,173,145],[232,216,192],[159,133,113]].map(color=>dustSprite(random,color)):[];
    const chips=[],crumbs=[],clouds=[];
    let width,height,set,backdrop,elapsed=0,lastFrame,frame,switched=false,painted=false;
    let revealAt=Infinity,nextChip=0,hit=false,ground=false,rumble=false;

    function resize() {
      const rect=overlay.getBoundingClientRect();
      const nextWidth=rect.width||window.innerWidth,nextHeight=rect.height||window.innerHeight;
      if(nextWidth===width&&nextHeight===height) return;
      width=nextWidth;
      height=nextHeight;
      const scale=Math.min(1,1050/Math.max(width,height));
      for(const [canvas,brush] of [[overlay,context],[depth,depthContext]]) {
        if(!brush) continue;
        canvas.width=Math.ceil(width*scale);
        canvas.height=Math.ceil(height*scale);
        brush.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      }
      if(switched||reduced) return;
      dialog.style.removeProperty('--room-handoff-tablet');
      set=makeSet(slab,width,height);
      backdrop=paperBackdrop(landscape);
    }

    function addCloud(x,y,span,dx,dy,born,life,alpha,tint) {
      clouds.push({x,y,span,dx,dy,born,life,alpha,tint,jitter:random()*29});
    }

    function crumble(time,index,stone) {
      const {slabWidth,slabHeight}=set;
      const side=index===1?-1:1;
      for(let i=0;i<15;i++) {
        const u=i<4?slabWidth*(.12+random()*.76):slabWidth*(side<0?.065:.946);
        const v=slabHeight*(i<4?.94:.29+random()*.57);
        chips.push({
          point:stone.point(u,v),size:.8+random()*4.2,dx:side*mix(17,66,random()),
          dy:mix(-33,38,random()),dz:mix(-38,52,random()),
          angle:random()*6,spin:(random()-.5)*13,born:time,life:.39+random()*.64
        });
      }
    }

    function burst(time,isGround) {
      const short=Math.min(width,height);
      for(let i=0;i<(isGround?20:11);i++) {
        const x=isGround?width*random():width*(.30+random()*.40);
        const y=height*(isGround?.67+random()*.42:.27+random()*.50);
        addCloud(x,y,short*(.29+random()*.81),
          (random()-.44)*width*.56,isGround?-height*(.23+random()*.46):(random()-.5)*height*.33,
          time,.93+random()*1.14,.38+random()*.38,i%3);
      }
      for(let i=0;i<(isGround?34:24);i++) {
        crumbs.push({
          x:width*(isGround?random():.16+random()*.68),
          y:height*(isGround?.68+random()*.30:.20+random()*.56),
          dx:(random()-.5)*width*.53,dy:-44-random()*height*.32,
          size:.55+random()*2.6,born:time,life:.44+random()*.91
        });
      }
    }

    function scenery(time,camera,stone) {
      applyTablet(dialog,set,camera,stone,time);
      dialog.style.setProperty('--room-handoff-interface',String(1-smooth(.17,.97,time)));
      dialog.style.setProperty('--room-handoff-reading-wash',String(.266*(1-smooth(.1,.73,time))));
      if(!depthContext||time<.60) return;
      depthContext.clearRect(0,0,width,height);
      if(time>=full.hit&&backdrop) paintedCavern(depthContext,set,camera,backdrop);
      if(time<=full.hit-.035) {
        depthContext.globalAlpha=smooth(.60,1.2,time)*(1-smooth(full.hit-.17,full.hit-.035,time));
        drawTabletEdge(depthContext,set,camera,stone);
        depthContext.globalAlpha=1;
      }
    }

    function drawChip(chip,time,camera) {
      const age=time-chip.born;
      if(age>=chip.life) return;
      const [startX,startY,startZ]=chip.point;
      const y=startY+chip.dy*age+523*age*age;
      if(y>set.floor+6) return;
      const position=camera?.project([startX+chip.dx*age,y,startZ+chip.dz*age]);
      if(!position) return;
      const size=chip.size*set.focal/position[2];
      context.save();
      context.translate(position[0],position[1]);
      context.rotate(chip.angle+age*chip.spin);
      context.globalAlpha=1-smooth(.58,1,age/chip.life);
      context.fillStyle='#827268';
      context.beginPath();
      context.moveTo(-size*.66,-size*.4);
      context.lineTo(size*.43,-size*.76);
      context.lineTo(size*.79,size*.23);
      context.lineTo(-size*.28,size*.84);
      context.closePath();
      context.fill();
      context.fillStyle='#ddc7a3';
      context.beginPath();
      context.moveTo(-size*.66,-size*.4);
      context.lineTo(size*.43,-size*.76);
      context.lineTo(size*.27,size*.06);
      context.fill();
      context.restore();
    }

    function paint(time,camera,opaque) {
      const clear=revealAt===Infinity?0:smooth(revealAt,revealAt+(schedule.end-schedule.clear)*.80,time);
      const buildup=reduced?smooth(.10,schedule.covered,time):
        .18*smooth(full.hit,full.hit+.14,time)+.82*smooth(full.ground-.015,schedule.covered,time);
      const veil=opaque?1:buildup*(1-clear);
      if(!context) {
        overlay.style.backgroundColor=`rgb(201 180 151 / ${veil})`;
        return;
      }
      context.clearRect(0,0,width,height);
      if(camera) for(const chip of chips) drawChip(chip,time,camera);
      if(veil>0) {
        const haze=context.createLinearGradient(width*.31,0,width*.60,height);
        haze.addColorStop(0,`rgb(209 193 169 / ${veil})`);
        haze.addColorStop(.55,`rgb(195 173 146 / ${veil})`);
        haze.addColorStop(1,`rgb(163 136 111 / ${veil})`);
        context.fillStyle=haze;
        context.fillRect(0,0,width,height);
      }
      if(reduced) return;
      for(const cloud of clouds) {
        const age=time-cloud.born;
        if(age>=cloud.life) continue;
        const progress=age/cloud.life;
        const radius=cloud.span*(.42+progress*1.15);
        const x=cloud.x+cloud.dx*age+Math.sin(age*2+cloud.jitter)*radius*.09;
        const y=cloud.y+cloud.dy*age-Math.sin(age*1.2)*radius*.10;
        context.globalAlpha=cloud.alpha*(.29+smooth(0,.23,progress)*.71)*
          (1-smooth(.29,1,progress))*(1-smooth(.36,1,clear));
        context.drawImage(sprites[cloud.tint],x-radius/2,y-radius/2,radius,radius*.76);
      }
      context.fillStyle='#f1e3ce';
      for(const crumb of crumbs) {
        const age=time-crumb.born;
        if(age>=crumb.life) continue;
        context.globalAlpha=.62*(1-age/crumb.life)*(1-clear);
        context.fillRect(crumb.x+age*crumb.dx,crumb.y+age*crumb.dy+age*age*76,crumb.size,crumb.size*.67);
      }
      context.globalAlpha=1;
    }

    return new Promise((resolve,reject)=>{
      const cleanup=()=>{
        cancelAnimationFrame(frame);
        overlay.remove();
        depth.remove();
        signal?.removeEventListener('abort',abort);
        delete dialog.dataset.roomHandoff;
        for(const name of ['tablet','face','crop','flatten','interface','reading-wash']) {
          dialog.style.removeProperty('--room-handoff-'+name);
        }
      };
      const abort=()=>{
        cleanup();
        reject(new DOMException('Room handoff cancelled','AbortError'));
      };

      function draw(now) {
        try {
          elapsed+=lastFrame===undefined?0:Math.min(.18,(now-lastFrame)/1000);
          lastFrame=now;
          resize();
          const camera=!switched&&!reduced?lens(set,elapsed):null;
          if(camera) {
            const stone=tablet(set,elapsed);
            scenery(elapsed,camera,stone);
            if(nextChip<schedule.chips.length&&elapsed>=schedule.chips[nextChip]) {
              crumble(elapsed,nextChip++,stone);
              cue('stone-chip');
            }
          }
          if(!rumble&&schedule.rumble&&elapsed>=schedule.rumble) {
            rumble=true;
            cue('stone-rumble');
          }
          if(!hit&&elapsed>=schedule.hit) {
            hit=true;
            overlay.dataset.phase='impact';
            if(!reduced) burst(elapsed,false);
            cue('stone-strike');
          }
          if(!ground&&schedule.ground&&elapsed>=schedule.ground) {
            ground=true;
            overlay.dataset.phase='ground';
            burst(elapsed,true);
            cue('stone-ground');
          }
          if(switched&&revealAt===Infinity&&elapsed>=schedule.clear) {
            revealAt=elapsed;
            overlay.dataset.phase='clearing';
            cue('dust-brighten');
          }
          paint(elapsed,camera,elapsed>=schedule.covered&&revealAt===Infinity);
          if(elapsed>=schedule.covered&&!painted) {
            painted=true;
            overlay.dataset.phase='opaque';
          } else if(painted&&!switched) {
            switched=true;
            onCovered(overlay);
          }
          if(elapsed>=revealAt+schedule.end-schedule.clear) {
            cleanup();
            resolve();
            return;
          }
          frame=requestAnimationFrame(draw);
        } catch(error) {
          cleanup();
          reject(error);
        }
      }

      overlay.dataset.phase='tablet';
      dialog.dataset.roomHandoff='';
      if(depthContext) stage?.append(depth);
      dialog.append(overlay);
      signal?.addEventListener('abort',abort,{once:true});
      frame=requestAnimationFrame(draw);
    });
  }

  return {run};
})();
