/* The fixed dimensions are shared with the room's ray casts and walkable planes. */
const spaceRoomScene=(()=>{
  async function load(asset) {
    const T=SpaceWorld3D;
    const models=new T.GLTFLoader();
    const images=new T.TextureLoader();
    const entries=await Promise.all([
      ...['table','chair','vase'].map(async name=>[name,(await models.loadAsync(asset('room-assets/'+name+'.glb'))).scene]),
      ...['plaster','plaster-normal','floor','floor-normal','daylight'].map(async name=>[
        name,await images.loadAsync(asset('room-assets/'+name+'.webp'))
      ])
    ]);
    return Object.fromEntries(entries);
  }

  function create(T,canvas,assets,{compact=false,title='Codex Bootcamp 201'}={}) {
    const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
    const gl=renderer.getContext();
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    const realtimeShadows=!compact&&!software;
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.04;
    renderer.shadowMap.enabled=realtimeShadows;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    const scene=new T.Scene();
    scene.background=new T.Color(0x111626);
    const camera=new T.PerspectiveCamera(compact?67:60,1,.033,105);
    const room=new T.Group();
    scene.add(room);
    let width=0,height=0,disposed=false;
    const geometry=new Set(),materials=new Set(),textures=new Set();
    const track=(store,item)=>{store.add(item);return item;};
    function standard(options) {
      if(!software) return track(materials,new T.MeshStandardMaterial(options));
      const {color,map,emissive,emissiveIntensity,side}=options;
      const simple={color:color??0xffffff};
      if(map) simple.map=map;
      if(emissive!=null) simple.emissive=emissive;
      if(emissiveIntensity!=null) simple.emissiveIntensity=emissiveIntensity;
      if(side!=null) simple.side=side;
      return track(materials,new T.MeshLambertMaterial(simple));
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
      tex.anisotropy=Math.min(compact?2:8,renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate=true;
      return tex;
    }

    const plaster=texture('plaster',{repeat:true});
    const wash=document.createElement('canvas');
    wash.width=plaster.image.width;
    wash.height=plaster.image.height;
    const washContext=wash.getContext('2d');
    washContext.drawImage(plaster.image,0,0);
    washContext.fillStyle='rgba(247,245,236,.50)';
    washContext.fillRect(0,0,wash.width,wash.height);
    plaster.image=wash;
    const plasterNormal=texture('plaster-normal',{normal:true,repeat:true});
    const tiles=texture('floor',{repeat:true});
    const tileNormal=texture('floor-normal',{normal:true,repeat:true});
    const day=texture('daylight');
    const reflection=document.createElement('canvas');
    reflection.width=128;
    reflection.height=64;
    reflection.getContext('2d').drawImage(assets.daylight.image,0,0,128,64);
    const environment=track(textures,new T.CanvasTexture(reflection));
    environment.colorSpace=T.SRGBColorSpace;
    environment.mapping=T.EquirectangularReflectionMapping;
    if(!software) scene.environment=environment;
    const wall=standard({color:0xe7ddc8,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.18,.18),roughness:.88,envMapIntensity:.30,side:T.DoubleSide});
    const ceiling=standard({color:0xe9e2d4,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.10,.10),roughness:.96,envMapIntensity:.20,side:T.DoubleSide});
    const lower=standard({color:0xb9ad96,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.13,.13),roughness:.83,envMapIntensity:.27});
    const limestone=standard({color:0xcfc2a8,map:plaster,normalMap:plasterNormal,
      normalScale:new T.Vector2(.16,.16),roughness:.76,envMapIntensity:.26});
    const stoneEdge=standard({color:0xd9cbb4,roughness:.82,envMapIntensity:.3});
    const seal=standard({color:0x958574,roughness:.79,envMapIntensity:.30});
    const darkTrim=standard({color:0x354345,roughness:.48,metalness:.28,envMapIntensity:.6});
    const bronze=standard({color:0x987443,roughness:.45,metalness:.70,envMapIntensity:.86});
    const edgeBronze=standard({color:0xccad6d,roughness:.37,metalness:.72,envMapIntensity:.98});
    const green=standard({color:0x506b65,roughness:.66,metalness:.18,envMapIntensity:.68});
    const slate=standard({color:0x465550,roughness:.67,envMapIntensity:.48});
    const pocket=standard({color:0x282928,roughness:1,envMapIntensity:.09});
    const floor=standard({color:0xead8ba,map:tiles,normalMap:tileNormal,
      normalScale:new T.Vector2(.23,.23),roughness:.68,envMapIntensity:.38});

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
    function panel(shape,material,parent,tile=2.65) {
      const data=new T.ShapeGeometry(shape,compact?12:24);
      const a=data.attributes.position,b=data.attributes.uv;
      for(let i=0;i<a.count;i++) b.setXY(i,a.getX(i)/tile,a.getY(i)/tile);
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
    panel(rectangle(new T.Shape(),-4.8,0,4.8,5.8),wall,front);
    panel(rectangle(new T.Shape(),-4.8,0,4.8,5.8),wall,rear);
    panel(rectangle(new T.Shape(),-4.05,0,4.05,5.8),wall,east);
    const westWall=rectangle(new T.Shape(),-4.05,0,4.05,5.8);
    westWall.holes.push(arch(new T.Path(),1.08,.86,3.70,4.94));
    panel(westWall,wall,west);

    for (const [wallSide,w] of [[front,9.6],[rear,9.6],[east,8.1],[west,8.1]]) {
      box(w,.098,.065,lower,0,.050,.029,wallSide);
      box(w,.014,.075,stoneEdge,0,.104,.028,wallSide);
      box(w,.104,.074,limestone,0,5.745,.025,wallSide);
      box(w,.012,.085,seal,0,5.683,.026,wallSide);
    }

    const floorFrame=new T.Group();
    floorFrame.rotation.x=-Math.PI/2;
    room.add(floorFrame);
    panel(rectangle(new T.Shape(),-4.8,-4.05,4.8,4.05),floor,floorFrame,5.30);
    const top=new T.Group();
    top.rotation.x=Math.PI/2;
    top.position.y=5.8;
    room.add(top);
    const ceilingShape=rectangle(new T.Shape(),-4.8,-4.05,4.8,4.05);
    ceilingShape.holes.push(rectangle(new T.Path(),2.45,-2.22,4.65,-.78));
    panel(ceilingShape,ceiling,top);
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
      uniforms:{day:{value:day},viewer:{value:new T.Vector3()}},
      side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec3 local;
        void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`varying vec3 local;uniform sampler2D day;uniform vec3 viewer;
        void main(){
          vec3 point=vec3(-5.36,local.y,-local.x);
          vec3 ray=normalize(point-viewer);
          vec2 uv=vec2(atan(ray.z,ray.x)/6.2831853+.5,asin(ray.y)/3.14159265+.5);
          uv.x=fract(uv.x+.39);uv.y=clamp(uv.y+.09,0.0,1.0);
          vec3 photo=texture2D(day,uv).rgb;
          gl_FragColor=vec4(mix(photo,vec3(.78,.86,.91),.13)*1.02,1.0);
          #include <colorspace_fragment>
        }`
    }));
    position(make(new T.ShapeGeometry(arch(new T.Shape(),1.08,.42,4.65,5.28),20),dayMaterial,west),0,0,-.56);

    // The original east wall becomes the second walking surface. Its joints stay in world space.
    const panelTone=standard({color:0xccc6b5,roughness:.88,envMapIntensity:.36});
    const seam=standard({color:0x9d9584,roughness:.90,envMapIntensity:.20});
    const wallMedal=standard({color:0xc7bc9d,roughness:.66,envMapIntensity:.50,side:T.DoubleSide});
    for(let row=0;row<4;row++){
      for(let col=0;col<7;col++){
        const x0=-3.90+col*1.115,y0=.14+row*1.39;
        const panelShape=rectangle(new T.Shape(),x0,y0,x0+1.104,y0+1.376);
        const geom=relief(panelShape,panelTone,.010,.004,east);
        geom.position.z=.002;
      }
    }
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

    function sketch() {
      const print=document.createElement('canvas');
      print.width=512;
      print.height=656;
      const c=print.getContext('2d');
      c.fillStyle='#e8dfcd';c.fillRect(0,0,512,656);
      c.fillStyle='#d1bb9a';c.fillRect(66,72,380,512);
      c.beginPath();c.moveTo(66,588);c.lineTo(226,437);c.lineTo(446,437);c.lineTo(446,588);c.closePath();
      c.fillStyle='#9c9b7e';c.fill();
      c.fillStyle='#a88464';c.fillRect(66,72,72,516);
      c.beginPath();c.moveTo(148,505);c.lineTo(148,361);c.bezierCurveTo(148,210,385,210,385,361);
      c.lineTo(385,505);c.closePath();c.fillStyle='#68736d';c.fill();
      c.beginPath();c.moveTo(174,506);c.lineTo(174,369);c.bezierCurveTo(174,238,360,238,360,369);
      c.lineTo(360,506);c.closePath();c.fillStyle='#bdab89';c.fill();
      c.strokeStyle='#887a66';c.lineWidth=1.7;
      for(let i=0;i<12;i++){
        c.beginPath();c.moveTo(190+i*11,443);c.lineTo(110+i*33,573);c.stroke();
      }
      c.fillStyle='#eee8d9';c.beginPath();c.arc(323,170,42,0,Math.PI*2);c.fill();
      const map=track(textures,new T.CanvasTexture(print));
      map.colorSpace=T.SRGBColorSpace;
      return map;
    }
    const picture=frame(-2.94,2.77,-4.011);
    const printMap=sketch();
    const printMat=standard({map:printMap,roughness:.83,envMapIntensity:.3});
    box(.97,1.23,.036,darkTrim,0,0,.0,picture);
    box(.918,1.178,.036,bronze,0,0,.009,picture);
    box(.893,1.152,.014,stoneEdge,0,0,.029,picture);
    const print=make(new T.PlaneGeometry(.814,1.046),printMat,picture);
    print.position.z=.040;

    // The lock and handle sit on the hinged face of the tiny real door.
    const little=frame(1.35,0,-4.029);
    position(relief(arch(new T.Shape(),0,.012,.657,.675),pocket,.014,.008,little),0,0,0);
    position(archBorder(0,.009,.704,.692,.050,limestone,.044,.008,little),0,0,.004);
    position(archBorder(0,.044,.602,.644,.031,bronze,.042,.006,little),0,0,.013);
    position(relief(arch(new T.Shape(),0,.054,.548,.600),pocket,.017,0,little),0,0,.000);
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

    function fitModel(template,size,x,y,z,rotation=0) {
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
        if(software) {
          const original=node.material;
          node.material=track(materials,new T.MeshLambertMaterial({color:original.color,map:original.map,side:original.side}));
        }
        node.castShadow=true;
        node.receiveShadow=true;
      });
      room.add(place);
      return place;
    }
    const table=fitModel(assets.table,[1.74,.8,1.12],-1.95,0,-1.07);
    const chair=fitModel(assets.chair,[.565,.97,.790],-3.145,0,-1.08,Math.PI/2);
    const vase=fitModel(assets.vase,[.136,.245,.142],-2.36,.802,-1.398);
    function book(x,z,w,d,h,color,rotation=0) {
      const group=new T.Group();
      room.add(group);
      group.position.set(x,.8+h/2,z);
      group.rotation.y=rotation;
      const cover=standard({color,roughness:.79,envMapIntensity:.31});
      const paper=standard({color:0xd7c6a4,roughness:.94,envMapIntensity:.27});
      box(w-.012,h-.008,d-.010,paper,.005,0,0,group);
      for(const side of [-1,1]) box(w,.007,d,cover,0,side*h/2,0,group);
      box(.018,h+.007,d+.002,cover,-w/2,0,0,group);
      for(const side of [-1,1]) box(.005,h+.009,.023,bronze,-w/2-.010,0,side*d*.369,group);
      return group;
    }
    const journal=book(-1.93,-1.375,.291,.337,.045,0x755b49,.16);
    const linen=book(-2.35,-.86,.190,.237,.026,0x7d8b78,-.12);

    function shadowMapping() {
      const cel=document.createElement('canvas');
      cel.width=128;
      cel.height=128;
      const context=cel.getContext('2d');
      const gradient=context.createRadialGradient(64,64,7,64,64,64);
      gradient.addColorStop(0,'rgba(45,34,24,.36)');
      gradient.addColorStop(.50,'rgba(45,34,24,.23)');
      gradient.addColorStop(1,'rgba(45,34,24,0)');
      context.fillStyle=gradient;context.fillRect(0,0,128,128);
      const tex=track(textures,new T.CanvasTexture(cel));
      tex.colorSpace=T.SRGBColorSpace;
      return tex;
    }
    const soft=shadowMapping();
    const bounce=track(materials,new T.MeshBasicMaterial({map:soft,transparent:true,
      opacity:compact?.87:.52,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
    function contact(x,y,z,w,h,parent=room) {
      const mesh=make(new T.PlaneGeometry(w,h),bounce,parent);
      mesh.position.set(x,y,z);
      mesh.rotation.x=-Math.PI/2;
      return mesh;
    }
    contact(-1.93,.002,-1.074,2.18,1.60);
    contact(-3.12,.003,-1.074,.92,1.06);
    contact(-2.36,.803,-1.398,.37,.36);
    for(const x of [-2.66,-1.29]) {
      for(const z of [-1.48,-.64]) contact(x,.004,z,.35,.37);
    }

    // Warm sky light and one directional key. Rasterized window streaks keep the mobile shadows soft.
    const ambient=new T.HemisphereLight(0xfff5df,0xa3a2a1,2.10);
    room.add(ambient);
    const sun=new T.DirectionalLight(0xffe1b2,2.1);
    sun.position.set(-8.1,8.7,2.3);
    sun.target.position.set(.25,0,-.6);
    sun.castShadow=realtimeShadows;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-8,right:8,top:7,bottom:-7,near:3,far:22});
    sun.shadow.bias=-.00026;
    sun.shadow.normalBias=.018;
    sun.shadow.radius=4;
    room.add(sun,sun.target);
    const fill=new T.DirectionalLight(0xd6e9f6,.49);
    fill.position.set(3.5,4.3,-1.0);
    fill.target.position.set(-.2,.34,0);
    room.add(fill,fill.target);
    const apertureLight=new T.PointLight(0xc3e8ff,0,6,1.9);
    apertureLight.position.set(3.52,5.51,-1.52);
    room.add(apertureLight);

    function windowSpill() {
      const texCanvas=document.createElement('canvas');
      texCanvas.width=512;texCanvas.height=512;
      const ctx=texCanvas.getContext('2d');
      ctx.filter='blur(8px)';
      ctx.beginPath();
      ctx.moveTo(86,446);ctx.lineTo(426,446);ctx.lineTo(426,237);
      ctx.arc(256,237,170,0,Math.PI,true);ctx.closePath();
      ctx.fillStyle='#ffdf9c';ctx.fill();
      ctx.globalCompositeOperation='destination-out';
      for(const x of [174,251,329])ctx.fillRect(x,58,10,400);
      for(const y of [236,335])ctx.fillRect(74,y,363,10);
      const texture=track(textures,new T.CanvasTexture(texCanvas));
      texture.colorSpace=T.SRGBColorSpace;
      const glow=track(materials,new T.MeshBasicMaterial({map:texture,transparent:true,
        opacity:.32,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));
      const plane=new T.PlaneGeometry(6,5);
      const verts=plane.attributes.position,uv=plane.attributes.uv;
      for(let i=0;i<verts.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        const tall=.63+v*5.07;
        verts.setXYZ(i,-4.8+tall*1.19,.006,-3.69+4.89*u-tall*.34);
      }
      plane.computeVertexNormals();
      glow.side=T.DoubleSide;
      make(plane,glow);
    }
    windowSpill();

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
    const key=make(keyGeo,edgeBronze);
    const keyShade=track(materials,new T.MeshBasicMaterial({color:0xc1965a,transparent:true,
      opacity:.36,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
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

    const nebula=track(materials,new T.ShaderMaterial({
      side:T.BackSide,toneMapped:false,depthWrite:false,
      vertexShader:`varying vec3 sky;void main(){
        sky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 sky;
        float hash(vec3 a){return fract(sin(dot(a,vec3(112.7,67.5,80.2)))*39587.41);}
        float mist(vec3 pos){
          vec3 f=fract(pos),p=floor(pos); f=f*f*(3.-2.*f);
          return mix(mix(mix(hash(p),hash(p+vec3(1,0,0)),f.x),mix(hash(p+vec3(0,1,0)),
            hash(p+vec3(1,1,0)),f.x),f.y),mix(mix(hash(p+vec3(0,0,1)),hash(p+vec3(1,0,1)),f.x),
            mix(hash(p+vec3(0,1,1)),hash(p+vec3(1,1,1)),f.x),f.y),f.z);
        }
        void main(){
          vec3 p=normalize(sky);
          float arch=dot(p,normalize(vec3(.3,.23,-.78)));
          float band=exp(-11.*abs(arch+.14));
          float cloud=.62*mist(p*8.)+.38*mist(p*21.);
          cloud=pow(cloud*band+.025,1.22);
          vec3 base=vec3(.003,.009,.023)+vec3(.015,.017,.036)*max(.0,p.z);
          vec3 blue=vec3(.092,.157,.289)*cloud;
          vec3 plum=vec3(.128,.063,.163)*cloud*max(.0,p.x+.22);
          gl_FragColor=vec4(base+blue+plum,1.);
          #include <colorspace_fragment>
        }`
    }));
    const dome=make(new T.SphereGeometry(69,26,13),nebula,scene);
    dome.renderOrder=20;
    let seed=572;
    function random(){
      seed=(1664525*seed+1013904223)>>>0;
      return seed/4294967296;
    }
    function stars(number){
      const positions=[],sizes=[],shades=[];
      const c=new T.Color();
      for(let i=0;i<number;i++){
        const angle=2*Math.PI*random(), z=2*random()-1;
        const radial=Math.sqrt(1-z*z);
        const distance=37+28*random();
        positions.push(distance*radial*Math.cos(angle),distance*z,distance*radial*Math.sin(angle));
        sizes.push(.88+4.18*Math.pow(random(),6));
        c.setHSL(.51+random()*.15,.15+random()*.25,.55+random()*.42);
        shades.push(c.r,c.g,c.b);
      }
      const meshGeometry=track(geometry,new T.BufferGeometry());
      meshGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      meshGeometry.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
      meshGeometry.setAttribute('tint',new T.Float32BufferAttribute(shades,3));
      const material=track(materials,new T.ShaderMaterial({
        transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,
        uniforms:{ratio:{value:1}},
        vertexShader:`attribute float size;attribute vec3 tint;uniform float ratio;varying vec3 light;
          void main(){ light=tint;gl_PointSize=ratio*size;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec3 light;void main(){
          float r=length(gl_PointCoord-.5);float a=pow(max(0.,1.-r*2.),1.6);
          gl_FragColor=vec4(light,a*.88);
          #include <colorspace_fragment>
        }`
      }));
      const pointCloud=new T.Points(meshGeometry,material);
      scene.add(pointCloud);
      return pointCloud;
    }
    const starCloud=stars(compact?1370:2270);
    const starMaterial=starCloud.material;

    function courseLight() {
      const canvas=document.createElement('canvas');
      canvas.width=640;
      canvas.height=compact?520:384;
      const c=canvas.getContext('2d');
      const x=34,y=30,w=canvas.width-2*x,h=canvas.height-2*y;
      c.beginPath();
      c.roundRect(x,y,w,h,13);
      c.shadowColor='#91c6ff';
      c.shadowBlur=21;
      c.fillStyle='#102441';
      c.fill();
      c.shadowBlur=0;
      const colors=c.createLinearGradient(x,y,x+w,y+h);
      colors.addColorStop(0,'#314d6c');
      colors.addColorStop(.56,'#101b31');
      colors.addColorStop(1,'#1c3455');
      c.fillStyle=colors;
      c.fill();
      c.strokeStyle='#b6e3fb';
      c.lineWidth=2.5;
      c.stroke();
      c.strokeStyle='#91b9d687';
      c.beginPath();
      c.moveTo(x+35,y+53);
      c.lineTo(x+w-35,y+53);
      c.moveTo(x+35,y+h-46);
      c.lineTo(x+w-35,y+h-46);
      c.stroke();
      c.fillStyle='#f0f9ff';
      c.font='700 48px Georgia';
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillText(title,canvas.width/2,canvas.height/2,w-48);
      const texture=track(textures,new T.CanvasTexture(canvas));
      texture.colorSpace=T.SRGBColorSpace;
      const light=track(materials,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
      const plaque=make(new T.PlaneGeometry(compact?1.78:2.40,compact?1.63:1.44),light);
      plaque.position.set(3.18,9.22,-1.50);
      const basis=new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0));
      plaque.quaternion.setFromRotationMatrix(basis);
      plaque.renderOrder=30;
      return plaque;
    }
    const plaque=courseLight();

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

    function batchArchitecture() {
      room.updateMatrixWorld(true);
      const batches=new Map();
      for (const wallSide of [front,rear,east,west,top,floorFrame]) {
        wallSide.traverse(mesh=>{
          if(!mesh.isMesh || mesh.material.transparent || mesh.material.isShaderMaterial || Array.isArray(mesh.material)) return;
          for(let part=mesh.parent;part!==room;part=part.parent) {
            if(part===hinge||part===miniature) return;
          }
          const layout=Object.keys(mesh.geometry.attributes).sort().join(',');
          const id=[mesh.material.uuid,mesh.castShadow,mesh.receiveShadow,layout].join('|');
          if(!batches.has(id)) batches.set(id,[]);
          batches.get(id).push(mesh);
        });
      }
      for(const meshes of batches.values()) {
        if(meshes.length<2) continue;
        const pieces=meshes.map(mesh=>{
          const data=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
          return data.applyMatrix4(mesh.matrixWorld);
        });
        const combined=T.mergeGeometries(pieces);
        pieces.forEach(data=>data.dispose());
        if(!combined) continue;
        const prior=meshes[0];
        const mesh=make(combined,prior.material);
        mesh.castShadow=prior.castShadow;
        mesh.receiveShadow=prior.receiveShadow;
        meshes.forEach(item=>item.removeFromParent());
      }
    }
    batchArchitecture();

    const localEye=new T.Vector3(),view=new T.Vector3(),up=new T.Vector3();
    function resize() {
      const nextWidth=canvas.clientWidth||innerWidth;
      const nextHeight=canvas.clientHeight||innerHeight;
      if(nextWidth===width&&nextHeight===height) return;
      width=nextWidth;height=nextHeight;
      const limit=software?350000:compact?860000:1710000;
      const dpr=Math.min(devicePixelRatio||1,compact?1.32:1.60,Math.sqrt(limit/(width*height)));
      renderer.setPixelRatio(Math.max(.46,dpr));
      renderer.setSize(width,height,false);
      starMaterial.uniforms.ratio.value=dpr;
      dustMaterial.uniforms.dpr.value=dpr;
      camera.aspect=width/height;
      camera.fov=compact?Math.min(88,Math.max(66,2*Math.atan(Math.tan(23*Math.PI/180)/camera.aspect)*180/Math.PI)):60;
      camera.updateProjectionMatrix();
    }
    function render(state) {
      if(disposed) return;
      resize();
      const {angle=0,eye,forward,up:normal,key:held,time=0,smallDoor=0,exitDoor=0,phase,phaseTime=0}=state;
      room.rotation.z=angle;
      room.updateMatrixWorld(true);
      localEye.fromArray(eye);
      dayMaterial.uniforms.viewer.value.copy(localEye);
      camera.position.copy(localEye).applyMatrix4(room.matrixWorld);
      view.fromArray(forward).transformDirection(room.matrixWorld);
      up.fromArray(normal).transformDirection(room.matrixWorld);
      camera.up.copy(up);
      camera.lookAt(view.add(camera.position));
      camera.updateMatrixWorld(true);
      miniature.rotation.y=-1.30*smallDoor;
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
          key.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(zAxis,miniature.rotation.y));
        }
      } else key.visible=false;
      const dest=held?.destination;
      ghost.visible=!!(held?.held&&dest?.position&&dest.length>0);
      if(ghost.visible) {
        placeKey(ghost,dest);
        ghost.position.addScaledVector(zAxis,.011);
        keyShade.color.set(held.fit||dest.fit?0x70c9a1:0xc69958);
        keyShade.opacity=(held.fit||dest.fit) ? .54 : .31;
      }
      const tilt=Math.min(1,Math.abs(angle)/1.571);
      const wave=Math.sin(tilt*Math.PI);
      chair.rotation.y=wave*.081;
      chair.position.z=-1.08+wave*.067;
      vase.rotation.z=wave*.045;
      table.rotation.y=wave*.005;
      journal.position.z=-1.375-wave*.016;
      linen.rotation.y=-.12+wave*.031;
      ambient.intensity=2.10+(tilt*.13);
      apertureLight.intensity=exitDoor*16;
      dome.visible=starCloud.visible=exitDoor>.015;
      plaque.visible=phase==='reveal'&&exitDoor>.28;
      plaque.material.opacity=Math.min(1,exitDoor*.92)*(1-Math.max(0,phaseTime-2.17)/.52);
      dustMaterial.uniforms.clock.value=time;
      renderer.shadowMap.autoUpdate=realtimeShadows&&phase==='turn';
      if(realtimeShadows&&angle!==render.angle) renderer.shadowMap.needsUpdate=true;
      render.angle=angle;
      renderer.render(scene,camera);
    }
    function dispose() {
      if(disposed) return;
      disposed=true;
      for(const thing of geometry) thing.dispose();
      for(const material of materials) material.dispose();
      for(const tex of textures) tex.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return {resize,render,dispose};
  }

  return {load,create};
})();
