/* The fixed dimensions are shared with the room's ray casts and walkable planes. */
const spaceRoomScene=(()=>{
  async function load(asset) {
    const T=SpaceWorld3D;
    const models=new T.GLTFLoader();
    const images=new T.TextureLoader();
    const entries=await Promise.all([
      ...['table','chair','vase','helm'].map(async name=>[name,(await models.loadAsync(asset('room-assets/'+name+'.glb'))).scene]),
      ...['plaster','plaster-normal','floor','floor-normal','linen','room-light','daylight','nebula','sky-orbit'].map(async name=>[
        name,await images.loadAsync(asset('room-assets/'+name+'.webp'))
      ])
    ]);
    return Object.fromEntries(entries);
  }

  function create(T,canvas,assets,{compact=false}={}) {
    const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
    const gl=renderer.getContext();
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    const realtimeShadows=!compact&&!software;
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.0;
    renderer.shadowMap.enabled=realtimeShadows;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    // Let closer opaque surfaces write depth before the room's larger planes.
    if(software) renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
      a.z-b.z||a.material.id-b.material.id||a.id-b.id);
    const scene=new T.Scene();
    scene.background=new T.Color(0x111626);
    const camera=new T.PerspectiveCamera(compact?67:60,1,.033,170);
    const room=new T.Group();
    scene.add(room);
    const lighting=software?spaceRoomRendering.vertexLighting(T,camera,room):null;
    const resolve=spaceRoomRendering.edgeResolve(T,renderer);
    let width=0,height=0,lowRaster=false,disposed=false;
    const geometry=new Set(),materials=new Set(),textures=new Set(),unusedModelMaps=new Set();
    const track=(store,item)=>{store.add(item);return item;};
    function ownModelMesh(mesh) {
      const material=mesh.material;
      track(geometry,mesh.geometry);
      if(!software) track(materials,material);
      for(const value of Object.values(material)) {
        if(!value?.isTexture) continue;
        (software&&value!==material.map?unusedModelMaps:textures).add(value);
      }
      return material;
    }
    function standard(options) {
      if(!software) return track(materials,new T.MeshStandardMaterial(options));
      const {color,map,emissive,emissiveIntensity,side}=options;
      const simple={color:color??0xffffff,side:side??T.FrontSide};
      if(map) simple.map=map;
      return track(materials,emissive==null?lighting.material(simple):
        new T.MeshLambertMaterial({...simple,emissive,emissiveIntensity}));
    }
    const make=(data,material,parent=room)=>{
      track(geometry,data);
      const mesh=new T.Mesh(data,material);
      parent.add(mesh);
      return mesh;
    };
    const box=(w,h,d,material,x,y,z,parent=room)=>{
      const mesh=make(new T.BoxGeometry(w,h,d),material,parent);
      mesh.position.set(x,y,z);
      return mesh;
    };
    const position=(mesh,x,y,z)=>{
      mesh.position.set(x,y,z);
      return mesh;
    };
    const frame=(x,y,z,ry=0)=>{
      const group=new T.Group();
      group.position.set(x,y,z);
      group.rotation.y=ry;
      room.add(group);
      return group;
    };

    function texture(name,options={}) {
      const tex=track(textures,assets[name].clone());
      tex.colorSpace=options.normal?T.NoColorSpace:T.SRGBColorSpace;
      if (options.repeat) tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=Math.min(compact||software?2:8,renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate=true;
      return tex;
    }

    const plaster=texture('plaster',{repeat:true});
    const wash=document.createElement('canvas');
    wash.width=plaster.image.width;
    wash.height=plaster.image.height;
    const washContext=wash.getContext('2d');
    washContext.drawImage(plaster.image,0,0);
    washContext.fillStyle='rgba(238,238,234,.59)';
    washContext.fillRect(0,0,wash.width,wash.height);
    plaster.image=wash;
    const plasterNormal=software?null:texture('plaster-normal',{normal:true,repeat:true});
    const tiles=texture('floor',{repeat:true});
    const tileNormal=software?null:texture('floor-normal',{normal:true,repeat:true});
    const fabric=texture('linen',{repeat:true});
    const lightAtlas=texture('room-light',{normal:true});
    const lightTurn={value:0};
    lightAtlas.generateMipmaps=false;
    lightAtlas.minFilter=T.LinearFilter;
    const day=texture('daylight');
    const reflection=document.createElement('canvas');
    reflection.width=128;
    reflection.height=64;
    reflection.getContext('2d').drawImage(assets.daylight.image,0,0,128,64);
    const environment=track(textures,new T.CanvasTexture(reflection));
    environment.colorSpace=T.SRGBColorSpace;
    environment.mapping=T.EquirectangularReflectionMapping;
    if(!software) scene.environment=environment;
    // Static bounce and the soft projection of the real window use one atlas on every GPU.
    function bake(material) {
      const lightShader=material.onBeforeCompile;
      material.onBeforeCompile=shader=>{
        lightShader.call(material,shader);
        shader.uniforms.roomLight={value:lightAtlas};
        shader.uniforms.lightTurn=lightTurn;
        shader.vertexShader='attribute vec2 bakedUV; varying vec2 bakedCoord;\n'+shader.vertexShader.replace(
          '#include <uv_vertex>','#include <uv_vertex>\nbakedCoord = bakedUV;');
        shader.fragmentShader='uniform sampler2D roomLight; uniform float lightTurn; varying vec2 bakedCoord;\n'+shader.fragmentShader.replace(
          '#include <color_fragment>',`#include <color_fragment>
          vec3 bouncedLight = texture2D(roomLight, bakedCoord).rgb * 2.1;
          diffuseColor.rgb *= mix(bouncedLight, clamp(bouncedLight, .93, 1.07), lightTurn * .82);`);
      };
      return material;
    }
    const wall=bake(standard({color:0xe6dfd4,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.22,.22),roughness:.90,envMapIntensity:.33,side:T.DoubleSide}));
    const ceiling=bake(standard({color:0xe8e8e4,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.10,.10),roughness:.97,envMapIntensity:.23,side:T.DoubleSide}));
    const lower=standard({color:0x627579,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.13,.13),roughness:.78,envMapIntensity:.32});
    const limestone=standard({color:0xcbc7b8,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.18,.18),roughness:.76,envMapIntensity:.27});
    const stoneEdge=standard({color:0xe0dacb,roughness:.79,envMapIntensity:.36});
    const seal=standard({color:0x8a8d87,roughness:.81,envMapIntensity:.29});
    const darkTrim=standard({color:0x35464d,roughness:.47,metalness:.32,envMapIntensity:.62});
    const bronze=standard({color:0xa07d4e,roughness:.43,metalness:.66,envMapIntensity:.94});
    const edgeBronze=standard({color:0xd3b074,roughness:.31,metalness:.64,envMapIntensity:1.12});
    const green=standard({color:0x345b5f,roughness:.57,metalness:.18,envMapIntensity:.66});
    const slate=standard({color:0x547077,roughness:.61,envMapIntensity:.48});
    const pocket=standard({color:0x19272b,roughness:1,envMapIntensity:.08});
    const floor=bake(standard({color:0xf6eee0,map:tiles,normalMap:tileNormal,
      normalScale:new T.Vector2(.30,.30),roughness:.69,envMapIntensity:.37}));

    function rectangle(target,x0,y0,x1,y1) {
      target.moveTo(x0,y0);
      target.lineTo(x1,y0);
      target.lineTo(x1,y1);
      target.lineTo(x0,y1);
      target.closePath();
      return target;
    }
    function arch(target,cx,bottom,w,top) {
      const r=w/2;
      target.moveTo(cx-r,bottom);
      target.lineTo(cx+r,bottom);
      target.lineTo(cx+r,top-r);
      target.absarc(cx,top-r,r,0,Math.PI,false);
      target.closePath();
      return target;
    }
    function panel(shape,material,parent,tile=2.65,bakedFace) {
      const data=new T.ShapeGeometry(shape,compact?12:24);
      const a=data.attributes.position,b=data.attributes.uv;
      for(let i=0;i<a.count;i++) b.setXY(i,a.getX(i)/tile,a.getY(i)/tile);
      if(bakedFace!=null) {
        const screenUV=[];
        const isLevel=bakedFace===0||bakedFace===5;
        const wide=bakedFace===3||bakedFace===4?8.1:9.6;
        const tall=isLevel?8.1:5.8;
        for(let i=0;i<a.count;i++) {
          const u=a.getX(i)/wide+.5,v=a.getY(i)/tall+(isLevel ? .5 : 0);
          screenUV.push(((bakedFace%3)*224+3+u*218)/672,
            (360-Math.floor(bakedFace/3)*180-177+v*174)/360);
        }
        data.setAttribute('bakedUV',new T.Float32BufferAttribute(screenUV,2));
      }
      const mesh=make(data,material,parent);
      mesh.receiveShadow=true;
      return mesh;
    }
    function relief(shape,material,depth,bevel=0,parent=room) {
      const data=new T.ExtrudeGeometry(shape,{depth,curveSegments:compact?10:18,bevelEnabled:bevel>0,
        bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1});
      const mesh=make(data,material,parent);
      mesh.receiveShadow=true;
      return mesh;
    }
    function border(outside,inside,material,depth,bevel,parent) {
      outside.holes.push(inside);
      return relief(outside,material,depth,bevel,parent);
    }
    function archBorder(cx,b,w,t,stroke,material,depth,bevel,parent) {
      return border(arch(new T.Shape(),cx,b,w,t),arch(new T.Path(),cx,b+stroke,w-2*stroke,t-stroke),
        material,depth,bevel,parent);
    }
    function openRect(x0,y0,x1,y1,stroke,material,depth,bevel,parent) {
      return border(rectangle(new T.Shape(),x0,y0,x1,y1),
        rectangle(new T.Path(),x0+stroke,y0+stroke,x1-stroke,y1-stroke),material,depth,bevel,parent);
    }
    function strip(points,material,t,parent=room) {
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      return make(new T.TubeGeometry(curve,Math.min(72,Math.max(9,points.length*2)),t,4,false),material,parent);
    }

    const front=frame(0,0,-4.05);
    const rear=frame(0,0,4.05,Math.PI);
    const east=frame(4.8,0,0,-Math.PI/2);
    const west=frame(-4.8,0,0,Math.PI/2);
    const frontWall=rectangle(new T.Shape(),-4.8,0,4.8,5.8);
    const rearWall=rectangle(new T.Shape(),-4.8,0,4.8,5.8);
    const westWall=rectangle(new T.Shape(),-4.05,0,4.05,5.8);
    for(const [wallShape,half] of [[frontWall,4.8],[rearWall,4.8],[westWall,4.05]]) {
      wallShape.holes.push(rectangle(new T.Path(),-half+.026,.082,half-.026,.808));
    }
    panel(frontWall,wall,front,2.65,1);
    panel(rearWall,wall,rear,2.65,2);
    const joints=bake(standard({map:plaster,color:0xa5a396,roughness:.94,envMapIntensity:.24}));
    westWall.holes.push(arch(new T.Path(),1.08,.86,3.70,4.94));
    panel(westWall,wall,west,2.65,4);

    const painted=bake(standard({color:0x82918d,map:plaster,roughness:.87,envMapIntensity:.29}));
    const inset=bake(standard({color:0x6c817e,map:plaster,roughness:.79,envMapIntensity:.29}));
    for (const [wallSide,w] of [[front,9.6],[rear,9.6],[east,8.1],[west,8.1]]) {
      box(w,.073,.066,lower,0,.039,.033,wallSide);
      box(w,.018,.079,limestone,0,.081,.035,wallSide);
      box(w,.107,.111,limestone,0,5.744,.048,wallSide);
      box(w,.031,.068,seal,0,5.674,.019,wallSide);
    }
    for(const [wallSide,half,face] of [[front,4.80,1],[rear,4.80,2],[west,4.05,4]]) {
      const shape=rectangle(new T.Shape(),-half,.07,half,.820);
      if(wallSide===front) shape.holes.push(arch(new T.Path(),1.35,.076,.688,.682));
      panel(shape,painted,wallSide,2.58,face).position.z=.013;
      for(let index=0;index<(face===4?7:8);index++) {
        const step=half*2/(face===4?7:8), x=-half+step*index+.046;
        if(wallSide===front&&x<1.72&&x+step>.98) continue;
        const inlay=rectangle(new T.Shape(),x,.15,x+step-.092,.747);
        panel(inlay,inset,wallSide,1.55,face).position.z=.016;
        position(openRect(x,.149,x+step-.090,.750,.013,lower,.011,.002,wallSide),0,0,.013);
      }
      box(half*2,.034,.060,limestone,0,.827,.024,wallSide);
      box(half*2,.009,.060,bronze,0,.805,.026,wallSide);
    }
    for(const x of [-4.19,-.53,2.34,4.19]) {
      box(.035,4.71,.038,limestone,x,3.24,.013,front);
      box(.012,4.71,.026,seal,x-.019,3.24,.008,front);
    }

    const floorFrame=new T.Group();
    floorFrame.rotation.x=-Math.PI/2;
    room.add(floorFrame);
    panel(rectangle(new T.Shape(),-4.8,-4.05,4.8,4.05),floor,floorFrame,3.13,0);
    const borderStone=bake(standard({color:0xc8c1af,map:tiles,roughness:.72,envMapIntensity:.31}));
    const floorMargin=rectangle(new T.Shape(),-4.78,-4.032,4.78,4.032);
    floorMargin.holes.push(rectangle(new T.Path(),-4.47,-3.728,4.47,3.728));
    panel(floorMargin,borderStone,floorFrame,4.58,0).position.z=.0011;
    position(openRect(-4.437,-3.695,4.437,3.695,.014,bronze,.0008,0,floorFrame),0,0,.0017);
    const rug=bake(standard({map:fabric,color:0x819493,roughness:1,envMapIntensity:.21}));
    panel(rectangle(new T.Shape(),-3.83,.38,-.83,1.98),rug,floorFrame,1.44,0).position.z=.006;
    position(openRect(-3.83,.38,-.83,1.98,.033,darkTrim,.008,0,floorFrame),0,0,.006);
    position(openRect(-3.75,.46,-.91,1.90,.014,stoneEdge,.001,0,floorFrame),0,0,.0065);
    const top=new T.Group();
    top.rotation.x=Math.PI/2;
    top.position.y=5.8;
    room.add(top);
    const ceilingShape=rectangle(new T.Shape(),-4.8,-4.05,4.8,4.05);
    ceilingShape.holes.push(rectangle(new T.Path(),2.45,-2.22,4.65,-.78));
    panel(ceilingShape,ceiling,top,4.06,5);
    position(openRect(-4.54,-3.80,4.54,3.80,.067,limestone,.055,.009,top),0,0,.003);
    position(openRect(-4.38,-3.64,4.38,3.64,.009,stoneEdge,.018,.002,top),0,0,.001);
    for(const x of [-3.17,-.87,1.42]) {
      position(openRect(x-1.08,-2.25,x+1.08,2.25,.039,stoneEdge,.032,.007,top),0,0,.002);
    }
    position(openRect(2.34,-2.33,4.76,-.67,.11,limestone,.070,.016,top),0,0,0);
    position(openRect(2.423,-2.247,4.677,-.753,.027,bronze,.105,.007,top),0,0,-.013);
    position(openRect(2.47,-2.20,4.63,-.80,.018,stoneEdge,.125,.005,top),0,0,-.020);

    // The tall masonry window has genuine depth and an exterior at optical infinity.
    const windowShape=arch(new T.Shape(),1.08,.81,3.86,5.016);
    const windowHole=arch(new T.Path(),1.08,.945,3.59,4.868);
    position(border(windowShape,windowHole,limestone,.229,.019,west),0,0,-.205);
    position(archBorder(1.08,.92,3.64,4.89,.057,darkTrim,.074,.01,west),0,0,-.035);
    position(archBorder(1.08,.972,3.52,4.827,.019,bronze,.012,.003,west),0,0,.041);
    const sill=box(3.97,.104,.36,stoneEdge,1.08,.866,.092,west);
    sill.receiveShadow=true;
    for(const x of [.22,1.08,1.94]){
      const reach=4.85-1.76+Math.sqrt(1.76**2-(x-1.08)**2);
      const bar=box(.044,reach-.948,.065,darkTrim,x,(reach+.948)/2,.003,west);
      bar.castShadow=true;
      box(.014,reach-.948,.012,bronze,x,(reach+.948)/2,.041,west);
    }
    for(const y of [2.07,3.11]) {
      const r=box(3.53,.051,.061,darkTrim,1.08,y,.004,west);
      r.castShadow=true;
      box(3.50,.011,.011,bronze,1.08,y,.041,west);
    }
    for(const sign of [-1,1]) {
      const start=1.08+sign*1.70,end=1.08+sign*.18;
      const tracery=[];
      for(let i=0;i<=16;i++){
        const t=i/16;
        tracery.push([start+(end-start)*t,3.09+1.63*Math.sin(t*Math.PI/2),.028]);
      }
      strip(tracery,darkTrim,.017,west).castShadow=true;
    }
    const dayMaterial=track(materials,new T.ShaderMaterial({
      uniforms:{day:{value:day},viewer:{value:new T.Vector3()},skyRoll:{value:new T.Vector2(1,0)}},
      side:T.DoubleSide,toneMapped:false,
      vertexShader:`uniform vec3 viewer;uniform vec2 skyRoll;varying vec3 direction;
        void main(){
          vec3 ray=vec3(-5.36,position.y,-position.x)-viewer;
          direction=vec3(mat2(skyRoll.x,skyRoll.y,-skyRoll.y,skyRoll.x)*ray.xy,ray.z);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 direction;uniform sampler2D day;
        void main(){
          vec3 ray=normalize(direction);
          vec2 uv=vec2(atan(ray.z,ray.x)/6.2831853+.5,asin(ray.y)/3.14159265+.5);
          uv.x=fract(uv.x+.552);uv.y=clamp(uv.y-.039,0.0,1.0);
          vec3 photo=texture2D(day,uv).rgb;
          gl_FragColor=vec4(mix(photo,vec3(.64,.78,.90),.11)*1.16,1.0);
          #include <colorspace_fragment>
        }`
    }));
    position(make(new T.ShapeGeometry(arch(new T.Shape(),1.08,.42,4.65,5.28),20),dayMaterial,west),0,0,-.56);

    // The original east wall becomes the second walking surface. Its joints stay in world space.
    const panelTone=[0xc6c8bc,0xcdd0c6,0xd0cabc].map(color=>bake(standard({
      color,map:tiles,roughness:.73,envMapIntensity:.36
    })));
    const seam=standard({color:0x909389,roughness:.90,envMapIntensity:.20});
    const wallMedal=standard({color:0xb1a078,roughness:.59,metalness:.41,envMapIntensity:.65,side:T.DoubleSide});
    const eastBacking=rectangle(new T.Shape(),-4.05,0,4.05,5.8);
    for(let row=0;row<4;row++){
      for(let col=0;col<7;col++){
        const x0=-3.90+col*1.115,y0=.14+row*1.39;
        const panelShape=rectangle(new T.Shape(),x0,y0,x0+1.098,y0+1.369);
        panel(panelShape,panelTone[(row+col*2+row*col)%3],east,4.28,3).position.z=.010;
        eastBacking.holes.push(rectangle(new T.Path(),x0+.012,y0+.012,x0+1.086,y0+1.357));
      }
    }
    panel(eastBacking,joints,east,2.65,3);
    for(const y of [.19,5.62]) box(7.83,.021,.006,seam,0,y,.015,east);
    for(const x of [-3.85,3.85]) box(.017,5.46,.006,seam,x,2.90,.015,east);
    for(const [outer,inner] of [[1.03,1.014],[.87,.858],[.37,.353]]) {
      const ring=make(new T.RingGeometry(inner,outer,72),wallMedal,east);
      ring.position.set(.32,2.83,.020);
    }
    const compassLine=standard({color:0x98856c,metalness:.27,roughness:.64});
    for(let i=0;i<8;i++){
      const theta=i*Math.PI/4;
      const marker=box(i%2===0?.093:.047,.012,.005,compassLine,
        .32+1.11*Math.cos(theta),2.83+1.11*Math.sin(theta),.021,east);
      marker.rotation.z=theta;
    }

    function sketch(detail=false) {
      const print=document.createElement('canvas');
      print.width=640;
      print.height=800;
      const c=print.getContext('2d');
      const paper=c.createLinearGradient(44,0,598,800);
      paper.addColorStop(0,'#f2e9d6');paper.addColorStop(.68,'#dfdacb');paper.addColorStop(1,'#eae4d7');
      c.fillStyle=paper;c.fillRect(0,0,640,800);
      c.strokeStyle='#aba698';c.lineWidth=1.8;c.strokeRect(32,33,576,734);
      c.fillStyle='#cbc0a9';c.fillRect(69,98,502,579);
      c.save();c.beginPath();c.rect(69,98,502,579);c.clip();
      c.fillStyle='#d6bd92';c.beginPath();c.arc(detail?204:448,detail?278:226,116,0,Math.PI*2);c.fill();
      c.fillStyle='#6d8385';c.beginPath();c.moveTo(62,579);c.lineTo(313,356);c.lineTo(616,469);c.lineTo(615,687);c.lineTo(62,687);c.fill();
      c.fillStyle='#8e9c95';c.beginPath();c.moveTo(69,645);c.lineTo(305,483);c.lineTo(572,544);c.lineTo(572,677);c.lineTo(69,677);c.fill();
      for(let index=detail?2:0;index<(detail?5:4);index++){
        const x=137+index*66, y=521-index*38, span=172-index*23;
        c.beginPath();c.moveTo(x,y);c.lineTo(x,y-115);c.arc(x+span/2,y-115,span/2,Math.PI,0);
        c.lineTo(x+span,y-34);c.fillStyle=index%2?'#50646a':'#4d656b';c.fill();
        c.strokeStyle='#ebe0c7';c.lineWidth=2.2;c.stroke();
        c.beginPath();c.moveTo(x+14,y-10);c.lineTo(x+14,y-113);c.arc(x+span/2,y-113,span/2-14,Math.PI,0);
        c.lineTo(x+span-14,y-37);c.strokeStyle='#c9bd9e';c.lineWidth=1;c.stroke();
      }
      c.strokeStyle='#e2d4b5';c.lineWidth=1.05;
      for(let i=0;i<14;i++){
        c.beginPath();c.moveTo(298+i*4,430);c.lineTo(i*56-76,678);c.stroke();
      }
      c.restore();
      c.font='500 19px Georgia';c.fillStyle='#475d61';
      c.fillText(detail?'A STUDY OF GRAVITY':'THE SURVEYOR’S STUDY',69,722);
      c.textAlign='right';c.fillText(detail?'II':'I',570,722);
      const map=track(textures,new T.CanvasTexture(print));
      map.colorSpace=T.SRGBColorSpace;
      return map;
    }
    function hangPrint(x,y,w,detail=false) {
      const picture=frame(x,y,-4.023);
      const printMat=standard({map:sketch(detail),roughness:.81,envMapIntensity:.3});
      box(w,w*1.255,.037,darkTrim,0,0,0,picture);
      box(w-.070,w*1.255-.070,.037,bronze,0,0,.010,picture);
      box(w-.088,w*1.255-.088,.014,stoneEdge,0,0,.031,picture);
      make(new T.PlaneGeometry(w-.107,w*1.255-.107),printMat,picture).position.z=.042;
    }
    hangPrint(-2.77,2.55,1.49);
    hangPrint(-1.34,2.39,.87,true);

    // The lock and handle sit on the hinged face of the tiny real door.
    const little=frame(1.35,0,-4.029);
    box(.715,.039,.173,stoneEdge,0,.019,.086,little);
    position(archBorder(0,.009,.704,.692,.050,limestone,.044,.008,little),0,0,.004);
    position(archBorder(0,.044,.602,.644,.031,bronze,.042,.006,little),0,0,.013);
    position(archBorder(0,.042,.580,.615,.018,pocket,.150,.004,little),0,0,-.153);
    position(relief(arch(new T.Shape(),0,.046,.574,.611),pocket,.007,.002,little),0,0,-.153);
    const cabinet=new T.Group();
    const [,helmY,helmZ]=spaceRoomLogic.helmCenter;
    cabinet.position.set(0,helmY,helmZ-little.position.z);
    little.add(cabinet);
    function bearing(outer,inner,length,z,material) {
      const part=make(new T.CylinderGeometry(outer,inner,length,36),material,cabinet);
      part.rotation.x=Math.PI/2;
      part.position.z=z;
    }
    bearing(.104,.116,.019,-.104,bronze);
    bearing(.073,.089,.055,-.074,darkTrim);
    bearing(.060,.055,.045,-.044,edgeBronze);
    const scaleMarks=make(new T.RingGeometry(.226,.229,24,1,0,Math.PI/2),bronze,cabinet);
    scaleMarks.position.z=-.042;
    for(let step=0;step<=4;step++) {
      const theta=step*Math.PI/8;
      const mark=box(step===0||step===4?.021:.011,.0035,.004,edgeBronze,
        .233*Math.cos(theta),.233*Math.sin(theta),-.040,cabinet);
      mark.rotation.z=theta;
    }
    const wheel=assets.helm.clone(true);
    cabinet.add(wheel);
    wheel.scale.setScalar(.311);
    wheel.traverse(node=>{
      if(!node.isMesh) return;
      const stock=ownModelMesh(node);
      node.material=standard({map:stock.map,normalMap:stock.normalMap,roughnessMap:stock.roughnessMap,
        metalnessMap:stock.metalnessMap,roughness:.88,metalness:.78,envMapIntensity:.55,color:0xdecfc2});
      node.receiveShadow=true;
    });
    const miniature=new T.Group();
    miniature.position.set(-.263,.053,.019);
    little.add(miniature);
    relief(arch(new T.Shape(),.263,0,.526,.545),green,.024,.006,miniature);
    position(archBorder(.263,.032,.455,.504,.011,edgeBronze,.009,.0015,miniature),0,0,.023);
    for(const x of [.081,.445]) box(.009,.29,.003,bronze,x,.176,.038,miniature);
    box(.321,.010,.003,bronze,.263,.042,.038,miniature);
    const socketX=.493,socketY=.307;
    const fitMaterial=standard({color:0xd1b978,metalness:.71,roughness:.32,emissive:0x7acc9b,emissiveIntensity:0});
    const disk=make(new T.CircleGeometry(.041,36),fitMaterial,miniature);
    disk.position.set(socketX,socketY,.041);
    const plate=make(new T.CircleGeometry(.031,28),pocket,miniature);
    plate.position.set(socketX,socketY,.042);
    const innerLock=make(new T.CircleGeometry(.022,32),edgeBronze,miniature);
    innerLock.position.set(socketX,socketY,.043);
    position(make(new T.CircleGeometry(.009,18),pocket,miniature),socketX,socketY+.005,.044);
    box(.011,.016,.002,pocket,socketX,socketY-.005,.044,miniature);

    const hinge=new T.Group();
    hinge.position.set(2.455,-2.207,.02);
    top.add(hinge);
    const exitLeaf=relief(rectangle(new T.Shape(),.021,.018,2.177,1.406),green,.052,.016,hinge);
    exitLeaf.castShadow=true;
    position(openRect(.077,.071,2.123,1.350,.014,edgeBronze,.009,.002,hinge),0,0,.071);
    position(openRect(.117,.116,2.086,1.316,.006,bronze,.006,.001,hinge),0,0,.073);
    position(relief(rectangle(new T.Shape(),.25,.211,1.548,1.193),slate,.012,.009,hinge),0,0,.057);
    const recess=make(new T.RingGeometry(.255,.266,72),bronze,hinge);
    recess.position.set(.909,.706,.084);
    const emblem=make(new T.RingGeometry(.074,.084,42),edgeBronze,hinge);
    emblem.position.set(.909,.706,.087);
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const accent=box(.099,.005,.004,edgeBronze,.909+.319*Math.cos(a),.706+.319*Math.sin(a),.087,hinge);
      accent.rotation.z=a;
    }
    const pull=make(new T.CylinderGeometry(.021,.022,.271,16),edgeBronze,hinge);
    pull.position.set(1.918,1.223,.113);
    pull.rotation.z=Math.PI/2;
    box(.021,.044,.044,bronze,1.809,1.223,.084,hinge);
    box(.021,.044,.044,bronze,2.025,1.223,.084,hinge);
    for(const x of [.23,1.88]) {
      const pin=make(new T.CylinderGeometry(.024,.024,.20,14),bronze,top);
      pin.rotation.z=Math.PI/2;
      pin.position.set(2.455+x,-2.216,.082);
    }

    function fitModel(template,size,x,y,z,rotation=0,tint=0xffffff) {
      const place=new T.Group();
      const model=template.clone(true);
      model.rotation.y=rotation;
      model.updateMatrixWorld(true);
      const bounds=new T.Box3().setFromObject(model);
      const dimensions=bounds.getSize(new T.Vector3());
      const pivot=bounds.getCenter(new T.Vector3());
      const scaled=new T.Group();
      scaled.scale.set(size[0]/dimensions.x,size[1]/dimensions.y,size[2]/dimensions.z);
      model.position.set(-pivot.x,-bounds.min.y,-pivot.z);
      scaled.add(model);
      place.add(scaled);
      place.position.set(x,y,z);
      model.traverse(node=>{
        if(!node.isMesh) return;
        const original=ownModelMesh(node);
        const color=original.color.clone().multiply(new T.Color(tint));
        node.material=software?standard({color,map:original.map,side:original.side}):
          track(materials,original.clone());
        node.material.color.copy(color);
        node.castShadow=true;
        node.receiveShadow=true;
      });
      room.add(place);
      return place;
    }
    const table=fitModel(assets.table,[1.74,.8,1.12],-1.95,0,-1.07,0,0xd6e6f0);
    const chair=fitModel(assets.chair,[.565,.97,.790],-3.145,0,-1.08,Math.PI/2,0xc9d9db);
    const vase=fitModel(assets.vase,[.136,.245,.142],-2.36,.802,-1.398);
    const twig=standard({color:0x555b40,roughness:.92,envMapIntensity:.25});
    const leaf=standard({color:0x7d886b,roughness:.91,envMapIntensity:.36,side:T.DoubleSide});
    for(const [tipX,tipY,tipZ] of [[.111,.555,.028],[-.105,.491,.057],[.027,.590,-.040]]) {
      strip([[0,.211,0],[tipX*.31,.358,tipZ*.55],[tipX,tipY,tipZ]],twig,.0032,vase);
      for(let i=0;i<4;i++) {
        const side=i%2?1:-1,t=.44+i*.14;
        const form=new T.Shape();
        form.moveTo(0,0);
        form.quadraticCurveTo(side*.045,.045,side*.091,.050);
        form.quadraticCurveTo(side*.066,.005,0,0);
        const blade=make(new T.ShapeGeometry(form,6),leaf,vase);
        blade.position.set(t*tipX,.211+(tipY-.211)*t,tipZ*t);
        blade.rotation.set(.28+side*.55,side*.40,side*.29);
      }
    }
    function book(x,z,w,d,h,color,rotation=0) {
      const group=new T.Group();
      room.add(group);
      group.position.set(x,.8+h/2,z);
      group.rotation.y=rotation;
      const cover=standard({color,map:fabric,roughness:.86,envMapIntensity:.30});
      const paper=standard({color:0xd7c6a4,roughness:.94,envMapIntensity:.27});
      box(w-.012,h-.008,d-.010,paper,.005,0,0,group);
      for(const side of [-1,1]) box(w,.007,d,cover,0,side*h/2,0,group);
      box(.018,h+.007,d+.002,cover,-w/2,0,0,group);
      for(const side of [-1,1]) box(.005,h+.009,.023,bronze,-w/2-.010,0,side*d*.369,group);
      box(w*.54,.0019,d*.31,stoneEdge,.012,h/2+.004,0,group);
      box(w*.25,.0019,d*.026,bronze,.012,h/2+.0052,.015,group);
      return group;
    }
    const journal=book(-1.93,-1.375,.291,.337,.045,0xc39d72,.16);
    const linen=book(-2.35,-.86,.190,.237,.026,0x89adaf,-.12);

    function shadowMapping() {
      const cel=document.createElement('canvas');
      cel.width=128;
      cel.height=128;
      const context=cel.getContext('2d');
      const gradient=context.createRadialGradient(64,64,7,64,64,64);
      gradient.addColorStop(0,'rgba(37,35,34,.52)');
      gradient.addColorStop(.42,'rgba(37,35,34,.30)');
      gradient.addColorStop(1,'rgba(37,35,34,0)');
      context.fillStyle=gradient;context.fillRect(0,0,128,128);
      const tex=track(textures,new T.CanvasTexture(cel));
      tex.colorSpace=T.SRGBColorSpace;
      return tex;
    }
    const soft=shadowMapping();
    const bounce=track(materials,new T.MeshBasicMaterial({map:soft,transparent:true,
      opacity:compact?.87:.52,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
    function contact(x,y,z,w,h,parent=room,material=bounce) {
      const mesh=make(new T.PlaneGeometry(w,h),material,parent);
      mesh.position.set(x,y,z);
      mesh.rotation.x=-Math.PI/2;
      return mesh;
    }
    const tableShades=[contact(-1.93,.010,-1.074,2.24,1.62)];
    const chairShade=track(materials,bounce.clone());
    const chairGround=contact(-3.12,.012,-1.074,1.06,1.15,room,chairShade);
    const chairWallShade=track(materials,bounce.clone());
    const chairWall=make(new T.PlaneGeometry(1.35,1.43),chairWallShade,east);
    chairWall.position.set(-2.23,.51,.017);
    const vaseShadow=contact(-2.36,.804,-1.398,.37,.36);
    const journalShadow=contact(-1.93,.806,-1.375,.41,.46);
    const linenShadow=contact(-2.35,.808,-.86,.29,.34);
    for(const x of [-2.66,-1.29]) {
      for(const z of [-1.48,-.64]) tableShades.push(contact(x,.011,z,.35,.37));
    }
    const keyShadowMaterial=track(materials,bounce.clone());
    const keyShadow=contact(0,.81,0,1.26,.60,room,keyShadowMaterial);

    const ambient=new T.HemisphereLight(0xf0f7ff,0xbcb8b1,2.02);
    room.add(ambient);
    const sun=new T.DirectionalLight(0xffe1bb,1.79);
    sun.position.set(-8.2,4.05,-3.23);
    sun.target.position.set(.25,.16,-.78);
    sun.castShadow=realtimeShadows;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:3,far:22});
    sun.shadow.bias=-.00026;
    sun.shadow.normalBias=.018;
    sun.shadow.radius=4;
    room.add(sun,sun.target);
    const fill=new T.DirectionalLight(0xf5e5d4,.73);
    fill.position.set(3.5,4.3,3.10);
    fill.target.position.set(-.7,1.18,-2.2);
    room.add(fill,fill.target);
    const apertureLight=new T.PointLight(0xc3e8ff,0,6,1.9);
    apertureLight.position.set(3.52,5.51,-1.52);
    apertureLight.visible=false;
    room.add(apertureLight);

    const bow=new T.Shape();
    bow.moveTo(-.43,.168);
    bow.bezierCurveTo(-.521,.087,-.528,-.087,-.43,-.168);
    bow.bezierCurveTo(-.355,-.228,-.223,-.202,-.155,-.091);
    bow.lineTo(-.104,-.073);bow.lineTo(-.052,-.073);
    bow.lineTo(-.052,-.043);bow.lineTo(.123,-.043);
    bow.lineTo(.123,-.119);bow.lineTo(.207,-.119);bow.lineTo(.207,-.079);
    bow.lineTo(.260,-.079);bow.lineTo(.260,-.151);bow.lineTo(.350,-.151);
    bow.lineTo(.350,-.095);bow.lineTo(.399,-.095);bow.lineTo(.399,-.149);
    bow.lineTo(.467,-.149);bow.lineTo(.494,-.073);bow.lineTo(.494,.050);
    bow.lineTo(.462,.073);bow.lineTo(-.065,.073);bow.lineTo(-.108,.081);
    bow.lineTo(-.155,.105);bow.bezierCurveTo(-.228,.207,-.355,.228,-.43,.168);
    bow.closePath();
    const hole=new T.Path();
    hole.absellipse(-.308,0,.120,.110,0,Math.PI*2,true);
    bow.holes.push(hole);
    const keyGeo=track(geometry,new T.ExtrudeGeometry(bow,{depth:.039,curveSegments:18,
      bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:2,steps:1}));
    keyGeo.translate(0,0,-.0195);
    const brass=software?track(materials,new T.MeshPhongMaterial({color:0xc9a068,specular:0xe7c292,shininess:64})):
      standard({color:0xd7ae76,metalness:.85,roughness:.31,envMapIntensity:1.46});
    const patina=standard({color:0x7e5b38,metalness:.57,roughness:.48,envMapIntensity:.88,side:T.DoubleSide});
    const key=new T.Group();
    room.add(key);
    make(keyGeo,brass,key);
    for(const face of [-1,1]) {
      const band=new T.RingGeometry(.137,.144,36);
      band.scale(1,.93,1);
      position(make(band,patina,key),-.307,0,.020*face);
      box(.315,.014,.001,patina,.138,.034,.020*face,key);
      box(.096,.007,.0015,edgeBronze,.062,.035,.021*face,key);
    }
    const keyShade=track(materials,new T.MeshBasicMaterial({color:0xc1965a,transparent:true,
      opacity:.27,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
    const ghost=make(keyGeo,keyShade);
    ghost.visible=false;
    const keyMatrix=new T.Matrix4(), xAxis=new T.Vector3(),yAxis=new T.Vector3(),zAxis=new T.Vector3();
    function placeKey(mesh,object) {
      mesh.position.fromArray(object.position);
      zAxis.fromArray(object.normal||[0,1,0]).normalize();
      xAxis.fromArray(object.direction||[1,0,0]).normalize();
      xAxis.addScaledVector(zAxis,-zAxis.dot(xAxis)).normalize();
      if(xAxis.lengthSq()<.001) xAxis.set(1,0,0);
      yAxis.crossVectors(zAxis,xAxis).normalize();
      keyMatrix.makeBasis(xAxis,yAxis,zAxis);
      mesh.quaternion.setFromRotationMatrix(keyMatrix);
      mesh.scale.setScalar(object.length);
    }

    const celestial=spaceRoomCelestial.create(T,{scene,room,camera,assets,compact});
    let seed=572;
    function random(){
      seed=(1664525*seed+1013904223)>>>0;
      return seed/4294967296;
    }

    function dust() {
      const dots=track(geometry,new T.BufferGeometry()),p=[];
      for(let i=0;i<(compact?35:78);i++) p.push(-4.46+6.44*random(),.18+4.90*random(),-3.64+5.38*random());
      dots.setAttribute('position',new T.Float32BufferAttribute(p,3));
      const material=track(materials,new T.ShaderMaterial({
        transparent:true,toneMapped:false,depthWrite:false,
        uniforms:{clock:{value:0},dpr:{value:1}},
        vertexShader:`uniform float clock;uniform float dpr;varying float light;
          void main(){vec3 p=position+vec3(sin(position.y+clock*.35)*.13,cos(position.x+clock*.46)*.058,0.);
          vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(5./-mv.z,1.,2.9)*dpr;
          light=.20*(.5+.5*sin(position.y*6.1+position.x+clock*.7));gl_Position=projectionMatrix*mv;}`,
        fragmentShader:`varying float light;void main(){
          gl_FragColor=vec4(.95,.72,.37,max(0.,1.-length(gl_PointCoord-.5)*2.)*light);
          #include <colorspace_fragment>
        }`
      }));
      const cloud=new T.Points(dots,material);
      room.add(cloud);
      return material;
    }
    const dustMaterial=dust();

    function batch(parent,parts) {
      const batches=new Map();
      for(const mesh of parts) {
        if(!mesh.isMesh || mesh.material.isShaderMaterial || Array.isArray(mesh.material)) continue;
        const layout=Object.keys(mesh.geometry.attributes).sort().join(',');
        const id=[mesh.material.uuid,mesh.castShadow,mesh.receiveShadow,!!mesh.geometry.index,layout].join('|');
        if(!batches.has(id)) batches.set(id,[]);
        batches.get(id).push(mesh);
      }
      const inverse=parent.matrixWorld.clone().invert();
      const transform=new T.Matrix4();
      for(const meshes of batches.values()) {
        if(meshes.length<2) continue;
        const pieces=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(
          transform.multiplyMatrices(inverse,mesh.matrixWorld)));
        const combined=T.mergeGeometries(pieces);
        pieces.forEach(data=>data.dispose());
        if(!combined) continue;
        const prior=meshes[0];
        const mesh=make(combined,prior.material,parent);
        mesh.castShadow=prior.castShadow;
        mesh.receiveShadow=prior.receiveShadow;
        for(const item of meshes) {
          item.removeFromParent();
          geometry.delete(item.geometry);
          item.geometry.dispose();
        }
      }
    }
    room.updateMatrixWorld(true);
    // Collect only direct, fixed parts. A door, book or cabinet still moves as a unit.
    batch(room,[front,rear,east,west,top,floorFrame].flatMap(side=>side.children));
    for(const group of [little,miniature,cabinet,hinge,vase,journal,linen,key]) batch(group,group.children);
    batch(room,tableShades);
    if(software) {
      const keptImages=new Set(Array.from(textures,tex=>tex.image));
      const unneededImages=new Set();
      for(const map of unusedModelMaps) {
        if(textures.has(map)) continue;
        if(!keptImages.has(map.image)&&typeof map.image?.close==='function') unneededImages.add(map.image);
        map.dispose();
      }
      for(const image of unneededImages) image.close();
      unusedModelMaps.clear();
    }

    const localEye=new T.Vector3(),view=new T.Vector3(),up=new T.Vector3(),projected=new T.Vector3();
    function resize(rolling=lowRaster) {
      const nextWidth=canvas.clientWidth||innerWidth;
      const nextHeight=canvas.clientHeight||innerHeight;
      const lowerResolution=!!software&&rolling;
      if(nextWidth===width&&nextHeight===height&&lowerResolution===lowRaster) return;
      width=nextWidth;height=nextHeight;
      lowRaster=lowerResolution;
      const limit=software?(lowRaster?232000:360000):compact?940000:2073600;
      const dpr=Math.max(.46,Math.min(devicePixelRatio||1,compact?1.32:1.60,Math.sqrt(limit/(width*height))));
      renderer.setDrawingBufferSize(width,height,dpr);
      resolve.resize(canvas.width,canvas.height);
      dustMaterial.uniforms.dpr.value=dpr;
      camera.aspect=width/height;
      camera.fov=compact?Math.min(88,Math.max(66,2*Math.atan(Math.tan(23*Math.PI/180)/camera.aspect)*180/Math.PI)):60;
      camera.updateProjectionMatrix();
      celestial.resize(width,height,dpr);
    }

    function ease(low,high,value) {
      const t=Math.min(1,Math.max(0,(value-low)/(high-low)));
      return t*t*(3-2*t);
    }
    function moveFurnishings({slide=0,fall=0,settle=0,jolt=0,release=0}={}) {
      const loosen=ease(0,.25,slide),travel=ease(.15,1,slide),rest=ease(.69,1,slide);
      table.rotation.y=.009*jolt;
      table.position.z=-1.07+jolt*.012;
      chair.position.set(-3.145+7.28*travel+.058*loosen+.020*settle,
        .24*rest+.062*Math.sin(travel*Math.PI),-1.08-1.15*loosen);
      chair.rotation.set(-.07*rest,.19*Math.sin(Math.PI*travel)+.13*rest-.039*jolt,
        -.32*rest-.075*Math.sin(Math.PI*travel)+.053*settle);
      chairGround.position.set(chair.position.x,.013,chair.position.z);
      chairShade.opacity=.78*(1-rest);
      chairWall.visible=rest>.004;
      chairWallShade.opacity=.76*rest;

      const tip=ease(.19,.98,fall), drops=fall*fall;
      vase.position.set(-2.36+6.99*drops+.033*settle,.802-.11*tip,-1.398-.238*tip);
      vase.rotation.set(.12*tip,fall*.42,1.41*tip-.09*Math.sin(fall*Math.PI)+.033*settle+.037*jolt);
      journal.position.set(-1.93+6.665*drops,.823-.127*tip,-1.375+.284*tip);
      journal.rotation.set(.11*tip,.16+.17*tip,1.56*tip-.045*release);
      linen.position.set(-2.35+7.103*drops,.813-.238*tip,-.86+.67*tip);
      linen.rotation.set(-.01*tip,-.12+.40*tip,1.54*tip+.027*release);
      for(const [object,shadow,edge] of [[vase,vaseShadow,-1.15],[journal,journalShadow,-1.23],[linen,linenShadow,-1.20]]) {
        shadow.visible=object.position.x<edge;
        shadow.position.x=object.position.x;
        shadow.position.z=object.position.z;
      }
    }
    function projectPoint(point) {
      if(disposed||!point) return null;
      projected.fromArray(point).applyMatrix4(room.matrixWorld).project(camera);
      if(Math.abs(projected.z)>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1) return null;
      return {x:(projected.x+1)*.5,y:(1-projected.y)*.5};
    }
    let shadowAngle=Infinity,shadowDoor=-1,shadowFurnished=-1, atRollResolution=false;
    const keyYaw=new T.Quaternion();
    function render(state) {
      if(disposed) return;
      const rolling=!!software&&state.phase==='turn';
      if(!width||atRollResolution!==rolling) {
        resize(rolling);
        atRollResolution=rolling;
      }
      const {angle=0,eye,forward,up:normal,key:held,time=0,smallDoor=0,exitDoor=0,phase,roll,wheel:helm}=state;
      room.rotation.z=angle;
      room.updateWorldMatrix(false,false);
      localEye.fromArray(eye);
      dayMaterial.uniforms.viewer.value.copy(localEye);
      dayMaterial.uniforms.skyRoll.value.set(Math.cos(angle),Math.sin(angle));
      camera.position.copy(localEye).applyMatrix4(room.matrixWorld);
      view.fromArray(forward).transformDirection(room.matrixWorld);
      up.fromArray(normal).transformDirection(room.matrixWorld);
      camera.up.copy(up);
      camera.lookAt(view.add(camera.position));
      camera.updateMatrixWorld(true);
      miniature.rotation.y=-1.30*smallDoor;
      cabinet.visible=smallDoor>.014;
      wheel.rotation.z=-(helm?.angle||0);
      hinge.rotation.x=-1.64*exitDoor;
      fitMaterial.emissiveIntensity=(held?.fit||held?.destination?.fit) ? .47 : 0;
      if(held?.position&&held.length>.0){
        key.visible=true;
        placeKey(key,held);
        if(held.inserted&&smallDoor>0){
          key.position.sub(little.position);
          const hx=miniature.position.x;
          key.position.x-=hx;
          key.position.applyAxisAngle(zAxis.set(0,1,0),miniature.rotation.y);
          key.position.x+=hx;
          key.position.add(little.position);
          key.quaternion.premultiply(keyYaw.setFromAxisAngle(zAxis,miniature.rotation.y));
        }
      } else key.visible=false;
      keyShadow.visible=false;
      if(key.visible&&!held.held&&!held.inserted&&(held.normal?.[1]??1)>.94) {
        const p=key.position;
        const onTable=p.x> -2.82&&p.x< -1.08&&p.z> -1.63&&p.z< -.51&&p.y>=.8;
        const level=onTable?.8:0;
        const separation=p.y-level;
        if(separation<.089+held.length*.029) {
          keyShadow.visible=true;
          keyShadow.position.set(p.x,level+.0014,p.z);
          keyShadow.rotation.z=Math.atan2(-(held.direction?.[2]??0),held.direction?.[0]??1);
          keyShadow.scale.setScalar(held.length);
          keyShadowMaterial.opacity=.86*(1-ease(.035,.135,separation));
        }
      }
      const dest=held?.destination;
      ghost.visible=!!(held?.held&&dest?.position&&dest.length>0);
      if(ghost.visible) {
        placeKey(ghost,dest);
        ghost.position.addScaledVector(zAxis,.011);
        keyShade.color.set(held.fit||dest.fit?0x79cfb3:0xc6a372);
        keyShade.opacity=(held.fit||dest.fit) ? .56 : .29;
      }
      moveFurnishings(roll);
      const tilt=roll?.progress??Math.min(1,Math.abs(angle)/1.571);
      lightTurn.value=tilt;
      ambient.intensity=2.02+(.26*tilt);
      sun.intensity=1.79-(.73*tilt);
      fill.intensity=.73+.35*tilt;
      apertureLight.intensity=exitDoor*18;
      apertureLight.visible=!software&&exitDoor>.0001;
      lighting?.update(ambient,sun,fill,apertureLight);
      dustMaterial.uniforms.clock.value=time;
      celestial.update(state);
      const furnitureShift=(roll?.slide||0)+(roll?.fall||0);
      if(realtimeShadows && (Math.abs(angle-shadowAngle)>.04 || Math.abs(exitDoor-shadowDoor)>.08 ||
        Math.abs(furnitureShift-shadowFurnished)>.075 || (phase==='rotated'&&shadowAngle!==angle))) {
        renderer.shadowMap.needsUpdate=true;
        shadowAngle=angle;
        shadowDoor=exitDoor;
        shadowFurnished=furnitureShift;
      }
      renderer.render(scene,camera);
      // After clearing the hatch, the stars and carrier already have soft edges.
      if((state.reveal?.threshold??0)<1) resolve.draw();
    }
    celestial.prewarm(renderer);
    if(!software) {
      apertureLight.visible=true;
      renderer.compile(scene,camera);
      apertureLight.visible=false;
    }
    function dispose() {
      if(disposed) return;
      disposed=true;
      celestial.dispose();
      resolve.dispose();
      for(const thing of geometry) thing.dispose();
      for(const material of materials) material.dispose();
      const bitmaps=new Set();
      for(const tex of textures) {
        if(typeof tex.image?.close==='function') bitmaps.add(tex.image);
        tex.dispose();
      }
      for(const bitmap of bitmaps) bitmap.close();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return {resize,render,dispose,projectPoint,projectCourse:celestial.projectCourse};
  }

  return {load,create};
})();
