/* Space: native course scrolling sets the camera and typography on the same frame. */
(() => {
  'use strict';
  const root = document.documentElement;
  const canvas = document.getElementById('space-canvas');
  const library = document.getElementById('learning-library');
  const courseRoot = document.getElementById('courses');
  const endpoint = document.getElementById('space-end');
  const backup = document.getElementById('backup');
  const story = document.querySelector('.space-story');
  const courseNav = document.querySelector('.space-course-nav');
  const courseSlider = document.getElementById('space-route');
  const flightStatus = document.getElementById('space-flight');
  const flightStage = document.getElementById('space-flight-stage');
  const flightLeg = document.getElementById('space-flight-leg');
  const resumeLink = document.getElementById('space-resume');
  const positionLabel = document.getElementById('space-course-position');
  const previousCourse = document.getElementById('space-prev');
  const nextCourse = document.getElementById('space-next');
  const choices = [...document.querySelectorAll('[data-theme-choice]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = 'ai_learning_visual_theme';
  const worldByCourse = new Map(courses.map((course, index) => [course.id, index + 1]));
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
  const mix = (a, b, weight) => a + (b - a) * weight;
  const smooth = (low, high, value) => {
    const t = clamp((value - low) / (high - low));
    return t * t * (3 - 2 * t);
  };

  let active = false, currentTheme = null, retainedCourseId = null;
  let restoreFrame = 0, pendingAnchor = null, anchoringState = null;
  let entries = [], worlds = [], styledCards = [], currentCard = null, currentIndex = -1, requestedIndex = null;
  let navigation = null;
  let viewWidth = innerWidth, viewHeight = innerHeight, closingAnchor = 1, layoutDirty = true;
  let progress = -1, frame = 0, graphicsFrame = 0, projectCopy = false;
  let flightDirection = 1;
  let gl, graphics;
  let contextLost = false, renderDirty = true, lastDraw = 0;
  let quality = 1, flightQuality = 1, drawingFlight = false, profileFrame = 0, detailTimer = 0, profiled = false;
  let pointerX = 0, pointerY = 0, lookX = 0, lookY = 0;

  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position;
      gl_Position = vec4(position, 0., 1.);
    }`;

  // The three maps store expensive terrain, cloud and dust detail before interactive drawing.
  const bakeFragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D noiseMap;
    uniform float mode;

    float noise(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f*f*(3.-2.*f);
      vec2 lattice = i.xy + vec2(37., 17.)*i.z + f.xy + .5;
      return mix(texture2D(noiseMap, lattice/256.).r,
                 texture2D(noiseMap, (lattice+vec2(37.,17.))/256.).r, f.z);
    }
    float fbm(vec3 p) {
      float sum = 0., weight = .5;
      for (int i=0; i<5; i++) {
        sum += weight*noise(p);
        p = p*2.04+vec3(7.3, 1.7, 4.6);
        weight *= .5;
      }
      return sum;
    }
    float sq(float value) { return value*value; }
    vec3 hash3(float p) {
      return fract(sin(vec3(p*61.31+4.1, p*37.77+7.2, p*19.51+1.3))*4375.541);
    }
    void main() {
      vec2 st = uv*.5+.5;
      float lon = (st.x-.5)*6.2831853, lat = (st.y-.5)*3.1415927;
      vec3 n = vec3(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon));
      if (mode > 1.5) {
        // Octahedral coordinates keep the interactive sky pass to one texture sample.
        n = vec3(uv,1.-abs(uv.x)-abs(uv.y));
        if (n.z < 0.) n.xy=(1.-abs(n.yx))*sign(n.xy);
        n=normalize(n);
      }
      vec3 warp = vec3(fbm(n*2.5), fbm(n*2.5+8.4), fbm(n*2.5-6.1))-.48;
      if (mode < .5) {
        float land = fbm(n*4.4+warp*3.6);
        float strata = fbm(n*19.+warp*2.7);
        float ridges = 1.-abs(2.*strata-1.);
        float mineral = mix(noise(n*137.), noise(n*65.), .62);
        float cloud = fbm(n*8.5+warp*8.2+vec3(11.,2.,5.));
        float wisps = fbm(n*vec3(14.,37.,14.)+warp*7.);
        float clouds = smoothstep(.445,.68,cloud*.73+wisps*.27);
        gl_FragColor = vec4(land, ridges*ridges*.62+mineral*.38, clouds, mineral);
      } else if (mode < 1.5) {
        float crater = .52;
        for (int i=0; i<24; i++) {
          vec3 seed = hash3(float(i)+1.);
          vec3 center = normalize(seed-.5);
          float radius = mix(.039,.20,seed.y*seed.y);
          float d = length(n-center)/radius;
          crater -= (1.-smoothstep(.38,.97,d))*.30;
          crater += (smoothstep(.72,.96,d)-smoothstep(1.01,1.38,d))*.25;
        }
        float crackField = fbm(n*14.+warp*5.6);
        float fault = 1.-smoothstep(.012,.044,abs(crackField-.49));
        float wind = fbm(n*vec3(4.,12.,4.)+warp*3.);
        float windLatitude = n.y+(wind-.5)*.10;
        float belts = .15*sin(windLatitude*37.)+.064*sin(windLatitude*83.+wind*2.)
          +.031*sin(windLatitude*173.+wind*5.);
        float bands = .49+belts+(wind-.49)*.60;
        gl_FragColor = vec4(crater, fault, bands, wind);
      } else {
        // A partially obscured dust lane over two differently colored cloud structures.
        float field = fbm(n*4.3+warp*5.6+6.);
        float curls = fbm(n*10.+warp*9.+3.7);
        float threads = fbm(n*22.+warp*11.);
        float latitude = dot(n, normalize(vec3(.28,.90,.06)))+(warp.x-.05)*.74;
        float belt = exp(-sq(latitude*2.88));
        float folds = smoothstep(.245,.70,field*.69+curls*.31);
        float lane = smoothstep(.34,.73,threads*.68+curls*.32);
        float sheet = exp(-sq((latitude+.22)*4.6))*smoothstep(.26,.64,curls);
        float core = belt*folds*(.68+.76*lane);
        float filament = smoothstep(.16,.57,1.-abs(2.*threads-1.));
        float detail = exp(-sq((latitude-.054+curls*.09)*9.))*lane*folds*filament;
        vec3 color=vec3(.012,.017,.056);
        color += vec3(.086,.152,.53)*pow(max(core,0.),.84)*1.49;
        color += vec3(.33,.14,.50)*pow(max(sheet,0.),1.28)*1.31;
        color += vec3(.68,.38,.71)*pow(max(detail,0.),1.34)*.76;
        float jewel=max(0.,dot(n,normalize(vec3(.22,.46,.86))));
        color += vec3(.17,.18,.45)*pow(jewel,29.)*.75;
        color += vec3(.42,.42,.72)*pow(jewel,410.)*.22;
        gl_FragColor = vec4(pow(1.-exp(-color*1.38),vec3(.87)),1.);
      }
    }`;

  const projection = `
    uniform mat3 viewBasis;
    uniform vec3 lens;
    uniform float aspect;
    vec3 viewPoint(vec3 p) {
      return vec3(dot(p,viewBasis[0]),dot(p,viewBasis[1]),dot(p,viewBasis[2]));
    }
    vec4 project(vec3 p) {
      return vec4((p.x+lens.x*p.z)/(lens.z*aspect), (p.y+lens.y*p.z)/lens.z,
        p.z*1.0025-.4005,p.z);
    }`;

  const skyVertex = `
    attribute vec2 position;
    varying vec3 direction;
    ${projection}
    void main() {
      direction=viewBasis*vec3(position*vec2(aspect,1.)*lens.z-lens.xy,1.);
      gl_Position=vec4(position,0.,1.);
    }`;

  const skyFragment = `
    precision highp float;
    varying vec3 direction;
    uniform sampler2D nebulaMap;
    uniform vec3 cameraPosition;
    uniform float journey, cruise;
    void main() {
      vec3 ray=direction-vec3(cameraPosition.xy*.00021,0.);
      vec2 uv=ray.xy/dot(abs(ray),vec3(1.));
      if (ray.z < 0.) uv=(1.-abs(uv.yx))*sign(uv.xy);
      vec3 color=texture2D(nebulaMap,uv*.5+.5).rgb*(.965+.035*cos(journey*1.12));
      // Light spilling through the brighter portions of the galactic dust lane.
      color+=vec3(.058,.035,.092)*cruise*smoothstep(.19,.58,color.b);
      gl_FragColor=vec4(color,1.);
    }`;

  const ringPlane = `
    vec3 ringPlane(float heading) {
      return normalize(vec3(.33+sin(heading)*.10,.86,-.35+cos(heading)*.17));
    }`;

  const meshVertex = `
    attribute vec3 position;
    attribute vec2 texcoord;
    uniform vec4 body, style;
    uniform vec3 cameraPosition;
    uniform mediump int mode;
    varying vec3 surface, eyeRay, localNormal;
    varying vec2 mapUv;
    ${projection}
    ${ringPlane}
    void main() {
      surface=position*body.w;
      localNormal=position;
      mapUv=texcoord;
      if (mode==0) {
        vec3 p=vec3(position.x,position.y*.962-position.z*.272,position.z*.962+position.y*.272);
        float c=cos(style.y), s=sin(style.y);
        surface=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)*body.w;
      }
      if (mode==1) surface*=1.19;
      if (mode==2) {
        vec3 normal=ringPlane(style.w);
        vec3 first=normalize(vec3(normal.y,-normal.x,0.));
        vec3 second=cross(normal,first);
        surface=(first*position.x+second*position.z)*body.w;
      }
      eyeRay=body.xyz-cameraPosition+surface;
      gl_Position=project(viewPoint(eyeRay));
    }`;

  const starsVertex = `
    attribute vec4 position;
    attribute vec4 color;
    uniform vec3 cameraPosition, trailTravel;
    uniform float pixelScale, flight;
    uniform bool closeDust;
    varying vec4 ink;
    varying vec3 tail;
    ${projection}
    void main() {
      vec3 point=viewPoint(closeDust ? position.xyz-cameraPosition :
        position.xyz-vec3(cameraPosition.xy*color.w*.00065,0.));
      gl_Position=project(point);
      float scale=closeDust ? clamp(2.5+position.w*12./max(1.,point.z),2.6,17.) : position.w;
      tail=vec3(0.,0.,1.);
      float diameter=scale;
      if (closeDust && point.z > 1.8) {
        // Project the same stationary particle from the trailing camera position.
        vec4 previous=project(point+viewPoint(trailTravel));
        vec2 drift=(previous.xy/max(1.8,previous.w)-gl_Position.xy/gl_Position.w)*vec2(aspect,-1.);
        float amount=length(drift);
        float stretch=min(amount*82.,11.);
        diameter+=2.*stretch;
        tail=vec3(drift/max(amount,.0001)*(2.*stretch/diameter),diameter/scale);
      }
      gl_PointSize=max(1.,diameter*pixelScale);
      float visibility=closeDust ? smoothstep(1.8,6.5,point.z)*(1.-smoothstep(28.,43.,point.z))*(.34+flight*.66) : 1.;
      ink=vec4(color.rgb,visibility);
    }`;

  const starsFragment = `
    precision highp float;
    varying vec4 ink;
    varying vec3 tail;
    void main() {
      vec2 uv=(gl_PointCoord-.5)*2.;
      float along=clamp(dot(uv,tail.xy)/max(dot(tail.xy,tail.xy),.0001),0.,1.);
      vec2 p=abs(uv-tail.xy*along)*tail.z;
      float r=dot(p,p);
      float glow=exp(-r*5.5)*.21;
      float core=exp(-r*19.);
      float flare=exp(-min(p.x,p.y)*43.-sqrt(r)*5.2)*.38;
      gl_FragColor=vec4(ink.rgb,(glow+core+flare)*ink.w*(1.-smoothstep(.55,1.,r))*(1.-along*.84));
    }`;

  const meshFragment = `
    precision highp float;
    uniform vec4 body, style;
    uniform mediump int mode;
    uniform sampler2D surfaceMap, geologyMap;
    varying vec3 surface, eyeRay, localNormal;
    varying vec2 mapUv;
    ${ringPlane}
    float hitSphere(vec3 origin, vec3 ray, vec4 body) {
      vec3 delta = body.xyz-origin;
      float t = dot(delta, ray);
      float d = t*t-dot(delta,delta)+body.w*body.w;
      if (d < 0.) return 1.e4;
      float hit = t-sqrt(d);
      return hit > 0. ? hit : 1.e4;
    }
    float sq(float value) { return value*value; }
    vec3 atmosphere(float kind) {
      if (kind < .5) return vec3(.32,.52,1.);
      if (kind < 1.5) return vec3(1.,.49,.25);
      if (kind < 2.5) return vec3(.50,.43,1.);
      return vec3(.91,.52,.74);
    }
    vec3 sun(float heading) {
      return normalize(vec3(-.62+sin(heading)*.21,.54+cos(heading)*.15,-.62));
    }
    float ringBelt(float radius) {
      float edge = smoothstep(1.28,1.36,radius)*(1.-smoothstep(2.04,2.16,radius));
      float gap = 1.-.90*exp(-sq((radius-1.76)*67.))-.47*exp(-sq((radius-1.48)*126.));
      float streams = .61+sin(radius*104.)*.09+sin(radius*37.)*.18+sin(radius*231.)*.055;
      return edge*gap*streams;
    }
    vec3 shadeWorld(vec3 ray, vec3 n, float radius, vec4 style) {
      vec3 local = normalize(localNormal);
      vec2 loc = mapUv;
      vec4 map = texture2D(surfaceMap, loc);
      vec4 geo = texture2D(geologyMap, loc);
      float kind = style.x, terrain = map.r, cloud = 0., specWeight = .0;
      vec3 material;
      vec2 bump = map.r-vec2(texture2D(surfaceMap,loc+vec2(.002,0.)).r,
                            texture2D(surfaceMap,loc+vec2(0.,.002)).r);
      float latitude = abs(local.y);
      if (kind < .5) {
        float land = smoothstep(.478,.534,terrain);
        float shallows = smoothstep(.41,.49,terrain)*(1.-land);
        vec3 water = mix(vec3(.025,.057,.20),vec3(.075,.27,.43),shallows);
        vec3 ground = mix(vec3(.089,.16,.28),vec3(.31,.32,.38),smoothstep(.50,.68,terrain));
        float snow = smoothstep(.72,.92,latitude+terrain*.23+map.a*.06)*.89;
        material = mix(mix(water,ground*(.55+map.g*.62),land),vec3(.60,.72,.78),snow);
        cloud = texture2D(surfaceMap,loc+vec2(.025+local.y*.019,-.013)).b;
        material *= 1.-texture2D(surfaceMap,loc+vec2(.029+local.y*.02,-.007)).b*.22;
        material = mix(material,vec3(.72,.77,.95),cloud*.72);
        specWeight = (1.-land)*(1.-cloud)*.32;
      } else if (kind < 1.5) {
        float deposits = smoothstep(.34,.69,terrain*.73+map.g*.23);
        vec3 basalt = mix(vec3(.085,.038,.031),vec3(.25,.096,.067),deposits);
        vec3 sand = mix(vec3(.39,.183,.095),vec3(.60,.33,.19),map.g);
        material = mix(basalt,sand,smoothstep(.47,.63,terrain+.07*map.a));
        material *= (.22+geo.r*1.27+map.g*.40)*(1.-geo.g*.14);
        bump += (geo.r-vec2(texture2D(geologyMap,loc+vec2(.003,0.)).r,
                           texture2D(geologyMap,loc+vec2(0.,.003)).r))*.91;
        specWeight = .024;
      } else if (kind < 2.5) {
        vec3 ice = mix(vec3(.13,.11,.29),vec3(.57,.52,.86),smoothstep(.35,.67,terrain));
        float fissure = geo.g*smoothstep(.36,.55,1.-terrain);
        material = mix(ice*(.65+map.g*.49),vec3(.10,.29,.53),fissure*.57);
        cloud = texture2D(surfaceMap,loc+vec2(-.04,.018)).b*.31;
        material = mix(material,vec3(.72,.65,.81),cloud);
        specWeight = .095+fissure*.08;
      } else {
        float bands = smoothstep(.19,.82,geo.b);
        material = mix(vec3(.38,.19,.32),vec3(.81,.55,.46),bands);
        material = mix(material,vec3(.31,.34,.51),smoothstep(.40,.79,latitude+geo.a*.16)*.72);
        vec2 oval = vec2(local.x+.29,(local.y+.24)*3.5);
        float radius = length(oval);
        float storm = exp(-sq(radius)*11.)*smoothstep(.20,.82,-local.z);
        float curl = sin(radius*65.-atan(oval.y,oval.x)*2.+geo.a*8.)*.5+.5;
        material = mix(material,mix(vec3(.53,.27,.27),vec3(.78,.55,.43),curl),storm*.52);
        material *= .87+map.g*.23;
        bump *= .18;
      }
      vec3 light = sun(style.w);
      vec3 normal = normalize(n+vec3(bump*vec2(.80,1.0),0.));
      float solar = dot(n,light);
      float diffuse = max(0.,dot(normal,light));
      float terminator = smoothstep(-.22,.27,solar);
      float facing = max(0.,dot(n,-ray));
      vec3 illumination = mix(vec3(.39,.49,.74),vec3(1.,.90,.79),terminator);
      vec3 col = material*illumination*(.14+diffuse*1.37);
      float gloss = pow(max(dot(reflect(-light,normal),-ray),0.),38.);
      col += vec3(.77,.88,1.)*gloss*specWeight;
      col += atmosphere(kind)*pow(1.-facing,3.)*(.032+.41*terminator)*(kind < .5 ? 1. : .63);
      if (kind > 2.5) {
        vec3 plane = ringPlane(style.w), hitPoint = n*radius;
        float distanceToRing = -dot(plane,hitPoint)/dot(plane,light);
        float radiusInRing = length(hitPoint+light*distanceToRing)/radius;
        col *= 1.-step(0.,distanceToRing)*ringBelt(radiusInRing)*.49;
      }
      return col;
    }

    vec3 displayColor(vec3 col) {
      return pow(1.-exp(-max(col,vec3(0.))*1.38),vec3(.87));
    }
    void main() {
      vec3 ray=normalize(eyeRay);
      if (mode==1) {
        vec3 center=eyeRay-surface;
        float depth=dot(center,ray);
        float height=length(center-ray*depth)/body.w-1.;
        if (height < 0.) discard;
        float sunlit=smoothstep(-.55,.82,dot(normalize(ray*depth-center),sun(style.w)));
        float air=(exp(-height*57.)*.40+exp(-height*16.)*.13)*(.085+sunlit*.91);
        gl_FragColor=vec4(atmosphere(style.x)*air*style.z,1.);
        return;
      }
      if (mode==2) {
        float radius=length(surface)/body.w;
        float band=ringBelt(radius);
        vec3 light=sun(style.w);
        float shadow=hitSphere(surface+light*.012,light,vec4(0.,0.,0.,body.w)) < 1.e4 ? .14 : 1.;
        float dust=.77+.18*sin(radius*163.)+.05*sin(radius*353.);
        vec3 stone=mix(vec3(.30,.21,.39),vec3(.85,.68,.62),smoothstep(1.36,1.92,radius));
        gl_FragColor=vec4(displayColor(stone*dust*shadow),band*style.z*.86);
        return;
      }
      vec3 normal=normalize(surface);
      float coverage=style.z*smoothstep(-.006,.071,dot(normal,-ray));
      if (style.x < -.5) {
        vec4 rock=texture2D(surfaceMap,mapUv);
        float crater=texture2D(geologyMap,mapUv).r;
        float diffuse=max(0.,dot(normal,sun(style.w)));
        vec3 stone=mix(vec3(.14,.125,.23),vec3(.55,.44,.52),rock.r);
        gl_FragColor=vec4(displayColor(stone*(.13+diffuse*1.55)*(.46+crater*.76+rock.g*.30)),coverage);
      } else {
        gl_FragColor=vec4(displayColor(shadeWorld(ray,normal,body.w,style)),coverage);
      }
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw Error(message);
  }

  function link(vertexShader, fragmentSource) {
    const shader = compile(gl.FRAGMENT_SHADER, fragmentSource);
    const linked = gl.createProgram();
    gl.attachShader(linked, vertexShader);
    gl.attachShader(linked, shader);
    gl.linkProgram(linked);
    gl.deleteShader(shader);
    if (gl.getProgramParameter(linked, gl.LINK_STATUS)) return linked;
    const message = gl.getProgramInfoLog(linked);
    gl.deleteProgram(linked);
    throw Error(message);
  }

  function pipeline(vertexSource, fragmentSource, names) {
    const shader = compile(gl.VERTEX_SHADER, vertexSource);
    try {
      const program = link(shader, fragmentSource);
      graphics.programs.push(program);
      const uniforms = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
      return {program, uniforms, position: gl.getAttribLocation(program, 'position')};
    } finally {
      gl.deleteShader(shader);
    }
  }

  function upload(target, data) {
    const buffer = gl.createBuffer();
    graphics.buffers.push(buffer);
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return buffer;
  }

  function geometry(vertices, indices) {
    const vertexBuffer = upload(gl.ARRAY_BUFFER, new Float32Array(vertices));
    const indexBuffer = upload(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices));
    return {vertexBuffer, indexBuffer, count: indices.length};
  }

  function sphereGeometry(meridians, parallels) {
    const vertices = [], indices = [];
    for (let row = 0; row <= parallels; row++) {
      const latitude = (row / parallels - .5) * Math.PI;
      for (let column = 0; column <= meridians; column++) {
        const longitude = (column / meridians - .5) * 2 * Math.PI;
        vertices.push(Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude),
          Math.cos(latitude) * Math.sin(longitude), column / meridians, row / parallels);
        if (row === parallels || column === meridians) continue;
        const a = row * (meridians + 1) + column, b = a + meridians + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return geometry(vertices, indices);
  }

  function ringGeometry() {
    const vertices = [], indices = [], segments = 108;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const x = Math.cos(angle), z = Math.sin(angle);
      vertices.push(x * 1.28, 0, z * 1.28, 0, 0, x * 2.16, 0, z * 2.16, 0, 0);
      if (i < segments) {
        const n = i * 2;
        indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
    }
    return geometry(vertices, indices);
  }

  function randomGenerator(seed) {
    return () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
  }

  function starGeometry(dust) {
    const random = randomGenerator(dust ? 0x622183f1 : 0x9c27b55e);
    const stars = [];
    if (dust) {
      for (let layer = firstDustLayer; layer < lastDustLayer; layer++) {
        for (let i = 0; i < starsPerLayer; i++) {
          const amber = random();
          stars.push(random() * 62 - 41, random() * 38 - 16, (layer + random()) * dustLayerDepth, random() * 4 + 1.3,
            mix(.41, .88, amber), mix(.58, .68, amber), mix(1, .86, amber), 0);
        }
      }
    } else {
      for (let i = 0; i < 2830; i++) {
        const brightness = random();
        const x = random() * 4.2 - 1.9;
        const y = random() * 2.9 - 1.45;
        const tint = random();
        const size = 1.5 + brightness ** 6 * 9.1;
        const strength = .20 + brightness ** 1.6 * .69;
        stars.push(x, y, 1, size, mix(.65, 1, tint) * strength, mix(.78, .66, tint) * strength,
          mix(1, .83, tint) * strength, i % 4 ? 0 : .66);
      }
      stars.push(.024, .247, 1, 36, .67, .80, 1, 0,
        .642, -.333, 1, 32, .97, .65, .82, 0, -.328, .129, 1, 29, .68, .64, .94, 0);
    }
    return {buffer: upload(gl.ARRAY_BUFFER, new Float32Array(stars)), count: stars.length / 8};
  }

  const mapSizes = {surfaceMap: 1024, geologyMap: 512, nebulaMap: 1024};
  function bakeMaps() {
    const bake = pipeline(vertex, bakeFragment, ['noiseMap', 'mode']);
    gl.useProgram(bake.program);
    bindQuad(bake);
    gl.uniform1i(bake.uniforms.noiseMap, 0);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    try {
      Object.values(mapSizes).forEach((size, index) => {
        const texture = gl.createTexture();
        graphics.textures.push(texture);
        gl.activeTexture(gl.TEXTURE1 + index);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size / 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, index < 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Unable to bake sky textures');
        gl.viewport(0, 0, size, size / 2);
        gl.uniform1f(bake.uniforms.mode, index);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(framebuffer);
      gl.deleteProgram(bake.program);
      graphics.programs.pop();
    }
  }

  function bindQuad(pipeline) {
    gl.bindBuffer(gl.ARRAY_BUFFER, graphics.quad);
    gl.enableVertexAttribArray(pipeline.position);
    gl.vertexAttribPointer(pipeline.position, 2, gl.FLOAT, false, 0, 0);
  }

  function initGraphics() {
    try {
      gl = canvas.getContext('webgl', {alpha: false, antialias: false, depth: true, powerPreference: 'low-power'});
      if (!gl) throw Error('WebGL unavailable');
      graphics = {buffers: [], programs: [], textures: []};
      graphics.quad = upload(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));
      const random = randomGenerator(0x6a09e667);
      const pixels = new Uint8Array(256 * 256);
      for (let i = 0; i < pixels.length; i++) pixels[i] = random() * 256;
      const noiseTexture = gl.createTexture();
      graphics.textures.push(noiseTexture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, noiseTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, pixels);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      bakeMaps();

      const common = ['viewBasis', 'lens', 'aspect', 'cameraPosition'];
      graphics.sky = pipeline(skyVertex, skyFragment, [...common, 'journey', 'cruise', 'nebulaMap']);
      graphics.mesh = pipeline(meshVertex, meshFragment, [...common, 'mode', 'body', 'style', 'surfaceMap', 'geologyMap']);
      graphics.mesh.uv = gl.getAttribLocation(graphics.mesh.program, 'texcoord');
      graphics.spark = pipeline(starsVertex, starsFragment, [...common, 'closeDust', 'pixelScale', 'flight', 'trailTravel']);
      graphics.spark.color = gl.getAttribLocation(graphics.spark.program, 'color');
      graphics.sphere = sphereGeometry(82, 46);
      graphics.smallSphere = sphereGeometry(42, 25);
      graphics.ring = ringGeometry();
      graphics.stars = starGeometry(false);
      graphics.dust = starGeometry(true);
      gl.useProgram(graphics.sky.program);
      gl.uniform1i(graphics.sky.uniforms.nebulaMap, 3);
      gl.useProgram(graphics.mesh.program);
      gl.uniform1i(graphics.mesh.uniforms.surfaceMap, 1);
      gl.uniform1i(graphics.mesh.uniforms.geologyMap, 2);
      root.dataset.renderer = 'webgl';
      resizeCanvas();
    } catch (error) {
      root.dataset.renderer = 'fallback';
      contextLost = true;
      if (gl && graphics) {
        graphics.textures.forEach(texture => gl.deleteTexture(texture));
        graphics.buffers.forEach(buffer => gl.deleteBuffer(buffer));
        graphics.programs.forEach(program => gl.deleteProgram(program));
      }
      gl = graphics = null;
      console.warn('Space is using its static sky:', error.message);
    }
  }

  function resizeCanvas() {
    if (!gl || contextLost) return;
    const pixelBudget = viewWidth < 600 ? 390000 : 805000;
    const ratio = Math.min(devicePixelRatio || 1, 1.35, 1160 / viewWidth,
      Math.sqrt(pixelBudget / (viewWidth * viewHeight))) * quality;
    const width = Math.max(1, Math.round(viewWidth * ratio));
    const height = Math.max(1, Math.round(viewHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    renderDirty = true;
  }

  function queueGraphics() {
    if (gl || contextLost || graphicsFrame) return;
    // Let the browser paint the CSS sky and the working course controls first.
    graphicsFrame = requestAnimationFrame(() => {
      graphicsFrame = requestAnimationFrame(() => {
        graphicsFrame = 0;
        if (!active || document.hidden) return;
        initGraphics();
        schedule();
      });
    });
  }

  const worldKinds = [0, 3, 2, 1, 0, 2, 3, 1];
  const worldSpacing = 116;
  const dockingMargin = .064;
  const dustLayerDepth = 32;
  const starsPerLayer = 56;
  const firstDustLayer = -2;
  const lastDustLayer = Math.ceil((courses.length * worldSpacing + 88) / dustLayerDepth);
  const eye = new Float32Array(3);
  const basis = new Float32Array(9);
  const lens = new Float32Array(3);
  const trailTravel = new Float32Array(3);

  function createWorld(seed, index) {
    const kind = worldKinds[seed % worldKinds.length];
    const radius = (kind === 3 ? 4.15 : 4.85) + Math.sin(seed * 2.11) * .35;
    const x = Math.sin(index * 1.08 + .15) * 6.4 + Math.sin(index * .72) * 2.7;
    const y = Math.sin(index * .93 + .35) * 3.2 + Math.sin(index * 2.2) * 1.6;
    const z = index * worldSpacing + Math.sin(index * 1.62) * 6;
    const eyeX = radius + 2.38;
    const eyeY = Math.sin(index * 1.61 + .92) * 2.25;
    const eyeZ = radius * 1.92 + 2.42;
    const pose = [x - eyeX, y + eyeY, z - eyeZ,
      Math.atan2(eyeX, eyeZ), Math.atan2(-eyeY, Math.hypot(eyeX, eyeZ))];
    return {
      x, y, z, pose, radius, kind, longitude: seed * 1.39 + .52, light: seed * .74 + .23,
      moon: [x - 5.85 + Math.sin(seed) * .9, y + 5.15, z + 4.4,
        1.07 + Math.sin(seed * 2.6 + .9) * .29]
    };
  }

  function spline(a, b, c, d, t) {
    return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*b - a - 3*c + d)));
  }

  function setView(yaw, pitch, roll) {
    const sinYaw = Math.sin(yaw), cosYaw = Math.cos(yaw);
    const sinPitch = Math.sin(pitch), cosPitch = Math.cos(pitch);
    const cosRoll = Math.cos(roll), sinRoll = Math.sin(roll);
    const ux = -sinYaw * sinPitch, uy = cosPitch, uz = -cosYaw * sinPitch;
    basis.set([
      cosYaw * cosRoll + ux * sinRoll, uy * sinRoll, -sinYaw * cosRoll + uz * sinRoll,
      ux * cosRoll - cosYaw * sinRoll, uy * cosRoll, uz * cosRoll + sinYaw * sinRoll,
      sinYaw * cosPitch, sinPitch, cosYaw * cosPitch
    ]);
  }

  function placeCamera(value) {
    const last = worlds.length - 1;
    const index = Math.min(last - 1, Math.floor(value));
    const phase = clamp(value - index);
    // Progress is entirely reversible. A small linear term lets the eye move immediately.
    const glide = phase ** 3 * (phase * (phase * 6 - 15) + 10);
    const t = mix(phase, glide, .91);
    const bell = Math.sin(phase * Math.PI) ** 2;
    const a = worlds[Math.max(0, index - 1)].pose, b = worlds[index].pose;
    const c = worlds[index + 1].pose, d = worlds[Math.min(last, index + 2)].pose;
    const sample = axis => spline(a[axis], b[axis], c[axis], d[axis], t);
    const aspect = viewWidth / viewHeight;
    const compact = aspect < .95;
    const bankDirection = Math.cos(index * 1.08 + .15);
    const turn = Math.sin(phase * Math.PI * 2) * bell;
    eye[0] = sample(0) - 12.5 * bell + turn * 3.2;
    eye[1] = sample(1) + (5.05 + bankDirection * 1.8) * bell + turn * 1.9;
    eye[2] = sample(2);
    setView(sample(3) - (.34 + bankDirection * .10) * bell + turn * .075 + lookX * .034,
      sample(4) - (.11 + bankDirection * .07) * bell + turn * .045 + lookY * .027,
      .16 * bankDirection * bell + turn * .15);
    const focal = (compact ? .67 : .55) + bell * .18;
    lens.set([(compact ? .10 : .49) * aspect * focal, (compact ? .34 : .09) * focal + bell * .057, focal]);
    const cruise = smooth(.23, .43, phase) * (1 - smooth(.58, .79, phase));
    return {index, cruise};
  }

  function applyView(pipeline) {
    const {program, uniforms} = pipeline;
    gl.useProgram(program);
    gl.uniformMatrix3fv(uniforms.viewBasis, false, basis);
    gl.uniform3fv(uniforms.lens, lens);
    gl.uniform3fv(uniforms.cameraPosition, eye);
    gl.uniform1f(uniforms.aspect, viewWidth / viewHeight);
    return uniforms;
  }

  function drawSparks(dust, cruise) {
    const pipeline = graphics.spark;
    const uniforms = applyView(pipeline);
    const {buffer, count} = dust ? graphics.dust : graphics.stars;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(pipeline.position);
    gl.vertexAttribPointer(pipeline.position, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(pipeline.color);
    gl.vertexAttribPointer(pipeline.color, 4, gl.FLOAT, false, 32, 16);
    gl.uniform1i(uniforms.closeDust, dust ? 1 : 0);
    gl.uniform1f(uniforms.pixelScale, clamp(canvas.height / 690, .55, 1.28));
    gl.uniform1f(uniforms.flight, cruise);
    gl.uniform3fv(uniforms.trailTravel, trailTravel);
    // Nearby buckets are sufficient even as the course route extends across the sky.
    const start = dust ? (Math.max(firstDustLayer, Math.floor((eye[2] - 18) / dustLayerDepth)) - firstDustLayer) * starsPerLayer : 0;
    const end = dust ? Math.min(count, (Math.floor((eye[2] + 78) / dustLayerDepth) + 1 - firstDustLayer) * starsPerLayer) : count;
    gl.drawArrays(gl.POINTS, start, end - start);
    gl.disableVertexAttribArray(pipeline.color);
  }

  function bindGeometry(mesh) {
    const {position, uv} = graphics.mesh;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 20, 12);
  }

  function drawSphere(world, mode) {
    const u = graphics.mesh.uniforms;
    const distant = Math.hypot(world.x - eye[0], world.y - eye[1], world.z - eye[2]) > world.radius * 4.9;
    const geometry = mode === 2 ? graphics.ring : distant || quality < .60 ? graphics.smallSphere : graphics.sphere;
    bindGeometry(geometry);
    gl.uniform4f(u.body, world.x, world.y, world.z, world.radius);
    gl.uniform4f(u.style, world.kind, world.longitude, world.opacity, world.light);
    gl.drawElements(gl.TRIANGLES, geometry.count, gl.UNSIGNED_SHORT, 0);
  }

  function paintSky(value, speed) {
    const [x, y, z] = eye;
    const {index, cruise} = placeCamera(value);
    const distance = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z);
    const trailLength = distance > .001 ? speed * cruise * 4.5 / distance : 0;
    trailTravel.set([(eye[0] - x) * trailLength, (eye[1] - y) * trailLength, (eye[2] - z) * trailLength]);
    const planets = [], moons = [];
    // All bodies stay in world coordinates. The four neighboring stops span the visible range.
    for (let i = index + 2; i >= Math.max(0, index - 1); i--) {
      const world = worlds[i];
      if (!world) continue;
      const depth = world.z - eye[2];
      const opacity = (1 - smooth(39, 84, depth)) * smooth(-15, -8, depth);
      if (opacity < .001) continue;
      if (inView(world.x, world.y, world.z, world.radius * (world.kind === 3 ? 2.16 : 1.19))) {
        planets.push({...world, opacity});
      }
      const [x, y, z, radius] = world.moon;
      if (inView(x, y, z, radius)) moons.push({x, y, z, radius, kind: -1, longitude: .53 + i * .6, light: world.light, opacity});
    }

    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    const uniforms = applyView(graphics.sky);
    bindQuad(graphics.sky);
    gl.uniform1f(uniforms.journey, value);
    gl.uniform1f(uniforms.cruise, cruise);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    drawSparks(false, cruise);

    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW);
    gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const mesh = applyView(graphics.mesh);
    gl.uniform1i(mesh.mode, 0);
    for (const planet of planets) drawSphere(planet, 0);
    for (const moon of moons) drawSphere(moon, 0);

    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    const ringed = planets.filter(planet => planet.kind === 3);
    if (ringed.length) {
      gl.uniform1i(mesh.mode, 2);
      for (const planet of ringed) drawSphere(planet, 2);
    }
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1i(mesh.mode, 1);
    for (const planet of planets) drawSphere(planet, 1);
    gl.disableVertexAttribArray(graphics.mesh.uv);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    drawSparks(true, cruise);
    if (!root.hasAttribute('data-space-ready')) root.dataset.spaceReady = 'true';
  }

  function inView(x, y, z, radius) {
    const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2];
    const side = dx * basis[0] + dy * basis[1] + dz * basis[2];
    const up = dx * basis[3] + dy * basis[4] + dz * basis[5];
    const forward = dx * basis[6] + dy * basis[7] + dz * basis[8];
    if (forward + radius <= 0) return false;
    const horizontal = lens[2] * viewWidth / viewHeight;
    return Math.abs(side + lens[0] * forward) < horizontal * Math.max(forward, 0) + radius * (1 + horizontal + lens[0]) &&
      Math.abs(up + lens[1] * forward) < lens[2] * Math.max(forward, 0) + radius * (1 + lens[2] + lens[1]);
  }

  const formatPosition = number => String(number).padStart(2, '0');
  function measureLayout() {
    const width = innerWidth;
    const height = innerHeight;
    const resized = width !== viewWidth || height !== viewHeight;
    viewWidth = width;
    viewHeight = height;
    const scroll = window.scrollY;
    const previous = entries;
    entries = [...courseRoot.querySelectorAll('[data-course-id]')].map(card => {
      const rect = card.getBoundingClientRect();
      return {card, id: card.dataset.courseId, anchor: scroll + rect.top, height: rect.height};
    });
    if (!worlds.length || previous.length !== entries.length || entries.some((entry, i) => entry.id !== previous[i].id)) {
      worlds = entries.map((entry, i) => createWorld(worldByCourse.get(entry.id) - 1, i));
      // The backup stop uses the same flight path at the end of every category.
      worlds.push(createWorld(worldKinds.length + 2, entries.length));
    }
    closingAnchor = scroll + backup.getBoundingClientRect().top;
    resumeLink.hidden = document.getElementById('continue-link').hidden;
    resumeLink.title = document.getElementById('next').textContent;
    courseSlider.max = Math.max(0, entries.length - 1);
    if (resized) resizeCanvas();
  }

  function scrollProgress(scroll) {
    if (!entries.length) return 0;
    const next = entries.findIndex(entry => entry.anchor > scroll);
    if (next === 0) return 0;
    if (next < 0) {
      const last = entries.at(-1).anchor;
      return entries.length - 1 + clamp((scroll - last) / Math.max(1, closingAnchor - last));
    }
    const from = entries[next - 1].anchor;
    return next - 1 + clamp((scroll - from) / (entries[next].anchor - from));
  }

  function courseInDirection(step) {
    if (requestedIndex !== null) return requestedIndex + step;
    const nearest = Math.round(progress);
    const margin = projectCopy ? dockingMargin : .003;
    if (Math.abs(progress - nearest) < margin) return nearest + step;
    return step > 0 ? Math.ceil(progress) : Math.floor(progress);
  }

  function updateFlightStatus(value) {
    const nearest = Math.round(value);
    flightStatus.hidden = !projectCopy || Math.abs(value - nearest) <= .126;
    if (flightStatus.hidden) return;
    const lower = Math.floor(value);
    const forward = flightDirection > 0;
    const from = lower + (forward ? 0 : 1), to = lower + (forward ? 1 : 0);
    const fraction = forward ? value - lower : lower + 1 - value;
    const stage = fraction < .29 ? '离轨' : fraction < .69 ? '深空巡航' : '进近';
    const name = i => i < entries.length ? formatPosition(i + 1) : '备份';
    const leg = name(from) + ' → ' + name(to);
    if (flightStage.textContent !== stage) flightStage.textContent = stage;
    if (flightLeg.textContent !== leg) flightLeg.textContent = leg;
  }

  function updateCourseState(value, scroll) {
    projectCopy = !motion.matches && !contextLost && !!gl && viewHeight >= 590 &&
      entries.every(entry => entry.height <= viewHeight + 1);
    root.toggleAttribute('data-space-projection', projectCopy);
    const index = entries.length ? clamp(Math.round(value), 0, entries.length - 1) : -1;
    const atStop = !projectCopy || Math.abs(value - index) < dockingMargin;
    const card = atStop && value < entries.length - .5 ? entries[index]?.card ?? null : null;
    if (index !== currentIndex || card !== currentCard) {
      currentCard?.removeAttribute('aria-current');
      currentCard = card;
      currentCard?.setAttribute('aria-current', 'true');
      currentIndex = index;
    }
    const from = atStop ? index : flightDirection > 0 ? Math.floor(value) : Math.ceil(value);
    const text = index < 0 ? '—' : formatPosition(clamp(from, 0, entries.length - 1) + 1) + ' / ' + formatPosition(entries.length);
    if (positionLabel.textContent !== text) positionLabel.textContent = text;
    const navigationIndex = requestedIndex ?? index;
    if (Number(courseSlider.value) !== navigationIndex) courseSlider.value = navigationIndex;
    const sliderLabel = entries[navigationIndex]?.card.querySelector('h3').textContent ?? '无课程';
    if (courseSlider.getAttribute('aria-valuetext') !== sliderLabel) courseSlider.setAttribute('aria-valuetext', sliderLabel);
    setDisabled(previousCourse, courseInDirection(-1) < 0);
    setDisabled(nextCourse, courseInDirection(1) >= entries.length);
    updateFlightStatus(value);

    const nearby = [];
    if (projectCopy) {
      const lower = Math.max(0, Math.floor(value));
      for (let i = lower; i < Math.min(entries.length, lower + 2); i++) {
        const distance = i - value;
        const {card: neighbor, anchor} = entries[i];
        // Compensate for document travel, then move the transmission within its own safe area.
        const travel = clamp(distance * 3.2, -.42, .42);
        const opacity = 1 - smooth(.022, .126, Math.abs(distance));
        neighbor.style.setProperty('--space-x', (travel * (viewWidth <= 620 ? 20 : 55)).toFixed(1) + 'px');
        neighbor.style.setProperty('--space-y', (scroll - anchor + travel * 94).toFixed(1) + 'px');
        neighbor.style.setProperty('--space-copy-alpha', opacity.toFixed(3));
        neighbor.toggleAttribute('data-space-docked', neighbor === card);
        nearby.push(neighbor);
      }
    }
    for (const old of styledCards) {
      if (!nearby.includes(old)) clearCard(old);
    }
    styledCards = nearby;
  }

  function setDisabled(button, disabled) {
    const value = String(disabled);
    if (button.getAttribute('aria-disabled') !== value) button.setAttribute('aria-disabled', value);
  }

  function clearCard(card) {
    card.style.removeProperty('--space-x');
    card.style.removeProperty('--space-y');
    card.style.removeProperty('--space-copy-alpha');
    card.removeAttribute('data-space-docked');
  }

  function clearNavigation() {
    if (!navigation) return;
    navigation = null;
    removeEventListener('wheel', interruptFlightWithWheel);
  }

  function stopFollowingNavigation() {
    if (requestedIndex === null) return;
    requestedIndex = null;
    clearNavigation();
    schedule();
  }

  function interruptFlightWithWheel(event) {
    stopFollowingNavigation();
    if (!event.cancelable || event.ctrlKey || event.shiftKey || !event.deltaY) return;
    // Apply the first wheel delta after canceling, so it cannot race an already submitted scroll.
    const unit = event.deltaMode === 2 ? viewHeight : event.deltaMode === 1 ? 16 : 1;
    event.preventDefault();
    window.scrollBy({top: event.deltaY * unit, behavior: 'instant'});
  }

  function goToCourse(index, immediate = false) {
    const entry = entries[index];
    if (!entry) return;
    requestedIndex = index;
    if (immediate || motion.matches || contextLost) {
      clearNavigation();
      window.scrollTo({top: entry.anchor, behavior: 'instant'});
    } else {
      const start = window.scrollY;
      if (!navigation) addEventListener('wheel', interruptFlightWithWheel, {passive: false});
      const distance = Math.abs(index - scrollProgress(start));
      const duration = clamp(1460 * distance ** .78, 350, 3100);
      navigation = {start, elapsed: 0, stamp: 0, duration};
    }
    schedule();
  }

  function moveToCourse(step) {
    goToCourse(courseInDirection(step));
  }

  function resumeStudy(event) {
    event.preventDefault();
    const changedCategory = tab !== 'core';
    if (changedCategory) document.querySelector('[data-tab=core]').click();
    measureLayout();
    const index = entries.findIndex(entry => entry.card.classList.contains('next'));
    goToCourse(index, changedCategory || Math.abs(index - currentIndex) > 1);
  }

  function advanceNavigation(now) {
    if (!navigation) return;
    const target = entries[requestedIndex].anchor;
    // Cap unusually long frames without serializing or delaying fresh input.
    navigation.elapsed += navigation.stamp ? Math.min(112, now - navigation.stamp) : 16;
    navigation.stamp = now;
    const t = motion.matches ? 1 : clamp(navigation.elapsed / navigation.duration);
    window.scrollTo({top: mix(navigation.start, target, t), behavior: 'instant'});
    if (t === 1) clearNavigation();
    else schedule();
  }

  function draw(now) {
    frame = 0;
    if (!active || document.hidden) return;
    const changed = layoutDirty;
    if (changed) {
      layoutDirty = false;
      measureLayout();
    }
    advanceNavigation(now);
    const scroll = window.scrollY;
    const value = scrollProgress(scroll);
    if (requestedIndex !== null && (!entries[requestedIndex] ||
      Math.abs(scroll - entries[requestedIndex].anchor) < 2)) {
      requestedIndex = null;
      clearNavigation();
    }

    // The copy and camera use document position directly, without a queued or timed transition.
    const previousValue = progress;
    const scrolled = value !== previousValue;
    if (!changed && scrolled && previousValue >= 0) flightDirection = Math.sign(value - previousValue);
    progress = value;
    updateCourseState(value, scroll);
    queueGraphics();
    if (!gl || contextLost || worlds.length < 2) return;

    const reduce = motion.matches;
    const elapsed = lastDraw ? now - lastDraw : 16.7;
    const weight = 1 - Math.exp(-elapsed / 57);
    lookX = reduce ? 0 : mix(lookX, pointerX, weight);
    lookY = reduce ? 0 : mix(lookY, pointerY, weight);
    const looking = !reduce && Math.hypot(lookX - pointerX, lookY - pointerY) > .006;
    if (!renderDirty && !(!reduce && (changed || scrolled || looking))) return;
    const inMotion = !reduce && scrolled && !changed && Math.abs(previousValue - value) < 1;
    if (inMotion) {
      if (drawingFlight && elapsed > 42) flightQuality = Math.max(.39, flightQuality * Math.sqrt(29 / elapsed));
      useQuality(flightQuality);
      clearTimeout(detailTimer);
      detailTimer = setTimeout(() => {
        drawingFlight = false;
        if (active && !document.hidden) {
          useQuality(1);
          renderDirty = true;
          schedule();
        }
      }, 170);
    }
    drawingFlight = inMotion;
    const started = performance.now();
    const speed = inMotion ? clamp(Math.abs(value - previousValue) * 2000 / Math.max(elapsed, 16)) : 0;
    paintSky(reduce ? 0 : value, speed);
    renderDirty = false;
    lastDraw = now;
    if (!profiled && !profileFrame) {
      profileFrame = requestAnimationFrame(() => {
        profileFrame = 0;
        profiled = true;
        const interval = performance.now() - started;
        flightQuality = clamp(Math.sqrt(34 / Math.max(34, interval)), .39, 1);
      });
    }
    if (looking) schedule();
  }

  function useQuality(value) {
    if (value === quality) return;
    quality = value;
    resizeCanvas();
  }

  function schedule() {
    if (active && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function invalidateLayout() {
    if (!active) return;
    layoutDirty = true;
    requestedIndex = null;
    clearNavigation();
    schedule();
  }

  function pause() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(graphicsFrame);
    cancelAnimationFrame(profileFrame);
    clearTimeout(detailTimer);
    clearNavigation();
    requestedIndex = null;
    frame = graphicsFrame = profileFrame = lastDraw = 0;
    drawingFlight = false;
  }

  function releaseCourseState() {
    currentCard?.removeAttribute('aria-current');
    styledCards.forEach(clearCard);
    styledCards = [];
    currentCard = null;
    currentIndex = -1;
    requestedIndex = null;
    clearNavigation();
    projectCopy = false;
    flightDirection = 1;
    flightStatus.hidden = true;
    root.removeAttribute('data-space-projection');
    pointerX = pointerY = lookX = lookY = 0;
  }

  // Retain the reading position by a stable course ID, never by the old page's total scroll height.
  function readingAnchor() {
    if (window.scrollY < Math.min(300, innerHeight * .35)) return null;
    if ((active ? library : endpoint).getBoundingClientRect().top > innerHeight * .6) return null;
    const candidates = [...document.querySelectorAll('#courses [data-course-id]'), backup, library, endpoint];
    const preferred = candidates.find(element => element.dataset.courseId === retainedCourseId);
    if (preferred) candidates.unshift(preferred);
    const element = candidates.find(element => {
      const rect = element.getBoundingClientRect();
      const gallery = root.dataset.theme === 'form' && element.closest('[data-course-gallery]');
      if (gallery) {
        const view = gallery.getBoundingClientRect(), center = (view.left + view.right) / 2;
        if (rect.left > center || rect.right <= center) return false;
      }
      return rect.top < innerHeight * .6 && rect.bottom > innerHeight * .2;
    });
    retainedCourseId = element?.dataset.courseId || null;
    return element ? {element, offset: element.getBoundingClientRect().top} : null;
  }

  function select(theme, persist = true) {
    const nextActive = theme === 'space';
    if (currentTheme === theme) return;
    currentTheme = theme;
    const anchor = persist ? restoreFrame ? pendingAnchor : readingAnchor() : null;
    if (anchor && !anchoringState) {
      anchoringState = [root.style.overflowAnchor, document.body.style.overflowAnchor];
      root.style.overflowAnchor = 'none'; document.body.style.overflowAnchor = 'none';
    }
    active = nextActive;
    root.dataset.theme = theme;
    // The theatre's extensive rules should cost nothing in another edition.
    document.querySelectorAll('[data-form-styles]').forEach(sheet => {
      const disabled = theme !== 'form';
      // Disable the loaded CSSOM, retaining synchronous reactivation and cache.
      if (sheet.sheet && sheet.sheet.disabled !== disabled) sheet.sheet.disabled = disabled;
    });
    if (persist) {
      // Batch theme writes and restore the reading position before the next
      // paint. Rapid choices share one anchor instead of forcing each layout.
      pendingAnchor = anchor;
      cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        restoreFrame = 0;
        const saved = pendingAnchor;
        pendingAnchor = null;
        const element = saved && (saved.element.isConnected ? saved.element :
          courseRoot.querySelector(`[data-course-id="${saved.element.dataset.courseId}"]`));
        window.scrollTo({top: element ? window.scrollY + element.getBoundingClientRect().top - saved.offset : 0, behavior: 'instant'});
        if (anchoringState) {
          [root.style.overflowAnchor, document.body.style.overflowAnchor] = anchoringState;
          anchoringState = null;
        }
      });
    }
    if (theme === 'form') document.dispatchEvent(new CustomEvent('formthemeinit'));
    if (theme === 'form' && anchor?.element.dataset.courseId) document.dispatchEvent(new CustomEvent('formcoursereadinganchor', {detail: {id: anchor.element.dataset.courseId}}));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'space' ? '#080d17' : theme === 'terrain' ? '#e4e4da' : theme === 'weft' ? '#e7e8e1' : theme === 'form' ? '#f3f0e8' : '#f6f6f0';
    document.dispatchEvent(new CustomEvent('visualthemechange', {detail: theme}));
    choices.forEach(button => {
      const pressed = String(button.dataset.themeChoice === theme);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
    });
    story.inert = courseNav.inert = !active;
    if (persist) {
      try { localStorage.setItem(preference, theme); } catch { /* The current session still switches. */ }
    }
    if (active) {
      useQuality(1);
      renderDirty = true;
      progress = -1;
      invalidateLayout();
    } else {
      pause();
      releaseCourseState();
    }
  }

  choices.forEach(button => button.addEventListener('click', () => select(button.dataset.themeChoice)));
  previousCourse.addEventListener('click', () => moveToCourse(-1));
  nextCourse.addEventListener('click', () => moveToCourse(1));
  courseSlider.addEventListener('input', () => goToCourse(Number(courseSlider.value), true));
  resumeLink.addEventListener('click', resumeStudy);
  courseRoot.addEventListener('focusin', event => {
    if (!active || !projectCopy || !event.target.matches(':focus-visible')) return;
    const card = event.target.closest('[data-course-id]');
    if (card && !card.hasAttribute('data-space-docked')) goToCourse(entries.findIndex(entry => entry.card === card), true);
  });
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', invalidateLayout, {passive: true});
  addEventListener('touchmove', stopFollowingNavigation, {passive: true});
  addEventListener('pointerdown', event => {
    if (!courseNav.contains(event.target)) stopFollowingNavigation();
  }, {passive: true});
  addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key) ||
      (event.code === 'Space' && !event.target.closest?.('button, a, input'))) stopFollowingNavigation();
  });
  addEventListener('pointermove', event => {
    if (!active || motion.matches || event.pointerType !== 'mouse' || !gl) return;
    pointerX = event.clientX / viewWidth - .5;
    pointerY = .5 - event.clientY / viewHeight;
    schedule();
  }, {passive: true});
  new MutationObserver(invalidateLayout).observe(courseRoot, {childList: true});
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(invalidateLayout);
    observer.observe(library);
    observer.observe(endpoint);
    observer.observe(document.querySelector('.dashboard'));
    observer.observe(document.querySelector('.site-header'));
  }
  motion.addEventListener('change', () => {
    renderDirty = true;
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else invalidateLayout();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    delete root.dataset.spaceReady;
    root.dataset.renderer = 'fallback';
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    gl = graphics = null;
    contextLost = false;
    profiled = false;
    quality = 1;
    schedule();
  });
  addEventListener('pagehide', pause);
  addEventListener('pageshow', invalidateLayout);
  select(['classic', 'space', 'terrain', 'weft', 'form'].includes(root.dataset.theme) ? root.dataset.theme : 'classic', false);
})();
