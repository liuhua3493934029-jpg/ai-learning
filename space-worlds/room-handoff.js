/* The actual reading tablet falls through the camera before mineral dust carries the cut. */
const spaceRoomHandoff = (() => {
  const full = {
    rumble:.055, chips:[.24,.48,.86], hit:1.68, ground:2.18, covered:2.34, clear:2.52, end:3.84
  };
  const still = {
    rumble:0, chips:[], hit:.26, ground:0, covered:.43, clear:.53, end:1.03
  };
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=(a,b,value)=>{
    const t=clamp((value-a)/(b-a));
    return t*t*(3-2*t);
  };

  function randomStream(initial) {
    let seed=initial;
    return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  }

  function dustSprite(random, tint) {
    const canvas=document.createElement('canvas');
    const size=112, grid=12;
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
      const density=Math.pow(clamp(1-Math.hypot(dx,dy)-(noise-.5)*.27),1.86);
      const shade=(noise-.5)*15+(random()-.5)*8;
      image.data[offset]=tint[0]+shade;
      image.data[offset+1]=tint[1]+shade;
      image.data[offset+2]=tint[2]+shade;
      image.data[offset+3]=density*(180+48*noise);
    }
    context.putImageData(image,0,0);
    return canvas;
  }

  function run({dialog,slab,reduced=false,signal,onCovered,cue=()=>{}}) {
    if (signal?.aborted) return Promise.reject(new DOMException('Room handoff cancelled','AbortError'));
    const schedule=reduced?still:full;
    const overlay=document.createElement('canvas');
    overlay.className='room-handoff-dust';
    overlay.setAttribute('aria-hidden','true');
    const context=overlay.getContext('2d',{alpha:true});
    const random=randomStream(17380);
    const sprites=context?[[206,180,149],[238,220,193],[179,152,124]].map(color=>dustSprite(random,color)):[];
    const chips=[], crumbs=[], clouds=[];
    let width,height,scale,elapsed=0,last,frame,switched=false,painted=false,revealing=false;
    let nextChip=0,hit=false,ground=false,rumble=false;
    let tabletHeight=slab.offsetHeight;

    function resize() {
      const rect=overlay.getBoundingClientRect();
      if(rect.width===width&&rect.height===height) return;
      width=rect.width||window.innerWidth;
      height=rect.height||window.innerHeight;
      scale=Math.min(1,1150/Math.max(width,height));
      overlay.width=Math.ceil(width*scale);
      overlay.height=Math.ceil(height*scale);
      context?.setTransform(overlay.width/width,0,0,overlay.height/height,0,0);
      if (!switched) tabletHeight=slab.offsetHeight;
    }

    const addCloud=(x,y,span,dx,dy,born,life,alpha,tint)=>{
      clouds.push({x,y,span,dx,dy,born,life,alpha,tint,jitter:random()*29});
    };
    function crumbling(time,index) {
      let {left,top,right,bottom}=slab.getBoundingClientRect();
      const side=index===1?left:right;
      for(let i=0;i<14;i++) {
        const lower=i%4===0, size=1.1+random()*3.3;
        const x=lower?left+random()*(right-left):side+(random()-.5)*8;
        const y=lower?bottom-18:top+(bottom-top)*(.24+random()*.64);
        chips.push({x,y,size,dx:(random()-.5)*120+(index===1?-23:23),dy:-22+52*random(),
          rotate:random()*6,spin:(random()-.5)*13,born:time,life:.42+random()*.73});
      }
      for(let i=0;i<5;i++) {
        const y=top+(bottom-top)*(.35+random()*.61);
        addCloud(side+(random()-.5)*12,y,18+random()*35,(random()-.5)*58,-9+19*random(),time,.37+random()*.44,.15,i%3);
      }
    }

    function burst(time,isGround) {
      const short=Math.min(width,height);
      for(let i=0;i<(isGround?21:16);i++) {
        const direction=random()*Math.PI*2, spread=short*(.32+random()*.65);
        const startX=isGround?width*random():width*(.29+random()*.42);
        const startY=isGround?height*(.66+random()*.33):height*(.31+random()*.38);
        addCloud(startX,startY,spread,Math.cos(direction)*short*.25,
          isGround?-height*(.11+random()*.38):Math.sin(direction)*height*.24,time,
          1.06+random()*.8,.34+random()*.32,i%3);
      }
      for(let i=0;i<(isGround?30:20);i++) {
        const x=width*(isGround?random():.17+random()*.66);
        const y=height*(isGround?.68+random()*.26:.23+random()*.56);
        crumbs.push({x,y,dx:(random()-.5)*width*.29,dy:-44-random()*height*.24,
          size:.6+random()*2.2,born:time,life:.46+random()*.91});
      }
    }

    function moveTablet(time) {
      if (switched||reduced) return;
      const tilt=smooth(.56,1.18,time);
      const drive=Math.pow(clamp((time-1.12)/(.56)),2.85);
      const past=smooth(full.hit+.016,full.ground+.02,time);
      const wobble=smooth(0,.12,time)*(1-smooth(.66,1.25,time));
      const jitterX=Math.sin(time*51)*2.8*wobble+Math.sin(time*26)*1.6*wobble;
      const jitterY=Math.cos(time*41)*1.3*wobble;
      const lens=Math.max(1030,tabletHeight*2.1,Math.min(1780,width*1.06));
      const zoomGoal=Math.max(3.2,height/Math.max(1,tabletHeight)*2.15);
      const zoom=1+tilt*.16+drive*(zoomGoal-1.16);
      const x=jitterX+tilt*width*.014-past*width*1.86;
      const y=jitterY+tilt*tabletHeight*.012+drive*height*.047-past*height*.62;
      dialog.style.setProperty('--room-handoff-perspective',lens+'px');
      dialog.style.setProperty('--room-handoff-tablet',
        `translate3d(${x}px,${y}px,${lens*(tilt*.026+drive*.188)}px) rotateZ(${-1.5*tilt-6*past+Math.sin(time*47)*.3*wobble}deg) scale(${zoom}) rotateX(${-16*tilt-39*drive-10*past}deg)`);

      const sinceHit=Math.max(0,time-full.hit);
      const drop=Math.pow(clamp(sinceHit/(full.ground-full.hit)),1.36);
      const sinceGround=Math.max(0,time-full.ground);
      const jolt=time>=full.hit?Math.sin(sinceHit*58)*Math.exp(-13*sinceHit):0;
      const bounce=time>=full.ground?Math.sin(sinceGround*37)*Math.exp(-15*sinceGround):0;
      const fallX=width*(.072*drop)+jolt*13;
      const fallY=height*(-.105*drop)+jolt*8+bounce*21;
      const roll=(-28*drop+jolt*4.4+bounce*4.1);
      const cameraZoom=1+drop*(.21+Math.max(0,1-width/height)*.21)+Math.abs(jolt)*.035;
      dialog.style.setProperty('--room-handoff-view',
        `translate3d(${fallX}px,${fallY}px,0) rotateZ(${roll}deg) scale(${cameraZoom})`);
      dialog.style.setProperty('--room-handoff-interface',String(1-smooth(1.09,1.60,time)));
    }

    function paint(time) {
      const clear=smooth(schedule.clear,schedule.end-.06,time);
      const hitDust=reduced?0:.28*smooth(full.hit,full.hit+.23,time);
      const bank=reduced?smooth(.11,schedule.covered,time):
        hitDust+.72*smooth(full.ground-.087,schedule.covered,time);
      const opaque=time>=schedule.covered&&time<=schedule.clear;
      const veil=opaque?1:Math.min(1,bank)*(1-clear);
      if (!context) {
        overlay.style.backgroundColor=`rgb(194 171 146 / ${veil})`;
        return;
      }
      context.clearRect(0,0,width,height);
      if (veil>0) {
        const haze=context.createLinearGradient(width*.1,0,width*.7,height);
        haze.addColorStop(0,`rgb(211 191 166 / ${veil})`);
        haze.addColorStop(.5,`rgb(198 175 149 / ${veil})`);
        haze.addColorStop(1,`rgb(178 153 128 / ${veil})`);
        context.fillStyle=haze;
        context.fillRect(0,0,width,height);
      }
      if (reduced) return;

      for(const cloud of clouds) {
        const age=time-cloud.born;
        if(age>=cloud.life) continue;
        const proportion=age/cloud.life;
        const radius=cloud.span*(.61+proportion*.89);
        const x=cloud.x+cloud.dx*age+Math.sin(age*2+cloud.jitter)*radius*.08;
        const y=cloud.y+cloud.dy*age-Math.sin(age*1.2)*radius*.17;
        context.globalAlpha=cloud.alpha*(.33+smooth(0,.28,proportion)*.67)*
          (1-smooth(.2,1,proportion))*(1-clear);
        context.drawImage(sprites[cloud.tint],x-radius/2,y-radius/2,radius,radius);
      }
      context.fillStyle='#ece0c7';
      for(const crumb of crumbs) {
        const age=time-crumb.born;
        if(age>=crumb.life) continue;
        context.globalAlpha=.53*(1-age/crumb.life)*(1-clear);
        const x=crumb.x+age*crumb.dx,y=crumb.y+age*crumb.dy+age*age*86;
        context.fillRect(x,y,crumb.size,crumb.size*.73);
      }
      for(const chip of chips) {
        const age=time-chip.born;
        if(age>=chip.life) continue;
        const x=chip.x+chip.dx*age,y=chip.y+chip.dy*age+age*age*281;
        const size=chip.size;
        context.save();
        context.translate(x,y);
        context.rotate(chip.rotate+age*chip.spin);
        context.globalAlpha=(1-smooth(.58,1,age/chip.life))*(1-veil*.8);
        context.fillStyle='#a88c75';
        context.beginPath();
        context.moveTo(-size*.66,-size*.4);
        context.lineTo(size*.43,-size*.76);
        context.lineTo(size*.79,size*.23);
        context.lineTo(-size*.28,size*.84);
        context.closePath();
        context.fill();
        context.fillStyle='#d1b79a';
        context.beginPath();
        context.moveTo(-size*.66,-size*.4);
        context.lineTo(size*.43,-size*.76);
        context.lineTo(size*.27,size*.06);
        context.fill();
        context.restore();
      }
      context.globalAlpha=1;
    }

    return new Promise((resolve,reject)=>{
      const reset=()=>{
        cancelAnimationFrame(frame);
        overlay.remove();
        signal?.removeEventListener('abort',abort);
        delete dialog.dataset.roomHandoff;
        for(const name of ['perspective','tablet','view','interface']) dialog.style.removeProperty('--room-handoff-'+name);
      };
      const abort=()=>{
        reset();
        reject(new DOMException('Room handoff cancelled','AbortError'));
      };
      function draw(now) {
        try {
          elapsed+=last===undefined?0:Math.min(.12,(now-last)/1000);
          last=now;
          resize();
          moveTablet(elapsed);
          if (!rumble&&schedule.rumble&&elapsed>=schedule.rumble) {
            rumble=true;
            cue('stone-rumble');
          }
          if (nextChip<schedule.chips.length&&elapsed>=schedule.chips[nextChip]) {
            crumbling(elapsed,nextChip++);
            cue('stone-chip');
          }
          if (!hit&&elapsed>=schedule.hit) {
            hit=true;
            overlay.dataset.phase='impact';
            if (!reduced) burst(elapsed,false);
            cue('stone-strike');
          }
          if (!ground&&schedule.ground&&elapsed>=schedule.ground) {
            ground=true;
            overlay.dataset.phase='ground';
            burst(elapsed,true);
            cue('stone-ground');
          }
          paint(elapsed);
          if (elapsed>=schedule.covered&&!painted) {
            painted=true;
            overlay.dataset.phase='opaque';
          } else if (painted&&!switched) {
            switched=true;
            onCovered(overlay);
          }
          if (switched&&!revealing&&elapsed>schedule.clear) {
            revealing=true;
            overlay.dataset.phase='clearing';
            cue('dust-brighten');
          }
          if (elapsed>=schedule.end) {
            reset();
            resolve();
            return;
          }
          frame=requestAnimationFrame(draw);
        } catch (error) {
          reset();
          reject(error);
        }
      }

      overlay.dataset.phase='tablet';
      dialog.dataset.roomHandoff='';
      dialog.append(overlay);
      signal?.addEventListener('abort',abort,{once:true});
      frame=requestAnimationFrame(draw);
    });
  }

  return {run};
})();
