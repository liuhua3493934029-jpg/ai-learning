/* The cell is staged in metres. Camera cues, contacts and sounds share its clock. */
(() => {
  'use strict';

  const duration=42.05;
  const doorFound=5.68, doorOpen=9.09, doorWide=10.53, doorClosing=16.39, doorClose=16.93;
  const hurryToDoor=17.99, wallContact=32.12, breach=32.68;
  const orcReveal=.39;
  const face=37.08, laugh=38.02, reachPhone=39.14, liftPhone=39.42, phoneRest=40.76, readerAt=40.80;
  const poseKeys=[
    [0,     .14,1.635, 3.12, -3.35,-.115,-.021],
    // The gaze shifts independently while the feet advance along the passage.
    [.44,  .17,1.632, 3.23, -3.37,-.165,-.014],
    [.82,  .23,1.626, 3.39, -3.22,-.241, .017],
    [1.17, .28,1.621, 3.58, -2.76,-.213, .045],
    [1.58, .35,1.629, 3.77, -2.40,-.164, .061],
    [1.97, .38,1.627, 3.95, -2.45,-.103, .024],
    [2.28, .37,1.631, 4.12, -2.66,-.101, .011],
    [2.63, .33,1.625, 4.30, -3.46,-.132,-.060],
    [3.04, .27,1.630, 4.48, -3.98,-.230,-.064],
    [3.36, .24,1.629, 4.62, -3.92,-.138,-.033],
    [3.66, .23,1.621, 4.73, -3.70,-.117, .008],
    // A left step takes the weight, then the shoulders and gaze catch up.
    [4.00, .33,1.614, 4.80, -3.11,-.151, .060],
    [4.26, .53,1.627, 4.80, -2.46,-.195, .085],
    [4.55, .75,1.632, 4.72, -1.93,-.158, .068],
    [4.80, .81,1.613, 4.59, -1.68,-.171, .018],
    [5.08, .74,1.625, 4.43, -.96,-.128,-.041],
    [5.34, .56,1.631, 4.28, -.37,-.081,-.028],
    [doorFound,.43,1.639,4.12,.102,-.039, .018],
    [6.00,  .37,1.641, 3.90,.095,-.052, .012],
    [6.87,  .24,1.643, 2.92,.082,-.072, .008],
    [8.06,  .14,1.632, 1.46,-.045,-.130,-.010],
    [8.70,  .12,1.616,  .70, -.10,-.173, .026],
    [9.35,  .10,1.577,  .55, -.08,-.176, .036],
    [10.12, .16,1.621,  .37, -.07,-.085,-.006],
    [11.01, .27,1.641, -.40, -.18,-.046,-.021],
    [12.11, .30,1.635,-1.22, -.96,-.298,-.066],
    [12.92, .22,1.638,-1.75, -.95,-.285,-.048],
    [13.60,-.03,1.636,-2.15,  .20,-.244, .067],
    [14.31,-.42,1.607,-2.60, 1.22,-.660, .052],
    [14.75,-.55,1.601,-2.75, 1.28,-.616, .035],
    [15.31,-.56,1.615,-2.75, 2.22,-.204,-.010],
    [15.83,-.53,1.631,-2.70, 3.14,-.072,-.060],
    [16.28,-.52,1.640,-2.70, 3.29,-.046,-.018],
    [doorClose,-.54,1.628,-2.71,3.31,-.037,-.013],
    [17.42,-.55,1.632,-2.72, 3.312,-.050,-.009],
    [hurryToDoor,-.52,1.626,-2.68,3.325,-.073,.018],
    [18.52,-.32,1.635,-2.07, 3.28,-.110, .024],
    [19.37,-.08,1.632,-1.16, 3.35,-.154, .034],
    [20.03, .02,1.613, -.58, 3.50,-.294,-.044],
    [20.48, .04,1.572, -.49, 3.59,-.482,-.033],
    [21.24, .01,1.590, -.52, 3.56,-.438, .028],
    [21.99, .04,1.617, -.68, 3.51,-.231, .008],
    [22.57, .07,1.634, -.91, 2.37,-.141,-.060],
    [23.29, .00,1.634,-1.45,  .36,-.106, .033],
    [24.34,-.31,1.635,-2.22,  .76,-.330, .019],
    [25.02,-.55,1.617,-2.58, 1.40,-.623, .045],
    [25.71,-.56,1.626,-2.62, 2.03,-.263, .050],
    [26.53,-.56,1.635,-2.62, 3.34,-.069,-.031],
    [27.54,-.54,1.633,-2.63, 3.35,-.016,-.005],
    [28.79,-.50,1.629,-2.78, 3.33, .002, .029],
    [29.61,-.41,1.612,-3.07, 3.27,-.005,-.032],
    [30.36,-.29,1.606,-3.54, 3.25, .011, .044],
    [31.10,-.18,1.596,-4.00, 3.20, .008,-.052],
    [wallContact,-.14,1.591,-4.385,3.18,.036,.022],
    [32.28,-.14,1.586,-4.385,3.19,.061,-.032],
    [32.61,-.14,1.595,-4.385,3.19,.046,-.008],
    [32.91,-.14,1.581,-4.385,3.22,-.089,.026],
    [33.13,-.14,1.586,-4.385,3.22,-.139,.013],
    [33.39,-.14,1.598,-4.385,3.19,-.063,-.009],
    [33.68,-.14,1.600,-4.385,3.18,.044, .006],
    [35.06,-.14,1.604,-4.385,3.18,.104,-.011],
    [face,-.14,1.605,-4.385,3.21,.253,-.015],
    [38.24,-.14,1.598,-4.385,3.21,.222, .013],
    [reachPhone,-.14,1.604,-4.385,3.23,.208,-.009],
    [39.62,-.141,1.603,-4.385,3.27,.149,-.018],
    [40.16,-.137,1.594,-4.385,3.25,.089, .014],
    [phoneRest,-.14,1.602,-4.385,3.24,.065, 0],
    [duration,-.14,1.602,-4.385,3.24,.065, 0]
  ];
  const hits=[
    [26.92,.32,.15,.11],[28.30,.44,-.07,.21],[29.35,.56,.16,-.26],[30.23,.72,.08,.06],
    [30.87,.84,.23,.34],[31.48,.94,-.12,.09],[32.03,1.11,.14,-.03],[breach,1.28,.17,.09]
  ];
  const walking=[
    [.34,5.58,.66,.67], [5.95,8.64,.55,.83], [10.20,14.52,.54,1],
    [hurryToDoor,20.05,.40,1.17], [22.47,25.06,.49,.82], [28.65,wallContact,.44,1.48]
  ];
  const orcSteps=[.32,.66,1.02,1.42,1.92,2.46,3.02,3.60,4.18];
  const acts=[
    [0,'dark'],[.82,'look-left'],[2.44,'look-right'],[3.66,'turn-left'],[doorFound,'walk-door'],
    [8.70,'push-door'],[10.34,'cell'],[15.31,'look-back'],[doorClosing,'door-closing'],
    [doorClose,'door-shut'],[hurryToDoor,'hurry-door'],[19.95,'stuck'],[22.57,'return-bed'],
    [hits[0][0],'impacts'],[28.65,'backing'],[wallContact,'wall'],[breach,'orc'],[face,'face'],
    [reachPhone,'phone']
  ];
  const lights={stone:0x697876, hall:0x415255, lamp:0xffb675, cold:0x9ab5ba};
  const clamp=(value,low=0,high=1)=>Math.min(high,Math.max(low,value));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=(a,b,t)=>{
    const x=clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  };

  function pose(time) {
    const right=poseKeys.findIndex(frame=>frame[0]>time);
    if (right<1) return right===0 ? poseKeys[0].slice(1) : poseKeys.at(-1).slice(1);
    const left=poseKeys[right-1], next=poseKeys[right];
    const before=poseKeys[Math.max(0,right-2)], after=poseKeys[Math.min(right+1,poseKeys.length-1)];
    const interval=next[0]-left[0], t=(time-left[0])/interval;
    const tangent=(a,b)=>a*b>0 ? Math.sign(a)*Math.min(Math.abs(a),Math.abs(b))*interval : 0;
    return left.slice(1).map((v,i)=>{
      const index=i+1, delta=(next[index]-v)/interval;
      const a=before===left?0:tangent((v-before[index])/(left[0]-before[0]),delta);
      const b=next===after?0:tangent(delta,(after[index]-next[index])/(after[0]-next[0]));
      return mix(v,next[index],t*t*(3-2*t))+t*(1-t)*(a*(1-t)-b*t);
    });
  }

  function buildCues() {
    const cues=[];
    for(const [start,stop,period,power] of walking) {
      let i=0;
      for(let t=start+.09;t<stop-.025;t+=period) {
        cues.push([t, i%2?'step-b':'step-a', .28*power,i%2?-.19:.18,1+(i%3-1)*.05]);
        i++;
      }
    }
    cues.push([doorOpen,'creak',.71,-.12,.82],
      [doorClosing+.05,'creak',.38,.22,1.05],[doorClose,'shut',.94,.14,.83]);
    for (const t of [20.31,20.61,21.02,21.33,21.53]) cues.push([t,'latch',.41,.22,1+(t%1-.5)*.12]);
    for (const [t,power,x] of hits) {
      cues.push([t,power>.65?'slam':'knock',.28+.52*power,-x,1.03-.25*power]);
      if (power>.48) cues.push([t+.061,'latch',.11*power,.20,.84]);
    }
    cues.push([wallContact,'wall-hit',.68,0,.70],[breach+.23,'creak',.48,.3,.72]);
    orcSteps.forEach((t,i)=>cues.push([breach+t,'heavy-step',mix(.31,.76,i/(orcSteps.length-1)),i%2?-.13:.13,.68+(i%3)*.05]));
    cues.push([laugh,'laugh',.67,-.05,1],[liftPhone+.30,'latch',.14,.19,1.45]);
    return cues.sort(([a],[b])=>a-b);
  }
  const cues=buildCues();
  const tensionAt=t=>ease(25,breach,t)*(1-ease(reachPhone,phoneRest,t));
  const heartbeats=[];
  let nextBeat=0;
  for (let step=25*60;step<=phoneRest*60;step++) {
    const t=step/60, tension=tensionAt(t);
    if (tension<=.25 || t<nextBeat) continue;
    heartbeats.push([t,tension]);
    nextBeat=t+mix(.78,.51,tension);
  }

  function fetchBytes(url) {
    return fetch(url).then(response=>{
      if (!response.ok) throw new Error('Cannot load '+url);
      return response.arrayBuffer();
    });
  }

  async function loadLightCache(path) {
    if (!path || typeof DecompressionStream!=='function') return null;
    try {
      const response=await fetch(path);
      if (!response.ok) return null;
      const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const header=new DataView(bytes);
      const sizes=[4,6,8,10].map(offset=>header.getUint16(offset,true));
      if (header.getUint32(0)!==0x434c5431 || sizes.join(',')!=='512,512,384,512') return null;
      const [sw,sh,rw,rh]=sizes;
      const start=12+sw*sh*3;
      if (bytes.byteLength!==start+rw*rh*6) return null;
      function unpackRows(packed,width,height,depth) {
        const rgba=new packed.constructor(width*height*4);
        let read=0, write=0;
        for (let y=0;y<height;y++) {
          let r=0,g=0,b=0;
          for (let x=0;x<width;x++) {
            r+=packed[read++]; g+=packed[read++]; b+=packed[read++];
            rgba[write++]=depth?0:r;
            rgba[write++]=depth?r:g;
            rgba[write++]=depth?g:b;
            rgba[write++]=depth?b:0x3c00;
          }
        }
        return rgba;
      }
      return {
        shadow:unpackRows(new Uint8Array(bytes,12,sw*sh*3),sw,sh,true),
        reflection:unpackRows(new Uint16Array(bytes,start,rw*rh*3),rw,rh,false)
      };
    } catch {
      return null;
    }
  }

  async function load(assets, url) {
    const T=SpaceWorld3D, loader=new T.GLTFLoader(), images=new T.TextureLoader();
    const loadGroup=(group,read)=>Promise.all(Object.entries(group).map(async ([id,path])=>
      [id,await read(url(path))])).then(Object.fromEntries);
    const [models,textures,audio,lightCache]=await Promise.all([
      loadGroup(assets.models,async path=>loader.parseAsync(await fetchBytes(path),'')),
      loadGroup(assets.textures,path=>images.loadAsync(path)),
      loadGroup(assets.sounds,path=>fetchBytes(path).catch(()=>null)),
      loadLightCache(assets.cache?.lighting && url(assets.cache.lighting))
    ]);
    return {models,textures,audio,lightCache};
  }

  const decodedBanks=new WeakMap();
  function decodeSounds(context,data) {
    if (!decodedBanks.has(context)) decodedBanks.set(context,new WeakMap());
    const banks=decodedBanks.get(context);
    if (!banks.has(data)) banks.set(data,Object.entries(data).filter(([,file])=>file)
      .map(([id,file])=>[id,context.decodeAudioData(file.slice(0))]));
    return banks.get(data);
  }

  function makeSound(data) {
    let context, bus, room, breath, distant;
    let phase=null, origin=null, vox=null, pagePlayed=false;
    const samples=new Map(), running=new Set();
    let last=0, disposed=false;
    const initialize=ctx=>{
      if (context===ctx) return;
      context=ctx;
      bus=context.createGain();
      bus.gain.value=0;
      bus.connect(context.destination);
      room=context.createDelay(.45);
      room.delayTime.value=.124;
      const tail=context.createGain();
      tail.gain.value=.137;
      room.connect(tail).connect(bus);
      const noise=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
      const waveform=noise.getChannelData(0);
      let drift=0;
      for(let i=0;i<waveform.length;i++){
        drift=.91*drift+.09*(Math.random()*2-1);
        waveform[i]=drift*.82+(Math.random()*2-1)*.20;
      }
      const breathe=context.createBufferSource();
      breathe.buffer=noise;
      breathe.loop=true;
      const filter=context.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.value=560;
      filter.Q.value=.46;
      breath=context.createGain();
      breath.gain.value=0;
      breathe.connect(filter).connect(breath).connect(bus);
      breathe.start();
      const tone=context.createOscillator();
      tone.type='triangle';
      tone.frequency.value=53;
      distant=context.createGain();
      distant.gain.value=0;
      tone.connect(distant).connect(bus);
      tone.start();
      vox=[breathe,tone];
      for (const [id,decoded] of decodeSounds(context,data)) {
        decoded.then(buffer=>{
          if (disposed) return;
          samples.set(id,buffer);
          if (id==='page') playPage();
          else scheduleCues(id);
        }).catch(()=>{});
      }
    };
    function play(id,volume,pan,speed,at=context.currentTime) {
      const sample=samples.get(id);
      if (!sample) return;
      const now=context.currentTime, offset=Math.max(0,now-at)*speed;
      if (offset>=sample.duration) return;
      const voice=context.createBufferSource();
      const gain=context.createGain();
      gain.gain.value=volume;
      voice.buffer=sample;
      voice.playbackRate.value=speed;
      voice.connect(gain);
      const position=context.createStereoPanner?.();
      if (position) {
        position.pan.value=pan;
        gain.connect(position).connect(bus);
      } else gain.connect(bus);
      gain.connect(room);
      releaseOnEnd(voice,gain,position);
      voice.start(Math.max(now,at),offset);
    }

    function releaseOnEnd(voice,gain,position) {
      running.add(voice);
      voice.onended=()=>{
        running.delete(voice);
        voice.disconnect();
        gain.disconnect();
        position?.disconnect();
      };
    }

    function playPage() {
      if (phase!=='page' || pagePlayed || !samples.has('page')) return;
      pagePlayed=true;
      play('page',.72,-.17,.84);
    }

    function scheduleCues(only) {
      if (origin===null) return;
      for (const [at,id,gain,pan,rate] of cues) {
        if (!only || id===only) play(id,gain,pan,rate,origin+at);
      }
    }

    function scheduleHeartbeat() {
      const now=context.currentTime;
      for (const [t,tension] of heartbeats) for (const offset of [0,.135]) {
        const at=origin+t+offset;
        if (at<now) continue;
        const pump=context.createOscillator(), pulse=context.createGain();
        pump.frequency.setValueAtTime(66,at);
        pump.frequency.exponentialRampToValueAtTime(32,at+.125);
        pulse.gain.setValueAtTime(.0001,at);
        pulse.gain.exponentialRampToValueAtTime(.17*tension,at+.018);
        pulse.gain.exponentialRampToValueAtTime(.0001,at+.155);
        pump.connect(pulse).connect(bus);
        releaseOnEnd(pump,pulse);
        pump.start(at);
        pump.stop(at+.171);
      }
    }

    function set(ctx,on,requestedPhase,elapsed=0) {
      if (on && ctx) initialize(ctx);
      if (!context) return;
      const next=on?requestedPhase:null;
      if (phase===next) return;
      if (phase==='world' || !on) {
        running.forEach(voice=>{try {voice.stop();} catch {}});
        running.clear();
      }
      phase=next;
      origin=null;
      bus.gain.setTargetAtTime(on?.86:0,context.currentTime,.045);
      if (phase==='page') playPage();
      if (phase==='world') {
        // One clock for every cue, even if WebGL misses a presentation deadline.
        origin=context.currentTime-elapsed;
        scheduleCues();
        scheduleHeartbeat();
      }
    }

    function frame(t) {
      if (phase!=='world' || t<=last) return;
      last=t;
      const current=context.currentTime;
      const tension=tensionAt(t);
      const roomTone=(1-ease(reachPhone,phoneRest,t))*.021;
      distant.gain.setTargetAtTime(roomTone*(.76+.24*Math.sin(t*2.28)),current,.12);
      const breathCycle=.5+.5*Math.sin(t*(2.6+2.2*tension)-.8);
      breath.gain.setTargetAtTime((.022+tension*.068)*breathCycle*(1-ease(reachPhone,phoneRest,t)),current,.07);
    }
    function reset() {
      set(context,false);
      last=0;
      pagePlayed=false;
      if (context) {
        breath.gain.setTargetAtTime(0,context.currentTime,.045);
        distant.gain.setTargetAtTime(0,context.currentTime,.045);
      }
    }
    return {set,frame,reset,dispose(){
      disposed=true;
      reset();
      vox?.forEach(source=>source.stop());
      bus?.disconnect();
      room?.disconnect();
    }};
  }

  function materialMap(T,source,sx,sy,colorMap=true) {
    const map=source.clone();
    if (colorMap) map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(sx,sy);
    map.needsUpdate=true;
    return map;
  }

  function mergeFixedMeshes(T,root,meshes) {
    const batches=new Map();
    for (const mesh of meshes) {
      const key=[mesh.material.id,mesh.castShadow,mesh.receiveShadow].join('/');
      const batch=batches.get(key)??[];
      batch.push(mesh);
      batches.set(key,batch);
    }
    for (const batch of batches.values()) {
      if (batch.length<2) continue;
      const indexed=batch.every(mesh=>mesh.geometry.index);
      const pieces=batch.map(mesh=>{
        mesh.updateMatrix();
        const geometry=!indexed&&mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        return geometry.applyMatrix4(mesh.matrix);
      });
      const geometry=T.mergeGeometries(pieces);
      pieces.forEach(piece=>piece.dispose());
      if (!geometry) continue;
      const [first]=batch;
      const merged=new T.Mesh(geometry,first.material);
      merged.castShadow=first.castShadow;
      merged.receiveShadow=first.receiveShadow;
      for (const mesh of batch) {
        mesh.geometry.dispose();
        root.remove(mesh);
      }
      root.add(merged);
    }
  }

  function mergeDoorFittings(T,pivot,fittings) {
    const groups=new Map();
    for (const piece of fittings) {
      const batch=groups.get(piece.material)??[];
      batch.push(piece);
      groups.set(piece.material,batch);
    }
    return Array.from(groups,([material,pieces])=>{
      let offset=0;
      const ranges=pieces.map(piece=>{
        const {x,y}=piece.position;
        const end=offset+piece.geometry.attributes.position.count;
        const range={start:offset,end,x:x-.514,y:y-1.112};
        offset=end;
        piece.updateMatrix();
        piece.geometry.applyMatrix4(piece.matrix);
        return range;
      });
      const geometry=T.mergeGeometries(pieces.map(piece=>piece.geometry));
      for (const piece of pieces) {
        piece.geometry.dispose();
        pivot.remove(piece);
      }
      const mesh=new T.Mesh(geometry,material);
      pivot.add(mesh);
      const positions=geometry.attributes.position.setUsage(T.DynamicDrawUsage);
      return {positions,rest:positions.array.slice(),ranges};
    });
  }

  function roomSet(T,scene,media) {
    const tex=media.textures;
    const {Mesh,BoxGeometry,MeshStandardMaterial,Group,PointLight,SpotLight,CylinderGeometry,PlaneGeometry,Vector3}=T;
    const matte=(color,roughness=.89,metalness=0)=>new MeshStandardMaterial({color,roughness,metalness});
    const textured=(id,color,x,y,normal=.55)=>new MeshStandardMaterial({
      color,roughness:.9,map:materialMap(T,tex[id],x,y),
      normalMap:materialMap(T,tex[id+'Normal'],x,y,false),normalScale:new T.Vector2(normal,normal),
      roughnessMap:tex[id+'Rough']?materialMap(T,tex[id+'Rough'],x,y,false):null
    });
    const block=(parent,material,x,y,z,w,h,d)=>{
      const mesh=new Mesh(new BoxGeometry(w,h,d),material);
      mesh.position.set(x,y,z);
      mesh.receiveShadow=material===floor || material===wall || material===side;
      mesh.castShadow=material===wall;
      parent.add(mesh);
      return mesh;
    };
    const tube=(parent,material,radius,from,to,segments=10)=>{
      const left=new Vector3(...from), right=new Vector3(...to), delta=right.clone().sub(left);
      const object=new Mesh(new CylinderGeometry(radius,radius,delta.length(),segments),material);
      object.position.copy(left).lerp(right,.5);
      object.quaternion.setFromUnitVectors(new Vector3(0,1,0),delta.normalize());
      parent.add(object);
      return object;
    };
    const blackSteel=matte(0x2c3737,.65,.27), rusty=matte(0x685046,.9,.15), tarnished=matte(0x88684f,.42,.42);
    const wall=textured('stone',lights.stone,1.18,.77,.65);
    const side=textured('stone',lights.stone,1.4,.84,.65);
    const hall=textured('stone',lights.hall,2.2,.84,.52);
    const floor=textured('ground',0x7d827b,1.55,1.75,.58);
    const outside=textured('ground',0x475652,1,2.4,.48);
    const ceiling=textured('concrete',0x4b5551,1.9,1.75,.54);
    block(scene,floor,0,-.052,-2.30,4.14,.10,4.60);
    block(scene,outside,0,-.057,4.26,5.75,.11,8.56);
    block(scene,wall,0,1.39,-4.63,4.22,2.82,.17);
    for(const x of [-2.08,2.08]) block(scene,side,x,1.4,-2.23,.16,2.80,4.63);
    block(scene,ceiling,0,2.81,-2.24,4.33,.14,4.77);
    for(const x of [-1.38,1.38]) block(scene,wall,x,1.39,.014,1.68,2.82,.20);
    block(scene,wall,0,2.50,.014,1.12,.60,.20);
    for(const x of [-2.83,2.83]) block(scene,hall,x,1.51,4.18,.18,3.16,8.55);
    block(scene,hall,0,1.49,8.42,5.78,3.0,.22);
    block(scene,ceiling,0,3.10,4.19,5.79,.23,8.7);
    for (const z of [2.05,5.78,7.94]) {
      for(const x of [-2.66,2.66]) block(scene,hall,x,1.49,z,.32,3.02,.47);
      block(scene,hall,0,2.89,z,5.49,.30,.47);
      block(scene,blackSteel,0,.009,z,5.3,.013,.030);
    }
    const jamb=new Group();
    scene.add(jamb);
    for(const x of [-.57,.57]) {
      block(jamb,blackSteel,x,1.11,.08,.120,2.24,.253);
      block(jamb,rusty,x,1.11,-.066,.074,2.20,.046);
      for (const y of [.25,1.10,2.02]) block(jamb,tarnished,x,y,-.093,.052,.047,.019);
    }
    block(jamb,blackSteel,0,2.244,.075,1.28,.112,.26);
    block(jamb,rusty,0,2.257,-.075,1.28,.044,.043);
    block(jamb,rusty,0,.012,.015,1.20,.038,.28);
    mergeFixedMeshes(T,jamb,jamb.children);
    for (const x of [-2.0,2.0]) block(scene,hall,x,.10,-2.31,.082,.20,4.54);
    for (const z of [-2.26,-3.82]) tube(scene,blackSteel,.026,[1.962,2.66,z],[1.962,.19,z],12);
    tube(scene,rusty,.045,[1.94,2.47,-.02],[1.94,2.47,-4.36]);
    tube(scene,blackSteel,.048,[2.59,.28,1.15],[2.59,.28,8.04]);
    for (const [z,x] of [[1.36,-2.68],[5.92,2.67]]) {
      tube(scene,rusty,.033,[x,2.87,z],[x,.44,z]);
      block(scene,blackSteel,x,.48,z,.24,.28,.18);
    }

    const sockets=new Group();
    sockets.position.set(.28,2.52,-2.08);
    scene.add(sockets);
    const fixture=media.models.ceilingLamp.scene.clone(true), glowingMaterials=[];
    fixture.rotation.set(Math.PI/2,0,.17);
    block(sockets,blackSteel,0,.106,0,.238,.219,.327);
    fixture.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const material=mesh.material=mesh.material.clone();
      if (material.transmission>0) {
        // Use the ribbed glass map without a separate transmission render.
        material.transmission=0;
        material.opacity=.74;
        material.depthWrite=false;
      }
      if (material.emissiveMap || material.transparent) glowingMaterials.push(material);
    });
    function lampGlow(shock) {
      for (const material of glowingMaterials) {
        material.emissive.setHex(shock>.37?0xe48e48:0xffc888);
        material.emissiveIntensity=(material.emissiveMap?2.3:.49)*(1-.45*clamp(shock));
      }
    }
    sockets.add(fixture);
    function castLight(color,position,target,angle,penumbra) {
      const source=new SpotLight(color,0,7.6,angle,penumbra,1.8);
      source.position.set(...position);
      source.target.position.set(...target);
      source.castShadow=true;
      source.shadow.mapSize.set(512,512);
      source.shadow.camera.near=.35;
      source.shadow.bias=-.0004;
      source.shadow.normalBias=.023;
      source.shadow.autoUpdate=false;
      source.shadow.needsUpdate=true;
      scene.add(source,source.target);
      return source;
    }
    const lamp=castLight(lights.lamp,[.28,2.37,-2.08],[-.23,0,-2.31],.995,.58);
    // A corridor light can throw a shadow into the room while the body is still out of sight.
    const entry=castLight(0xa1c0cc,[1.36,2.50,2.62],[-.53,.05,-1.95],.59,.55);
    const bounce=new PointLight(0xffc087,2.75,3.8,1.7);
    bounce.position.set(.28,2.33,-2.08);
    const hallSource=new Vector3(.36,.85,4.75);
    const blue=new PointLight(lights.cold,17.5,5.2,1.85);
    blue.position.copy(hallSource);
    const spill=new PointLight(0xd99f5a,1.65,3.5,1.65);
    spill.position.set(.21,.27,.48);
    const rearFill=new PointLight(0xbebba7,1.48,5.0,1.67);
    rearFill.position.set(-.51,1.52,-3.81);
    scene.add(bounce,blue,spill,rearFill,new T.HemisphereLight(0xb5c4c8,0x473d32,.33));

    function shadow(x,z,sx,sz,alpha) {
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      const ink=canvas.getContext('2d'), halo=ink.createRadialGradient(32,32,5,32,32,31);
      halo.addColorStop(0,'rgba(7,12,10,'+alpha+')');
      halo.addColorStop(1,'rgba(7,12,10,0)');
      ink.fillStyle=halo;
      ink.fillRect(0,0,64,64);
      const contact=new Mesh(new PlaneGeometry(sx,sz),new T.MeshBasicMaterial({
        map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
      }));
      contact.rotation.x=-Math.PI/2;
      contact.position.set(x,.011,z);
      scene.add(contact);
      return contact;
    }

    function prop(id,position,maxDimension,yaw,remap=material=>material) {
      const object=media.models[id].scene.clone(true);
      const size=new T.Box3().setFromObject(object);
      const dimensions=size.getSize(new Vector3());
      const center=size.getCenter(new Vector3());
      const scale=maxDimension/Math.max(dimensions.x,dimensions.y,dimensions.z);
      const group=new Group();
      object.traverse(mesh=>{
        if (!mesh.isMesh) return;
        mesh.material=Array.isArray(mesh.material)?mesh.material.map(remap):remap(mesh.material);
        mesh.castShadow=mesh.receiveShadow=true;
      });
      object.position.set(-center.x*scale,-size.min.y*scale,-center.z*scale);
      object.scale.setScalar(scale);
      group.position.set(...position);
      group.rotation.y=yaw;
      group.add(object);
      scene.add(group);
    }
    const cloth=(color,rows)=>new MeshStandardMaterial({color,roughness:.96,
      normalMap:materialMap(T,tex.clothNormal,rows,rows*1.23,false),normalScale:new T.Vector2(.42,.42)});
    const ticking=cloth(0xa7a18b,8), blanket=cloth(0x58645a,5);
    const porcelainInset=matte(0x606e6c,.27,.56), fittings=matte(0x587272,.48,.36);
    const wornCeramic=material=>{
      const old=material.clone();
      if (/chrome|metal/i.test(material.name)) {
        old.color.multiplyScalar(.72);
        old.metalness=.46;
        old.roughness=.32;
      } else {
        old.color.multiplyScalar(.70);
        old.roughness=Math.max(.38,old.roughness);
      }
      return old;
    };
    prop('bed',[-1.43,0,-2.73],2.04,0);
    prop('toilet',[1.42,0,-3.84],.82,-Math.PI*.50,wornCeramic);
    prop('sink',[1.70,0,-1.91],.97,-Math.PI*.50,wornCeramic);
    shadow(-1.36,-2.72,1.27,2.19,.36);
    shadow(1.38,-3.78,.77,.77,.33);
    shadow(1.63,-1.89,.75,.73,.31);
    const orcShadow=shadow(0,-1,1.45,1.29,.63);
    // The imported bed is a bare iron frame. Fit the bedding into its rails.
    const linen=(material,size,position,radius,yaw=0)=>{
      const mesh=new Mesh(new T.RoundedBoxGeometry(...size,4,radius),material);
      mesh.position.set(...position);
      mesh.rotation.y=yaw;
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
    };
    linen(ticking,[.808,.114,1.84],[-1.43,.561,-2.73],.052);
    linen(ticking,[.64,.098,.325],[-1.44,.648,-3.35],.046,-.043);
    linen(blanket,[.76,.041,.99],[-1.42,.628,-2.50],.020,.018);
    tube(scene,fittings,.016,[1.970,.40,-1.91],[1.79,.40,-1.91],10);
    block(scene,blackSteel,1.995,1.46,-1.91,.042,.49,.49);
    block(scene,porcelainInset,1.970,1.46,-1.91,.010,.42,.40);
    block(scene,blackSteel,1.95,1.16,-1.91,.13,.034,.54);

    // Bake fixed pipes and masonry by material. Actors, shadows and the door stay separate.
    mergeFixedMeshes(T,scene,scene.children.filter(piece=>piece.isMesh && !piece.material.transparent));

    const pivot=new Group();
    pivot.position.set(-.514,0,.035);
    // The solid door can reject the room fragments it covers.
    pivot.renderOrder=-1;
    scene.add(pivot);
    const doorMaterial=textured('wood',0xb7a28b,1,1,.82);
    const wood=textured('wood',0x8f7c66,1.6,.42,.53);
    const panel=new Mesh(new BoxGeometry(1.030,2.15,.098,25,34,1),doorMaterial);
    panel.position.set(.514,1.112,0);
    panel.castShadow=panel.receiveShadow=true;
    pivot.add(panel);
    const flexed=[panel], fittingsOnDoor=[];
    const trim=(material,x,y,z,w,h,d,flex=false)=>{
      const piece=new Mesh(new BoxGeometry(w,h,d,flex?18:1,flex?2:1,1),material);
      piece.position.set(x,y,z);
      pivot.add(piece);
      if(flex) flexed.push(piece);
      else fittingsOnDoor.push(piece);
      return piece;
    };
    for(const z of [-.066,.066]) {
      for(const y of [.37,1.78]) {
        trim(wood,.517,y,z,1.021,.137,.054,true);
        for(const x of [.13,.30,.73,.90]) {
          trim(blackSteel,x,y,z*1.49,.045,.077,.022);
          trim(tarnished,x,y,z*1.66,.020,.019,.014);
        }
      }
      trim(blackSteel,.826,1.039,z,.115,.23,.025);
      trim(tarnished,.871,1.052,z*1.72,.166,.042,.058);
      trim(blackSteel,.12,1.795,z*1.55,.28,.065,.018);
      trim(blackSteel,.12,.415,z*1.55,.28,.065,.018);
    }
    trim(wood,.517,1.24,-.061,1.02,.074,.046,true);
    for (const x of [.161,.402,.661,.901]) trim(tarnished,x,1.24,-.095,.019,.020,.012);
    const flexibleFaces=flexed.map(mesh=>{
      const positions=mesh.geometry.attributes.position;
      positions.setUsage(T.DynamicDrawUsage);
      return {mesh,positions,rest:positions.array.slice()};
    });
    const rigidFittings=mergeDoorFittings(T,pivot,fittingsOnDoor);
    let lastBow=0;
    function door(angle,{bow,centerX,centerY},knob) {
      const tremor=bow*.12;
      jamb.position.set(tremor*.19,0,-tremor*.62);
      jamb.rotation.z=tremor*.40;
      pivot.position.z=.035-tremor*.48;
      pivot.rotation.y=angle+tremor*1.95;
      pivot.rotation.z=knob*.003+tremor*.35;
      if (Math.abs(lastBow)>.0001 || Math.abs(bow)>.0001) {
        const displacement=(x,y)=>{
          const rim=Math.max(0,1-(x/.528)**8)*Math.max(0,1-(y/1.09)**8);
          return -bow*rim*Math.exp(-(((x-centerX)/.41)**2+((y-centerY)/.53)**2)*1.23);
        };
        for (const {mesh,positions,rest} of flexibleFaces) {
          for(let i=0;i<positions.count;i++) {
            const p=i*3;
            positions.setZ(i,rest[p+2]+displacement(rest[p]+mesh.position.x-.514,rest[p+1]+mesh.position.y-1.112));
          }
          positions.needsUpdate=true;
          mesh.geometry.computeVertexNormals();
        }
        for (const {positions,rest,ranges} of rigidFittings) {
          for (const {start,end,x,y} of ranges) {
            const z=displacement(x,y);
            for (let i=start;i<end;i++) positions.setZ(i,rest[i*3+2]+z);
          }
          positions.needsUpdate=true;
        }
      }
      lastBow=bow;
    }
    return {door,pivot,lamp,lampGlow,entry,bounce,blue,hallSource,spill,orcShadow};
  }

  function makeHand(T,scene,asset,weave) {
    const sleeve=new T.MeshStandardMaterial({color:0x43504a,roughness:.94,
      normalMap:materialMap(T,weave,6,7,false),normalScale:new T.Vector2(.38,.38)});
    const seams=new T.MeshStandardMaterial({color:0x353b36,roughness:.90});
    const group=new T.Group(), palm=new T.Group();
    scene.add(group);
    group.add(palm);
    const forearm=new T.Mesh(new T.CylinderGeometry(.041,.071,1,15),sleeve);
    group.add(forearm);
    const cuff=new T.Mesh(new T.CylinderGeometry(.042,.051,.059,16),seams);
    cuff.position.y=-.027;
    palm.add(cuff);
    const model=T.cloneSkeleton(asset.scene);
    model.updateMatrixWorld(true);
    const wrist=model.getObjectByName('wristr');
    const wristPosition=wrist.getWorldPosition(new T.Vector3());
    const wristRotation=wrist.getWorldQuaternion(new T.Quaternion());
    const side=new T.Vector3(0,0,1).applyQuaternion(wristRotation);
    const digits=[];
    model.traverse(bone=>{
      if (!bone.isBone || !/^finger_.*[123]r$/.test(bone.name)) return;
      const axis=side.clone().applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()).invert());
      const bend=bone.name.includes('thumb')?.29:bone.name.includes('1r')?.93:.63;
      digits.push({bone,axis,rest:bone.quaternion.clone(),bend});
    });
    const scale=.111;
    const fit=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI*.5);
    model.quaternion.copy(fit).multiply(wristRotation.invert());
    model.position.copy(wristPosition).multiplyScalar(-scale).applyQuaternion(model.quaternion);
    model.scale.setScalar(scale);
    palm.add(model);
    const fingerRotation=new T.Quaternion();
    function draw(pose,arm,position,grip) {
      group.visible=arm>.001;
      if (!group.visible) return;
      palm.position.copy(position);
      palm.quaternion.copy(pose.quaternion);
      palm.rotateZ(mix(-.34,-.83,grip));
      palm.rotateX(mix(-.14,-.50,grip));
      const elbow=new T.Vector3(.21,-.37,-.086).applyQuaternion(pose.quaternion).add(pose.position);
      const direction=position.clone().sub(elbow);
      forearm.position.copy(elbow).lerp(position,.51);
      forearm.scale.y=direction.length();
      forearm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
      for (const {bone,axis,rest,bend} of digits) {
        fingerRotation.setFromAxisAngle(axis,.075+grip*bend);
        bone.quaternion.copy(rest).multiply(fingerRotation);
      }
    }
    return draw;
  }

  function animateOrcFace(T,mesh,head) {
    // This rig has one head joint. Use its bind pose and atlas to isolate the eyes and lower jaw.
    mesh.geometry=mesh.geometry.clone();
    const {position,skinIndex,skinWeight,uv}=mesh.geometry.attributes;
    position.setUsage(T.DynamicDrawUsage);
    const headIndex=mesh.skeleton.bones.indexOf(head);
    const eyes=[],jaw=[];
    for (let i=0;i<position.count;i++) {
      let weight=0;
      for (let slot=0;slot<4;slot++) {
        if (skinIndex.array[i*4+slot]===headIndex) weight+=skinWeight.array[i*4+slot];
      }
      if (weight<.55) continue;
      const x=Math.abs(position.getX(i)), y=position.getY(i), z=position.getZ(i);
      if (uv.getX(i)<.055 && x>=.125 && x<=.405 && y>=2.209 && y<=2.488 && z>=.311) {
        eyes.push([i,y]);
      } else if (y<2.20 && z>.15) {
        jaw.push([i,y,ease(.15,.45,z)*(1-ease(1.90,2.20,y))]);
      }
    }
    let previousOpen=0, previousSquint=0;
    return (open,squint)=>{
      if (open===previousOpen && squint===previousSquint) return;
      for (const [i,y] of eyes) position.setY(i,y+(2.348-y)*squint*.84);
      for (const [i,y,weight] of jaw) position.setY(i,y-open*.072*weight);
      position.needsUpdate=true;
      previousOpen=open;
      previousSquint=squint;
    };
  }

  function makeOrc(T,scene,asset) {
    const model=T.cloneSkeleton(asset.scene);
    model.getObjectByName('Orc_Weapon')?.removeFromParent();
    model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model,true);
    const scale=2.32/Math.max(1,bounds.max.y-bounds.min.y);
    model.scale.multiplyScalar(scale);
    model.position.y-=bounds.min.y*scale;
    let skin;
    model.traverse(mesh=>{
      if (mesh.isSkinnedMesh) {
        mesh.material=mesh.material.clone();
        mesh.material.color.setHex(0xbcbf9c);
        mesh.castShadow=true;
        skin=mesh;
      }
    });
    const character=new T.Group();
    character.add(model);
    character.rotation.y=Math.PI;
    scene.add(character);
    const mixer=new T.AnimationMixer(model);
    const clips={};
    for(const name of ['Idle','Walk','Run','Yes']) {
      const clip=T.AnimationClip.findByName(asset.animations,name);
      if (!clip) continue;
      const action=mixer.clipAction(clip).play();
      action.paused=true;
      clips[name]={clip,action};
    }
    const bone=name=>model.getObjectByName(name);
    const upper=bone('UpperArmR'), lower=bone('LowerArmR'), wrist=bone('Middle1R');
    const digits=[
      {name:'Thumb', contact:[-.121,-.085,.012], rest:[-.143,-.119,-.026], fold:[-.8,-.6,.2], tip:.082},
      {name:'Index', contact:[-.054,-.027,-.046], rest:[-.054,-.040,-.068], fold:[-.4,.5,-.75], tip:.093},
      {name:'Middle',contact:[-.067,-.043,-.049], rest:[-.067,-.059,-.083], fold:[-.5,-.35,-.7],tip:.107},
      {name:'Pinky', contact:[-.105,-.084,-.067], rest:[-.105,-.084,-.067], fold:[-.7,-.5,-.5], tip:.086}
    ].map(digit=>({...digit,joints:[1,2,3].map(i=>bone(digit.name+i+'R'))}));
    for (const {name,joints:[base]} of digits) if (base) base.scale.multiplyScalar(name==='Thumb'?.65:.78);
    const head=bone('Head'), neck=bone('Neck'), torso=bone('Torso');
    const facePose=skin&&head?animateOrcFace(T,skin,head):()=>{};
    // Restore the last sampled clip pose before applying this frame's additive motion.
    const angles=[upper,lower,head,neck,torso,...digits.flatMap(digit=>digit.joints)]
      .filter(Boolean).map(joint=>[joint,joint.quaternion.clone()]);
    const temp=new T.Quaternion();
    function orient(b,tip,influence) {
      const base=b.getWorldPosition(new T.Vector3());
      const local=tip.clone().sub(base).normalize();
      b.parent.getWorldQuaternion(temp).invert();
      local.applyQuaternion(temp);
      const current=new T.Vector3(0,1,0).applyQuaternion(b.quaternion);
      const target=new T.Quaternion().setFromUnitVectors(current,local).multiply(b.quaternion);
      b.quaternion.slerp(target,influence);
      b.updateMatrixWorld(true);
    }

    function bend(start,end,ul,ll,pole) {
      const delta=end.clone().sub(start);
      const length=clamp(delta.length(),Math.abs(ul-ll)+.001,ul+ll-.002);
      const axis=delta.normalize();
      const along=(ul**2-ll**2+length**2)/(2*length);
      const radial=Math.sqrt(Math.max(0,ul**2-along**2));
      pole.addScaledVector(axis,-axis.dot(pole)).normalize();
      return start.clone().addScaledVector(axis,along).addScaledVector(pole,radial);
    }
    function hold(device,desired,influence,settled) {
      device.position.copy(desired);
      if (influence<=0||!upper||!lower||!wrist) return;
      const offset=new T.Vector3(-.190-.039*settled,-.145-.025*settled,-.124-.012*settled)
        .applyQuaternion(device.quaternion);
      const end=desired.clone().add(offset);
      const start=upper.getWorldPosition(new T.Vector3()), joint=lower.getWorldPosition(new T.Vector3());
      const elbow=bend(start,end,start.distanceTo(joint),joint.distanceTo(wrist.getWorldPosition(new T.Vector3())),
        new T.Vector3(.61,-1,-.22));
      orient(upper,elbow,influence);
      orient(lower,end,influence);
      // Anchor the housing to the solved hand, including when the arm reaches its limit.
      wrist.getWorldPosition(device.position).sub(offset);
      device.updateMatrixWorld(true);
      for (const {joints:[base,middle,last],contact,rest,fold,tip} of digits) {
        if (!base||!middle) continue;
        const palm=base.getWorldPosition(new T.Vector3()), knuckle=middle.getWorldPosition(new T.Vector3());
        const upperLength=palm.distanceTo(knuckle);
        const pad=new T.Vector3(...contact).lerp(new T.Vector3(...rest),settled);
        const fingerTip=device.localToWorld(pad);
        const tipLength=tip*middle.getWorldScale(new T.Vector3()).y;
        const lowerLength=last?knuckle.distanceTo(last.getWorldPosition(new T.Vector3()))+tipLength:tipLength;
        const plane=new T.Vector3(...fold).applyQuaternion(device.quaternion);
        orient(base,bend(palm,fingerTip,upperLength,lowerLength,plane),influence);
        orient(middle,fingerTip,influence);
        if (last) orient(last,fingerTip,influence);
      }
    }

    function draw(time, offerCloser=0) {
      const since=time-breach;
      character.visible=since>=-.11;
      if (!character.visible) return;
      if (skin) skin.material.colorWrite=skin.material.depthWrite=since>=orcReveal;
      const charge=ease(.02,1.43,since), approach=ease(.96,4.60,since);
      const amused=1-ease(40.15,40.45,time);
      const inspecting=ease(face+.14,face+.74,time)*(1-ease(reachPhone-.18,reachPhone+.24,time));
      const first=ease(laugh+.09,laugh+.23,time)*(1-ease(laugh+.29,laugh+.56,time));
      const second=ease(laugh+.61,laugh+.83,time)*(1-ease(laugh+.98,laugh+1.17,time));
      const laughLift=first*.73+second;
      const blink=ease(face+.59,face+.66,time)*(1-ease(face+.67,face+.81,time));
      const reach=ease(reachPhone,liftPhone+.15,time)*(1-ease(liftPhone+.36,phoneRest,time));
      model.rotation.x=.158*ease(liftPhone+.33,phoneRest-.09,time)+.084*offerCloser;
      const crossing=ease(.18,.74,since);
      character.position.set(mix(1.23,-.081,crossing)+.018*offerCloser,
        .027*laughLift-.017*reach-.034*offerCloser,1.16-charge*2.04-approach*2.16-.26*offerCloser);
      const squeeze=ease(-.16,.28,since)*(1-ease(.71,1.53,since));
      character.rotation.y=Math.PI+.82*squeeze-.16*reach;
      character.scale.x=1-.19*squeeze;
      const run=1-ease(.70,1.41,since);
      const walk=ease(.60,1.47,since)*(1-ease(4.22,4.72,since));
      const gesture=laughLift*.29;
      const weights={Run:run,Walk:walk,Yes:gesture,Idle:Math.max(0,1-run-walk-gesture)};
      for(const [name,{clip,action}] of Object.entries(clips)) {
        action.setEffectiveWeight(weights[name]);
        const elapsed=Math.max(0,name==='Yes'?time-laugh:Math.min(time,phoneRest)-breach);
        action.time=(elapsed*(name==='Run'?1.06:name==='Walk'?1.02:name==='Yes'?1.5:1.0))%clip.duration;
      }
      for (const [joint,angle] of angles) joint.quaternion.copy(angle);
      mixer.update(0);
      for (const [joint,angle] of angles) angle.copy(joint.quaternion);
      if (head) {
        head.rotateX(-.115*ease(face,face+1.04,time)+.058*first-.045*second+.046*reach-.045*offerCloser);
        head.rotateZ(.122*inspecting+.048*first-.055*second);
        head.rotateY(-.071*inspecting);
      }
      neck?.rotateZ(.036*inspecting-.022*laughLift);
      torso?.rotateX(-.037*laughLift+.025*inspecting);
      facePose(amused*(-.31*inspecting+.88*laughLift),amused*clamp(.79*blink+.38*laughLift));
      character.updateMatrixWorld(true);
    }
    return {character,hold,draw};
  }

  const phoneWidth=.184, phoneHeight=.087;
  const glassWidth=.179, glassHeight=.0815, glassRadius=.0068, glassZ=.0058;
  const selfieX=-.0829, selfieRadius=.00155;

  function makePhone(T,scene,reflection) {
    const set=new T.Group();
    set.visible=false;
    // The screen covers much of the close-up. Draw it before the room and actor.
    set.renderOrder=-2;
    scene.add(set);
    if (reflection.mapping!==T.CubeUVReflectionMapping) {
      reflection.mapping=T.EquirectangularReflectionMapping;
      reflection.colorSpace=T.SRGBColorSpace;
    }
    const finish=(color,roughness,metalness)=>new T.MeshStandardMaterial({
      color,roughness,metalness,envMap:reflection,envMapIntensity:.86
    });
    const rail=finish(0x829591,.37,.86), polished=finish(0xb9c7be,.22,.88);
    const dark=finish(0x101917,.41,.24), back=finish(0x3b514c,.31,.54);
    const optics=finish(0x142a34,.14,.46);
    function profile(w,h,r) {
      const shape=new T.Shape(), x=w/2-r, y=h/2-r;
      shape.absarc(x,y,r,0,Math.PI/2,false);
      shape.absarc(-x,y,r,Math.PI/2,Math.PI,false);
      shape.absarc(-x,-y,r,Math.PI,Math.PI*1.5,false);
      shape.absarc(x,-y,r,Math.PI*1.5,Math.PI*2,false);
      return shape;
    }
    function plate(w,h,r,z,material) {
      const mesh=new T.Mesh(new T.ShapeGeometry(profile(w,h,r),8),material);
      mesh.position.z=z;
      set.add(mesh);
      return mesh;
    }
    function rounded(w,h,d,r,material,x=0,y=0,z=0) {
      const mesh=new T.Mesh(new T.RoundedBoxGeometry(w,h,d,2,r),material);
      mesh.position.set(x,y,z);
      set.add(mesh);
    }
    function disc(radius,depth,material,x,y,z) {
      const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,depth,20),material);
      mesh.rotation.x=Math.PI/2;
      mesh.position.set(x,y,z);
      set.add(mesh);
    }
    // The corner radius belongs to the profile, independently of the edge bevel.
    const chassis=new T.Mesh(new T.ExtrudeGeometry(profile(phoneWidth,phoneHeight,.0084),{
      depth:.0084,steps:1,curveSegments:7,bevelEnabled:true,bevelThickness:.001,bevelSize:.0007,bevelSegments:2
    }),rail);
    chassis.position.z=-.0042;
    set.add(chassis);
    plate(.183,.0858,.0085,.00529,polished);
    plate(.1816,.0842,.0081,.00548,dark);
    plate(.182,.085,.0082,-.00528,back).rotateY(Math.PI);
    const glass=plate(glassWidth,glassHeight,glassRadius,glassZ,
      new T.MeshBasicMaterial({color:0xe6eee0,toneMapped:false}));
    glass.renderOrder=-1;
    disc(selfieRadius,.00024,dark,selfieX,0,glassZ+.00022);
    disc(.00068,.00008,optics,selfieX,0,glassZ+.00040);
    rounded(.029,.0018,.0030,.00075,polished,-.011,.04435);
    rounded(.014,.0018,.0030,.00075,rail,.037,.04435);
    rounded(.011,.00175,.0028,.0007,rail,-.033,-.04432);
    rounded(.0014,.012,.0032,.00058,dark,.09273,0);
    for (const y of [-.021,-.017,-.013,.013,.017,.021]) {
      const hole=new T.Mesh(new T.CircleGeometry(.00065,10),dark);
      hole.rotation.y=Math.PI/2;
      hole.position.set(.09278,y,0);
      set.add(hole);
    }
    rounded(.029,.038,.0032,.00145,back,-.066,.0137,-.00615);
    for (const y of [.0075,.0245]) {
      disc(.0071,.0022,polished,-.068,y,-.00802);
      disc(.0061,.0017,dark,-.068,y,-.00886);
      disc(.0046,.0012,optics,-.068,y,-.00954);
      disc(.0018,.00034,finish(0x465d6f,.11,.45),-.068,y,-.01021);
    }
    disc(.00185,.001,finish(0xbcb095,.31,.28),-.055,.016,-.008);
    mergeFixedMeshes(T,set,set.children.filter(piece=>piece!==glass));
    return {set,glass};
  }

  function create(canvas,media) {
    const T=SpaceWorld3D;
    const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.16;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder ||
      a.z-b.z || a.material.id-b.material.id || a.id-b.id);
    const scene=new T.Scene();
    scene.background=new T.Color(0x050b0e);
    scene.fog=new T.Fog(0x080f12,3.8,13);
    const camera=new T.PerspectiveCamera(53,1,.045,20);
    camera.rotation.order='YXZ';
    const kit=roomSet(T,scene,media);
    const hand=makeHand(T,scene,media.models.hand,media.textures.clothNormal);
    const orc=makeOrc(T,scene,media.models.orc);
    const cached=renderer.capabilities.isWebGL2?media.lightCache:null;
    let reflection=media.textures.phoneReflection;
    if (cached) {
      const depth=new T.DataTexture(cached.shadow,512,512);
      depth.needsUpdate=true;
      const shadow=kit.lamp.shadow;
      shadow.map=new T.WebGLRenderTarget(512,512);
      shadow.map.texture=depth;
      kit.lamp.updateWorldMatrix(true,false);
      kit.lamp.target.updateWorldMatrix(true,false);
      shadow.updateMatrices(kit.lamp);
      shadow.needsUpdate=false;

      reflection=new T.DataTexture(cached.reflection,384,512,T.RGBAFormat,T.HalfFloatType);
      reflection.mapping=T.CubeUVReflectionMapping;
      reflection.colorSpace=T.LinearSRGBColorSpace;
      reflection.minFilter=reflection.magFilter=T.LinearFilter;
      reflection.needsUpdate=true;
    }
    const phone=makePhone(T,scene,reflection);
    const phoneLight=new T.PointLight(0xceedd3,0,2.5,1.62);
    scene.add(phoneLight);
    const glanceLight=new T.Vector3();
    const handContact=new T.Vector3(), handRest=new T.Vector3(), screenLight=new T.Vector3();
    const offerPath=new T.CubicBezierCurve3();
    const deviceTarget=new T.Vector3();
    const cameraNudge=new T.Vector3();
    const viewAxis=new T.Vector3(0,0,1);
    const handsetTurn=new T.Quaternion();
    const handsetAngles=new T.Euler();
    const pocketAngle=new T.Quaternion().setFromEuler(new T.Euler(-.22,-2.52,-1.31));
    kit.entry.visible=phoneLight.visible=false;
    renderer.compileAsync(scene,camera).catch(()=>{});
    const audio=makeSound(media.audio);
    let width=0,height=0,lastDraw=0,frameTime=0,slow=0,scale=1,readingResolution=false,readerFov=53;
    let preparation, disposed=false;
    const glLost=renderer.getContext().isContextLost.bind(renderer.getContext());
    const configure=(fresh=false)=>{
      width=innerWidth;
      height=innerHeight;
      const budget=fresh?940000:460000;
      const pixelRatio=Math.min(fresh?1.5:1,devicePixelRatio||1,Math.sqrt(budget/(width*height))*scale);
      camera.aspect=width/height;
      readerFov=mix(69,53,ease(.44,.94,camera.aspect));
      camera.fov=readerFov;
      camera.updateProjectionMatrix();
      renderer.setDrawingBufferSize(width,height,pixelRatio);
    };

    function quake(time) {
      let bow=0, shock=0, y=0, tilt=0, jolt=0, stamp=0, centerX=0, centerY=0;
      for(const [at,power,x,aimY] of hits) {
        const since=time-at;
        if (since<0 || since>.60) continue;
        const compression=ease(0,.060,since)*(1-ease(.151,.321,since));
        const recoil=ease(.174,.229,since)*Math.exp(-Math.max(0,since-.229)*13)*Math.sin((since-.17)*21);
        const response=(compression-.52*recoil)*power;
        const push=power*(.54*compression-.09*recoil);
        bow+=push;
        if (Math.abs(push)>Math.abs(stamp)) {
          stamp=push;
          centerX=x;
          centerY=aimY;
        }
        shock+=power*(.80*compression+.23*Math.exp(-since*9));
        y-=response*.051;
        tilt+=response*x*.29;
        jolt+=response*.22;
      }
      const latch=time-doorClose;
      if (latch>=0 && latch<.43) {
        const startle=Math.exp(-latch*8)*Math.sin(latch*20);
        y-=.028*startle;
        jolt+=.137*startle;
        tilt+=.024*startle;
      }
      const since=time-wallContact;
      if (since>=0&&since<.54) {
        const response=Math.exp(-since*12)*Math.cos(since*27);
        y-=.023*response;
        jolt+=.097*response;
        tilt-=.034*response;
      }
      return {bow,centerX,centerY,shock,y,tilt,jolt};
    }

    const readingWidth=()=>Math.min(width*(camera.aspect<.84?.89:.65),height*1.24,880);

    function phonePosition(t, closer, bank) {
      const reach=ease(reachPhone,liftPhone-.02,t);
      phoneLight.visible=reach>0;
      if (reach<=0) {phone.set.visible=false;phoneLight.intensity=0;return;}
      const offer=ease(liftPhone-.10,phoneRest,t);
      const faceScreen=ease(liftPhone+.36,phoneRest-.20,t);
      phone.set.visible=t>=liftPhone;
      const tan=Math.tan(T.MathUtils.degToRad(readerFov*.5));
      const goal=readingWidth();
      const distance=Math.max(.162,glassWidth/(2*tan*camera.aspect*goal/width)+glassZ);
      const drop=-distance*tan*.23;
      orc.character.localToWorld(offerPath.v0.set(-.48,1.10,.14));
      orc.character.localToWorld(offerPath.v1.set(-.63,1.85,.42));
      camera.localToWorld(offerPath.v2.set(-.106,drop+.033,-distance-.16));
      camera.localToWorld(offerPath.v3.set(0,drop,-distance));
      offerPath.getPoint(offer,deviceTarget);
      phone.set.quaternion.copy(orc.character.quaternion).multiply(pocketAngle).slerp(camera.quaternion,faceScreen);
      if (closer>0) {
        // The short side is now horizontal. Aim at the upper part of the portrait glass on wide displays.
        const overscan=mix(1.47,1.18,ease(.70,.95,camera.aspect));
        const cover=Math.min(glassWidth,glassHeight/camera.aspect)/(2*tan*overscan)+glassZ;
        const glassPixels=glassHeight*width/(2*tan*camera.aspect*(cover-glassZ));
        const glassRows=glassPixels*glassWidth/glassHeight;
        const top=Math.max((height-glassRows)/2,-Math.max(.06*glassRows,.065*height));
        const aimY=-(top+(glassRows-height)/2)*glassWidth/glassRows;
        const arc=Math.sin(Math.PI*closer);
        deviceTarget.set(.006*arc,aimY,-cover).applyAxisAngle(viewAxis,bank);
        deviceTarget.x*=closer;
        deviceTarget.y=mix(drop,deviceTarget.y,closer);
        deviceTarget.z=mix(-distance,deviceTarget.z,closer);
        camera.localToWorld(deviceTarget);
        handsetAngles.set(-.042*arc,.075*arc,-.040*arc);
        phone.set.quaternion.multiply(handsetTurn.setFromEuler(handsetAngles));
      }
      orc.hold(phone.set,deviceTarget,reach,ease(40.23,40.74,t));
      const brightness=ease(.55,1,offer);
      phoneLight.position.copy(phone.set.localToWorld(screenLight.set(.031,.024,.035)));
      phoneLight.intensity=.62*brightness;
      phone.glass.material.color.setRGB(mix(.04,.790,brightness),mix(.055,.855,brightness),mix(.04,.745,brightness));
    }

    function draw(rawTime,priming=false,offerProgress=null) {
      if (glLost()) throw new Error('Course world lost its WebGL context');
      const time=clamp(rawTime,0,duration);
      const ended=time>=duration;
      const bank=ease(.015,.49,offerProgress??0)*Math.PI/2;
      const closer=ease(.465,1,offerProgress??0);
      const sharp=ended&&!offerProgress;
      const now=performance.now();
      let resize=width!==innerWidth || height!==innerHeight || sharp!==readingResolution;
      if (!priming && time>0 && !ended && lastDraw) {
        const interval=Math.min(160,now-lastDraw);
        frameTime=mix(frameTime||interval,interval,.35);
        slow=frameTime>36?slow+1:0;
        // Keep the approved resolution floors. Approach the measured budget
        // in one allocation instead of resizing the buffer every few frames.
        const minimumScale=time>=breach?.48:.66;
        if (slow>=5 && scale>minimumScale) {
          scale=Math.max(minimumScale,scale*Math.min(.92,Math.sqrt(33.3/frameTime)));
          resize=true;
          slow=0;
        }
      }
      if (resize) {
        if (ended) scale=1;
        configure(sharp);
        readingResolution=sharp;
      }
      const tan=Math.tan(T.MathUtils.degToRad(readerFov*.5));
      const glassAspect=glassHeight/glassWidth;
      const vertical=readingWidth()*(Math.sin(bank)+glassAspect*Math.cos(bank))+.23*height*Math.cos(bank);
      const horizontal=readingWidth()*(Math.cos(bank)+glassAspect*Math.sin(bank));
      const frameScale=mix(Math.min(1,height*.86/vertical,width*.92/horizontal),1,closer);
      const fov=bank ? T.MathUtils.radToDeg(2*Math.atan(tan/frameScale)) : readerFov;
      const near=offerProgress===null ? .045 : .018;
      if (camera.fov!==fov || camera.near!==near) {
        camera.fov=fov;
        camera.near=near;
        camera.updateProjectionMatrix();
      }
      if (!priming) lastDraw=now;

      const [x,y,z,yaw,pitch,roll]=pose(time);
      const impact=quake(time);
      const {shock,jolt,tilt,y:shakeY}=impact;
      const settle=1-ease(liftPhone+.26,phoneRest,time);
      const tempo=mix(1.48,2.1,ease(25.6,wallContact,time));
      const standing=1-ease(doorFound-.16,doorFound+.34,time);
      const breathing=Math.sin(time*tempo)*.008*(1+.86*ease(26,wallContact,time))*settle;
      let headDrop=0,sway=standing*.017*Math.sin(time*3.16),lean=standing*.010*Math.sin(time*2.81+.32);
      for(const [start,stop,period,strength] of walking) {
        if (time<start || time>stop) continue;
        const strideWeight=ease(start,start+.17,time)*(1-ease(stop-.24,stop,time));
        const stride=(time-start-.09)/period*Math.PI*2;
        headDrop=-strideWeight*strength*(.020+.024*Math.cos(stride));
        sway=mix(sway,.022*strength*Math.sin(stride*.5),strideWeight);
        lean=mix(lean,.023*strength*Math.sin(stride*.5+.43),strideWeight);
      }
      let bodyHeading=yaw;
      if (time>.34 && time<5.58) {
        const [prevX,,prevZ]=pose(time-.10), [nextX,,nextZ]=pose(time+.10);
        const stepHeading=Math.atan2(prevX-nextX,prevZ-nextZ);
        const offset=stepHeading-yaw;
        const following=ease(.34,.66,time)*(1-ease(5.31,5.58,time));
        bodyHeading+=Math.atan2(Math.sin(offset),Math.cos(offset))*following;
      }
      camera.position.set(x+sway*Math.cos(bodyHeading),y+breathing+headDrop+shakeY,z-sway*Math.sin(bodyHeading));
      camera.rotation.set(pitch+breathing*.73-jolt*.38,yaw+jolt*.20,roll+lean+tilt,'YXZ');
      if (closer>0) {
        cameraNudge.set(.009*closer,.015*closer,-.032*closer).applyQuaternion(camera.quaternion);
        camera.position.add(cameraNudge);
        camera.rotateX(-.024*closer);
      }
      camera.updateMatrixWorld(true);
      const searching=1-ease(5.18,6.06,time);
      glanceLight.set(.23,-.63,-1.03).applyMatrix4(camera.matrixWorld);
      kit.blue.position.copy(kit.hallSource).lerp(glanceLight,.90*searching);
      kit.blue.intensity=mix(17.5,mix(9,24,ease(.08,1.02,time)),searching);
      kit.blue.distance=mix(5.2,5.6,searching);

      const shut=ease(doorClosing,doorClose,time);
      const closeRing=time>=doorClose ? .037*Math.sin((time-doorClose)*28)*Math.exp(-(time-doorClose)*7.8) : 0;
      const push=ease(doorOpen,doorWide,time)*(1-shut**1.24);
      const blown=ease(breach,breach+.37,time);
      const oscillation=time>breach?Math.sin((time-breach)*11.1)*Math.exp(-(time-breach)*3.6)*.11:0;
      const tug=ease(20.04,20.32,time)*(1-ease(21.59,21.92,time))*Math.sin((time-20.27)*16.8);
      kit.door(1.40*push+Math.max(-.008,closeRing)+.023*tug+(1.74+oscillation)*blown,impact,tug);
      const lightThroughDoor=mix(.13,1,Math.max(push,1-ease(-.28,.24,camera.position.z)));
      const entrance=ease(breach+.03,breach+.18,time)*(1-ease(breach+.65,breach+1.44,time));
      const lampPulse=lightThroughDoor*(1-.52*clamp(shock)+.014*Math.sin(time*5.6))*(1-.19*entrance);
      kit.lamp.intensity=29*lampPulse;
      kit.bounce.intensity=2.75*lampPulse;
      kit.lampGlow(shock);
      kit.spill.intensity=.83+push*3.54+shock*1.28;

      const palmReach=ease(8.26,9.05,time)*(1-ease(10.13,10.66,time));
      const latchReach=ease(19.53,20.25,time)*(1-ease(21.60,22.17,time));
      const grip=ease(20.12,20.46,time)*(1-ease(21.56,21.89,time));
      const reach=Math.max(palmReach,latchReach);
      if (reach>.001) {
        if (latchReach>.01) handContact.set(.896,1.055,-.127);
        else handContact.set(.675,1.345,.073);
        kit.pivot.localToWorld(handContact);
        handRest.set(.255,-.46,-.31).applyMatrix4(camera.matrixWorld).lerp(handContact,reach);
      }
      hand(camera,reach,handRest,grip);

      orc.draw(time,closer);
      kit.entry.intensity=42*entrance;
      kit.entry.visible=entrance>0;
      if (entrance>0) kit.entry.shadow.needsUpdate=true;
      kit.orcShadow.visible=time>=breach+.53;
      kit.orcShadow.position.x=orc.character.position.x;
      kit.orcShadow.position.z=orc.character.position.z;
      phonePosition(time,closer,bank);
      // Keep the room, wrists and handset in place while the camera rolls around its optical axis.
      if (bank) {
        camera.rotateZ(bank);
        const heldDistance=glassWidth/(2*tan*camera.aspect*readingWidth()/width)+glassZ;
        camera.translateX(-heldDistance*tan*.20*Math.sin(bank)*(1-closer));
      }
      renderer.render(scene,camera);
      if (!priming) audio.frame(time);
      if (time<readerAt) return null;

      const corner=(u,v)=>{
        const point=phone.set.localToWorld(new T.Vector3(u*glassWidth*.5,v*glassHeight*.5,glassZ)).project(camera);
        return [(point.x+1)*width/2,(1-point.y)*height/2];
      };
      const corners=[corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1)];
      const [a,,b]=corners;
      const screenWidth=b[0]-a[0], pxPerMetre=screenWidth/glassWidth;
      return {left:a[0],top:a[1],width:screenWidth,height:b[1]-a[1],corners,
        radius:glassRadius*pxPerMetre,selfieX:(glassWidth/2+selfieX)*pxPerMetre,selfieSize:2*selfieRadius*pxPerMetre};
    }

    function prime(withEntry) {
      // Exercise the real framebuffer programs and texture uploads before they
      // are needed on screen. Yield between poses so input can still be handled.
      preparation ??= (async()=>{
        for (const time of [0,9.72,12.50,33.17,38.28,40.45]) {
          await new Promise(resolve=>setTimeout(resolve,0));
          if (disposed) return;
          renderer.setScissor(0,0,24,24);
          renderer.setScissorTest(true);
          try { draw(time,true); } finally { renderer.setScissorTest(false); }
        }
        if (withEntry && !disposed) draw(0,true);
      })();
      return preparation;
    }

    return {duration,readerAt,draw,sound:audio.set,prime,
      offerPhone(progress){return draw(duration,false,progress);},
      reset(){
        audio.reset();
        lastDraw=0;
        frameTime=0;
        slow=0;
      },
      beat(t){return acts.findLast(([from])=>from<=t)?.[1]??'dark';},
      dispose(){
        if (disposed) return;
        disposed=true;
        audio.dispose();
        if (cached) kit.lamp.shadow.map.texture.dispose();
        kit.lamp.shadow.dispose();
        kit.entry.shadow.dispose();
        const geometries=new Set(), materials=new Set(), textures=new Set();
        scene.traverse(object=>{
          if (object.geometry) geometries.add(object.geometry);
          if (object.material) for (const material of [object.material].flat()) materials.add(material);
        });
        for (const geometry of geometries) geometry.dispose();
        for (const material of materials) {
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
          material.dispose();
        }
        for (const texture of textures) texture.dispose();
        renderer.dispose();
      }
    };
  }

  spaceWorldScenes.cell={load,create};
})();
