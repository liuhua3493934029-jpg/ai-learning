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
  let entries = [], styledCards = [], currentCard = null, currentIndex = -1, requestedIndex = null;
  let viewWidth = innerWidth, viewHeight = innerHeight, closingAnchor = 1, layoutDirty = true;
  let progress = -1, frame = 0, graphicsFrame = 0;
  let gl, program, buffer, noiseTexture, maps = [], uniforms = {};
  let contextLost = false, renderDirty = true, quality = 1, lastDraw = 0, slowTime = 0;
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
        float latitude = dot(n, normalize(vec3(.57,.80,-.12)))+(warp.x-.05)*.74;
        float belt = exp(-sq(latitude*3.35));
        float folds = smoothstep(.28,.72,field*.69+curls*.31);
        float lane = smoothstep(.40,.72,threads*.64+curls*.36);
        float sheet = exp(-sq((latitude+.22)*4.6))*smoothstep(.26,.64,curls);
        float core = belt*folds*(.68+.76*lane);
        float detail = exp(-sq((latitude-.17)*11.))*lane*folds;
        gl_FragColor = vec4(core, sheet, detail, 1.);
      }
    }`;

  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform vec2 resolution, look;
    uniform float journey;
    uniform vec4 bodyA, bodyB, styleA, styleB;
    uniform sampler2D surfaceMap, geologyMap, nebulaMap;

    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx)*.1031);
      q += dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    vec2 sphereUV(vec3 n) {
      return vec2(atan(n.z,n.x)*.15915494+.5, asin(clamp(n.y,-1.,1.))*.31830989+.5);
    }
    vec3 spin(vec3 p, float a) {
      float c=cos(a), s=sin(a);
      return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
    }
    float hitSphere(vec3 origin, vec3 ray, vec4 body) {
      vec3 delta = body.xyz-origin;
      float t = dot(delta, ray);
      float d = t*t-dot(delta,delta)+body.w*body.w;
      if (d < 0.) return 1.e4;
      float hit = t-sqrt(d);
      return hit > 0. ? hit : 1.e4;
    }
    vec2 visibleSphere(vec3 ray, vec4 body) {
      float distance = dot(body.xyz,ray);
      if (distance <= 0.) return vec2(1.e4,0.);
      float impact = length(body.xyz-ray*distance);
      float edge = distance*1.15/resolution.y;
      float coverage = 1.-smoothstep(body.w-edge,body.w+edge,impact);
      if (coverage <= 0.) return vec2(1.e4,0.);
      return vec2(distance-sqrt(max(0.,body.w*body.w-impact*impact)),coverage);
    }
    float sq(float value) { return value*value; }
    vec3 stars(vec2 p, float rare, float strength) {
      vec2 cell = floor(p);
      float seed = hash(cell);
      if (seed <= rare) return vec3(0.);
      vec2 offset = vec2(hash(cell+7.9),hash(cell-9.3))*.78+.11;
      vec2 d = fract(p)-offset;
      float vivid = smoothstep(.982,.999,seed);
      float size = mix(.037,.111,vivid);
      float core = exp(-dot(d,d)/(size*size));
      float halo = exp(-dot(d,d)*30.)*vivid*.11;
      float ray = exp(-min(abs(d.x),abs(d.y))*132.-length(d)*10.)
        * smoothstep(.994,.999,seed)*.068;
      vec3 tint = mix(vec3(.51,.70,1.),vec3(1.,.76,.57),hash(cell+.15));
      return tint*(core+halo+ray)*smoothstep(rare, .997, seed)*strength;
    }

    vec3 atmosphere(float kind) {
      if (kind < .5) return vec3(.10,.38,1.);
      if (kind < 1.5) return vec3(.91,.36,.14);
      if (kind < 2.5) return vec3(.34,.32,.98);
      return vec3(.67,.39,.50);
    }
    vec3 sun(float heading) {
      return normalize(vec3(-.64+sin(heading)*.17,.52+cos(heading)*.11,-.61));
    }
    vec3 ringPlane(float heading) {
      return normalize(vec3(.33+sin(heading)*.10,.86,-.35+cos(heading)*.17));
    }
    float ringBelt(float radius) {
      float edge = smoothstep(1.28,1.36,radius)*(1.-smoothstep(2.04,2.16,radius));
      float gap = 1.-.90*exp(-sq((radius-1.76)*67.))-.47*exp(-sq((radius-1.48)*126.));
      float streams = .61+sin(radius*104.)*.09+sin(radius*37.)*.18+sin(radius*231.)*.055;
      return edge*gap*streams;
    }
    vec3 shadeWorld(vec3 ray, float hit, vec4 body, vec4 style) {
      vec3 n = normalize(ray*hit-body.xyz);
      vec3 local = spin(n,style.y);
      local = normalize(vec3(local.x,local.y*.962+local.z*.272,local.z*.962-local.y*.272));
      vec2 loc = sphereUV(local);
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
        vec3 water = mix(vec3(.012,.041,.109),vec3(.045,.20,.24),shallows);
        vec3 ground = mix(vec3(.070,.16,.14),vec3(.27,.28,.21),smoothstep(.50,.68,terrain));
        float snow = smoothstep(.72,.92,latitude+terrain*.23+map.a*.06)*.89;
        material = mix(mix(water,ground*(.55+map.g*.62),land),vec3(.60,.72,.78),snow);
        cloud = texture2D(surfaceMap,loc+vec2(.025+local.y*.019,-.013)).b;
        material *= 1.-texture2D(surfaceMap,loc+vec2(.029+local.y*.02,-.007)).b*.22;
        material = mix(material,vec3(.69,.78,.81),cloud*.69);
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
        vec3 ice = mix(vec3(.085,.091,.19),vec3(.53,.59,.74),smoothstep(.35,.67,terrain));
        float fissure = geo.g*smoothstep(.36,.55,1.-terrain);
        material = mix(ice*(.65+map.g*.49),vec3(.075,.15,.30),fissure*.59);
        cloud = texture2D(surfaceMap,loc+vec2(-.04,.018)).b*.31;
        material = mix(material,vec3(.72,.65,.81),cloud);
        specWeight = .095+fissure*.08;
      } else {
        float bands = smoothstep(.19,.82,geo.b);
        material = mix(vec3(.38,.23,.30),vec3(.69,.54,.41),bands);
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
      col += atmosphere(kind)*pow(1.-facing,3.)*(.022+.31*terminator)*(kind < .5 ? 1. : .63);
      if (kind > 2.5) {
        vec3 plane = ringPlane(style.w), hitPoint = ray*hit-body.xyz;
        float distanceToRing = -dot(plane,hitPoint)/dot(plane,light);
        float radiusInRing = length(hitPoint+light*distanceToRing)/body.w;
        col *= 1.-step(0.,distanceToRing)*ringBelt(radiusInRing)*.49;
      }
      return col;
    }

    vec3 shadeAir(vec3 ray, float front, vec4 body, vec4 style) {
      if (style.z <= .0) return vec3(0.);
      float t = dot(body.xyz,ray);
      float height = length(body.xyz-ray*t)/body.w-1.;
      if (height < 0. || height > .19 || t > front) return vec3(0.);
      vec3 edge = normalize(ray*t-body.xyz);
      float sunlit = smoothstep(-.55,.82,dot(edge,sun(style.w)));
      float thin = exp(-height*60.), scatter = exp(-height*19.);
      float amount = (thin*.28+scatter*.102)*(.058+sunlit*.94);
      return atmosphere(style.x)*amount*style.z*(style.x < .5 ? 1. : .69);
    }
    void drawRing(inout vec3 col, inout float front, vec3 ray, vec4 body, vec4 style) {
      if (style.x < 2.5 || style.z <= .0) return;
      vec3 plane = ringPlane(style.w);
      float denominator = dot(plane,ray);
      if (abs(denominator) < .0001) return;
      float distanceToRing = dot(plane,body.xyz)/denominator;
      if (distanceToRing <= 0. || distanceToRing > front) return;
      vec3 point = ray*distanceToRing;
      float radius = length(point-body.xyz)/body.w;
      float band = ringBelt(radius);
      if (band <= .002) return;
      vec3 light = sun(style.w);
      float shadow = hitSphere(point+light*.012,light,body) < 1.e4 ? .13 : 1.;
      float grains = .77+.18*sin(radius*163.)+.05*sin(radius*353.);
      vec3 rock = mix(vec3(.26,.22,.33),vec3(.71,.60,.45),smoothstep(1.35,1.93,radius));
      col = mix(col,rock*grains*shadow,band*style.z*.86);
      if (band > .39) front = distanceToRing;
    }

    void main() {
      float aspect = resolution.x/resolution.y;
      vec2 plane = uv*vec2(aspect,1.);
      vec3 ray = normalize(vec3(plane*.55,1.));
      vec2 drift = vec2(sin(journey*.43)*.088,journey*.075)+look*.40;
      vec3 skyRay = normalize(vec3(plane*.78+drift*.58,1.));
      vec3 dust = texture2D(nebulaMap,sphereUV(skyRay)).rgb;
      vec3 sky = vec3(.006,.011,.025);
      sky += vec3(.067,.132,.26)*dust.r*1.03;
      sky += vec3(.24,.097,.17)*pow(dust.g,1.28)*1.07;
      sky += vec3(.22,.15,.26)*dust.b*.68;
      sky += vec3(.021,.035,.073)*exp(-dot(plane-vec2(.38,.36),plane-vec2(.38,.36))*.77);
      sky += stars((plane+drift*.76)*117.,.976,.22);
      sky += stars((plane+drift*1.27)*57.+117.,.981,.52);
      sky += stars((plane+drift*1.90)*19.-43.,.989,.47);

      // The remote moon and both passing worlds share the same perspective and occlusion.
      float moonX = mix(-.55,.08,smoothstep(.45,.95,aspect))+sin(journey*.59)*.26;
      vec4 moon = vec4(moonX*aspect*12.,
                       6.5+sin(journey*.27)*1.18, 29., 1.48);
      vec2 moonHit = visibleSphere(ray,moon);
      float front = moonHit.x;
      vec3 col = sky;
      if (front < 1.e4) {
        vec3 normal = normalize(ray*front-moon.xyz);
        vec4 detail = texture2D(geologyMap,sphereUV(spin(normal,.6)));
        float light = max(0.,dot(normal,sun(.28)));
        vec3 lunar = vec3(.42,.31,.34)*(.16+light*.91)*(.52+detail.r*.88);
        col = mix(sky,lunar,moonHit.y);
      }

      vec2 a = styleA.z > .0 ? visibleSphere(ray,bodyA) : vec2(1.e4,0.);
      vec2 b = styleB.z > .0 ? visibleSphere(ray,bodyB) : vec2(1.e4,0.);
      if (a.x < front && a.x <= b.x) {
        col = mix(col,shadeWorld(ray,a.x,bodyA,styleA),styleA.z*a.y);
        front = a.x;
      } else if (b.x < front) {
        col = mix(col,shadeWorld(ray,b.x,bodyB,styleB),styleB.z*b.y);
        front = b.x;
      }
      drawRing(col,front,ray,bodyA,styleA);
      drawRing(col,front,ray,bodyB,styleB);
      col += shadeAir(ray,front,bodyA,styleA)+shadeAir(ray,front,bodyB,styleB);
      col *= 1.-.18*dot(uv*.64,uv*.64);
      col = pow(1.-exp(-col*1.36),vec3(.88));
      gl_FragColor = vec4(col,1.);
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

  function bindProgram(target) {
    gl.useProgram(target);
    const position = gl.getAttribLocation(target, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  }

  const mapSizes = {surfaceMap: 1024, geologyMap: 512, nebulaMap: 768};
  function bakeMaps(vertexShader) {
    let baking, framebuffer;
    try {
      baking = link(vertexShader, bakeFragment);
      bindProgram(baking);
      gl.uniform1i(gl.getUniformLocation(baking, 'noiseMap'), 0);
      const mode = gl.getUniformLocation(baking, 'mode');
      framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      Object.values(mapSizes).forEach((size, index) => {
        const map = gl.createTexture();
        maps.push(map);
        gl.activeTexture(gl.TEXTURE1 + index);
        gl.bindTexture(gl.TEXTURE_2D, map);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size / 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, index < 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Unable to bake sky textures');
        gl.viewport(0, 0, size, size / 2);
        gl.uniform1f(mode, index);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (framebuffer) gl.deleteFramebuffer(framebuffer);
      if (baking) gl.deleteProgram(baking);
    }
  }

  function initGraphics() {
    let vertexShader;
    try {
      gl = canvas.getContext('webgl', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power'});
      if (!gl) throw Error('WebGL unavailable');
      vertexShader = compile(gl.VERTEX_SHADER, vertex);
      program = link(vertexShader, fragment);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]), gl.STATIC_DRAW);
      const pixels = new Uint8Array(256 * 256);
      let seed = 0x6a09e667;
      for (let i = 0; i < pixels.length; i++) {
        seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
        pixels[i] = seed & 255;
      }
      noiseTexture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, noiseTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, pixels);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      bakeMaps(vertexShader);
      bindProgram(program);
      const samplers = Object.keys(mapSizes);
      for (const name of ['resolution', 'look', 'journey', 'bodyA', 'bodyB', 'styleA', 'styleB', ...samplers]) {
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      samplers.forEach((name, index) => gl.uniform1i(uniforms[name], index + 1));
      root.dataset.renderer = 'webgl';
      resizeCanvas();
    } catch (error) {
      root.dataset.renderer = 'fallback';
      contextLost = true;
      if (gl) {
        maps.forEach(map => gl.deleteTexture(map));
        if (noiseTexture) gl.deleteTexture(noiseTexture);
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
      console.warn('Space is using its static sky:', error.message);
    } finally {
      if (gl && vertexShader) gl.deleteShader(vertexShader);
      if (contextLost) gl = null;
    }
  }

  function resizeCanvas() {
    if (!gl || contextLost) return;
    const pixelBudget = viewWidth < 600 ? 390000 : 900000;
    const ratio = Math.min(devicePixelRatio || 1, 1.35, 1240 / viewWidth,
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

  const worldKinds = [0, 1, 2, 3, 0, 2, 1, 3];
  const depths = [10.4, 11.8, 12.4, 14.2];
  const angularSizes = [.278, .264, .249, .191];
  const noBody = [0, 0, 1, 0];
  const noStyle = [0, 0, 0, 0];
  function placeWorld(scene, shift, bodyUniform, styleUniform) {
    if (scene === undefined) {
      gl.uniform4fv(bodyUniform, noBody);
      gl.uniform4fv(styleUniform, noStyle);
      return;
    }
    const kind = worldKinds[scene % worldKinds.length];
    const aspect = viewWidth / viewHeight;
    const portrait = aspect < .83 && viewWidth < 810;
    const distance = depths[kind] * (shift < 0 ? 1 - shift * .46 : 1 - shift * .17);
    const x = (portrait ? .38 : .41) + (kind === 3 ? -.063 : 0) + (Math.abs(shift) * .20) + lookX * .034;
    const y = (portrait ? .44 : scene === 0 ? .16 : .072)
      + 1.97 * Math.sign(shift) * Math.abs(shift) ** 1.24 + lookY * .038;
    const variation = scene === 0 ? 1.04 : 1 + Math.sin(scene * 2.2) * .046;
    const size = angularSizes[kind] * (portrait ? .86 : 1) * variation;
    const opacity = 1 - smooth(.78, 1, Math.abs(shift));
    gl.uniform4f(bodyUniform, x * aspect * distance * .55, y * distance * .55, distance, depths[kind] * size);
    gl.uniform4f(styleUniform, kind, scene * 1.13 + .52 + shift * .24, opacity, scene * .65 + .23);
  }

  function paintSky(value) {
    const whole = Math.floor(value);
    const blend = value - whole;
    const scene = index => index === 0 ? 0 : entries[index - 1]?.world;
    placeWorld(scene(whole), blend, uniforms.bodyA, uniforms.styleA);
    placeWorld(scene(whole + 1), blend - 1, uniforms.bodyB, uniforms.styleB);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.look, lookX * .036, lookY * .049);
    gl.uniform1f(uniforms.journey, value);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!root.hasAttribute('data-space-ready')) root.dataset.spaceReady = 'true';
  }

  const formatPosition = number => String(number).padStart(2, '0');
  function measureLayout() {
    const width = innerWidth;
    const height = innerHeight;
    const resized = width !== viewWidth || height !== viewHeight;
    viewWidth = width;
    viewHeight = height;
    const scroll = window.scrollY;
    const viewportCenter = height * (width <= 800 ? .55 : .50);
    entries = [...courseRoot.querySelectorAll('[data-course-id]')].map(card => {
      const rect = card.getBoundingClientRect();
      return {
        card,
        world: worldByCourse.get(card.dataset.courseId),
        anchor: scroll + rect.top + rect.height * .5 - viewportCenter
      };
    });
    const lastAnchor = entries.at(-1)?.anchor ?? 0;
    closingAnchor = Math.max(lastAnchor + height * .25, scroll + backup.getBoundingClientRect().top - height * .40);
    if (resized) resizeCanvas();
  }

  function scrollProgress(scroll) {
    if (!entries.length) return 0;
    const next = entries.findIndex(entry => entry.anchor > scroll);
    if (next === 0) return clamp(scroll / Math.max(1, entries[0].anchor));
    if (next < 0) {
      const last = entries.at(-1).anchor;
      return entries.length + clamp((scroll - last) / (closingAnchor - last));
    }
    const from = entries[next - 1].anchor;
    return next + clamp((scroll - from) / (entries[next].anchor - from));
  }

  function updateCourseState(value) {
    const index = entries.length ? clamp(Math.round(value) - 1, 0, entries.length - 1) : -1;
    const card = entries[index]?.card ?? null;
    if (index !== currentIndex || card !== currentCard) {
      currentCard?.removeAttribute('aria-current');
      currentCard = card;
      currentCard?.setAttribute('aria-current', 'true');
      currentIndex = index;
    }
    const text = index < 0 ? '—' : formatPosition(index + 1) + ' / ' + formatPosition(entries.length);
    if (positionLabel.textContent !== text) positionLabel.textContent = text;
    const navigationIndex = requestedIndex ?? index;
    setDisabled(previousCourse, navigationIndex <= 0);
    setDisabled(nextCourse, navigationIndex >= entries.length - 1);

    // Return to the default styles before a card leaves the animation's range.
    const nearby = [];
    if (!motion.matches) {
      const start = Math.max(0, Math.floor(value) - 2);
      for (let i = start; i < Math.min(entries.length, start + 4); i++) {
        const distance = i + 1 - value;
        if (Math.abs(distance) >= 1.4) continue;
        const {card: neighbor} = entries[i];
        const weight = 1 - smooth(.73, 1.4, Math.abs(distance));
        neighbor.style.setProperty('--space-course-lift', (clamp(distance, -1, 1) * 21 * weight).toFixed(1) + 'px');
        neighbor.style.setProperty('--space-course-visibility', (1 - smooth(0, .72, Math.abs(distance)) * .27 * weight).toFixed(3));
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
    card.style.removeProperty('--space-course-lift');
    card.style.removeProperty('--space-course-visibility');
  }

  function stopFollowingNavigation() {
    if (requestedIndex === null) return;
    requestedIndex = null;
    schedule();
  }

  function moveToCourse(step) {
    const index = (requestedIndex ?? currentIndex) + step;
    const entry = entries[index];
    if (!entry) return;
    requestedIndex = index;
    window.scrollTo({top: entry.anchor, behavior: motion.matches ? 'instant' : 'smooth'});
    schedule();
  }

  function draw(now) {
    frame = 0;
    if (!active || document.hidden) return;
    const changed = layoutDirty;
    if (changed) {
      layoutDirty = false;
      measureLayout();
    }
    const scroll = window.scrollY;
    const value = scrollProgress(scroll);
    if (requestedIndex !== null && (!entries[requestedIndex] ||
      Math.abs(scroll - entries[requestedIndex].anchor) < 2)) requestedIndex = null;

    // The copy and camera use document position directly, without a queued or timed transition.
    const scrolled = value !== progress;
    progress = value;
    updateCourseState(value);
    queueGraphics();
    if (!gl || contextLost) return;

    const reduce = motion.matches;
    const elapsed = lastDraw ? now - lastDraw : 16.7;
    const weight = 1 - Math.exp(-elapsed / 57);
    lookX = reduce ? 0 : mix(lookX, pointerX, weight);
    lookY = reduce ? 0 : mix(lookY, pointerY, weight);
    const looking = !reduce && Math.hypot(lookX - pointerX, lookY - pointerY) > .006;
    if (!renderDirty && !(!reduce && (changed || scrolled || looking))) return;
    paintSky(reduce ? 0 : value);
    renderDirty = false;
    lastDraw = now;
    // Lower fill cost only during a sustained run of slow interactive frames.
    if (scrolled && elapsed > 30 && elapsed < 120) slowTime += elapsed;
    else slowTime = Math.max(0, slowTime - elapsed * 2);
    if (slowTime > 240 && quality > .55) {
      quality = Math.max(.55, quality * .84);
      slowTime = 0;
      resizeCanvas();
    }
    if (looking || renderDirty) schedule();
  }

  function schedule() {
    if (active && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function invalidateLayout() {
    if (!active) return;
    layoutDirty = true;
    requestedIndex = null;
    schedule();
  }

  function pause() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(graphicsFrame);
    frame = graphicsFrame = lastDraw = 0;
  }

  function releaseCourseState() {
    currentCard?.removeAttribute('aria-current');
    styledCards.forEach(clearCard);
    styledCards = [];
    currentCard = null;
    currentIndex = -1;
    requestedIndex = null;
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
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', invalidateLayout, {passive: true});
  addEventListener('wheel', stopFollowingNavigation, {passive: true});
  addEventListener('pointerdown', event => {
    if (!courseNav.contains(event.target)) stopFollowingNavigation();
  }, {passive: true});
  addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) stopFollowingNavigation();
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
  });
  canvas.addEventListener('webglcontextrestored', () => {
    gl = program = buffer = noiseTexture = null;
    maps = [];
    contextLost = false;
    schedule();
  });
  addEventListener('pagehide', pause);
  addEventListener('pageshow', invalidateLayout);
  select(['classic', 'space', 'terrain', 'weft', 'form'].includes(root.dataset.theme) ? root.dataset.theme : 'classic', false);
})();
