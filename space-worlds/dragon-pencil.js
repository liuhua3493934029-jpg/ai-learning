/* Graphite contours, dry color and small rubbings are laid down in order on the same paper. */
const spaceDragonPencil = (() => {
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const mix=(a,b,t)=>a+(b-a)*t;

  function random(n,seed) {
    let value=Math.imul(n+1,0x9e3779b1)^Math.imul(seed+11,0x85ebca6b);
    value=Math.imul(value^(value>>>15),0xc2b2ae35);
    return ((value^(value>>>16))>>>0)/4294967296;
  }

  function canvas(width,height) {
    const sheet=document.createElement('canvas');
    sheet.width=width;
    sheet.height=height;
    return sheet;
  }

  function paperStudy(source) {
    const scale=Math.min(1,222/Math.max(source.width,source.height));
    const width=Math.max(4,Math.round(source.width*scale));
    const height=Math.max(4,Math.round(source.height*scale));
    const sample=canvas(width,height);
    const ctx=sample.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height).data;
    const paper=[0,0,0];
    let bright=0;
    for(let p=0;p<pixels.length;p+=28) {
      if(pixels[p]>228 && pixels[p+1]>216 && pixels[p+2]>183 && pixels[p+3]>190) {
        for(let c=0;c<3;c++) paper[c]+=pixels[p+c];
        bright++;
      }
    }
    const base=bright?paper.map(n=>n/bright):[247,237,212];
    const pigment=new Float32Array(width*height);
    for(let i=0;i<pigment.length;i++) {
      const p=i*4;
      const distance=Math.abs(base[0]-pixels[p])*.32+Math.abs(base[1]-pixels[p+1])*.48+Math.abs(base[2]-pixels[p+2])*.20;
      pigment[i]=distance/255*pixels[p+3]/255;
    }
    function point(x,y) {
      return Math.round(clamp(y,0,height-1))*width+Math.round(clamp(x,0,width-1));
    }
    function color(i) {
      return [pixels[i*4],pixels[i*4+1],pixels[i*4+2]];
    }
    return {width,height,pigment,point,color};
  }

  function contours(study,width,height,seed) {
    const {width:w,height:h,pigment,point,color}=study;
    const strength=new Float32Array(w*h);
    const angle=new Float32Array(w*h);
    const starts=[];
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++) {
      const i=y*w+x;
      const gx=(pigment[i+1]-pigment[i-1])*.6+(pigment[i-w+1]+pigment[i+w+1]-pigment[i-w-1]-pigment[i+w-1])*.2;
      const gy=(pigment[i+w]-pigment[i-w])*.6+(pigment[i+w+1]+pigment[i+w-1]-pigment[i-w+1]-pigment[i-w-1])*.2;
      const edge=Math.hypot(gx,gy);
      if(edge<.043 || (pigment[i]<.046 && edge<.082)) continue;
      strength[i]=edge;
      angle[i]=Math.atan2(gx,-gy);
      if(edge>.061) starts.push(i);
    }
    const used=new Uint8Array(w*h);
    const neighbors=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    starts.sort((a,b)=>strength[b]-strength[a]);
    const marks=[];
    const limit=Math.round(440*(w*h)/(222*138))+65;

    function follow(start,dx,dy,length) {
      let current=start;
      const chain=[];
      for(let k=0;k<length;k++) {
        const x=current%w,y=Math.floor(current/w);
        let best=-1,bestScore=.40,bestX=0,bestY=0;
        for(const [nx,ny] of neighbors) {
          const i=point(x+nx,y+ny);
          if(used[i] || !strength[i]) continue;
          const norm=Math.hypot(nx,ny);
          const alignment=(dx*nx+dy*ny)/norm;
          if(alignment<.16) continue;
          const tangent=Math.abs(Math.cos(angle[i])*nx+Math.sin(angle[i])*ny)/norm;
          const score=alignment*.56+tangent*.29+Math.min(.6,strength[i])*1.6;
          if(score>bestScore) { best=i; bestScore=score; bestX=nx/norm; bestY=ny/norm; }
        }
        if(best<0) break;
        used[best]=1;
        chain.push(best);
        current=best;
        dx=dx*.24+bestX*.76;
        dy=dy*.24+bestY*.76;
      }
      return chain;
    }

    for(const i of starts) {
      if(marks.length>=limit) break;
      if(used[i]) continue;
      used[i]=1;
      const x=i%w,y=Math.floor(i/w),key=marks.length+193;
      const dx=Math.cos(angle[i]),dy=Math.sin(angle[i]);
      const forward=follow(i,dx,dy,6+Math.floor(random(key,seed)*13));
      const backward=follow(i,-dx,-dy,4+Math.floor(random(key+14,seed)*7));
      const trail=backward.reverse().concat(i,forward);
      if(trail.length<3) continue;
      const [r,g,b]=color(i);
      const tone=`rgb(${Math.round(mix(72,r,.15))} ${Math.round(mix(61,g,.15))} ${Math.round(mix(60,b,.18))} / ${.33+strength[i]*.55})`;
      marks.push({
        points:trail.map((p,n)=>[(p%w+random(n+key,seed)*.30)*width/w,(Math.floor(p/w)+random(n+key,seed+23)*.28)*height/h]),
        tone, weight:mix(.68,2.25,clamp(strength[i]*2.9)),
        order:random(key,seed)*.47+(1-strength[i])*.34+(x/w+y/h)*.095
      });
    }
    return marks.sort((a,b)=>a.order-b.order);
  }

  function trace(ctx,points,progress,color,weight) {
    if(progress<=0 || points.length<2) return;
    const at=clamp(progress)*(points.length-1);
    const whole=Math.floor(at);
    ctx.strokeStyle=color;
    ctx.lineWidth=weight;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<=whole;i++) ctx.lineTo(...points[i]);
    if(whole<points.length-1) {
      const [x,y]=points[whole],[nx,ny]=points[whole+1];
      ctx.lineTo(mix(x,nx,at-whole),mix(y,ny,at-whole));
    }
    ctx.stroke();
  }

  function colorMarks(study,width,height,seed,slope=-.44) {
    const {width:w,height:h,pigment,point,color}=study;
    const length=Math.max(width,height);
    const step=length/108;
    const marks=[];
    for(let y=step/2;y<height;y+=step) for(let x=step/2;x<width;x+=step) {
      const key=Math.round(x*57+y*41);
      const cx=x+(random(key,seed)-.5)*step*.85,cy=y+(random(key,seed+2)-.5)*step*.60;
      const i=point(cx/width*w,cy/height*h);
      const pressure=pigment[i];
      if(pressure<.032) continue;
      const sample=color(i);
      const main=Math.max(...sample),shade=Math.min(...sample);
      const alpha=clamp(.25+pressure*1.36,.28,.90);
      const tone=`rgb(${sample.join(' ')} / ${alpha})`;
      const direction=slope+(random(key,seed+3)-.5)*.37;
      const span=step*(.70+random(key,seed+5)*1.40);
      const points=[[cx-span*.55,cy-direction*span*.55],[cx-span*.1,cy-direction*span*.10+.48],[cx+span*.47,cy+direction*span*.47],[cx+span*.55,cy+direction*span*.55+.8]];
      const warm=(sample[0]-sample[2])/255;
      const weight=step*(.29+pressure*.60);
      const grain=points.map(([x,y],n)=>[x+random(n+key,seed)*.96,y-weight*.30]);
      marks.push({points,tone,weight,grain,
        order:Math.floor(clamp(warm*4)*5)*.045+random(key,seed+6)*.63+(cx/width+cy/height)*.12-(main-shade)/255*.04});
    }
    return marks.sort((a,b)=>a.order-b.order);
  }

  function rubbings(study,width,height,seed,slant=.49) {
    const {width:w,height:h,pigment,point}=study;
    const span=Math.max(width,height)/65;
    const band=span*.40;
    const marks=[];
    for(let row=-band;row<height+width*slant+band;row+=band) {
      for(let x=-span;x<width;x+=span) {
        const key=Math.round((row+band)*73+(x+span)*133);
        const left=x+(random(key,seed)-.5)*span*.22;
        const top=row-left*slant;
        const right=left+span*1.27;
        const high=top-span*1.27*slant;
        if(Math.min(top,high)>height || Math.max(top,high)+band*1.28<0) continue;
        let weight=0;
        for(const [u,v] of [[.10,.27],[.34,.83],[.54,.47],[.82,.22],[.95,1.03]]) {
          const sx=mix(left,right,u),sy=mix(top,high,u)+band*v;
          weight=Math.max(weight,pigment[point(sx/width*w,sy/height*h)]);
        }
        if(weight<.020) continue;
        const order=random(key,seed+17)*.66+(row/(height+width*slant)+left/width)*.14;
        marks.push({left,top,right,high,band:band*1.30,order});
      }
    }
    return marks.sort((a,b)=>a.order-b.order);
  }

  function rub(ctx,source,width,height,mark,progress,append=false) {
    const {left,top,right,high,band}=mark;
    const end=mix(left,right,progress),rise=mix(top,high,progress);
    const x0=Math.max(0,left-.65),x1=Math.min(width,end+1);
    const y0=Math.max(0,Math.min(top,rise)-1),y1=Math.min(height,Math.max(top,rise)+band+1);
    if(x1<=x0 || y1<=y0) return;
    if(!append) {
      ctx.save();
      ctx.beginPath();
    }
    ctx.moveTo(left,top+band*.19);
    ctx.lineTo(left+(end-left)*.42,mix(top,rise,.42));
    ctx.lineTo(end-.36,rise+band*.07);
    ctx.lineTo(end+1,rise+band*.64);
    ctx.lineTo(end-.24,rise+band*.96);
    ctx.lineTo(left+(end-left)*.31,mix(top,rise,.31)+band);
    ctx.lineTo(left-.63,top+band*.77);
    ctx.closePath();
    if(append) return;
    ctx.clip();
    const sx=source.width/width,sy=source.height/height;
    ctx.drawImage(source,x0*sx,y0*sy,(x1-x0)*sx,(y1-y0)*sy,x0,y0,x1-x0,y1-y0);
    ctx.restore();
  }

  function layer(width,height,marks,start,end,markStroke,expose,texture) {
    let sheet,buffer;
    let drawn=0;
    return (ctx,progress)=>{
      const exposure=expose ? expose(progress) : clamp((progress-start)/(end-start))*marks.length;
      const count=Math.floor(exposure);
      if(count<drawn) {
        buffer.clearRect(0,0,width,height);
        drawn=0;
      }
      if(count && !sheet) {
        sheet=canvas(width,height);
        buffer=sheet.getContext('2d');
      }
      // All rubbings sample the same registered opaque sheet. Union the
      // newly exposed footprints and transfer the pigment only once. Leave
      // the moving edge separate so fractional strokes remain continuous.
      if(texture && count-drawn>3) {
        buffer.save();
        buffer.beginPath();
        while(drawn<count) rub(buffer,texture,width,height,marks[drawn++],1,true);
        buffer.clip();
        buffer.drawImage(texture,0,0,width,height);
        buffer.restore();
      } else while(drawn<count) markStroke(buffer,marks[drawn++],1);
      if(count) ctx.drawImage(sheet,0,0);
      if(count<marks.length && exposure>count) markStroke(ctx,marks[count],exposure-count);
    };
  }

  function hatchBeats(seed) {
    const count=8+Math.floor(random(43,seed)*2), turn=.010;
    const weights=Array.from({length:count},(_,i)=>.61+.44*Math.sin(Math.PI*(i+.5)/count)+.25*random(i,seed+8));
    const scale=(.93-turn*(count-1))/weights.reduce((total,weight)=>total+weight,0);
    let start=.016;
    return weights.map(weight=>{
      const end=start+weight*scale;
      const beat={start,end};
      start=end+turn;
      return beat;
    });
  }

  function hatchPath(width,height,seed) {
    const angle=.51+.25*random(48,seed);
    const run=Math.cos(angle), rise=Math.sin(angle);
    const span=width*rise+height*run, side=Math.min(width,height);
    const beats=hatchBeats(seed);
    const strokes=beats.map((beat,i)=>{
      const axis=span*(i+.5+(random(i,seed+7)-.5)*.42)/beats.length;
      const left=Math.max(0,(axis-height*run)/rise), right=Math.min(width,axis/rise);
      const [x0,x1]=i%2?[right,left]:[left,right];
      const bow=(random(i,seed+24)-.5)*side*.049;
      const points=Array.from({length:10},(_,j)=>{
        const fraction=j/9, x=mix(x0,x1,fraction);
        const drag=Math.sin(fraction*Math.PI)*(bow+(random(i*11+j,seed+16)-.5)*side*.021);
        return [x+rise*drag,(axis-rise*x)/run+run*drag];
      });
      return {...beat,axis,points,distance:(x1-x0)/run};
    });
    return {
      strokes,run,rise,slope:rise/run,
      timeAt(x,y) {
        // The same diagonal coordinates drive pigment placement and the visible tip.
        const raggedEdge=side*(.017*Math.sin((x+y*.8)*.077+seed)+.007*Math.sin((x-y)*.16-seed));
        const axis=x*rise+y*run+raggedEdge;
        let nearest=strokes[0];
        for(const stroke of strokes) {
          if(Math.abs(stroke.axis-axis)<Math.abs(nearest.axis-axis)) nearest=stroke;
        }
        const [x0,y0]=nearest.points[0];
        const fraction=clamp(((x-x0)*run-(y-y0)*rise)/nearest.distance);
        return mix(nearest.start,nearest.end,Math.acos(1-2*fraction)/Math.PI);
      }
    };
  }

  function sweepLayer(width,height,marks,center,paint,path,lag,seed) {
    const ordered=marks.map(mark=>{
      const [x,y]=center(mark);
      const drag=lag*(.85+.68*random(Math.round(13*x+37*y),seed));
      return {mark,at:path.timeAt(x,y)+drag};
    }).sort((a,b)=>a.at-b.at);
    function exposed(progress) {
      let left=0, right=ordered.length;
      while(left<right) {
        const middle=(left+right)>>>1;
        if(ordered[middle].at<=progress) left=middle+1;
        else right=middle;
      }
      const unfinished=ordered[left];
      return left+(unfinished?clamp((progress-unfinished.at+.006)/.006):0);
    }
    return layer(width,height,ordered,0,1,(ctx,entry,amount)=>paint(ctx,entry.mark,amount),exposed);
  }

  function sweepTip(stroke,t) {
    const at=(1-Math.cos(clamp(t)*Math.PI))*.5*(stroke.points.length-1);
    const segment=Math.min(Math.floor(at),stroke.points.length-2);
    const [x,y]=stroke.points[segment], [nextX,nextY]=stroke.points[segment+1];
    return [mix(x,nextX,at-segment),mix(y,nextY,at-segment)];
  }

  function contactStroke(ctx,width,height,progress,seed,path) {
    const stroke=path.strokes.find(({start,end})=>progress>=start&&progress<=end);
    if(!stroke) return;
    const t=(progress-stroke.start)/(stroke.end-stroke.start);
    const strength=clamp(t/.13)*clamp((1-t)/.14);
    const {run,rise}=path, direction=Math.sign(stroke.distance);
    const unit=Math.max(.70,Math.min(width,height)/255);
    ctx.save();
    ctx.globalAlpha*=strength;
    for(let strand=0;strand<8;strand++) {
      const length=.10+random(strand,seed)*.27;
      const scatter=(strand-3.6)*1.55*unit;
      const points=[];
      for(let step=0;step<=7;step++) {
        const fraction=step/7;
        const [x,y]=sweepTip(stroke,t-length*(1-fraction));
        const fleck=scatter*(1-.60*fraction)+(random(step+strand*17,seed)-.5)*2.7*unit;
        points.push([x+rise*fleck,y+run*fleck]);
      }
      const color=['#a0784e64','#a35743ab','#593f31ca','#b78552a8'][strand%4];
      trace(ctx,points,1,color,unit*(.64+random(strand,seed+3)*2.15));
    }
    const [x,y]=sweepTip(stroke,t);
    for(let grain=0;grain<9;grain++) {
      const trail=(2+random(grain,seed+53)*18)*direction*unit;
      const fleck=(random(grain,seed+22)-.5)*18*unit;
      const px=x+rise*fleck-run*trail, py=y+run*fleck+rise*trail;
      trace(ctx,[[px-run*trail*.4,py+rise*trail*.4],[px,py]],1,'#785137a3',unit*.85);
    }
    ctx.restore();
  }

  function create(sourceCanvas,{seed=1,guides=[],sweep=false,cover=false,pencilLead=0,immutable=false}={}) {
    const source=immutable ? sourceCanvas : canvas(sourceCanvas.width,sourceCanvas.height);
    if(!immutable) source.getContext('2d').drawImage(sourceCanvas,0,0);
    const scale=Math.min(1,836/Math.max(source.width,source.height));
    const width=Math.max(1,Math.round(source.width*scale));
    const height=Math.max(1,Math.round(source.height*scale));
    const unit=Math.max(width,height)/720;
    const study=paperStudy(source);
    const initial=guides.map(({points,color='#6d5953b0',width:weight=1.6})=>({
      points:points.map(([x,y])=>[x*width,y*height]),tone:color,weight
    }));
    const lines=contours(study,width,height,seed);
    function graphite(ctx,stroke,progress) {
      trace(ctx,stroke.points,progress,stroke.tone,stroke.weight*unit);
    }
    function wax(ctx,stroke,progress) {
      trace(ctx,stroke.points,progress,stroke.tone,stroke.weight);
      trace(ctx,stroke.grain,progress,'#7b635038',stroke.weight*.30);
    }
    const path=sweep?hatchPath(width,height,seed):null;
    const colors=colorMarks(study,width,height,seed,path?-path.slope:undefined);
    const texture=rubbings(study,width,height,seed,path?.slope);
    const rubbing=(ctx,stroke,progress)=>rub(ctx,source,width,height,stroke,progress);
    const midpoint=mark=>mark.points[Math.floor(mark.points.length/2)];
    const draftCount=cover?Math.floor(lines.length*.30):0;
    const outlinePasses=path&&pencilLead?[
      layer(width,height,initial,0,pencilLead*.56,graphite),
      layer(width,height,lines.slice(draftCount),.02,pencilLead,graphite)
    ]:[];
    const passes=path ? [
      ...(pencilLead?[]:[sweepLayer(width,height,lines.slice(draftCount),midpoint,graphite,path,.006,seed)]),
      sweepLayer(width,height,colors,midpoint,wax,path,.015,seed),
      sweepLayer(width,height,texture,mark=>[(mark.left+mark.right)/2,(mark.top+mark.high+mark.band)/2],rubbing,path,.032,seed)
    ] : [
      layer(width,height,initial,0,.19,graphite),
      layer(width,height,lines,.025,.44,graphite),
      layer(width,height,colors,.19,.76,wax),
      layer(width,height,texture,.51,.994,rubbing,null,source)
    ];
    // During the final reveal the same three pigment sheets are all
    // enlarged. Compose at their native size and filter once, retaining
    // the full-resolution source for the final frame and gameplay.
    const stack=immutable && source.width*source.height>width*height*1.6
      ? canvas(width,height).getContext('2d') : null;
    if(draftCount) {
      const outline=layer(width,height,lines.slice(0,draftCount),0,1,graphite);
      passes.unshift(ctx=>outline(ctx,1));
    }
    return {
      draw(ctx,x,y,w,h,progress) {
        if(progress<=0 && !cover) return;
        if(progress>=1) {
          ctx.drawImage(source,x,y,w,h);
          return;
        }
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(w/width,h/height);
        if(path) {
          ctx.beginPath();
          ctx.rect(0,0,width,height);
          ctx.clip();
        }
        for(const paint of outlinePasses) paint(ctx,progress);
        const strokeProgress=path&&pencilLead?clamp((progress-pencilLead)/(1-pencilLead)):progress;
        if(stack) stack.clearRect(0,0,width,height);
        for(const paint of passes) paint(stack||ctx,strokeProgress);
        if(stack) ctx.drawImage(stack.canvas,0,0);
        if(path) contactStroke(ctx,width,height,strokeProgress,seed,path);
        ctx.restore();
      }
    };
  }

  function frame(ctx,points,progress,seed=1) {
    if(points.length<2 || progress<=0) return;
    const rough=[];
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[nx,ny]=points[i];
      const span=Math.hypot(nx-x,ny-y);
      const count=Math.max(1,Math.round(span/14));
      for(let j=0;j<count;j++) {
        const t=j/count;
        const jitter=(random(i*189+j,seed)-.5)*2.2*Math.sin(t*Math.PI);
        rough.push([mix(x,nx,t)-jitter*(ny-y)/Math.max(1,span),mix(y,ny,t)+jitter*(nx-x)/Math.max(1,span)]);
      }
    }
    rough.push(points.at(-1));
    ctx.save();
    const graphite=rough.map(([x,y],i)=>[x+(random(i,seed+6)-.5)*2,y+(random(i,seed+27)-.5)*2]);
    trace(ctx,graphite,progress,'#7c62567a',3.3);
    trace(ctx,rough,progress,'#4a3b35e6',1.9);
    ctx.restore();
  }

  return {create,frame,hatchBeats};
})();
