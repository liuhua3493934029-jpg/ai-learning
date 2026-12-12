const spaceRoomCelestial=(()=>{
  const clamp=value=>Math.min(1,Math.max(0,value));
  const mix=(from,to,weight)=>from+(to-from)*weight;
  const ease=(from,to,value)=>{
    const t=clamp((value-from)/(to-from));
    return t*t*(3-2*t);
  };

  function create(T,{scene,room,camera,assets,compact}) {
    const exterior=new T.Group();
    const carrier=new T.Group();
    const display=new T.Group();
    scene.add(exterior);
    room.add(carrier);
    carrier.add(display);
    const geometries=new Set(),materials=new Set(),textures=new Set();
    function mesh(data,material,parent) {
      geometries.add(data);
      materials.add(material);
      const object=new T.Mesh(data,material);
      parent.add(object);
      return object;
    }
    function texture(name) {
      const map=assets[name].clone();
      map.colorSpace=T.SRGBColorSpace;
      map.needsUpdate=true;
      textures.add(map);
      return map;
    }

    const nebula=texture('nebula');
    const dome=mesh(new T.SphereGeometry(153,32,20),new T.MeshBasicMaterial({
      map:nebula,color:0x8bacc8,side:T.BackSide,toneMapped:false,depthWrite:false
    }),exterior);
    dome.renderOrder=-10;
    dome.rotation.y=.14;

    let seed=3542;
    function random() {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    }
    const pointRatio={value:1};
    const starMaterial=new T.ShaderMaterial({
      uniforms:{pointRatio},transparent:true,toneMapped:false,depthWrite:false,
      blending:T.AdditiveBlending,
      vertexShader:`
        attribute float diameter;
        attribute vec3 tint;
        uniform float pointRatio;
        varying vec3 glow;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          glow=tint;
          gl_PointSize=diameter*pointRatio*clamp(46./-view.z,.65,1.35);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec3 glow;
        void main(){
          vec2 point=gl_PointCoord-.5;
          float distance=length(point);
          float core=exp(-29.*distance*distance)*(1.-smoothstep(.29,.48,distance));
          gl_FragColor=vec4(glow,core);
          #include <colorspace_fragment>
        }`
    });
    materials.add(starMaterial);
    function starField(number,nearDistance,farDistance,sparse) {
      const positions=[],diameters=[],tints=[];
      const color=new T.Color();
      function star(x,y,z,diameter,brightness) {
        positions.push(x,y,z);
        diameters.push(diameter);
        color.setHSL(.49+.17*random(),.12+.27*random(),brightness);
        tints.push(color.r,color.g,color.b);
      }
      for(let i=0;i<number;i++) {
        const azimuth=2*Math.PI*random(),y=2*random()-1;
        const radius=Math.sqrt(1-y*y),distance=mix(nearDistance,farDistance,random());
        const size=.95+(sparse?3.5:1.8)*Math.pow(random(),8);
        star(distance*radius*Math.cos(azimuth),distance*y,distance*radius*Math.sin(azimuth),size,
          (sparse?.43:.28)+.49*random());
      }
      if(!sparse) {
        // A dispersed star stream also occupies a volume, including the few bright points at its edge.
        for(let i=0;i<(compact?180:310);i++) {
          const x=mix(65,137,random()),z=mix(-45,113,random());
          const y=23+.27*z+(random()+random()-1)*43;
          star(x,y,z,.91+1.9*Math.pow(random(),6),.32+.40*random());
        }
        star(101,26,44,4.9,.95);
        star(79,13,34,3.8,.87);
        star(96,-14,24,3.69,.89);
        star(112,12,-47,3.8,.84);
        star(82,36,-14,3.8,.87);
        star(94,57,10,2.9,.89);
        star(118,-38,49,3.4,.83);
      }
      const data=new T.BufferGeometry();
      geometries.add(data);
      data.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      data.setAttribute('diameter',new T.Float32BufferAttribute(diameters,1));
      data.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
      const stars=new T.Points(data,starMaterial);
      stars.renderOrder=6;
      exterior.add(stars);
    }
    starField(compact?270:475,16,59,true);
    starField(compact?1000:1660,68,143,false);

    const orbitalColor=texture('sky-orbit');
    const light=new T.Vector3(-.12,.61,-.78).normalize();
    const planet=new T.Vector3(42,-13.65,-15.10);
    const radius=8.4;
    const globe=mesh(new T.SphereGeometry(radius,compact?40:56,30),new T.ShaderMaterial({
      toneMapped:false,uniforms:{albedo:{value:orbitalColor},light:{value:light}},
      vertexShader:`
        varying vec2 mapPoint;
        varying vec3 normalWorld;
        varying vec3 world;
        void main(){
          mapPoint=uv;
          normalWorld=normalize(mat3(modelMatrix)*normal);
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform sampler2D albedo;
        uniform vec3 light;
        varying vec2 mapPoint;
        varying vec3 normalWorld;
        varying vec3 world;
        void main(){
          vec3 n=normalize(normalWorld);
          vec3 sight=normalize(cameraPosition-world);
          float sun=dot(n,light);
          float horizon=1.-max(0.,dot(n,sight));
          float day=smoothstep(-.055,.35,sun);
          float sky=day*pow(horizon,2.8);
          vec3 clouds=texture2D(albedo,mapPoint).rgb;
          vec3 night=vec3(.0034,.0065,.0135)+clouds*.13;
          vec3 banding=clouds*(.11+1.35*max(0.,sun))+.028*day*vec3(.44,.70,1.);
          vec3 atmosphere=sky*mix(vec3(.053,.23,.43),vec3(.19,.37,.43),max(0.,sun));
          gl_FragColor=vec4(night+banding+atmosphere,1.);
          #include <colorspace_fragment>
        }`
    }),exterior);
    globe.position.copy(planet);
    globe.rotation.set(.29,.38,-.42);

    const ringNormal=new T.Vector3(.23,.88,-.42).normalize();
    const rings=mesh(new T.RingGeometry(radius*1.19,radius*1.79,compact?62:96),new T.ShaderMaterial({
      toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{sun:{value:light},center:{value:planet},radius:{value:radius}},
      vertexShader:`
        varying vec2 physical;
        varying vec3 world;
        void main(){
          physical=position.xy;
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform vec3 sun;
        uniform vec3 center;
        uniform float radius;
        varying vec2 physical;
        varying vec3 world;
        void main(){
          float r=length(physical)/radius;
          float band=(r-1.19)/.60;
          float rim=smoothstep(0.,.09,band)*(1.-smoothstep(.84,1.,band));
          float split=1.-.91*(1.-smoothstep(.012,.047,abs(band-.51)));
          float footprint=fwidth(r);
          float strata=.55+.18*sin(r*77.)
            +.09*sin(r*222.)*(1.-smoothstep(1.,3.,footprint*222.))
            +.08*sin(r*405.)*(1.-smoothstep(1.,3.,footprint*405.));
          vec3 arm=world-center;
          float along=dot(sun,arm);
          float inShadow=(1.-smoothstep(.88,1.12,length(arm-sun*along)/radius))
            *(1.-smoothstep(-.1,.1,along));
          vec3 silk=mix(vec3(.19,.33,.42),vec3(.51,.44,.33),.5+.5*sin(band*8.2));
          gl_FragColor=vec4(silk,rim*split*strata*(1.-.82*inShadow));
          #include <colorspace_fragment>
        }`
    }),exterior);
    rings.position.copy(planet);
    rings.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),ringNormal);
    rings.renderOrder=7;

    // A discrete inner satellite helps distinguish the far sky from the volume immediately beyond the door.
    const moon=mesh(new T.SphereGeometry(1.31,23,15),new T.ShaderMaterial({
      toneMapped:false,uniforms:{sun:{value:light}},
      vertexShader:`
        varying vec3 direction;
        void main(){
          direction=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform vec3 sun;
        varying vec3 direction;
        void main(){
          vec3 n=normalize(direction);
          float grey=smoothstep(-.04,.60,dot(n,sun));
          float patches=.86+.06*sin(n.x*44.+n.y*17.)+.06*cos(n.y*27.+n.z*52.);
          gl_FragColor=vec4((vec3(.009,.015,.025)+vec3(.32,.42,.43)*patches*grey),1.);
          #include <colorspace_fragment>
        }`
    }),exterior);
    moon.position.set(45,12.2,10.1);

    const plateCorners=[
      [-.582,-.447],[-.515,-.56],[.438,-.56],[.578,-.444],
      [.578,.445],[.488,.56],[-.459,.56],[-.582,.427]
    ];
    const shell=new T.Shape();
    plateCorners.forEach(([x,y],i)=>i?shell.lineTo(x,y):shell.moveTo(x,y));
    shell.closePath();
    const plate=mesh(new T.ShapeGeometry(shell),new T.ShaderMaterial({
      toneMapped:false,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      uniforms:{strength:{value:0},scanHeight:{value:0}},
      vertexShader:`
        varying vec2 positionOnPlate;
        void main(){positionOnPlate=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        uniform float strength;
        uniform float scanHeight;
        varying vec2 positionOnPlate;
        void main(){
          vec2 p=positionOnPlate;
          float angle=pow(max(0.,1.-abs((p.x-.08)*1.7+(p.y+.16)*.82)),2.5);
          float edge=smoothstep(.38,.55,max(abs(p.x),abs(p.y)));
          float line=1.-smoothstep(.002,.023,abs(p.y-scanHeight));
          vec3 glass=mix(vec3(.006,.018,.034),vec3(.018,.058,.091),angle);
          glass+=vec3(.033,.085,.122)*edge*.6;
          gl_FragColor=vec4(glass+.16*line*vec3(.13,.35,.45)*step(-.55,scanHeight),strength);
          #include <colorspace_fragment>
        }`
    }),display);
    plate.renderOrder=26;

    function ribbon(paths,width,z,color,order) {
      const vertices=[];
      paths.forEach(path=>{
        for(let j=1;j<path.length;j++){
          const [ax,ay]=path[j-1], [bx,by]=path[j];
          const span=Math.hypot(ax-bx,ay-by),dx=(ay-by)*width*.5/span,dy=(bx-ax)*width*.5/span;
          vertices.push(
            ax+dx,ay+dy,z,ax-dx,ay-dy,z,bx+dx,by+dy,z,
            ax-dx,ay-dy,z,bx-dx,by-dy,z,bx+dx,by+dy,z
          );
        }
      });
      const data=new T.BufferGeometry();
      data.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      const edge=mesh(data,new T.MeshBasicMaterial({
        color,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,forceSinglePass:true
      }),display);
      edge.renderOrder=order;
      return edge;
    }
    const closedEdge=[...plateCorners,plateCorners[0]];
    const backRail=ribbon([closedEdge],.008,-.121,0x4b88a9,25);
    const edgeRail=ribbon([closedEdge],.0029,.003,0x8cc3dc,27);
    const cornerRails=ribbon([
      [[-.561,.282],[-.561,.425],[-.450,.535],[-.278,.535]],
      [[.321,.533],[.486,.533],[.548,.453],[.548,.326]],
      [[-.560,-.375],[-.560,-.445],[-.503,-.538],[-.330,-.538]],
      [[.302,-.537],[.434,-.537],[.557,-.427],[.557,-.304]],
      [[-.547,.184],[-.547,-.257]],[[-.530,-.060],[-.530,-.132]],
      [[.552,.255],[.552,.110]],[[.552,-.106],[.552,-.238]],
      [[-.123,.532],[.105,.532]],[[.164,.532],[.201,.532]],
      [[-.085,-.534],[.074,-.534]]
    ],.0088,.018,0xa3d1e3,28);
    const accents=ribbon([
      [[-.296,.535],[-.246,.535]],[[.557,-.287],[.557,-.241]],
      [[-.225,-.538],[-.177,-.538]],[[.142,.532],[.153,.532]]
    ],.0102,.024,0xf0cc91,29);
    const detailPaths=[
      [[-.493,.501],[-.412,.501],[-.393,.519]],
      [[.399,-.515],[.457,-.515],[.477,-.496]],
      [[-.508,-.418],[-.487,-.440]],
      [[.500,.388],[.524,.370]]
    ];
    if(!compact) {
      for(let i=0;i<9;i++){
        const y=.23-i*.029;
        detailPaths.push([[-.586,y],[-.598-(i%4===0?.005:0),y]]);
      }
    }
    for(let i=0;i<15;i++){
      const x=.26-i*.035;
      detailPaths.push([[x,-.582],[x,-.597-(i%5===0?.013:0)]]);
    }
    const details=ribbon(detailPaths,.0027,-.027,0x88b7ce,29);
    const scanner=ribbon([[[-.46,0],[.46,0]]],.0023,.009,0xbfe7ed,28);

    const base=new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0))
    );
    const tilt=new T.Quaternion(),tiltAngles=new T.Euler();
    const corners=[
      new T.Vector3(-.5,.5,0),new T.Vector3(.5,.5,0),
      new T.Vector3(.5,-.5,0),new T.Vector3(-.5,-.5,0)
    ];
    const projected=new T.Vector3();
    let aspect=1,portrait=false,readerOpacity=0,surfaceAlpha=0;
    exterior.visible=carrier.visible=false;

    function resize(width,height,dpr) {
      aspect=width/Math.max(1,height);
      pointRatio.value=Math.max(.64,dpr);
      portrait=aspect<.92;
      display.scale.x=portrait?.91:1;
      planet.set(42,portrait?-27:-13.65,portrait?-8.65:-15.10);
      globe.position.copy(planet);
      rings.position.copy(planet);
      moon.position.set(45,portrait?24.6:12.2,portrait?7.5:10.1);
    }
    function update({phase,phaseTime=0,exitDoor=0,reveal}) {
      const reading=phase==='reading';
      exterior.visible=exitDoor>.009||reading;
      carrier.visible=(phase==='reveal'&&exitDoor>.13)||reading;
      if(!carrier.visible) {
        readerOpacity=0;
        return;
      }
      const threshold=reading?1:reveal?.threshold??ease(1.13,1.63,phaseTime);
      const approach=reading?1:reveal?.approach??clamp((phaseTime-1.17)/1.88);
      const travel=ease(0,1,approach);
      const assembly=ease(.13,.86,exitDoor);
      const visibleHeight=4.48*Math.tan(camera.fov*Math.PI/360);
      const open=mix(.64,1,travel);
      carrier.position.set(mix(3.35,3.18,travel),mix(9.78,9.34,travel),mix(-1.72,-1.50,travel));
      tiltAngles.set(mix(-.13,0,travel),mix(.29,0,travel),mix(-.045,0,travel));
      carrier.quaternion.copy(base).multiply(tilt.setFromEuler(tiltAngles));
      carrier.scale.set(visibleHeight*aspect*(portrait?.90:.55)*open,
        visibleHeight*(portrait?.66:.56)*open,1);
      carrier.updateWorldMatrix(true,false);
      readerOpacity=ease(.19,.84,approach)*ease(.28,.96,threshold);
      surfaceAlpha=assembly*mix(.35,.89,travel);
      plate.material.uniforms.strength.value=surfaceAlpha;
      plate.material.uniforms.scanHeight.value=mix(-.68,.57,clamp(approach*1.9));
      scanner.position.y=plate.material.uniforms.scanHeight.value;
      scanner.material.opacity=.71*assembly*(1-ease(.34,.53,approach))*ease(-.59,-.45,scanner.position.y);
      scanner.visible=scanner.material.opacity>.008;
      backRail.material.opacity=assembly*.42;
      edgeRail.material.opacity=assembly*.72;
      cornerRails.material.opacity=assembly*.84;
      accents.material.opacity=assembly*.77;
      details.material.opacity=assembly*.49;
    }

    function projectCourse() {
      if(!carrier.visible||readerOpacity<=0) return null;
      const points=[];
      for(const corner of corners) {
        projected.copy(corner).applyMatrix4(carrier.matrixWorld).project(camera);
        if(projected.z< -1||projected.z>1) return null;
        points.push({x:(projected.x+1)/2,y:(1-projected.y)/2});
      }
      const x=Math.min(...points.map(point=>point.x)),y=Math.min(...points.map(point=>point.y));
      return {points,x,y,width:Math.max(...points.map(point=>point.x))-x,
        height:Math.max(...points.map(point=>point.y))-y,opacity:readerOpacity,surfaceAlpha};
    }

    function prewarm(renderer) {
      const wasExterior=exterior.visible,wasCarrier=carrier.visible;
      exterior.visible=carrier.visible=true;
      renderer.initTexture(nebula);
      renderer.initTexture(orbitalColor);
      renderer.compile(scene,camera);
      exterior.visible=wasExterior;
      carrier.visible=wasCarrier;
    }
    function dispose() {
      exterior.removeFromParent();
      carrier.removeFromParent();
      for(const data of geometries) data.dispose();
      for(const material of materials) material.dispose();
      for(const owned of textures) owned.dispose();
    }
    return {update,resize,projectCourse,prewarm,dispose};
  }

  return {create};
})();
