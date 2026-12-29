/* Space: course scrolling steers a camera through the learning route. */
(() => {
  'use strict';
  const kingdomSound = document.getElementById('space-kingdom-audio');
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
  const corners=journeyNav.mount(story,1);corners.group.hidden=true;
  const choices = [...document.querySelectorAll('[data-theme-choice]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = 'ai_learning_visual_theme';
  const atmosphereShell = 1.19;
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
  let navigation = null, kingdomMirrorY = null;
  const entranceShell=document.querySelector('.station-shell');
  let stationHeld=false;
  const stationPair=()=>worlds[0]?.id==='old-2' && worlds[1]?.id==='old-3';
  function holdStation(value) {
    stationHeld=Boolean(value);
    root.toggleAttribute('data-station-hold',stationHeld);
  }
  function stationShell(value) {
    const outbound=active && stationPair() && value>=0 && value<1;
    const flat=outbound && !projectCopy;
    root.toggleAttribute('data-station-flat',flat);
    if (flat) {
      // A GPU-less browser sees the same disc in the same glass; distance changes, not identity.
      const t=smooth(0,1,value),sky=entranceShell.parentElement;
      sky.style.setProperty('--station-disc-x',String(68+3*t)+'%');
      sky.style.setProperty('--station-disc-y',String(27+17*t)+'%');
      sky.style.setProperty('--station-disc-scale',String(.44+.56*t));
    }
    const span=projectCopy?.17:.46;
    const near=outbound && value<span;
    root.toggleAttribute('data-station-near',near);
    if (!near) return;
    const ease=smooth(0,span,value);
    entranceShell.style.setProperty('--station-shell-scale',String(1+.22*ease));
    entranceShell.style.setProperty('--station-shell-alpha',String(1-ease));
  }
  let viewWidth = innerWidth, viewHeight = innerHeight, closingAnchor = 1, layoutDirty = true;
  let viewDpr = globalThis.devicePixelRatio || 1;
  let progress = -1, frame = 0, graphicsFrame = 0, projectCopy = false;
  let flightDirection = 1;
  let gl, graphics;
  let contextLost = false, renderDirty = true, lastDraw = 0;
  const flightScales = [1,.86,.74,.64,.55,.46,.38,.33];
  let quality = 1, flightTier = 1, drawingFlight = false, detailTimer = 0;
  const kingdomOptions = new URLSearchParams(location.search);
  const kingdomResolutionMode = kingdomOptions.get('kingdomRes');
  const continuousKingdomCamera = kingdomOptions.get('kingdomCamera') !== 'legacy';
  const boundedSwipe = kingdomOptions.get('kingdomSwipe') !== 'native' && 'PointerEvent' in window;
  let townDrag = null, manualStop = false, swallowedTap = false;
  const kingdomCoarsePointer = matchMedia('(pointer: coarse)');
  const holdKingdomBuffer = kingdomResolutionMode === 'hold';
  const fullKingdomLod = kingdomOptions.get('kingdomLod') === 'full';
  const fastKingdomRecovery = kingdomResolutionMode !== 'slow';
  let kingdomLastResize = -Infinity;
  let kingdomProfiler = null;
  if (kingdomOptions.get('kingdomPerf') === '1') {
    const profilerUrl = new URL('space-worlds/kingdom-perf.js?v=3', document.baseURI);
    import(profilerUrl.href).then(({createKingdomProfiler})=>{
      kingdomProfiler=createKingdomProfiler();
      kingdomProfiler?.setVisible(false);
      schedule();
    }).catch(error=>console.warn('第一课性能面板无法载入：',error.message));
  }
  let kingdomMoving = false;
  let frameCost = 0, slowFrames = 0, steadyFrames = 0;
  let cameraProgress = -1, cameraVelocity = 0, thrust = 0, ambience = 0, ambientTimer = 0, insideRoom = false;
  let pointerX = 0, pointerY = 0, lookX = 0, lookY = 0;
  let worldSequence;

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

  const kingdomSkyVertex = `
    attribute vec2 position;
    varying vec3 tint;
    uniform float skyDepth;
    ${projection}
    void main() {
      vec3 line=normalize(viewBasis*vec3(position*vec2(aspect,1.)*lens.z-lens.xy,1.));
      float horizon=line.y*.902-line.z*.426;
      float afterglow=exp(-abs(horizon+.045)*5.3);
      float sun=max(0.,dot(line,vec3(-.6241,.3121,.7148)));
      tint=mix(vec3(.21,.56,.84),vec3(.83,.91,.97),afterglow*.86)+vec3(.16,.071,.040)*pow(sun,15.);
      gl_Position=vec4(position,skyDepth,1.);
    }`;
  const kingdomSkyFragment = `
    precision mediump float;
    varying vec3 tint;
    void main(){gl_FragColor=vec4(tint,1.);}
  `;

  const skyFragment = `
    precision highp float;
    varying vec3 direction;
    uniform sampler2D nebulaMap;
    uniform vec3 cameraPosition, veilCenter, veilTint, skyMist;
    uniform float journey, cruise, ambience, daylight, storySky;
    vec3 daySky() {
      vec3 line=normalize(direction);
      float horizon=line.y*.902-line.z*.426;
      float afterglow=exp(-abs(horizon+.045)*5.3);
      float sun=max(0.,dot(line,normalize(vec3(-.62,.31,.71))));
      vec3 zenith=mix(mix(vec3(.28,.43,.70),skyMist,.32),vec3(.21,.56,.84),storySky);
      vec3 horizonColor=mix(vec3(.81,.70,.78),vec3(.83,.91,.97),storySky);
      return mix(zenith,horizonColor,afterglow*.86)+vec3(.16,.071,.040)*pow(sun,15.);
    }
    void main() {
      if (daylight >= .999) {
        gl_FragColor=vec4(daySky(),1.);
        return;
      }
      vec2 drift=vec2(sin(ambience*.16),cos(ambience*.13)-1.)*.0045;
      vec3 ray=direction+vec3(drift-cameraPosition.xy*.00021,0.);
      vec2 uv=ray.xy/dot(abs(ray),vec3(1.));
      if (ray.z < 0.) uv=(1.-abs(uv.yx))*sign(uv.xy);
      vec3 color=texture2D(nebulaMap,uv*.5+.5).rgb*(.965+.035*cos(journey*1.12));
      if (cruise > .001) {
        // A local cloud bank moves through the distant galactic dust as the eye goes by.
        vec3 compression=vec3(.73,1.13,.28);
        vec3 localRay=normalize(direction*compression), offset=(veilCenter-cameraPosition)*compression;
        float depth=dot(offset,localRay);
        vec3 miss=offset-localRay*max(0.,depth);
        float bank=exp(-dot(miss,miss)*.013)*smoothstep(-4.,9.,depth);
        float folds=smoothstep(.09,.58,texture2D(nebulaMap,uv*.72+vec2(.68,.43)).b);
        color+=cruise*(vec3(.020,.013,.043)*smoothstep(.19,.58,color.b)+veilTint*bank*(.048+.36*folds));
      }
      if (daylight > .001) color=mix(color,daySky(),daylight);
      gl_FragColor=vec4(color,1.);
    }`;

  const vistaVertex = `
    attribute vec3 position;
    attribute vec2 texcoord, matte;
    uniform vec3 cameraPosition, siteEye;
    uniform mat3 siteBasis;
    varying vec2 artUv, edges;
    varying vec3 localRay;
    ${projection}
    void main() {
      localRay=position-siteEye;
      artUv=texcoord;
      edges=matte;
      gl_Position=project(viewPoint(siteBasis*localRay));
    }`;

  const vistaFragment = `
    precision highp float;
    uniform sampler2D roomMap;
    uniform vec4 roomTexels;
    uniform vec3 siteEye, aperture;
    uniform float vistaOpacity;
    varying vec2 artUv, edges;
    varying vec3 localRay;
    void main() {
      if (siteEye.z < aperture.y) {
        float t=(aperture.y-siteEye.z)/max(.0001,localRay.z);
        vec2 gate=abs(siteEye.xy+t*localRay.xy);
        if (aperture.x < 1.5) {
          if (dot(gate,gate) > aperture.z*aperture.z) discard;
        } else if (gate.x>aperture.z || gate.y>aperture.z*.76 || gate.x+gate.y>aperture.z*1.54) discard;
      }
      float extent=max(abs(edges.x),abs(edges.y));
      float frame=1.-smoothstep(1.41,1.83,extent);
      vec2 uv=clamp(artUv,0.,1.)*roomTexels.xy+roomTexels.zw;
      gl_FragColor=vec4(texture2D(roomMap,uv).rgb,frame*vistaOpacity);
    }`;

  const entryVertex = `
    attribute vec2 position;
    uniform mat3 cloudBasis;
    varying vec3 direction;
    ${projection}
    void main() {
      vec3 ray=viewBasis*vec3(position*vec2(aspect,1.)*lens.z-lens.xy,1.);
      direction=vec3(dot(ray,cloudBasis[0]),dot(ray,cloudBasis[1]),dot(ray,cloudBasis[2]));
      gl_Position=vec4(position,0.,1.);
    }`;

  // The atmosphere is a continuous layer around the camera. At a grazing
  // angle light travels farther through it, so the horizon brightens first.
  const entryFragment = `
    precision highp float;
    varying vec3 direction;
    uniform vec3 cloudEye;
    uniform vec4 entry;

    void main() {
      vec3 ray=normalize(direction);
      float horizon=1.-smoothstep(.09,.86,abs(ray.y));
      vec2 flow=cloudEye.xz*vec2(.076,.062)+ray.xz*vec2(2.2,1.65);
      float layers=sin(flow.x+flow.y*.79+ray.y*3.2)*sin(flow.y*1.22-ray.y*3.4);
      float distance=smoothstep(.0,.9,entry.x);
      float extinction=entry.x*(.16+5.0*entry.x*entry.x);
      float path=mix(.86,1.18,horizon)+layers*mix(.03,.106,distance);
      float opacity=1.-exp(-extinction*path*(1.+entry.y*.033));
      vec3 frost=mix(vec3(.795,.873,.985),vec3(.987,.994,1.),distance);
      vec3 light=frost+vec3(.022,.013,.001)*(horizon+.24*layers);
      gl_FragColor=vec4(light,opacity);
    }`;

  // Trace a shallow volume in the valley's coordinates. The same cloud ridges
  // seen from above pass the camera during the descent and thin out underneath.
  const cloudSeaFragment = `
    precision highp float;
    varying vec3 direction;
    uniform sampler2D noiseMap;
    uniform vec3 cloudEye;
    uniform vec2 cloudSea;

    float noise(vec2 p) { return texture2D(noiseMap,(p+.5)/256.).r; }

    void main() {
      vec3 ray=normalize(direction);
      float vertical=ray.y>=0. ? max(ray.y,.000001) : min(ray.y,-.000001);
      float lower=(11.3-cloudEye.y)/vertical, upper=(20.2-cloudEye.y)/vertical;
      float near=max(0.,min(lower,upper)), far=min(120.,max(lower,upper));
      if (far<=near) discard;
      vec2 wind=vec2(cloudSea.y*.033,-cloudSea.y*.019);
      float offset=.24+.52*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 light=vec3(0.);
      float clear=1.;
      for (int i=0;i<12;i++) {
        float unit=float(i)/12.;
        float next=(float(i)+1.)/12.;
        float start=mix(near,far,unit*unit), end=mix(near,far,next*next);
        vec3 point=cloudEye+ray*mix(start,end,offset);
        vec2 field=(point.xz+vec2(.34,-.22)*(point.y-15.)+wind)*.122+vec2(8.23,12.61);
        field+=vec2(.83*sin(field.y*1.13),.78*sin(field.x*.83));
        float pillow=noise(field), ripples=noise(field*2.32+vec2(3.81,6.93));
        float crown=15.02+4.79*smoothstep(.21,.81,pillow*.70+ripples*.30);
        float base=11.5+2.1*noise(field*.46+vec2(13.6,8.3));
        float density=(1.-smoothstep(crown-.98,crown+.19,point.y))*smoothstep(base,base+2.65,point.y);
        density*=mix(.41,1.14,smoothstep(.18,.82,pillow));
        if (density>.006) {
          float sunward=noise(field+vec2(-.19,-.12));
          float edge=smoothstep(-2.15,.25,point.y-crown);
          float sun=clamp(.18+.63*edge+1.17*(pillow-sunward)+.24*ripples,0.,1.);
          vec3 shade=mix(vec3(.66,.76,.91),vec3(1.,.995,.981),sun);
          float cover=1.-exp(-1.57*density*min(end-start,3.8));
          light+=clear*cover*shade;
          clear*=1.-cover;
        }
        if (clear<.016) break;
      }
      float opacity=1.-clear;
      float haze=1.-smoothstep(77.,120.,near);
      gl_FragColor=vec4(light/max(.001,opacity),opacity*cloudSea.x*haze);
    }`;

  const sceneryVertex = `
    attribute vec3 position, normal;
    attribute vec4 paint;
    uniform vec3 cameraPosition;
    uniform float ambience;
    varying vec3 face, surface, ray;
    varying vec4 pigment;
    varying float installation;
    ${projection}
    void main() {
      surface=position;
      face=normal;
      surface.y+=step(24.5,paint.w)*sin(ambience*.28+position.z*.24)*.053;
      ray=surface-cameraPosition;
      installation=step(8.,paint.w)*(1.-step(16.,paint.w));
      pigment=vec4(paint.rgb,paint.w-8.*installation);
      gl_Position=project(viewPoint(ray));
    }`;

  const sceneryFragment = `
    precision highp float;
    uniform sampler2D meadowMap;
    uniform float presence, ambience;
    uniform vec4 placeLight;
    varying vec3 face, surface, ray;
    varying vec4 pigment;
    varying float installation;
    void main() {
      float visibility=mix(presence,1.,installation);
      if (visibility < .008) discard;
      vec3 n=normalize(face);
      vec3 light=normalize(vec3(-.41,.64,-.65));
      vec3 view=normalize(-ray);
      float diffuse=max(0.,dot(n,light));
      float facing=abs(dot(n,view));
      float grazing=pow(1.-facing,4.);
      float glint=max(0.,dot(n,normalize(light+view)));
      float kind=pigment.w;
      vec2 grainUv=vec2(surface.x+surface.y*.76,surface.z-surface.y*.31);
      vec3 bounce=mix(vec3(.24,.36,.63),vec3(.64,.65,.79),.5+.5*n.y);
      vec3 color=pigment.rgb*(.50*bounce+.92*diffuse);
      if (kind > 24.5) {
        float softLight=smoothstep(-.43,.90,dot(n,vec3(-.41,.84,-.37)));
        color=mix(vec3(.69,.78,.93),vec3(1.,.985,.948),softLight)*pigment.rgb;
      } else if (kind > 19.5) {
        float glaze=texture2D(meadowMap,grainUv*1.37).r;
        color=pigment.rgb*(.79+.13*diffuse+.12*glaze)+vec3(.075,.12,.20)*(grazing*.18+pow(glint,26.)*.28);
      } else if (kind > 18.5) {
        float fiber=texture2D(meadowMap,grainUv*13.).r;
        color=pigment.rgb*(.93+.09*diffuse+.018*fiber);
      } else if (kind > 17.5) {
        float patina=texture2D(meadowMap,grainUv*1.67).b;
        color=pigment.rgb*(.77+.26*diffuse+.074*patina)+bounce*.09*grazing;
        color+=vec3(.51,.38,.31)*pow(glint,28.)*.10;
        color=mix(color,vec3(.69,.66,.79),smoothstep(9.,31.,length(ray))*.29);
      } else if (kind > 16.5) {
        float wave=texture2D(meadowMap,grainUv*vec2(.32,1.72)+vec2(.023,.061)*ambience).g;
        float ripples=smoothstep(.44,.76,wave)*.44;
        color=mix(pigment.rgb,vec3(.69,.73,.92),grazing*.63+ripples*.39);
        color+=vec3(.98,.78,.76)*(pow(glint,8.)*.25+ripples*.16);
      } else if (kind > 15.5) {
        vec2 grain=texture2D(meadowMap,grainUv*.78).rb;
        float strata=grain.y;
        color=pigment.rgb*(.73+.30*diffuse+.14*strata+.13*grain.x);
        color+=vec3(.20,.10,.23)*smoothstep(.54,.74,strata)*.24;
        color=mix(color,vec3(.68,.66,.81),smoothstep(9.,36.,length(ray))*.36);
      } else if (kind > 6.5) {
        float grain=texture2D(meadowMap,grainUv*.41).b;
        color=pigment.rgb*(.55+.52*diffuse+.22*grain)+bounce*.14;
        color+=vec3(.34,.48,.67)*(grazing*.22+pow(glint,21.)*.28);
      } else if (kind > 5.5) {
        color=pigment.rgb*(.58+.38*diffuse+.47*grazing)+bounce*.18;
      } else if (kind < .5) {
        vec3 grain=texture2D(meadowMap,grainUv*.38).rgb;
        float strata=grain.b;
        float powder=grain.r;
        float shadow=smoothstep(.20,.58,strata);
        float seam=pow(1.-abs(2.*grain.g-1.),7.);
        color*=mix(vec3(.58,.59,.72),vec3(1.10,1.06,1.04),shadow)*(.83+.31*powder);
        color+=pigment.rgb*vec3(.39,.24,.20)*seam*diffuse;
        color+=vec3(.28,.24,.48)*grazing*(.23+diffuse*.41)+pow(glint,28.)*.041;
      } else if (kind > 3.5 && kind < 4.5) {
        vec2 grain=texture2D(meadowMap,grainUv*vec2(.41,.53)).rb;
        float strata=grain.y;
        float frost=grain.x;
        float vein=smoothstep(.52,.75,strata)*(.40+frost*.60);
        color*=.76+.46*frost;
        color+=mix(vec3(.065,.23,.33),vec3(.32,.33,.58),strata)*(grazing*.71+vein*.56);
        color+=vec3(.49,.72,.83)*pow(glint,38.)*.72;
      } else if (kind < 1.5) {
        float brushed=texture2D(meadowMap,grainUv*vec2(.31,2.2)).r;
        color*=.92+.16*brushed;
        color+=bounce*(.091+.27*grazing)+pow(glint,62.)*.48+pow(glint,11.)*vec3(.14,.119,.10);
      } else if (kind < 2.5) {
        color=pigment.rgb*(1.25+.22*grazing+.105*sin(ambience*.8+surface.z*.32));
      } else if (kind < 3.5) {
        color+=(.18+grazing*.49)*vec3(.27,.44,.70)+pow(glint,49.)*vec3(.33,.53,.78);
      }
      if (kind > 17.5 && placeLight.w > .001) {
        vec3 lamp=placeLight.xyz-surface;
        float falloff=exp(-dot(lamp,lamp)*2.9);
        color+=pigment.rgb*vec3(.30,.15,.062)*falloff*placeLight.w;
      }
      float distanceHaze=smoothstep(38.,93.,length(ray));
      color=mix(color,vec3(.19,.19,.38),distanceHaze*.18);
      float opacity=kind > 20.5 && kind < 21.5 ? .59+grazing*.21 : 1.;
      gl_FragColor=vec4(color,opacity*visibility*(1.-distanceHaze*.88));
    }`;

  const walkerVertex = `
    attribute vec3 position, normal;
    attribute vec4 paint;
    uniform mat3 walkerBasis;
    uniform vec3 walkerOrigin, cameraPosition;
    varying vec3 color, lighting;
    ${projection}
    void main() {
      gl_Position=project(viewPoint(walkerOrigin+walkerBasis*position-cameraPosition));
      lighting=normalize(walkerBasis*normal);
      color=paint.rgb;
    }`;

  // Light the modeled detail at the vertices. Only near surfaces sample grain.
  const villageVertex = `
    attribute vec3 position, normal;
    attribute vec4 paint;
    uniform vec3 cameraPosition;
    uniform float ambience;
    uniform vec4 placeLight;
    varying vec3 color;
    varying vec4 material;
    varying vec2 detail;
    ${projection}
    void main() {
      vec3 spot=position;
      float kind=paint.w;
      if (kind > 24.5) spot.y+=sin(ambience*.28+spot.z*.24)*.053;
      vec3 ray=spot-cameraPosition;
      float shade=dot(normal,vec3(-.41,.70,-.58));
      float diffuse=max(0.,shade);
      float distance=length(ray);
      color=paint.rgb*mix(vec3(.71,.72,.80),vec3(1.09,1.03,.93),diffuse)+vec3(.028,.031,.045);
      if (kind > 24.5) {
        float sun=smoothstep(-.48,.90,dot(normal,vec3(-.41,.84,-.37)));
        float base=smoothstep(-.93,.20,normal.y);
        color=paint.rgb*mix(vec3(.66,.75,.91),vec3(.997,.985,.948),sun)*(.92+.08*base);
      } else if (kind > 23.5) {
        color=paint.rgb*mix(vec3(.71,.78,.86),vec3(1.07,1.025,.96),diffuse);
        color=mix(color,vec3(.61,.63,.80),smoothstep(12.,44.,distance)*.25);
      } else if (kind > 22.5) {
        color=mix(color,vec3(.73,.70,.83),smoothstep(13.,39.,distance)*.14);
      } else if (kind > 18.5) {
        color=paint.rgb*(.96+.072*diffuse);
      } else if (kind < 0.) {
        color=paint.rgb;
      } else if (kind < 2.5) {
        color=paint.rgb*(1.09+.053*sin(ambience*.80+spot.z*.32));
      }
      if (kind > 17.5 && kind < 23.5) {
        vec3 lamp=placeLight.xyz-spot;
        color+=paint.rgb*vec3(.19,.096,.044)*exp(-dot(lamp,lamp)*2.9)*placeLight.w;
      }
      material=vec4(spot,kind);
      detail=vec2(1.-smoothstep(8.,33.,distance),abs(normal.y));
      gl_Position=project(viewPoint(ray));
    }`;

  const villageFragment = `
    precision highp float;
    uniform float presence, ambience;
    uniform sampler2D meadowMap;
    varying vec3 color;
    varying vec4 material;
    varying vec2 detail;
    void main() {
      float kind=material.w;
      if (kind < 0.) {
        gl_FragColor=vec4(color,presence*clamp(-1.-kind,0.,.32));
        return;
      }
      vec3 lit=color;
      if (detail.x > .01) {
        vec2 xy=material.xz+material.y*vec2(.29,-.65)*(1.-detail.y);
        if (kind == 17.) {
          vec2 current=xy*vec2(.35,2.6)+vec2(ambience*.023,-ambience*.051);
          float ripple=smoothstep(.43,.71,texture2D(meadowMap,current).g);
          lit+=vec3(.062,.12,.13)*ripple*detail.x;
        } else if (kind >= 18. && kind < 24.5) {
          vec3 grain=texture2D(meadowMap,xy*(kind==19. ? 6.2 : 1.9)).rgb-.5;
          float amount=kind==24. ? .24 : kind==19. ? .043 : .13;
          lit*=1.+dot(grain,vec3(.43,.21,.55))*detail.x*amount;
        }
      }
      gl_FragColor=vec4(lit,presence);
    }`;

  const walkerFragment = `
    precision mediump float;
    varying vec3 color, lighting;
    void main() {
      float sun=max(0.,dot(normalize(lighting),normalize(vec3(-.39,.80,-.47))));
      gl_FragColor=vec4(color*(.71+.32*sun)+vec3(.062,.054,.073),1.);
    }`;

  const ringPlane = `
    vec3 ringPlane(float heading) {
      return normalize(vec3(.33+sin(heading)*.10,.86,-.35+cos(heading)*.17));
    }`;

  // The notebook fly-in fills the screen with ice. Specialize only this
  // material so drivers can drop the other worlds, rings and shell branches
  // without keeping a second copy of the art or lighting equations.
  const planetMode = `
    #ifdef NOTEBOOK_SURFACE
      const mediump int mode = 0;
    #else
      uniform mediump int mode;
    #endif`;

  const meshVertex = `
    attribute vec3 position;
    attribute vec2 texcoord;
    uniform vec4 body, style;
    uniform vec3 cameraPosition;
    ${planetMode}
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
      if (mode==1) surface*=${atmosphereShell};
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
    uniform float pixelScale, flight, starVisibility;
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
      ink=vec4(color.rgb,visibility*starVisibility);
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
      float glow=exp(-r*6.5)*.14;
      float core=exp(-r*19.);
      float flare=exp(-min(p.x,p.y)*43.-sqrt(r)*5.2)*.38;
      gl_FragColor=vec4(ink.rgb,(glow+core+flare)*ink.w*(1.-smoothstep(.55,1.,r))*(1.-along*.84));
    }`;

  const meshFragment = `
    precision highp float;
    uniform vec4 body, style;
    ${planetMode}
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
      return normalize(vec3(-.61+sin(heading)*.24,.68+cos(heading)*.18,-.35));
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
      #ifdef NOTEBOOK_SURFACE
        const float kind = 2.;
      #else
        float kind = style.x;
      #endif
      float terrain = map.r, cloud = 0., specWeight = .0;
      vec3 material;
      vec2 bump = map.r-vec2(texture2D(surfaceMap,loc+vec2(.0018,0.)).r,
                            texture2D(surfaceMap,loc+vec2(0.,.0018)).r);
      float latitude = abs(local.y);
      if (kind < .5) {
        float land = smoothstep(.478,.534,terrain);
        float shallows = smoothstep(.41,.49,terrain)*(1.-land);
        vec3 water = mix(vec3(.032,.103,.29),vec3(.059,.38,.51),shallows);
        vec3 ground = mix(vec3(.106,.25,.29),vec3(.40,.48,.47),smoothstep(.49,.67,terrain));
        float snow = smoothstep(.74,.92,latitude+terrain*.23+map.a*.06)*.91;
        material = mix(mix(water,ground*(.62+map.g*.57),land),vec3(.69,.80,.90),snow);
        cloud = texture2D(surfaceMap,loc+vec2(.025+local.y*.019,-.013)).b;
        float cloudShadow = texture2D(surfaceMap,loc+vec2(.028+local.y*.019,-.007)).b;
        material *= 1.-cloudShadow*.32;
        material = mix(material,mix(vec3(.43,.59,.83),vec3(.99,.98,.97),smoothstep(.22,.76,cloud)),cloud*.79);
        specWeight = (1.-land)*(1.-cloud)*.47;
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
        vec3 ice = mix(vec3(.16,.19,.40),vec3(.69,.69,.91),smoothstep(.35,.67,terrain));
        float fissure = geo.g*smoothstep(.36,.55,1.-terrain);
        material = mix(ice*(.65+map.g*.49),vec3(.10,.29,.53),fissure*.57);
        cloud = texture2D(surfaceMap,loc+vec2(-.04,.018)).b*.31;
        material = mix(material,vec3(.72,.65,.81),cloud);
        specWeight = .095+fissure*.08;
      } else {
        float bands = smoothstep(.19,.82,geo.b);
        material = mix(vec3(.39,.25,.42),vec3(.96,.70,.55),bands);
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
      vec3 illumination = mix(vec3(.55,.70,1.),vec3(1.,.96,.90),terminator);
      vec3 col = material*illumination*(.215+diffuse*1.40);
      float reflection = max(dot(reflect(-light,normal),-ray),0.);
      float gloss = pow(reflection,48.)+.21*pow(reflection,12.);
      col += vec3(.77,.91,1.)*gloss*specWeight;
      col += atmosphere(kind)*pow(1.-facing,4.1)*(.042+.31*terminator)*(kind < .5 ? 1. : .77);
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
        float air=(exp(-height*83.)*.43+exp(-height*26.)*.073)*(.14+sunlit*.86);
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
      float coverage=style.z*smoothstep(-.004,.041,dot(normal,-ray));
      #ifndef NOTEBOOK_SURFACE
      if (style.x < -.5) {
        vec4 rock=texture2D(surfaceMap,mapUv);
        float crater=texture2D(geologyMap,mapUv).r;
        float diffuse=max(0.,dot(normal,sun(style.w)));
        vec3 stone=mix(vec3(.14,.125,.23),vec3(.55,.44,.52),rock.r);
        gl_FragColor=vec4(displayColor(stone*(.13+diffuse*1.55)*(.46+crater*.76+rock.g*.30)),coverage);
        return;
      }
      #endif
      gl_FragColor=vec4(displayColor(shadeWorld(ray,normal,body.w,style)),coverage);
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
    const vertices = [], indices = [], segments = 160;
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

  const metals = {
    hull: [.53, .59, .72],
    dark: [.12, .17, .29],
    solar: [.18, .25, .53],
    cyan: [.47, .90, 1.0]
  };

  function modelFrame(center, yaw = 0, roll = 0, scale = 1, pitch = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    return ([x, y, z]) => {
      const vertical = y * cp + z * sp;
      const depth = z * cp - y * sp;
      const sideways = x * cy + depth * sy;
      return [center[0] + (sideways * cr - vertical * sr) * scale, center[1] + (sideways * sr + vertical * cr) * scale,
        center[2] + (depth * cy - x * sy) * scale];
    };
  }

  function faceNormal(a, b, c) {
    const u = b.map((coordinate, axis) => coordinate - a[axis]);
    const v = c.map((coordinate, axis) => coordinate - a[axis]);
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  }

  function facet(scene, frame, points, tint, kind) {
    const shape = points.map(frame);
    const normal = faceNormal(...shape);
    const area = Math.hypot(...normal);
    if (area < 1e-10) return;
    const base = scene.vertices.length / 10;
    const unit = normal.map(coordinate => coordinate / area);
    for (const point of shape) scene.vertices.push(...point, ...unit, ...tint, kind);
    for (let i = 1; i < shape.length - 1; i++) scene.indices.push(base, base + i, base + i + 1);
  }

  function box(scene, frame, center, size, tint, kind = 1) {
    const [x, y, z] = center;
    const [w, h, d] = size.map(value => value * .5);
    const positions = [
      [x-w,y-h,z-d], [x+w,y-h,z-d], [x+w,y+h,z-d], [x-w,y+h,z-d],
      [x-w,y-h,z+d], [x+w,y-h,z+d], [x+w,y+h,z+d], [x-w,y+h,z+d]
    ];
    const faces = [[3,2,1,0], [4,5,6,7], [0,1,5,4], [7,6,2,3], [0,4,7,3], [2,6,5,1]];
    for (const side of faces) facet(scene, frame, side.map(i => positions[i]), tint, kind);
  }

  function asteroid(scene, center, radius, random, icy = false, tint) {
    const frame = modelFrame(center, random() * 6.3, random() * 2 - 1, radius);
    const phase = random() * 7;
    const rows = radius > 2 ? 24 : 8, columns = radius > 2 ? 36 : 14;
    const points = [], normals = [], triangles = [], shades = [];
    for (let i = 0; i <= rows; i++) {
      const elevation = (i / rows - .5) * Math.PI;
      for (let j = 0; j < columns; j++) {
        const angle = (j + (i % 2) * .36) / columns * Math.PI * 2;
        const x = Math.cos(elevation) * Math.cos(angle), y = Math.sin(elevation), z = Math.cos(elevation) * Math.sin(angle);
        const basin = (x + .44) ** 2 + (y - .32) ** 2 + (z + .84) ** 2;
        const crater = -.21 * Math.exp(-basin * 10) + .12 * Math.exp(-((basin - .20) ** 2) * 76);
        const ridge = radius > 2 ? .019*Math.sin((x-z)*19+y*7+phase)*Math.sin(y*24+x*15+phase) : 0;
        const bump = 1 + .16 * Math.sin(x * 4.5 + z * 2 + phase) * Math.cos(y * 5.7 + z * 3 + phase) +
          .062 * Math.cos(x * 13.5 - y * 8.4 + phase) + ridge + crater;
        points.push(frame([x * bump * (icy ? .84 : 1.16), y * bump * (icy ? 1.30 : .84), z * bump * .86]));
        normals.push([0,0,0]);
        shades.push(.92 + Math.sin(x * 4.5 - y * 2 + phase) * .075 + .042 * Math.cos(z * 10 + y * 12));
      }
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < columns; j++) {
        const a = i * columns + j, b = i * columns + (j+1) % columns;
        if (i > 0) triangles.push([a,a+columns,b]);
        if (i < rows - 1) triangles.push([b,a+columns,b+columns]);
      }
    }
    const base = scene.vertices.length / 10;
    for (const triangle of triangles) {
      const normal = faceNormal(...triangle.map(i => points[i]));
      for (const i of triangle) {
        for (let axis = 0; axis < 3; axis++) normals[i][axis] += normal[axis];
        scene.indices.push(base + i);
      }
    }
    const top = points[rows * columns].map((component, axis) => component - center[axis]);
    const palette = tint ?? (icy ? [.26,.55,.72] : [.49,.42,.47]);
    for (let i = 0; i < points.length; i++) {
      const normal = i < columns ? top.map(component => -component) : i >= rows * columns ? top : normals[i];
      const length = Math.hypot(...normal) || 1;
      scene.vertices.push(...points[i], ...normal.map(component => component / length),
        ...palette.map(component => component * shades[i]), icy ? 4 : 0);
    }
  }

  function guideRing(scene, center, radius, yaw, pitch, accent, depth = .78) {
    const frame = modelFrame(center, yaw, 0, 1, pitch);
    const skin = [.60,.65,.72], recess = [.105,.16,.24], ceramic = [.80,.84,.87];
    const profile = [[-.54,-depth*.59],[-.74,-depth*.27],[-.74,depth*.31],[-.47,depth*.63],
      [.02,depth*.50],[.09,-depth*.38],[-.19,-depth*.63]];
    const point = (angle, [offset,z]) => [(radius + offset)*Math.cos(angle),(radius + offset)*Math.sin(angle),z];
    const segments = 80;
    for (let i=0; i<segments; i++) {
      const a = i * Math.PI * 2 / segments, b = (i+1) * Math.PI * 2 / segments;
      for (let side=0; side<profile.length; side++) {
        const near=profile[side], far=profile[(side+1)%profile.length];
        const tint = side === 1 ? recess : (i % 8 < 2 ? skin : ceramic);
        facet(scene, frame, [point(a,near),point(b,near),point(b,far),point(a,far)], tint, side === 1 ? 5 : 1);
      }
      const stripe = (edge,z,tint,material) => facet(scene, frame, [
        point(a+.008,[edge,z]),point(a+.008,[edge+.045,z]),
        point(b-.008,[edge+.045,z]),point(b-.008,[edge,z])
      ], tint,material);
      stripe(-.28,-depth*.647,recess,5);
      if (i % 10 > 2) stripe(-.46,-depth*.651,accent,2);
      if (i % 20 === 0) {
        const c=Math.cos(a), s=Math.sin(a);
        const arm=([x,y,z])=>frame([x*c-y*s,x*s+y*c,z]);
        box(scene,arm,[radius+.14,0,0],[.91,.73,depth*1.95],skin);
        box(scene,arm,[radius+.52,0,0],[.065,.39,depth*1.96],accent,2);
        for (const edge of [-1,1]) {
          box(scene,arm,[radius+.30,edge*.219,-depth*.984],[.28,.067,.025],recess,5);
          box(scene,arm,[radius+.25,edge*.219,-depth*1.003],[.085,.043,.017],ceramic);
        }
      }
    }
  }

  function relayArray(scene, world) {
    const [x,y,z,yaw] = world.pose;
    const center = [x+Math.sin(yaw)*9.8+.65,y+1.0,z+Math.cos(yaw)*9.8];
    const angle = yaw-.32+world.hue*.46;
    const accent = world.hue > .54 ? [1,.68,.46] : [.46,.86,1];
    guideRing(scene,center,2.66,angle,.10,accent,.40);
    const frame = modelFrame(center,angle,-.26+world.hue*.48);
    for (const sign of [-1,1]) {
      box(scene,frame,[sign*2.34,0,.08],[2.46,.13,.20],metals.hull);
      for(let j=0;j<5;j++) {
        const x=sign*(3.00+j*.25), span=1.12+j*.23;
        box(scene,frame,[x,.03,.04],[.20,span,.075],metals.solar,3);
        box(scene,frame,[x,.03,-.011],[.024,span*.94,.017],accent,2);
      }
    }
    const arms = 28;
    for (let i=0;i<arms;i++) {
      const a=i*Math.PI*2/arms,b=(i+1)*Math.PI*2/arms;
      const point=(r,theta,z)=>[r*Math.cos(theta),r*Math.sin(theta),z];
      facet(scene,frame,[point(1.16,a,-.38),point(1.16,b,-.38),point(.82,b,-.67),point(.82,a,-.67)],metals.hull,1);
      facet(scene,frame,[point(.82,a,-.67),point(.82,b,-.67),[0,0,-1.05]], paletteLens(i/arms,accent),3);
    }
    box(scene,frame,[0,0,.2],[.12,4.22,.11],metals.dark,5);
  }

  function paletteLens(phase, accent) {
    const shine = .52 + .32 * Math.sin(phase*Math.PI*2+.7);
    return accent.map(component=>component*shine);
  }

  function courierHull(scene, center, yaw, roll, scale) {
    const frame = modelFrame(center,yaw,roll,scale);
    const sections = [[-4.8,1.05,.58],[-3.7,1.63,.83],[-1.0,1.46,.81],[1.56,1.12,.59],[3.66,.72,.32],[5.4,.18,.11]];
    const segments = 32;
    const point = ([z,w,h],angle,clearance=0) => [Math.cos(angle)*(w+clearance),Math.sin(angle)*(h+clearance),z];
    for(let j=0;j<sections.length-1;j++) {
      for(let i=0;i<segments;i++) {
        const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
        const glass = j>1 && i>=4 && i<12;
        const tint = glass ? [.13,.31,.46] : i<16 ? [.68,.69,.73] : [.28,.33,.42];
        facet(scene,frame,[point(sections[j],a),point(sections[j],b),point(sections[j+1],b),point(sections[j+1],a)],tint,glass?3:1);
        if (i%4===0) {
          facet(scene,frame,[point(sections[j],a-.021,.012),point(sections[j],a+.021,.012),
            point(sections[j+1],a+.021,.012),point(sections[j+1],a-.021,.012)],metals.dark,5);
        }
        if (j===1 && (i%16===2 || i%16===13)) {
          const at=mix(sections[j][0],sections[j+1][0],.41);
          const sill=[at,1.566,.838];
          const top=[at+.57,1.53,.834];
          facet(scene,frame,[point(sill,a-.068),point(sill,b+.038),point(top,b+.038),point(top,a-.068)],metals.dark,5);
          facet(scene,frame,[point(sill,a-.039,.017),point(sill,b+.007,.017),point(top,b+.007,.009),
            point(top,a-.039,.009)],metals.cyan,2);
        }
      }
    }
    for(const side of [-1,1]) {
      facet(scene,frame,[[side*1.12,-.15,1.39],[side*3.83,-.21,-3.05],[side*2.92,-.31,-4.25],[side*.89,-.38,-3.96]],metals.hull,1);
      facet(scene,frame,[[side*1.12,-.15,1.39],[side*3.83,-.21,-3.05],[side*3.79,-.31,-3.07],
        [side*1.12,-.28,1.29]],metals.dark,1);
      facet(scene,frame,[[side*3.83,-.21,-3.05],[side*2.92,-.31,-4.25],[side*2.93,-.37,-4.19],
        [side*3.79,-.31,-3.07]],metals.hull,1);
      box(scene,frame,[side*1.12,-.33,-4.71],[.44,.25,.22],metals.cyan,2);
    }
  }

  function makeScenery(index) {
    const scene = {vertices: [], indices: []};
    const target = worlds[index+1];
    const random = randomGenerator((target.seed+2)*0x514d+Math.floor(target.hue*1029));
    const point = (phase,x=0,y=0,depth=0)=>routeOffset(index,phase,x,y,depth);
    const pathGate = (phase, radius, accent, depth) => {
      const pose = routePose(index,phase), ahead = routePose(index,Math.min(1,phase+.012));
      const sx=ahead.x-pose.x, sy=ahead.y-pose.y, sz=ahead.z-pose.z;
      const yaw = Math.atan2(sx,sz), pitch = Math.atan2(sy,Math.hypot(sx,sz));
      guideRing(scene,[pose.x,pose.y,pose.z],radius,yaw,pitch,accent,depth);
    };
    const blue = [.36,.83,1], lilac = [.70,.54,.98];
    if (target.path === 'coil' || target.path === 'rise') {
      const coils = target.path === 'coil';
      const accent = target.hue>.50 ? lilac : blue;
      if (coils) {
        pathGate(.41,10.2,accent,.92);
        pathGate(.57,8.0,accent,1.64);
        pathGate(.73,6.6,accent,.71);
      } else {
        pathGate(.52,11.8,accent,1.24);
        pathGate(.72,8.3,accent,.84);
      }
    } else if (target.path === 'trench') {
      const size = target.hue > .55 ? 1 : .86;
      asteroid(scene,point(.39, -7.3,1.1),4.80*size,random,false,[.30,.32,.40]);
      asteroid(scene,point(.45, 8.7,1.2),5.72*size,random,false,[.44,.32,.38]);
      asteroid(scene,point(.53, 1.8,7.6),4.40*size,random,true,[.29,.42,.54]);
      asteroid(scene,point(.56,-7.2,-1.8),4.82*size,random,false,[.33,.34,.44]);
      asteroid(scene,point(.61, 8.0,2.7),3.9*size,random,false,[.38,.33,.43]);
      for(let i=0;i<9;i++) {
        const phase=.34+random()*.29, angle=random()*Math.PI*2;
        const radius=6.2+random()*4.7;
        asteroid(scene,point(phase,Math.cos(angle)*radius,Math.sin(angle)*radius),
          .41+random()*1.08,random,i%4===0);
      }
    } else if (target.path === 'sail') {
      const accent = target.hue > .52 ? lilac : blue;
      const frame=modelFrame(point(.55,1.4,6.8),-.52,.22);
      for(const side of [-1,1]) {
        const curve = (t, lip) => {
          const sweep = Math.sin(t*Math.PI);
          return [side*(.47+t*16.8),-.92+sweep*3.70+t*2.15-lip*4.95*sweep, 2.5*t*t+lip*sweep*.9];
        };
        for(let j=0;j<32;j++) {
          const a=j/32, b=(j+1)/32;
          const sheen = [.48,.63,.81].map(v=>v*(.91+.09*Math.cos(j*.7)));
          facet(scene,frame,[curve(a,0),curve(b,0),curve(b,1),curve(a,1)],sheen,6);
          facet(scene,frame,[curve(a,0),curve(b,0),curve(b,.062),curve(a,.062)],accent,2);
          facet(scene,frame,[curve(a,.93),curve(b,.93),curve(b,.985),curve(a,.985)],accent,2);
          if(j%5===0) {
            facet(scene,frame,[curve(a,.06),curve(a+.004,.06),curve(a+.004,.93),curve(a,.93)],metals.hull,1);
          }
        }
      }
      box(scene,frame,[0,-.72,0],[1.64,.49,2.90],metals.hull);
      box(scene,frame,[0,-.72,-1.48],[.67,.15,.03],accent,2);
    }
    if (target.place === 'cabin') {
      courierHull(scene,point(.736,4.45,-1.4),-.29,-.30,1.2);
    }
    // Nearby relay bodies persist on either side of the same stop.
    const flightEnd = scene.vertices.length;
    for(let i=Math.max(0,index-1);i<=Math.min(worlds.length-1,index+2);i++) {
      if(worlds[i].place==='relay') relayArray(scene,worlds[i]);
    }
    for(let i=flightEnd+9;i<scene.vertices.length;i+=10) scene.vertices[i]+=8;
    scene.hasInstallations = scene.vertices.length > flightEnd;
    return scene;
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

  function filterDetailTexture() {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const anisotropy = graphics.anisotropy;
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,graphics.textureDetail);
  }

  function bakeMeadowTexture() {
    const size = 128;
    const pixels = new Uint8Array(size*size*4);
    const random = randomGenerator(0x6db7c1fa);
    const field=(columns,rows)=>{
      const knots=Float32Array.from({length:columns*rows},()=>random()-.5);
      const grid=(x,y)=>knots[(y%rows)*columns+x%columns];
      return (u,v)=>{
        const x=Math.floor(u*columns), y=Math.floor(v*rows);
        const a=smooth(0,1,u*columns-x), b=smooth(0,1,v*rows-y);
        return mix(mix(grid(x,y),grid(x+1,y),a),mix(grid(x,y+1),grid(x+1,y+1),a),b);
      };
    };
    const mottling=field(6,7), flecks=field(19,23), current=field(3,21);
    for (let y=0;y<size;y++) {
      const v = y/size;
      for (let x=0;x<size;x++) {
        const u = x/size;
        const grain = random()-.5;
        const offset = (y*size+x)*4;
        const fine=flecks(u,v), coarse=mottling(u,v), ripple=current(u,v);
        pixels[offset] = 128+grain*159+fine*74;
        pixels[offset+1] = 128+ripple*142+fine*54;
        pixels[offset+2] = 128+coarse*161+fine*84;
        pixels[offset+3] = 255;
      }
    }
    const texture = gl.createTexture();
    graphics.textures.push(texture);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  }

  function bakeMaps() {
    const bake = pipeline(vertex, bakeFragment, ['noiseMap', 'mode']);
    gl.useProgram(bake.program);
    bindQuad(bake);
    gl.uniform1i(bake.uniforms.noiseMap, 0);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    try {
      [[2048,1024],[1024,512],[1024,1024]].forEach(([width,height], index) => {
        const texture = gl.createTexture();
        graphics.textures.push(texture);
        gl.activeTexture(gl.TEXTURE1 + index);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, index < 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Unable to bake sky textures');
        gl.viewport(0, 0, width, height);
        gl.uniform1f(bake.uniforms.mode, index);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
        if (index<2) filterDetailTexture();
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

  function preferMultisampling() {
    const probe = document.createElement('canvas').getContext('webgl',{
      antialias:false,depth:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true
    });
    if (!probe) return false;
    const debug = probe.getExtension('WEBGL_debug_renderer_info');
    const driver = debug && probe.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(driver || '');
  }

  function initGraphics() {
    try {
      // Keep the settled room visible when the animation loop parks indoors.
      gl ??= canvas.getContext('webgl',{
        alpha:false,depth:true,powerPreference:'low-power',preserveDrawingBuffer:true,antialias:preferMultisampling()
      });
      if (!gl) throw Error('WebGL unavailable');
      const multisampled=gl.getContextAttributes().antialias;
      const anisotropy = multisampled ? gl.getExtension('EXT_texture_filter_anisotropic') : null;
      graphics = {buffers:[],programs:[],textures:[],anisotropy,multisampled,
        textureDetail:anisotropy ? Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1,
        viewportLimit:gl.getParameter(gl.MAX_VIEWPORT_DIMS)};
      flightTier = multisampled ? 1 : 3;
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
      bakeMeadowTexture();

      const common = ['viewBasis', 'lens', 'aspect', 'cameraPosition'];
      graphics.sky = pipeline(skyVertex, skyFragment, [...common, 'journey', 'cruise', 'nebulaMap',
        'ambience', 'veilCenter', 'veilTint', 'daylight', 'skyMist', 'storySky']);
      graphics.mesh = pipeline(meshVertex, meshFragment, [...common, 'mode', 'body', 'style', 'surfaceMap', 'geologyMap']);
      graphics.mesh.uv = gl.getAttribLocation(graphics.mesh.program, 'texcoord');
      graphics.spark = pipeline(starsVertex, starsFragment, [...common, 'closeDust', 'pixelScale', 'flight', 'trailTravel', 'starVisibility']);
      graphics.spark.color = gl.getAttribLocation(graphics.spark.program, 'color');
      graphics.scenery = pipeline(sceneryVertex,sceneryFragment,[...common,'ambience','presence','meadowMap','placeLight']);
      graphics.scenery.normal = gl.getAttribLocation(graphics.scenery.program, 'normal');
      graphics.scenery.paint = gl.getAttribLocation(graphics.scenery.program, 'paint');
      graphics.village = pipeline(villageVertex, villageFragment,[...common,'ambience','presence','placeLight','meadowMap']);
      graphics.village.normal = gl.getAttribLocation(graphics.village.program,'normal');
      graphics.village.paint = gl.getAttribLocation(graphics.village.program,'paint');
      graphics.walker = pipeline(walkerVertex, walkerFragment, [...common, 'walkerBasis', 'walkerOrigin']);
      graphics.walker.normal = gl.getAttribLocation(graphics.walker.program, 'normal');
      graphics.walker.paint = gl.getAttribLocation(graphics.walker.program, 'paint');
      graphics.routeMesh = {...geometry([], []), index: -1};
      graphics.siteMeshes = [];
      graphics.vista = pipeline(vistaVertex, vistaFragment, [...common, 'siteEye', 'siteBasis',
        'roomMap', 'roomTexels', 'aperture', 'vistaOpacity']);
      graphics.vista.uv = gl.getAttribLocation(graphics.vista.program, 'texcoord');
      graphics.vista.matte = gl.getAttribLocation(graphics.vista.program, 'matte');
      graphics.vistaMesh = {...geometry([], []), type: '', aspect: 0};
      graphics.entry = pipeline(entryVertex,entryFragment,[...common,'entry','cloudBasis','cloudEye']);
      graphics.cloudSea = pipeline(entryVertex,cloudSeaFragment,[...common,'cloudSea','cloudBasis','cloudEye','noiseMap']);
      graphics.roomMap = gl.createTexture();
      graphics.textures.push(graphics.roomMap);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, graphics.roomMap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      graphics.sphere = sphereGeometry(104, 60);
      graphics.mediumSphere = sphereGeometry(64, 37);
      graphics.smallSphere = sphereGeometry(42, 25);
      graphics.ring = ringGeometry();
      graphics.stars = starGeometry(false);
      graphics.dust = starGeometry(true);
      gl.useProgram(graphics.sky.program);
      gl.uniform1i(graphics.sky.uniforms.nebulaMap, 3);
      gl.useProgram(graphics.cloudSea.program);
      gl.uniform1i(graphics.cloudSea.uniforms.noiseMap,0);
      gl.useProgram(graphics.mesh.program);
      gl.uniform1i(graphics.mesh.uniforms.surfaceMap, 1);
      gl.uniform1i(graphics.mesh.uniforms.geologyMap, 2);
      gl.useProgram(graphics.scenery.program);
      gl.uniform1i(graphics.scenery.uniforms.meadowMap,5);
      gl.useProgram(graphics.village.program);
      gl.uniform1i(graphics.village.uniforms.meadowMap,5);
      gl.useProgram(graphics.vista.program);
      gl.uniform1i(graphics.vista.uniforms.roomMap, 4);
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

  function nativeScale() {
    const pixelBudget = viewWidth < 600 ? 1420000 : 2250000;
    const [maxWidth,maxHeight] = graphics.viewportLimit;
    return Math.min(viewDpr,2,maxWidth/viewWidth,maxHeight/viewHeight,
      Math.sqrt(pixelBudget/(viewWidth*viewHeight)));
  }

  function resizeCanvas() {
    if (!gl || contextLost) return;
    const ratio = nativeScale() * quality;
    const width = Math.max(1, Math.round(viewWidth * ratio));
    const height = Math.max(1, Math.round(viewHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    graphics.reducedWorld = null;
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

  const worldSpacing = 116;
  const dockingMargin = .064;
  const landingSpan = .68;
  const takeoffSpan = .31;
  const panoramaStart = .56;
  const descentStart = .705;
  const roomClearance = .980;
  const crownSceneStart = .842;
  const crownLands = .877;
  const crownSceneEnd = .890;
  const throneFlightDuration = 23100;
  const keepSight = .814;
  const keepEntry = .832;
  const keepApproach = .836;
  const streetReturn = .926;
  const streetDeparture = .964;
  const cloudDescent = .619;
  const cloudBreakout = .674;
  const workshop = {x:4.6,z:19.1,yaw:1.05,depth:5.30,eye:.17};
  const studyReveal = .991;
  const notebookFocus = .962;
  const notebookReveal = .980;
  const paperHeight = -.202;
  const dockEye = [.13,1.83,7.29];
  const dockAim = [1,-.24,7.29];
  const approachTrack = [
    [0,   [-18,72,-89],    [0,-4,2],       .76, -.03],
    [.17, [-16,54,-65],    [-2,-3,9],     .80, -.10],
    [.30, [-19,39,-44],    [-1,-11,10],   .82, -.07],
    [.40, [-22,31,-31],    [-3,-6,13],    .80, -.04],
    [.49, [-22,25,-23],    [-3,-2,15],    .76, -.01],
    [.543,[-19.83,21.05,-17.47],[-3,2.9,19.2],.79,.016],
    [panoramaStart,[-19,20.4,-16],[-3,1.8,17],.74,.02]
  ];

  function workshopPoint(depth, side=0, rise=0) {
    const sin=Math.sin(workshop.yaw), cos=Math.cos(workshop.yaw);
    return [workshop.x+sin*depth+cos*side,workshop.eye+rise,workshop.z+cos*depth-sin*side];
  }

  // Fly over and down through the cloud deck, then cross two lanes and the
  // open workshop. Keep the two beats on either side of the coronation intact.
  const valleyTrack = [
    ...approachTrack.slice(0,-1),
    [panoramaStart,[-19,20.4,-16],[-8,11,22],.74,.02],
    [.592,[-18.4,20.21,-13.0],[-4,10.6,23],.72,.038],
    [cloudDescent,[-16.9,19.7,-10.5],[-3,7.6,22],.69,.018],
    [.646,[-15.8,16.2,-8.7],[-3,1.6,18.6],.68,-.036],
    [cloudBreakout,[-15.4,12.45,-7.2],[-2.1,3.0,16.6],.75,-.02],
    [.689,[-14.94,11.55,-6.40],[-3.4,2.3,15.9],.72,.009],
    [.705,[-14.2,10.7,-5.4],[-6,.05,8.3],.69,.04],
    [.720,[-10.8,5.9,-1.7],[-7.35,.44,5.6],.70,.06],
    [.735,[-7.70,1.08,3.15],[-6.85,.42,8.1],.68,.014],
    [.748,[-6.48,.66,8.2],[-5.23,.47,13.55],.67,-.058],
    [.757,[-5.48,.43,12.35],[-1.9,.25,16.35],.68,-.10],
    [.766,[-3.17,.29,15.33],workshopPoint(-2.65,-.23),.68,-.13],
    [.772,workshopPoint(-6.25,-1.58,.19),workshopPoint(-2.65,-.28,.09),.70,-.09],
    [.778,workshopPoint(-4.26,-1.41,.16),workshopPoint(-.65,.33,.15),.72,0],
    [.784,workshopPoint(-2.65,-.46,.06),workshopPoint(.76,.58,.18),.73,0],
    [.791,workshopPoint(-.96,.55,.05),workshopPoint(2.45,.33,.32),.72,0],
    [.798,workshopPoint(.95,.69,.29),workshopPoint(3.65,-.25,.77),.72,0],
    [.804,workshopPoint(2.65,.08,.48),workshopPoint(5.5,-1.02,1.6),.72,0],
    [.810,workshopPoint(4.20,-.66,1.10),[7.7,6.8,29.2],.73,.055],
    [keepSight,[8.45,3.01,23.17],[7.65,10.00,33.3],.76,.11],
    [.820,[8.95,4.96,24.62],[7.55,9.83,33.65],.76,.13],
    [.826,[8.28,6.78,26.49],[7.55,9.22,33.3],.74,.10],
    [keepEntry,[6.69,7.92,28.81],[7.02,8.22,32.92],.65,.045],
    [.836,[6.95,8.07,30.70],[6.85,8.02,34.52],.64,.008],
    [crownSceneStart,[6.80,8.22,31.99],[6.75,8.03,34.58],.69,.005],
    [.857,[6.73,8.24,32.10],[6.69,8.06,34.56],.68,.006],
    [.877,[6.66,8.31,32.29],[6.62,8.13,34.59],.67,.007],
    [crownSceneEnd,[6.57,8.70,32.74],[6.16,8.90,35.95],.65,.025],
    [.900,[5.80,9.05,35.28],[5.71,8.97,38.65],.63,.011],
    [.907,[5.78,9.02,37.46],[5.38,8.94,41.41],.64,-.021],
    [.911,[5.22,8.90,39.23],[2.10,8.02,42.48],.67,-.11],
    [.917,[3.55,8.71,40.85],[-2.1,6.63,40.24],.70,-.23],
    [streetReturn,[-3.25,5.26,35.8],[-8.85,1.47,29.40],.71,-.20],
    [.935,[-9.88,1.48,26.4],[-11.0,-.42,20.05],.71,.10],
    [.941,[-11.32,.66,23.75],[-9.93,-.48,19.71],.69,.04],
    [.946,[-11.23,.61,22.48],[-11.3,-.42,19.73],.71,.025],
    [.950,[-11.02,.60,21.3],[-11.31,-.25,17.8],.70,.052],
    [.953,[-10.94,.66,19.20],[-10.64,.28,15.4],.70,.08],
    [.957,[-10.51,.73,16.32],[-7.30,.42,12.20],.70,.15],
    [.961,[-7.06,.70,11.95],[-4.46,.56,8.76],.67,.11],
    [.964,[-4.70,.94,8.57],[-1.62,1.41,6.73], .63,.052],
    [.971,[-3.48,1.44,7.44],[2.07,.93,7.30],  .61,-.007],
    [.978,[-2.05,1.49,7.29],[2.30,.71,7.31],  .59,0],
    [.986,[-.76,1.46,7.29],[1.86,.12,7.30],   .58,0],
    [.993,[-.18,1.70,7.29],[1.50,-.24,7.29],  .57,0],
    [1,    dockEye,         dockAim,        .57,0]
  ];
  // Unwrap the heading across south, then ease the gaze independently of the turns.
  const villageGaze = [];
  for (const [time,position,target] of valleyTrack) {
    const [yaw,pitch]=cameraAngles(position,target);
    const previous=villageGaze.at(-1)?.[1] ?? yaw;
    villageGaze.push([time,previous+angleDifference(yaw,previous),pitch]);
  }
  const shuttleTrack = buildShuttleTrack(valleyTrack.filter(([time]) => time>=descentStart && time<=keepApproach));
  const returnTrack = buildShuttleTrack(valleyTrack.filter(([time]) => time>=streetReturn && time<=streetDeparture));
  const approachProgress = approach => 1-landingSpan*(1-approach);
  // Seconds for the default flight. Wheel and touch can still scrub the full route in either direction.
  const villageFlightTiming = [
    [0,0],[1.95,.500],[2.53,.562],[3.03,.615],[3.24,.632],[3.80,.665],[4.14,.705],
    ...[[4.77,.592],[5.33,cloudDescent],[6.12,.646],[6.83,cloudBreakout],[7.45,descentStart],
      [8.34,.735],[9.24,.757],[10.0,.777],[10.49,.784],[11.46,.794],[12.28,.804],
      [12.66,.810],[12.99,keepSight],[14.42,keepEntry],[14.86,.836],[15.25,crownSceneStart],
      [16.27,crownLands],[16.74,crownSceneEnd],[17.18,.909],[18.08,streetReturn],
      [18.69,.938],[19.30,.942],[19.98,.946],[20.50,.950],
      [20.92,.954],[21.55,streetDeparture],[22.06,.978],[22.55,.990],[23.10,1]
    ].map(([seconds,approach])=>[seconds,approachProgress(approach)])
  ].map(([seconds,progress])=>[seconds*1000/throneFlightDuration,progress]);
  const villageShots = [
    [cloudDescent,'越过云海','飞回云海上方'],
    [cloudBreakout,'俯冲穿云','穿云爬升'],
    [descentStart,'高空俯瞰山谷','掠过山谷上空'],
    [.732,'俯冲进镇','沿街升空'],
    [.766,'低飞穿过街巷','折返街巷'],
    [.774,'斜切工坊窗户','从工坊折返街巷'],
    [.806,'穿过工坊并滚转','反向滚转穿过工坊'],
    [keepSight,'出窗越过屋顶','降回工坊后窗'],
    [keepEntry,'掠过屋顶锁定城堡','沿屋顶飞回工坊'],
    [crownSceneStart,'飞入城堡','飞出城堡门廊'],
    [crownSceneEnd,'王座厅加冕','回到王座厅'],
    [.909,'从王座后方穿窗','从后窗飞入城堡'],
    [.932,'侧倾掠过城墙','沿山坡攀升'],
    [.951,'让村民先过街','回看过街村民'],
    [streetDeparture,'转入另一条街道','沿街飞回城堡'],
    [.974,'抬升至观测屋侧窗','降回街道'],
    [roomClearance,'穿过侧窗','退出侧窗'],
    [.992,'进入书房','转向窗边'],
    [1,'看向桌上的笔记','起身离开']
  ];
  const landings = {
    settlement:{ carrier:'notebook', track:valleyTrack, survey:'山谷' },
    highland:{ carrier:'chart', survey:'暮山台地', landmark:'瞭望台',
      portal:'飞过露台拱门', room:'抵达观星台', focus:'俯看星图台', track:[
        ...approachTrack,
        [.62, [-15.7,20.2,-12.2],[1.1,.2,17.3],.68,.048],
        [.705,[-9.6,19.0,-7.9], [2.3,.4,16.4],.64,.045],
        [.755,[-6.7,13.9,-2.4], [2.4,1.6,14], .66,.034],
        [.812,[-3.9,6.4,4.8],   [2.6,2.1,13.8],.68,.03],
        [.874,[.31,3.44,9.3],   [2.1,1.8,14.3],.63,.01],
        [.918,[1.18,3.24,11.42],[2.25,1.82,15.5],.60,0],
        [.957,[1.48,3.31,12.62],[2.3,1.58,15.5],.58,0],
        [1,   [1.6,3.42,13.04], [2.2,1.04,15.11],.57,0]
      ] },
    mirror:{ carrier:'terminal', survey:'镜湖水域', landmark:'湖上实验站',
      portal:'驶入玻璃长廊', room:'经过实验台', focus:'对准实验终端', track:[
        ...approachTrack,
        [.62, [-15.9,20.8,-11], [3,-1.3,19.3], .72,.045],
        [.705,[-9.8,19.28,-5.6],[3,-1.1,18],   .66,.04],
        [.755,[-6.4,15.5,.28],  [3.1,.52,18.5],.67,.03],
        [.812,[-2.2,6.25,8.86], [3.1,1.64,20.6],.67,.023],
        [.874,[2.08,2.18,12.05],[3.02,1.76,20.5],.63,0],
        [.918,[2.53,1.97,14.95],[2.67,1.75,20.65],.60,0],
        [.958,[2.56,1.92,16.67],[2.56,1.71,20.55],.58,0],
        [1,   [2.56,1.92,17.7], [2.56,1.63,20.74],.57,0]
      ] },
    wisteria:{ carrier:'slate', survey:'紫藤花谷', landmark:'花园档案',
      portal:'越过花廊拱门', room:'抵达庭院', focus:'看向石刻档案', track:[
        ...approachTrack,
        [.62, [-15.8,20.25,-12.4],[.6,-1.3,16.8],.69,.054],
        [.705,[-10.25,19.7,-9.1],[2.3,-1.2,13.5],.67,.035],
        [.755,[-7.4,16.4,-4], [2.6,.1,13.5],.66,.03],
        [.808,[-4.3,7.4,3.5], [3,1.6,12.9],.67,.031],
        [.875,[1.26,2.3,7.96],[3.08,1.57,15.72],.64,.02],
        [.921,[2.95,1.79,10.2],[3.17,1.55,16.2], .61,0],
        [.956,[3.11,1.76,12.55],[3.13,1.43,16.3],.58,0],
        [1,   [3.12,1.74,13.7],[3.12,1.23,16.6],.57,0]
      ] }
  };
  // Sites follow course IDs when the library is filtered or reordered.
  const sites = {
    'old-2':      ['station',    'coil',   '棱镜轨道站',   0, .20],
    'old-3':      ['settlement', 'dive',   '雾海小镇',     2, .66],
    'old-5':      ['cabin',      'trench', '未知囚室入口', 1, .88],
    'old-6':      ['relay',      'sail',   '弦光档案信标', 2, .47],
    'new-spec':   ['orbit',      'limb',   '琥珀环观测区', 3, .94],
    'old-11':     ['station',    'rise',   '远望环廊',     2, .60,'garden'],
    'new-review': ['relay',      'trench', '回声检阅台',   3, .29],
    'new-mcp':    ['cabin',      'sail',   '星桥号中继舱', 0, .13,'laboratory'],
    'new-eval':   ['settlement', 'dive',   '暮山瞭望屋',   2, .79,'highland'],
    'old-12':     ['relay',      'rise',   '北辰测绘阵列', 0, .22],
    'new-claude': ['station',    'coil',   '弧光训练站',   2, .38],
    'new-live':   ['cabin',      'limb',   '夜航号播报舱', 3, .86],
    'new-smol':   ['settlement', 'dive',   '镜湖实验站',   0, .15,'mirror'],
    'new-arch':   ['relay',      'sail',   '经纬枢纽',     3, .64],
    'old-8':      ['orbit',      'rise',   '双星交会点',   2, .53],
    'old-7':      ['station',    'trench', '流光书库',     0, .32],
    'old-9':      ['settlement', 'dive',   '紫藤花园档案', 2, .83,'wisteria'],
    'old-10':     ['cabin',      'coil',   '信天翁号前舱', 3, .57],
    'old-13':     ['orbit',      'limb',   '翡翠星潮区',   0, .16],
    'old-4':      ['relay',      'rise',   '余晖缓存站',   1, .72],
    'old-14':     ['orbit',      'sail',   '静海背光面',   2, .67]
  };
  const flightPaths = {
    coil:   {cruise: '绕入引导环', tint: [.12,.29,.40], widen: .28},
    dive:   {cruise: '沿行星弧面下降', tint: [.27,.18,.35], widen: .33},
    trench: {cruise: '穿行碎石峡', tint: [.28,.15,.22], widen: .22},
    sail:   {cruise: '越过引力帆', tint: [.13,.33,.35], widen: .18},
    limb:   {cruise: '沿晨昏线变轨', tint: [.23,.15,.38], widen: .16},
    rise:   {cruise: '爬升过天顶', tint: [.13,.26,.42], widen: .26}
  };
  const arrivalLabels = {orbit:'接近星球',station:'驶入环廊',settlement:'进入雾海',cabin:'并轨入舱',relay:'对准信标'};
  const localFlyIn = {cabin:-2.8,station:1.2,relay:4.4,orbit:-4.8};
  const boardingLabels = {orbit:'靠近观测台',relay:'靠近信标终端',station:'进入环廊内侧',cabin:'驶向舱内仪表'};
  const roomSources = {
    station:['space-assets/station.webp','space-assets/station-portrait.webp'],
    cabin:['space-assets/cabin.webp','space-assets/cabin-portrait.webp'],
    garden:['space-assets/garden.webp'],
    laboratory:['space-assets/laboratory.webp']
  };
  const roomPhotos = new Map();
  const gateDepth = -5.2;
  const dustLayerDepth = 32;
  const starsPerLayer = 56;
  const firstDustLayer = -2;
  // Only the published Star route allocates 3D dust. Include the terminal
  // backup stop and a conservative camera/draw-range margin. The seeded
  // sequence is unchanged in all retained layers.
  const lastDustLayer = Math.ceil(((starRouteIds.length + 1) * worldSpacing + 160) / dustLayerDepth);
  const eye = new Float32Array(3);
  const basis = new Float32Array(9);
  const lens = new Float32Array(3);
  const trailTravel = new Float32Array(3);
  const trailDirection = new Float32Array(3);

  function createWorld(id, index) {
    const seed = (worldByCourse.get(id) ?? 23) - 1;
    const [place, path, name, kind, hue, roomType=place] = sites[id] ?? ['orbit','limb','归档航标',2,.54];
    const landing = landings[roomType];
    const radius = (landing ? 12.9 : kind === 3 ? 4.85 : 5.2) + Math.sin(seed * 2.11) * .41;
    const x = Math.sin(index * 1.08 + .15) * 6.4 + Math.sin(index * .72) * 2.7;
    const y = Math.sin(index * .93 + .35) * 3.2 + Math.sin(index * 2.2) * 1.6;
    const z = index * worldSpacing + Math.sin(index * 1.62) * 6;
    const eyeX = radius + 2.38;
    const eyeY = Math.sin(index * 1.61 + .92) * 2.25;
    const eyeZ = radius * 1.87 + 2.46;
    const pose = landing ? [x - 6.3, y + radius * 1.06, z - 19.1, .21, -.43] :
      [x - eyeX, y + eyeY, z - eyeZ, Math.atan2(eyeX, eyeZ), Math.atan2(-eyeY, Math.hypot(eyeX, eyeZ))];
    const sitePitch = landing ? .44 : pose[4];
    const siteYaw = landing ? (hue - .5) * .23 : pose[3]-(place === 'orbit' ? .195 : place === 'relay' ? .065 : 0);
    const siteBasis = new Float32Array(9);
    setView(siteYaw, sitePitch, 0, siteBasis);
    const origin = landing ?
      [x+(radius+.88)*siteBasis[3], y+(radius+.88)*siteBasis[4], z+(radius+.88)*siteBasis[5]] : pose.slice(0,3);
    return {
      id, x, y, z, pose, radius, kind, place, path, name, hue, seed, roomType, landing,
      carrier: id ? landing?.carrier ?? place : null,
      site: id && {origin, basis:siteBasis, pitch:sitePitch, yaw:siteYaw,
        scale: landing ? .32 : 1,
        mist: landing ? (roomType === 'highland' ? [.34,.34,.55] : [.26,.32,.54]) : [.125,.18,.30]},
      longitude: seed * 1.39 + .52, light: seed * .74 + .23,
      moon: [x - 5.85 + Math.sin(seed) * .9, y + 5.15, z + 4.4,
        1.07 + Math.sin(seed * 2.6 + .9) * .29]
    };
  }

  function spline(a, b, c, d, t) {
    return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*b - a - 3*c + d)));
  }

  function setView(yaw, pitch, roll, matrix=basis) {
    const sinYaw = Math.sin(yaw), cosYaw = Math.cos(yaw);
    const sinPitch = Math.sin(pitch), cosPitch = Math.cos(pitch);
    const cosRoll = Math.cos(roll), sinRoll = Math.sin(roll);
    const ux = -sinYaw * sinPitch, uy = cosPitch, uz = -cosYaw * sinPitch;
    matrix.set([
      cosYaw * cosRoll + ux * sinRoll, uy * sinRoll, -sinYaw * cosRoll + uz * sinRoll,
      ux * cosRoll - cosYaw * sinRoll, uy * cosRoll, uz * cosRoll + sinYaw * sinRoll,
      sinYaw * cosPitch, sinPitch, cosYaw * cosPitch
    ]);
  }

  function routePose(index, phase) {
    const last = worlds.length - 1;
    // Progress is entirely reversible. A small linear term lets the eye move immediately.
    const glide = phase ** 3 * (phase * (phase * 6 - 15) + 10);
    const t = mix(phase, glide, .84);
    const bell = Math.sin(phase * Math.PI) ** 2;
    const a = worlds[Math.max(0, index - 1)].pose, b = worlds[index].pose;
    const c = worlds[index + 1].pose, d = worlds[Math.min(last, index + 2)].pose;
    if (index===0 && stationPair()) {
      // Fly along the same near-side tangent as the existing orbital descent.
      // At the seam the optical camera already occupies the landing track's real ray.
      const world=worlds[1], center=[world.x,world.y,world.z];
      const seam=valleyOrbitalPoint(world,[-19,39,-44]);
      const rel=seam.map((n,i)=>n-center[i]), radius=Math.hypot(...rel);
      const t=clamp(phase/(1-landingSpan*(1-.30)));
      const rad=mix(104,radius,1-(1-t)**1.85);
      const curve=Math.sin(Math.PI*t)**2*1.25;
      const p=center.map((n,i)=>n+rel[i]*rad/radius+(i===0?curve:0));
      const [yaw,pitch]=cameraAngles(p,center);
      return {x:p[0],y:p[1],z:p[2],yaw,pitch,roll:0,bell};
    }
    const sample = axis => spline(a[axis], b[axis], c[axis], d[axis], t);
    const {path, hue} = worlds[index + 1];
    const sweep = Math.sin(phase * Math.PI * 2);
    const side = Math.cos(hue * Math.PI);
    const pose = {x:sample(0), y:sample(1), z:sample(2), yaw:sample(3), pitch:sample(4), roll:0, bell};
    if (path === 'coil') {
      const angle = phase * Math.PI * 2.40 + hue * 1.8 - .8;
      pose.x += Math.sin(angle) * bell * 12.7;
      pose.y += Math.cos(angle) * bell * 9.8;
      pose.yaw += (.29 * Math.cos(angle) - .30) * bell;
      pose.pitch -= .29 * Math.sin(angle) * bell;
      pose.roll += .47 * bell;
    } else if (path === 'dive') {
      const climb = smooth(.11,.47,phase) * (1 - smooth(.53,.98,phase));
      pose.x += (sweep * 4.2 - 6.5) * bell;
      pose.y += 24 * climb;
      pose.yaw -= (.26 - sweep*.12) * bell;
      pose.pitch += .19 * climb * sweep - .38 * smooth(.36,.62,phase) * (1-smooth(.78,1,phase));
      pose.roll += (.10+sweep*.19)*bell;
    } else if (path === 'trench') {
      pose.x += (sweep * 10.1 - 4.6) * bell;
      pose.y += sweep * 6.8 * bell;
      pose.yaw += (-.42 + Math.cos(phase*Math.PI*2)*.20) * bell;
      pose.pitch += .14 * sweep * bell;
      pose.roll -= .35 * sweep * bell;
    } else if (path === 'sail') {
      pose.x += (15.9 * side - 7.2) * bell;
      pose.y -= (6.1 + 6.2 * sweep) * bell;
      pose.yaw += (-.23 - .38 * side) * bell;
      pose.pitch += .37 * bell;
      pose.roll -= .31 * bell;
    } else if (path === 'rise') {
      pose.x += (8.2 * side - 7.6) * bell;
      pose.y -= 15 * bell * (sweep + .54);
      pose.yaw -= .27 * bell;
      pose.pitch += (.22 + .24 * sweep) * bell;
      pose.roll += (.18 * side + .29 * sweep) * bell;
    } else {
      pose.x -= (18.1 + side*5.3) * bell;
      pose.y += (6.4 + 4.9 * sweep) * bell;
      pose.yaw -= (.25 + sweep*.17) * bell;
      pose.pitch -= .14 * bell;
      pose.roll += .23 * side * bell;
    }
    const departure = smooth(.015,.20,phase)*(1-smooth(.31,.56,phase));
    const source = worlds[index];
    pose.x -= (source.radius + 6.2) * departure;
    pose.y += (source.place === 'settlement' ? source.radius*.95 : 1.2) * departure;
    pose.yaw -= .22*departure;
    return pose;
  }

  function routeOffset(index, phase, x, y, depth = 0) {
    const pose = routePose(index, phase);
    return [pose.x + x, pose.y + y, pose.z + depth];
  }

  function sitePoint(site, x, y, z) {
    const m = site.basis;
    return site.origin.map((coordinate, i) => coordinate+site.scale*(x*m[i]+y*m[i+3]+z*m[i+6]));
  }

  function valleyOrbitalPoint(world, local) {
    const m = world.site.basis;
    // The detailed valley is a magnified tangent patch. Keep its viewing rays
    // aligned with the orbital camera by scaling the eye about the same patch.
    const x = local[0] * .076, y = world.radius + .12 + local[1] * .076, z = local[2] * .076;
    return [world.x,world.y,world.z].map((center,i) => center+x*m[i]+y*m[i+3]+z*m[i+6]);
  }

  function relativeEye(site) {
    const [x,y,z] = eye.map((coordinate,i) => coordinate-site.origin[i]);
    const m = site.basis;
    return [m[0]*x+m[1]*y+m[2]*z, m[3]*x+m[4]*y+m[5]*z, m[6]*x+m[7]*y+m[8]*z]
      .map(value => value/site.scale);
  }

  function arrivalAt(value) {
    const lower = Math.floor(value);
    for (const stop of [lower,lower+1]) {
      const world = worlds[stop];
      if (!world?.site) continue;
      const surface = world.place === 'settlement';
      const span = surface ? (value <= stop ? landingSpan : takeoffSpan) : (value <= stop ? .285 : .24);
      const approach = 1-Math.abs(value-stop)/span;
      if (approach > 0) return {world, stop, approach, surface};
    }
    return null;
  }

  function onNotebookLeg(value) {
    const index = Math.floor(value);
    const phase = value-index;
    return (worlds[index+1]?.carrier==='notebook' && phase>.16) ||
      (worlds[index]?.carrier==='notebook' && phase<takeoffSpan);
  }

  function vistaFocal() {
    return viewWidth/viewHeight < .95 ? .68 : .57;
  }

  const landingBasis = new Float32Array(9);

  function cameraAngles(from, to) {
    const [x,y,z] = to.map((value,i) => value-from[i]);
    return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))];
  }

  function angleDifference(to,from) {
    return Math.atan2(Math.sin(to-from),Math.cos(to-from));
  }

  function sampleTrack(track, position) {
    const end = track.findIndex(frame => frame[0] >= position && frame[0] > 0);
    const before = track[Math.max(0,end-2)], start = track[end-1];
    const next = track[end], after = track[Math.min(end+1,track.length-1)];
    const duration = next[0]-start[0];
    const t = (position-start[0])/duration;
    // Time-weighted Hermite tangents join the shots without stopping at each waypoint.
    return field => {
      const a=field(before), b=field(start), c=field(next), d=field(after);
      const velocity = (left,right) => left*right > 0 ?
        Math.sign(left)*Math.min(Math.abs(left),Math.abs(right))*duration : 0;
      const middle = (c-b)/duration;
      const startSpeed = start === before ? middle*duration : velocity((b-a)/(start[0]-before[0]),middle);
      const endSpeed = next === after ? 0 : velocity(middle,(d-c)/(after[0]-next[0]));
      return mix(b,c,t*t*(3-2*t)) + t*(1-t)*(startSpeed*(1-t)-endSpeed*t);
    };
  }

  function buildShuttleTrack(frames) {
    const points = frames.map(frame=>frame[1]);
    const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const spans = points.slice(1).map((point,i)=>distance(points[i],point));
    const knots = [0];
    spans.forEach(span=>knots.push(knots.at(-1)+span));
    const last = points.length-1;
    // Natural cubic through the flight waypoints. Matching second derivatives
    // keeps the turn radius continuous when the shuttle passes a waypoint.
    const bends = [0,1,2].map(axis=>{
      const upper=[0], second=[0];
      for (let i=1;i<last;i++) {
        const before=spans[i-1], after=spans[i];
        const divisor=2*(before+after)-before*upper[i-1];
        const change=(points[i+1][axis]-points[i][axis])/after-(points[i][axis]-points[i-1][axis])/before;
        upper[i]=after/divisor;
        second[i]=(6*change-before*second[i-1])/divisor;
      }
      second[last]=0;
      for (let i=last-1;i>0;i--) second[i]-=upper[i]*second[i+1];
      return second;
    });
    function atKnot(value) {
      let i=0;
      while (i<last-1 && value>knots[i+1]) i++;
      const span=spans[i], t=(value-knots[i])/span, u=1-t;
      return points[i].map((coordinate,axis)=>mix(coordinate,points[i+1][axis],t)+span**2/6*
        ((u**3-u)*bends[axis][i]+(t**3-t)*bends[axis][i+1]));
    }
    // Drive by actual arc length so changing direction doesn't change speed.
    const resolution = 256;
    const step = knots[last]/resolution;
    const lengths = [0];
    let previous = points[0];
    for (let i=1;i<=resolution;i++) {
      const point=atKnot(i*step);
      lengths.push(lengths.at(-1)+distance(previous,point));
      previous=point;
    }
    const length = lengths.at(-1);
    const start = frames[0][0], end = frames.at(-1)[0];
    const pace = frames.map(([at],i)=>{
      const index=knots[i]/step, lower=Math.min(Math.floor(index),resolution-1);
      return [(at-start)/(end-start),mix(lengths[lower],lengths[lower+1],index-lower)/length];
    });
    function pointAt(fraction) {
      const lengthAt=clamp(fraction)*length;
      let low=0, high=lengths.length-1;
      while (high-low>1) {
        const middle=(high+low)>>1;
        if (lengths[middle]<lengthAt) low=middle;
        else high=middle;
      }
      return atKnot(step*(low+(lengthAt-lengths[low])/(lengths[high]-lengths[low])));
    }
    const directions = [];
    for (let i=0;i<=resolution;i++) {
      const fraction=i/resolution;
      const [yaw,pitch]=cameraAngles(pointAt(fraction-1.5/length),pointAt(fraction+1.5/length));
      const previous=directions.at(-1)?.[0] ?? yaw;
      directions.push([previous+angleDifference(yaw,previous),pitch]);
    }
    function headingAt(fraction) {
      const progress=clamp(fraction)*resolution;
      const lower=Math.min(Math.floor(progress),resolution-1);
      return directions[lower].map((angle,axis)=>mix(angle,directions[lower+1][axis],progress-lower));
    }
    return {start, end, pace, length, pointAt, headingAt};
  }

  function shuttlePose(track, approach, trackVelocity, lead) {
    const {start,end,pace,length,pointAt,headingAt}=track;
    const span=end-start;
    const time=(approach-start)/span;
    const distanceAt=t=>t<=0 ? 0 : sampleTrack(pace,clamp(t))(frame=>frame[1]);
    const distance=distanceAt(time);
    const position=pointAt(distance);
    // Average headings across the upcoming arc. Averaging angles also avoids
    // collapsing the view direction when a tight bend nearly doubles back.
    let yaw=0, pitch=0;
    const sightline=[-3,-1.5,0,1.5,3,4.5,6];
    for (const offset of sightline) {
      const [heading,tilt]=headingAt(distance+offset*lead/length);
      yaw+=heading/sightline.length;
      pitch+=tilt/sightline.length;
    }
    const [tangent]=headingAt(distance-1.0/length);
    const [ahead]=headingAt(distance+2.65/length);
    const speed=Math.abs(trackVelocity)*length/span*(distanceAt(time+.004)-distanceAt(time-.004))/.008;
    const load=mix(.40,1,smooth(2,25,speed));
    const roll=-.255*Math.tanh((ahead-tangent)*2.3)*load;
    const weight=smoother((approach-start)/(span*.18))*smoother((end-approach)/(span*.16));
    return {position,yaw,pitch,roll,weight};
  }

  function smoother(value) {
    const t=clamp(value);
    return t**3*(10+t*(-15+6*t));
  }

  function crossingWalker(approach) {
    const traveled=4.42*clamp((approach-.935)/.0145)+.64*smooth(.9495,.972,approach);
    return {x:-8.65-traveled,z:19.98-.039*traveled,traveled,size:1.21};
  }

  const villageTravel = time => sampleTrack(villageFlightTiming,time)(frame=>frame[1]);

  // Physical scroll is the wrong ruler for this flight: on a 390×844
  // viewport an entire workshop roll fits in ~25px of document travel.
  // Allocate thumb space using shot duration as well as geometric distance.
  // The old waypoint order, poses and automatic clock stay untouched.
  const swipeTiming = villageFlightTiming.map(([time,distance])=>[mix(time,distance,.42),distance]);
  const swipeTravel = fraction => sampleTrack(swipeTiming,fraction)(frame=>frame[1]);

  function villageFlightTime(distance, travel = villageTravel) {
    if (distance<=0) return 0;
    let lower=0, upper=1;
    for (let i=0;i<20;i++) {
      const time=(lower+upper)*.5;
      if (travel(time)<distance) lower=time;
      else upper=time;
    }
    return (lower+upper)*.5;
  }

  function landingPose(world, approach, trackVelocity = 0) {
    const {site,landing}=world;
    const sample=sampleTrack(landing.track,approach);
    let eyeLocal=[0,1,2].map(i=>sample(frame=>frame[1][i]));
    let localRoll=sample(frame=>frame[4]);
    const aimLocal=[0,1,2].map(i=>sample(frame=>frame[2][i]));
    // A portrait frame sweeps across the village first, then rejoins the same window approach.
    const survey = viewWidth/viewHeight < .95 ? smooth(.43,.56,approach)*(1-smooth(.65,.745,approach)) : 0;
    if (landing.carrier === 'notebook') aimLocal[0] -= survey*4.4;
    let [localYaw,localPitch] = cameraAngles(eyeLocal,aimLocal);
    if (landing.carrier==='notebook' && approach>descentStart) {
      const gaze=sampleTrack(villageGaze,approach);
      const ease=smooth(descentStart,.765,approach);
      localYaw+=angleDifference(gaze(frame=>frame[1]),localYaw)*ease;
      localPitch=mix(localPitch,gaze(frame=>frame[2]),ease);
    }
    const street = approach>streetReturn && approach<streetDeparture;
    const inbound = approach>descentStart && approach<keepApproach;
    if (landing.carrier==='notebook' && (inbound || street)) {
      const shuttle=shuttlePose(inbound ? shuttleTrack : returnTrack,approach,trackVelocity,inbound ? 1.14 : .86);
      eyeLocal=eyeLocal.map((coordinate,i)=>mix(coordinate,shuttle.position[i],shuttle.weight));
      localYaw+=angleDifference(shuttle.yaw,localYaw)*shuttle.weight*.78;
      localPitch=mix(localPitch,shuttle.pitch,shuttle.weight*.53);
      localRoll=mix(localRoll,shuttle.roll,shuttle.weight*.78);
    }
    let crossingView=0;
    if (landing.carrier==='notebook' && approach>=.769 && approach<.820) {
      // Start the barrel roll on the approach and finish just past the rear wall.
      const depth=(eyeLocal[0]-workshop.x)*Math.sin(workshop.yaw)+(eyeLocal[2]-workshop.z)*Math.cos(workshop.yaw);
      const half=workshop.depth*.5;
      const barrel=smooth(-6.2,-5.5,depth)*(1-smooth(half+.80,half+2.0,depth));
      const aim=sampleTrack(villageGaze,approach);
      localYaw+=angleDifference(aim(frame=>frame[1]),localYaw)*barrel*.68;
      localPitch=mix(localPitch,aim(frame=>frame[2]),barrel*.63);
      localRoll=localRoll*(1-barrel)+smooth(-half-2.85,half+.80,depth)*Math.PI*2;
    }
    if (landing.carrier==='notebook' && approach>keepSight && approach<keepApproach) {
      const lock=smooth(keepSight,keepSight+.004,approach)*(1-smooth(keepEntry,keepApproach,approach));
      const aim=sampleTrack(villageGaze,approach);
      localYaw+=angleDifference(aim(frame=>frame[1]),localYaw)*lock;
      localPitch=mix(localPitch,aim(frame=>frame[2]),lock);
    }
    if (landing.carrier==='notebook' && street) {
      crossingView=smooth(.930,.936,approach)*(1-smooth(.9495,.953,approach));
      if (crossingView>0) {
        const person=crossingWalker(approach);
        const waist=villageGround(world,person.x,person.z)+person.size*.68;
        const offset=mix(-.65,.39,clamp((approach-.935)/.0145));
        const [yaw,pitch]=cameraAngles(eyeLocal,[person.x+offset,waist,person.z]);
        localYaw+=angleDifference(yaw,localYaw)*crossingView*.97;
        localPitch=mix(localPitch,pitch,crossingView*.91);
        localRoll*=1-.86*crossingView;
      }
    }
    setView(localYaw,localPitch,localRoll,landingBasis);
    const m = site.basis;
    const direction = offset => [0,1,2].map(i =>
      landingBasis[offset]*m[i]+landingBasis[offset+1]*m[i+3]+landingBasis[offset+2]*m[i+6]);
    const [fx,fy,fz] = direction(6), [rx,ry,rz] = direction(0);
    const yaw = Math.atan2(fx,fz), pitch = Math.atan2(fy,Math.hypot(fx,fz));
    const roll = Math.atan2(Math.cos(pitch)*ry-Math.sin(pitch)*(Math.sin(yaw)*rx+Math.cos(yaw)*rz),
      Math.cos(yaw)*rx-Math.sin(yaw)*rz);
    const aspect=viewWidth/viewHeight;
    const ceremony=landing.carrier==='notebook' ? smooth(.833,.844,approach)*(1-smooth(.884,.897,approach)) : 0;
    // Keep both faces and the raised crown in the narrower portrait frame.
    const portraitWidth=.31*clamp((.83-aspect)/.36)*ceremony;
    const wideCastle=landing.carrier==='notebook' ?
      smooth(.807,keepSight+.001,approach)*(1-smooth(.824,keepApproach,approach)) : 0;
    const castleFrameWidth=wideCastle*(.29+.31*clamp((1-aspect)/.54));
    const focal = sample(frame=>frame[3])+vistaFocal()-.57+survey*.13+portraitWidth+castleFrameWidth+
      crossingView*.14*clamp((.92-aspect)/.50);
    return {position:sitePoint(site,...eyeLocal),local:eyeLocal,yaw,pitch,roll,focal};
  }

  function placeCamera(value, velocity) {
    const index = Math.min(worlds.length - 2, Math.floor(value));
    const phase = clamp(value - index);
    const pose = routePose(index, phase);
    const aspect = viewWidth / viewHeight, compact = aspect < .95;
    const world = worlds[index + 1];
    const style = flightPaths[world.path];
    const cruise = smooth(.17, .39, phase) * (1 - smooth(.59, .84, phase));
    let yaw = pose.yaw, pitch = pose.pitch;
    let roll = pose.roll;
    let aim, alignment = 0;
    const fromStation=index===0 && stationPair();
    if (fromStation) {
      // The destination is already visible through the berth window.
    } else if (world.path === 'sail') {
      alignment = smooth(.16,.31,phase)*(1-smooth(.436,.54,phase))*.79;
      const [x,y,z] = routeOffset(index,.55,1.4,6.8);
      aim = {x,y,z};
    } else if (world.place === 'station') {
      alignment = smooth(.53,.72,phase)*(1-smooth(.855,.959,phase));
      const [x,y,z] = sitePoint(world.site,0,0,gateDepth);
      aim = {x,y,z};
    } else if (world.path === 'dive') {
      alignment = smooth(.31,.49,phase)*(1-smooth(.71,.85,phase))*.73;
      aim = {x:world.x,y:world.y+world.radius*.43,z:world.z};
    }
    if (alignment > .001) {
      const depth = Math.max(1,aim.z-pose.z);
      yaw += clamp(Math.atan2(aim.x-pose.x,depth)-yaw,-.52,.45)*alignment;
      pitch += clamp(Math.atan2(aim.y-pose.y,depth)-pitch,-.42,.42)*alignment;
    }
    const arrival = projectCopy ? arrivalAt(value) : null;
    let blended = 0;
    let lookStrength = 1;
    let focal = (compact ? .68 : .53) + pose.bell * style.widen + cruise * velocity * .12;
    eye.set([pose.x, pose.y, pose.z]);
    if (arrival && !(fromStation && arrival.stop===0)) {
      const {world:destination, approach, surface} = arrival;
      const remaining = 1-approach;
      const berth = destination.site;
      const turn = Math.sin(approach*Math.PI);
      const span = value<=arrival.stop ? landingSpan : takeoffSpan;
      const dock = surface ? landingPose(destination,approach,cameraVelocity/span) : {
        position:sitePoint(berth,localFlyIn[destination.place]*remaining**1.55,
          (destination.place === 'orbit' ? 2.3 : .38)*remaining**1.35,-23*remaining**1.67),
        yaw:berth.yaw+.13*turn, pitch:berth.pitch-.07*turn, roll:.10*turn*remaining,
        focal:vistaFocal()+.032*turn
      };
      blended = surface ? smooth(.04,.30,approach) : smooth(.065,.49,approach);
      eye.set([mix(pose.x,dock.position[0],blended), mix(pose.y,dock.position[1],blended), mix(pose.z,dock.position[2],blended)]);
      yaw = mix(yaw,dock.yaw,blended);
      pitch = mix(pitch,dock.pitch,blended);
      roll = mix(roll,dock.roll,blended);
      focal = mix(focal,dock.focal,blended);
      lookStrength = 1-smooth(.68,surface ? notebookFocus : .875,approach);
      const center = [destination.x,destination.y,destination.z];
      let sceneEye = eye;
      if (destination.carrier==='notebook') {
        const orbital = valleyOrbitalPoint(destination,dock.local);
        sceneEye = [pose.x,pose.y,pose.z].map((coordinate,i) => mix(coordinate,orbital[i],blended));
        if (approach<panoramaStart) {
          if (fromStation && approach<.30) {
            const join=smooth(.17,.30,approach);
            sceneEye=[pose.x,pose.y,pose.z].map((n,i)=>mix(n,orbital[i],join));
          }
          arrival.orbitEye = sceneEye;
          const [planetYaw,planetPitch] = cameraAngles(sceneEye,center);
          const framing = smooth(.14,.34,approach)*(1-smooth(.471,.548,approach));
          const keepTarget=fromStation ? 1-smooth(.425,.548,approach) : 0;
          yaw += angleDifference(planetYaw,yaw)*Math.max(framing,keepTarget);
          pitch = mix(pitch,planetPitch,Math.max(framing,keepTarget));
          focal *= 1-.24*framing*smooth(1.65,2.6,aspect);
        }
      }
      arrival.height = Math.hypot(...center.map((coordinate,i)=>sceneEye[i]-coordinate))-destination.radius;
      if (surface) Object.assign(arrival,surfaceWeather(arrival));
    }
    setView(yaw + lookX * .034 * lookStrength, pitch + lookY * .027 * lookStrength, roll);
    lens.set([
      (1-blended)*mix(compact ? .075 : .47, .005, cruise) * aspect * focal,
      (1-blended)*mix(compact ? .33 : .09, -.04, cruise) * focal, focal
    ]);
    if (fromStation && phase<.66) {
      const aperture=1-smooth(.015,.27,phase);
      const weight=1-smooth(.56,.66,phase);
      // Compose the planet in the actual photographed glass. Preserve crop on tall/narrow phones.
      const portrait=aspect<.84, artAspect=portrait?203/360:480/270;
      const cropX=Math.min(1,aspect/artAspect), cropY=Math.min(1,artAspect/aspect);
      const nx=clamp((portrait?.17:.18)*2/cropX,0,.58);
      const ny=clamp((portrait?.24:.20)*2/cropY,0,.70);
      lens[0]=mix(lens[0],nx*aspect*focal*aperture,weight);
      lens[1]=mix(lens[1],ny*focal*aperture,weight);
    }
    return {index, phase, cruise, style, arrival};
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

  function drawSparks(dust, cruise, visibility) {
    const pipeline = graphics.spark;
    const uniforms = applyView(pipeline);
    const {buffer, count} = dust ? graphics.dust : graphics.stars;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(pipeline.position);
    gl.vertexAttribPointer(pipeline.position, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(pipeline.color);
    gl.vertexAttribPointer(pipeline.color, 4, gl.FLOAT, false, 32, 16);
    gl.uniform1i(uniforms.closeDust, dust ? 1 : 0);
    gl.uniform1f(uniforms.pixelScale,clamp(viewHeight/690,.55,1.28)*canvas.height/viewHeight);
    gl.uniform1f(uniforms.flight, cruise);
    gl.uniform1f(uniforms.starVisibility,visibility);
    gl.uniform3fv(uniforms.trailTravel, trailTravel);
    // Nearby buckets are sufficient even as the course route extends across the sky.
    const start = dust ? (Math.max(firstDustLayer, Math.floor((eye[2] - 18) / dustLayerDepth)) - firstDustLayer) * starsPerLayer : 0;
    const end = dust ? Math.min(count, (Math.floor((eye[2] + 78) / dustLayerDepth) + 1 - firstDustLayer) * starsPerLayer) : count;
    gl.drawArrays(gl.POINTS, start, end - start);
    gl.disableVertexAttribArray(pipeline.color);
  }

  function bindGeometry(mesh, pass) {
    const {position, uv} = pass;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 20, 12);
  }

  function drawSphere(world, mode) {
    const ice = mode===0 && world.carrier==='notebook' && world.kind===2 && graphics.ice;
    const u = ice ? applyView(ice) : graphics.mesh.uniforms;
    const distance = Math.hypot(world.x-eye[0],world.y-eye[1],world.z-eye[2]);
    const diameter = world.radius*canvas.height/(Math.max(world.radius,distance)*lens[2]);
    const geometry = mode === 2 ? graphics.ring : diameter < 180 ? graphics.smallSphere :
      diameter < 460 ? graphics.mediumSphere : graphics.sphere;
    bindGeometry(geometry, ice || graphics.mesh);
    gl.uniform4f(u.body, world.x, world.y, world.z, world.radius);
    const turn = ambience * (world.kind === -1 ? .012 : world.kind === 3 ? .027 : .019);
    gl.uniform4f(u.style, world.kind, world.longitude + turn, world.opacity, world.light);
    gl.drawElements(gl.TRIANGLES, geometry.count, gl.UNSIGNED_SHORT, 0);
    if (ice) {
      gl.disableVertexAttribArray(ice.uv);
      gl.useProgram(graphics.mesh.program);
    }
  }

  function fillMesh(mesh, scene) {
    const indices = new Uint16Array(scene.indices.length);
    mesh.sections = null;
    if (scene.sections) {
      mesh.sections = scene.sections.map(({start,vertex},i) => ({start,vertex,end:scene.sections[i+1]?.start ?? indices.length}));
      for (const {start,end,vertex} of mesh.sections) {
        for (let i=start;i<end;i++) indices[i] = scene.indices[i]-vertex;
      }
    } else {
      indices.set(scene.indices);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.vertices), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    mesh.count = scene.indices.length;
  }

  function bindPaintedMesh(pipeline,mesh,vertex=0) {
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);
    for (const [slot,size,offset] of [[pipeline.position,3,0],[pipeline.normal,3,12],[pipeline.paint,4,24]]) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,size,gl.FLOAT,false,40,vertex*40+offset);
    }
  }

  function unbindPaintedMesh(pipeline) {
    gl.disableVertexAttribArray(pipeline.normal);
    gl.disableVertexAttribArray(pipeline.paint);
  }

  function drawSceneryMesh(mesh, presence, lamp, start = 0, pipeline = graphics.scenery) {
    if (!mesh.count) return;
    const u = applyView(pipeline);
    gl.uniform1f(u.presence, presence);
    gl.uniform1f(u.ambience, ambience);
    if (u.placeLight) {
      if (lamp) gl.uniform4f(u.placeLight,lamp[0],lamp[1],lamp[2],1);
      else gl.uniform4f(u.placeLight,0,0,0,0);
    }
    gl.disable(gl.CULL_FACE);
    gl.disableVertexAttribArray(graphics.mesh.uv);
    const drawRange=(first,end,vertex)=>{
      bindPaintedMesh(pipeline,mesh,vertex);
      gl.drawElements(gl.TRIANGLES,end-first,gl.UNSIGNED_SHORT,first*Uint16Array.BYTES_PER_ELEMENT);
    };
    if (mesh.sections) {
      for (const section of mesh.sections) {
        if (section.end>start) drawRange(Math.max(start,section.start),section.end,section.vertex);
      }
    } else {
      drawRange(start,mesh.count,0);
    }
    unbindPaintedMesh(pipeline);
  }

  function drawScenery(index, phase) {
    const presence = smooth(.025,.24,phase)*(1-smooth(.86,.995,phase));
    const mesh = graphics.routeMesh;
    if (mesh.index !== index) {
      const scene = makeScenery(index);
      fillMesh(mesh, scene);
      mesh.index = index;
      mesh.hasInstallations = scene.hasInstallations;
    }
    if (presence >= .008 || mesh.hasInstallations) drawSceneryMesh(mesh, presence);
    gl.useProgram(graphics.mesh.program);
  }

  const riverAt = (z, hue) => 15 + 4.2*Math.sin(z*.117+hue*3.4) + 1.5*Math.sin(z*.237);
  const castleSite = [7.6,33.2];
  const castleStepsEnd = 8.22;
  const terrainGrid = {west:-62, south:-38, dx:2.43, dz:2.7, rows:45, columns:54};

  function valleyHeight(x, z, hue) {
    const floodplain = smooth(2.65,6.6,Math.abs(x-riverAt(z,hue)));
    const hills = Math.sin(x*.23+z*.15+hue*7) * Math.cos(z*.16-x*.14);
    const west = smooth(16,43,-x)*(3.5+10*(.5+.5*Math.sin(z*.156+.68))**2);
    const east = smooth(27,50,x)*(3.2+10*(.5+.5*Math.sin(z*.131+2.1))**2);
    const north = smooth(25,66,z)*(4.0+20*(.51+.29*Math.sin(x*.111)+.20*Math.cos(x*.249))**1.6);
    const south = smooth(27,44,-z)*(4.6+5.3*(.5+.5*Math.sin(x*.17)));
    const highland = Math.max(west,east,north,south);
    return -2.63+floodplain*(1.03+.21*hills)+highland+hills*.3*smooth(2.1,6.5,highland);
  }

  function siteElevation(world, x, z) {
    const ground = valleyHeight(x,z,world.hue);
    if (world.roomType === 'mirror') {
      const coast = Math.hypot((x-3.8)/19.2,(z-15.4)/27.5);
      const island = Math.hypot((x-2.56)/6.15,(z-20.1)/8.9);
      return mix(-3.26+1.85*(1-smooth(.64,1.19,island)),ground,smooth(.89,1.09,coast));
    }
    if (world.roomType === 'highland') {
      const mesa=(1-smooth(4.5,13,Math.abs(x+4.5)))*smooth(21,41,z)*(1-smooth(49,61,z));
      return ground+6.6*mesa;
    }
    if (world.roomType === 'settlement') {
      const hill=Math.hypot((x-castleSite[0])/14.2,(z-castleSite[1])/11.8);
      return ground+4.2*(1-smooth(.52,1.1,hill));
    }
    return ground;
  }

  // Roads and feet must follow the triangles users see, including on steep hills.
  function villageGround(world,x,z) {
    const {west,south,dx,dz}=terrainGrid;
    const col=(x-west)/dx, row=(z-south)/dz;
    const u=col-Math.floor(col), v=row-Math.floor(row);
    const left=west+Math.floor(col)*dx, front=south+Math.floor(row)*dz;
    const east=siteElevation(world,left+dx,front), north=siteElevation(world,left,front+dz);
    if (u+v<=1) return east*u+north*v+siteElevation(world,left,front)*(1-u-v);
    return east*(1-v)+north*(1-u)+siteElevation(world,left+dx,front+dz)*(u+v-1);
  }

  function groundRoad(scene, frame, height, route, width, tint) {
    for (let i=1;i<route.length;i++) {
      const [x,z] = route[i-1], [nextX,nextZ] = route[i];
      const scale=width*.5/Math.hypot(nextX-x,nextZ-z);
      const dx=(nextZ-z)*scale, dz=(x-nextX)*scale;
      const cell=([a,b])=>[a,height(a,b)+.082,b];
      const points=[[x+dx,z+dz],[x-dx,z-dz],[nextX-dx,nextZ-dz],[nextX+dx,nextZ+dz]];
      facet(scene,frame,points.map(cell),tint,18);
    }
  }

  function villageRoad(scene,frame,height,route,width,tint) {
    const trace=[route[0]];
    for (let i=1;i<route.length;i++) {
      const [x,z]=route[i-1], [nextX,nextZ]=route[i];
      const steps=Math.ceil(Math.hypot(nextX-x,nextZ-z)/.60);
      for(let j=1;j<=steps;j++) trace.push([mix(x,nextX,j/steps),mix(z,nextZ,j/steps)]);
    }
    groundRoad(scene,frame,(x,z)=>height(x,z)+.055,trace,width,tint);
  }

  function buildValleyGround(scene, world, frame) {
    const {hue,site} = world;
    const story=world.roomType === 'settlement';
    const land = (x,z) => siteElevation(world,x,z);
    const height = story ? (x,z)=>villageGround(world,x,z) : land;
    const m = site.basis;
    const {west,south,dx:stepX,dz:stepZ,rows,columns}=terrainGrid;
    const base = scene.vertices.length/10;
    for (let row=0;row<=rows;row++) {
      const z = row*stepZ+south;
      for (let column=0;column<=columns;column++) {
        const x = column*stepX+west;
        const y = land(x,z);
        const dx = (land(x-.21,z)-land(x+.21,z))/.42;
        const dz = (land(x,z-.21)-land(x,z+.21))/.42;
        const length = Math.hypot(dx,1,dz);
        const ridge = smooth(-.45,10.5,y);
        const frost = smooth(7,16,y)*(1-smooth(.26,1.6,Math.hypot(dx,dz)));
        const grass = .5+.5*Math.sin(x*.45+z*.18)*Math.cos(z*.34-x*.35);
        const field = .5+.5*Math.sin(x*.22-z*.13+grass*.9)*Math.cos(z*.23+x*.08);
        const meadow = story ? [.33+.19*field+.047*grass,.51+.19*field+.06*grass,.38+.13*(1-field)+.042*grass] :
          world.roomType === 'wisteria' ? [.64+.09*grass,.47+.12*grass,.58+.12*grass] :
          hue < .4 ? [.38+.11*grass,.58+.10*grass,.51+.10*grass] : [.53+.13*grass,.52+.09*grass,.62+.12*grass];
        const rock = story ? [.37+.08*field,.43+.06*field,.55+.06*grass] : [.39,.43,.64];
        const snow = [.81,.73,.87];
        scene.vertices.push(...frame([x,y,z]));
        for (let i=0;i<3;i++) scene.vertices.push((dx*m[i]+m[i+3]+dz*m[i+6])/length);
        scene.vertices.push(...meadow.map((value,i)=>mix(mix(value,rock[i],ridge),snow[i],frost)),story?24:16);
        if (row < rows && column < columns) {
          const a = base+row*(columns+1)+column, b = a+columns+1;
          scene.indices.push(a,b,a+1,a+1,b,b+1);
        }
      }
    }
    if (world.roomType === 'mirror') {
      for (let i=0;i<78;i++) {
        const edge = angle=>[3.8+19.8*Math.cos(angle),-1.89,15.4+28.5*Math.sin(angle)];
        facet(scene,frame,[[3.8,-1.89,15.4],edge(i*Math.PI/39),edge((i+1)*Math.PI/39)],[.27,.57,.66],17);
      }
      return;
    }
    const stream = (z, side) => [riverAt(z,hue)+side*(3.35+.56*Math.sin(z*.23)), -2.03, z];
    const riverSpans=story ? [[-1,[.42,.68,.64]],[-.70,[.33,.59,.64]],[-.24,[.26,.51,.63]],
      [.43,[.29,.56,.65]],[1,[.40,.65,.63]]] : [[-1,[.30,.57,.70]],[1,[.30,.57,.70]]];
    const riverBase=scene.vertices.length/10, riverWidth=riverSpans.length;
    for (let row=0;row<=120;row++) {
      riverSpans.forEach(([bank,tint],column)=>{
        scene.vertices.push(...frame(stream(-32+row*.9,bank)),m[3],m[4],m[5],...tint,17);
        if (column<riverWidth-1 && row<120) {
          const a=riverBase+row*riverWidth+column,b=a+riverWidth;
          scene.indices.push(a,b,a+1,a+1,b,b+1);
        }
      });
    }
    const lane = z => -4.44+.65*Math.sin((z-5)*.46);
    const paving = (z,side) => {
      const x = lane(z)+side;
      return [x,height(x,z)+.055,z];
    };
    for (let z=-6;z<38;z+=.6) {
      facet(scene,frame,[paving(z,-.85),paving(z+.6,-.85),paving(z+.6,.85),paving(z,.85)],
        story?[.77,.65,.52]:[.70,.62,.68],18);
    }
    const bridgeStart=story ? riverAt(15.9,hue)-4.4 : 10.3;
    const spacing=story?.86:.69, plank=story?.865:.71;
    for (let i=0;i<11;i++) {
      const x = bridgeStart+i*spacing, z = 15.9;
      box(scene,frame,[x,-1.46+.25*Math.sin(i/10*Math.PI),z],[plank,.31,1.75],[.57,.48,.55],18);
      for (const side of [-1,1]) {
        box(scene,frame,[x,-1.03+.25*Math.sin(i/10*Math.PI),z+side*.83],[plank,.052,.055],[.67,.60,.64],18);
        if (i%2 === 0) box(scene,frame,[x,-1.19+.25*Math.sin(i/10*Math.PI),z+side*.83],
          [.075,.44,.075],[.61,.54,.61],18);
      }
    }
    if (story) {
      const road = [[-19,22],[-15,19],[-12,16.3],[-8.6,14.7],[-4.9,15.35],[-1,16.1],[3.4,16.15],[bridgeStart,15.9]];
      villageRoad(scene,frame,height,road,1.18,[.79,.70,.61]);
      villageRoad(scene,frame,height,[[3.4,16.15],[2.3,20.5],[3.1,23.4],[5,24.50],
        [castleSite[0],castleSite[1]-castleStepsEnd]],1.38,[.80,.71,.62]);
      villageRoad(scene,frame,height,[[-16.8,24.2],[-13.9,25.4],[-10.6,25.1],[-8,24.25],[-5,22.4],[-4.1,20]],.69,[.79,.68,.60]);
      for (let j=1;j<road.length;j++) {
        const [x,z] = road[j], y=height(x,z+.65);
        box(scene,frame,[x,y+.43,z+.65],[.09,.85,.093],[.34,.24,.36],18);
        box(scene,frame,[x,y+.87,z+.65],[.17,.124,.17],[.97,.71,.50],2);
      }
      const random=randomGenerator(world.seed+0x7adf24);
      for (let i=0;i<106;i++) {
        const z=-1+random()*32;
        const bank=riverAt(z,hue)+(i%2 ? -1 : 1)*(3.85+random()*5.0);
        const x=i<57 ? bank : lane(z)+(i%2 ? -1 : 1)*(1.01+random()*1.61);
        const y=height(x,z);
        if (y < -2.02) continue;
        const size=.11+random()*.16;
        const leaf=i%3===0 ? [.43,.64,.42] : [.28,.49,.37];
        for (let j=0;j<4;j++) {
          const a=random()*Math.PI*2, dx=Math.cos(a)*size, dz=Math.sin(a)*size;
          facet(scene,frame,[[x+dz*.24,y+.012,z-dx*.24],[x-dz*.24,y+.012,z+dx*.24],
            [x+dx,y+size*(1+random()*.6),z+dz]],leaf,23);
        }
      }
      for (let i=0;i<52;i++) {
        const z=-.5+i*.47, x=lane(z)+(i%2===0?-.79:.79);
        const y=height(x,z)+.10, w=.05+random()*.083;
        ellipsoid(scene,frame,[x,y,z],[w,.035,w*(.82+random()*.73)],
          i%3===0?[.72,.61,.52]:[.61,.55,.48],23,6,3);
      }
    }
  }

  const valleyWood = [.35,.20,.24];
  const sandstone = [.77,.64,.61];
  const copper = [.63,.36,.39];
  const roofBlue = [.23,.36,.50];
  const warmGlass = [1.,.70,.38];

  function groundShadow(scene,world,frame,x,z,width,depth,strength) {
    const start=scene.vertices.length/10, sides=14;
    const tint=[.18,.25,.26], up=world.site.basis.slice(3,6);
    for (const [r,opacity] of [[.018,1],[.66,.61],[1,0]]) {
      for (let i=0;i<sides;i++) {
        const a=i*Math.PI*2/sides;
        const u=x+(Math.cos(a)+.37)*width*r, v=z+(Math.sin(a)+.16)*depth*r;
        scene.vertices.push(...frame([u,villageGround(world,u,v)+.049,v]),...up,...tint,-1-strength*opacity);
      }
    }
    for (let ring=0;ring<2;ring++) {
      for (let i=0;i<sides;i++) {
        const a=start+ring*sides+i, b=start+ring*sides+(i+1)%sides;
        scene.indices.push(a,a+sides,b,b,a+sides,b+sides);
      }
    }
  }

  function turnedProfile(scene, frame, center, profile, tint, kind=18, sides=14) {
    const [x,y,z] = center;
    const ring = ([radius, height],i) => {
      const angle = i*Math.PI*2/sides;
      return [x+radius*Math.cos(angle),y+height,z+radius*Math.sin(angle)];
    };
    for (let i=1;i<profile.length;i++) {
      const lower=profile[i-1], upper=profile[i];
      for (let j=0;j<sides;j++) {
        facet(scene,frame,[ring(lower,j),ring(upper,j),ring(upper,j+1),ring(lower,j+1)],tint,kind);
      }
    }
  }

  function ellipsoid(scene, frame, center, radii, tint, kind, columns=14, rows=9) {
    const base=scene.vertices.length/10;
    const origin=frame([0,0,0]);
    for (let row=0;row<=rows;row++) {
      const latitude=(row/rows-.5)*Math.PI;
      for (let column=0;column<=columns;column++) {
        const longitude=column/columns*Math.PI*2;
        const unit=[Math.cos(latitude)*Math.cos(longitude),Math.sin(latitude),Math.cos(latitude)*Math.sin(longitude)];
        const point=frame(unit.map((v,i)=>center[i]+v*radii[i]));
        const normal=frame(unit.map((v,i)=>v/radii[i])).map((v,i)=>v-origin[i]);
        const length=Math.hypot(...normal);
        scene.vertices.push(...point,...normal.map(v=>v/length),...tint,kind);
        if (row<rows && column<columns) {
          const a=base+row*(columns+1)+column, b=a+columns+1;
          scene.indices.push(a,b,a+1,a+1,b,b+1);
        }
      }
    }
  }

  function buildCloudDeck(scene, world, frame) {
    const story=world.carrier==='notebook';
    const groups=[[-22.45,22.3,-11.0,1.04],[-11.24,23.42,-15.44,1.02],
      [-14.7,17.45,8.3,1.27],[-27.6,17.7,24,1.51],
      [27.8,16.95,20.1,1.52],[13.0,24.4,43.9,1.30],[-1.8,21.3,35.8,1.18]];
    if (story) groups.push([-9.6,14.1,37.8,1.35],[21.4,15.0,40.7,1.48]);
    const puffs=[[-1.48,-.30,0,1.48,.76,1.00],[1.35,-.24,.15,1.52,.77,.97],
      [-.67,.28,-.13,1.37,1.07,1.09],[.16,.54,.14,1.38,1.34,1.26],[1.27,.19,-.05,1.18,1.02,1.03]];
    for (const [index,[x,y,z,scale]] of groups.entries()) {
      if (story && index<2) continue;
      if (index===2) scene.entryCloudEnd=scene.indices.length;
      const local=modelFrame([x,y,z],world.hue*.45+index*.19,0,scale);
      for (const [a,b,c,w,h,d] of puffs) {
        ellipsoid(scene,p=>frame(local(p)),[a,b,c],[w,h,d],[1,.997,.996],25,index<2?24:19,index<2?15:12);
      }
    }
  }

  function lintelArch(scene, frame, x, z, bottom, width, leg, vault, tint) {
    for (const side of [-1,1]) {
      box(scene,frame,[x+side*(width+.12),bottom+leg*.5,z],[.24,leg,.36],tint,18);
      box(scene,frame,[x+side*(width+.12),bottom+.09,z],[.42,.18,.55],sandstone,18);
    }
    const point=(angle,rim,depth)=>[x+(width+rim)*Math.cos(angle),bottom+leg+(vault+rim)*Math.sin(angle),z+depth];
    for (let i=0;i<20;i++) {
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
      for (const side of [-1,1]) {
        facet(scene,frame,[point(a,0,side*.18),point(b,0,side*.18),point(b,.24,side*.18),point(a,.24,side*.18)],tint,18);
      }
      facet(scene,frame,[point(a,0,-.18),point(a,0,.18),point(b,0,.18),point(b,0,-.18)],tint,18);
      facet(scene,frame,[point(a,.24,-.18),point(a,.24,.18),point(b,.24,.18),point(b,.24,-.18)],tint,18);
    }
  }

  function landingPlatform(scene, frame, center, size, tint) {
    const [x,y,z]=center, [width,depth]=size;
    box(scene,frame,[x,y-.16,z],[width,.32,depth],tint,18);
    box(scene,frame,[x,y-.40,z],[width-.24,.15,depth-.24],tint.map(c=>c*.68),18);
    for (const corner of [-1,1]) {
      box(scene,frame,[x+corner*(width*.5-.18),y+.46,z],[.085,.07,depth-.21],tint.map(c=>c*1.18),18);
      for (let d=.5;d<depth;d+=1.16) {
        box(scene,frame,[x+corner*(width*.5-.18),y+.22,z+d-depth*.5],[.09,.49,.095],tint,18);
      }
    }
  }

  function buildHighland(scene,world,frame) {
    const stone=[.57,.63,.74], bronze=[.79,.59,.43], glass=[.35,.43,.66];
    for (const [x,z,r] of [[-11.3,24.2,2.7],[-3.7,34.4,3.6],[6.7,29.7,2.9],[20.2,25.6,2.1],[-18.4,30.3,2.3]]) {
      const y=siteElevation(world,x,z);
      turnedProfile(scene,frame,[x,y,z],[[r*1.17,.08],[r*1.17,.39],[r,.51],[r,1.47]],stone);
      turnedProfile(scene,frame,[x,y,z],[[r,1.45],[r*.96,1.74],[r*.82,2.22],[r*.59,2.56],[r*.28,2.79],[.012,2.83]],glass,18,32);
      turnedProfile(scene,frame,[x,y,z],[[r*1.024,1.48],[r*1.015,1.62]],bronze,18,28);
      for(let i=0;i<9;i++) {
        const angle=i*Math.PI*2/9;
        const pier=modelFrame([x+Math.cos(angle)*(r+.02),y+.99,z+Math.sin(angle)*(r+.02)],-angle);
        box(scene,p=>frame(pier(p)),[0,0,0],[.12,.38,.55],warmGlass,2);
      }
    }
    groundRoad(scene,frame,(x,z)=>siteElevation(world,x,z),[[-16,19],[-11,21.5],[-7,23],[-2,25.3],[3.1,26],[11,23.8],[17,24]],1.45,stone);
    landingPlatform(scene,frame,[2.45,.12,14.84],[8.12,8.62],stone);
    for(let i=0;i<6;i++) box(scene,frame,[2.48,.015-i*.22,10.58-i*.42],[5.23,.24,.47],stone,18);
    lintelArch(scene,frame,2.44,10.86,.12,3.45,2.04,2.33,stone);
    const point=(angle,rise,r)=>[2.44+r*Math.cos(angle),4.43+rise,15.12+r*.85*Math.sin(angle)];
    for (let i=0;i<48;i++) {
      const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
      facet(scene,frame,[point(a,0,3.48),point(b,0,3.48),point(b,.09,3.61),point(a,.09,3.61)],bronze,18);
      facet(scene,frame,[point(a,.13,3.46),point(b,.13,3.46),point(b,.26,3.24),point(a,.26,3.24)],stone,18);
      if(i%2===0) facet(scene,frame,[point(a,.28,3.24),point(a+.06,.28,3.24),
        point(a+.06,.32,3.15),point(a,.32,3.15)],[.88,.68,.51],2);
    }
    for (const z of [12.47,17.54]) for (const x of [-.15,5.03]) {
      turnedProfile(scene,frame,[x,.12,z],[[.26,0],[.18,.23],[.12,.37],[.12,4.29],[.29,4.36]],stone,18,12);
      box(scene,frame,[x,1.22,z-.12],[.16,.35,.14],warmGlass,2);
    }
    for (const side of [-1,1]) {
      for (const y of [3.5,3.95]) box(scene,frame,[2.44+side*2.82,y,14.82],[.115,.16,8.04],bronze,18);
    }
    for (const [x,z] of [[.02,16.93],[5.45,16.55]]) {
      turnedProfile(scene,frame,[x,.14,z],[[.36,0],[.24,.17],[.16,.63],[.35,.72],[.29,.86]],bronze);
      turnedProfile(scene,frame,[x,.14,z],[[.28,.72],[.30,.81],[.16,.96]],warmGlass,2);
    }
    turnedProfile(scene,frame,[2.54,.16,17.53],[[.53,0],[.33,.26],[.28,.85],[.48,1.03],[.36,1.56]],glass);
  }

  function buildMirrorLab(scene,world,frame) {
    const enamel=[.53,.75,.72], brass=[.73,.55,.35], glass=[.37,.65,.66], dark=[.18,.33,.37];
    landingPlatform(scene,frame,[2.56,-.96,8.05],[3.44,14.29],dark);
    landingPlatform(scene,frame,[2.56,-.62,20.02],[8.8,11.74],enamel);
    for (const [x,z] of [[-8,7.3],[-8.6,24.3],[10.6,29.4],[18,21.7],[11.3,7.5]]) {
      const y=Math.max(-1.51,siteElevation(world,x,z));
      turnedProfile(scene,frame,[x,y,z],[[.83,0],[.83,.18],[.61,.25],[.39,.97],[.16,1.26]],brass);
      turnedProfile(scene,frame,[x,y,z],[[.39,.97],[.35,1.12],[.16,1.20]],enamel,20);
      turnedProfile(scene,frame,[x,y,z],[[.14,1.26],[.16,1.45],[.04,1.57]],warmGlass,2);
    }
    const start=14.31, length=10.4;
    for (let i=0;i<7;i++) lintelArch(scene,frame,2.56,start+length*i/6,-.62,3.77,2.28,2.37,i%3===0?brass:enamel);
    const skin=(angle,z)=>[2.56+3.77*Math.cos(angle),1.66+2.37*Math.sin(angle),z];
    for (const [a,b] of [[.0,.52],[Math.PI-.52,Math.PI]]) {
      for(let i=0;i<11;i++) {
        const left=mix(a,b,i/11),right=mix(a,b,(i+1)/11);
        facet(scene,frame,[skin(left,start),skin(right,start),skin(right,start+length),skin(left,start+length)],glass,20);
      }
    }
    for (const x of [-.45,5.66]) {
      box(scene,frame,[x,-.06,19.3],[.65,.14,6.6],dark,18);
      for (let i=0;i<7;i++) {
        const z=16.5+i*.81;
        box(scene,frame,[x,-.28,z],[.28,.53,.11],enamel,18);
        turnedProfile(scene,frame,[x,.02,z],[[.19,0],[.19,.31],[.17,.38],[.11,.42]],i%2===0?warmGlass:glass,i%2===0?2:20);
      }
    }
    for (let j=0;j<6;j++) box(scene,frame,[2.56,3.13,15.1+j*1.65],[.52,.045,.12],warmGlass,2);
  }

  function buildWisteria(scene,world,frame) {
    const pink=[.77,.54,.67], clay=[.64,.47,.62], sandstoneRose=[.70,.57,.66];
    const x=3.12;
    landingPlatform(scene,frame,[x,-.88,12.2],[7.65,11.8],sandstoneRose);
    const random=randomGenerator(world.seed*83+19);
    for (const [ix,z,r] of [[-11,17,2.1],[-7,24,1.8],[9.9,16.3,2.1],[11.9,22,2.3],[-13.7,12.6,1.8],[2.7,25.6,2.3]]) {
      const y=siteElevation(world,ix,z);
      turnedProfile(scene,frame,[ix,y,z],[[r,0],[r,.25],[r*.88,.37],[r*.85,.82],[r,.94]],clay);
      turnedProfile(scene,frame,[ix,y+.23,z],[[r*.84,.75],[r*.76,.96],[r*.43,1.38],[.01,1.55]],pink,18,24);
    }
    const paving = Array.from({length:27},(_,i) => {
      const a=i*Math.PI/13;
      return [x+10.7*Math.cos(a),15.3+10.2*Math.sin(a)];
    });
    groundRoad(scene,frame,(x,z)=>siteElevation(world,x,z),paving,1.1,[.79,.60,.68]);
    for(let i=0;i<39;i++) {
      const a=i*Math.PI*2/39+random()*.08;
      const radius=7.2+random()*1.84;
      const west=x+radius*Math.cos(a),z=15.3+radius*Math.sin(a);
      const y=siteElevation(world,west,z),w=.21+random()*.31;
      turnedProfile(scene,frame,[west,y,z],[[w*.64,.01],[w,.36],[w*.82,.62],[.009,.91]],i%3===0?pink:clay,18,8);
    }
    for (const z of [9.67,11.8,14.16,17.45]) {
      lintelArch(scene,frame,x,z,-.88,2.75,2.58,2,pink);
      for (const side of [-1,1]) {
        box(scene,frame,[x+side*2.62,2.17,z],[.20,.14,1.98],clay,18);
        for(let i=0;i<12;i++) {
          const offset=random()*.84, droop=random()*.54, size=.065+random()*.09;
          const at=[x+side*(2.93-offset),2.47-droop,z-.91+i*.168];
          turnedProfile(scene,frame,at,[[size*.70,-.21],[size,-.07],[size*.78,.12],[size*.16,.26]],
            i%3===0?[.91,.63,.73]:[.74,.56,.78],18,8);
        }
      }
    }
    for (const side of [-1,1]) {
      for (const z of [13.78,15.38,17.65]) {
        turnedProfile(scene,frame,[x+side*3.18,-.86,z],[[.40,0],[.36,.11],[.23,.52],[.12,1.05]],clay);
        turnedProfile(scene,frame,[x+side*3.18,-.86,z],[[.20,1.04],[.22,1.20],[.10,1.41]],warmGlass,2);
      }
    }
  }

  function gabledRoof(scene, frame, width, depth, eave, rise, tint) {
    const x = width*.5, z = depth*.5;
    const gable = side => [[-x,eave,side*z],[x,eave,side*z],[0,eave+rise,side*z]];
    const rows=Math.max(5,Math.ceil(x/.38)), columns=Math.ceil((depth+.26)/.56);
    const edge=z+.13, step=2*edge/columns;
    for (const side of [-1,1]) {
      facet(scene,frame,side>0?gable(side):gable(side).reverse(),sandstone,23);
      const slope=(u,v,lift=0)=>[side*x*u,eave+rise*(1-u)+.07*Math.sin(u*Math.PI)+lift,v];
      const course=(a,b,c,d,near,far,color)=>{
        const points=[slope(a,c,near),slope(a,d,near),slope(b,d,far),slope(b,c,far)];
        facet(scene,frame,side>0?points:points.reverse(),color,23);
      };
      for (let row=0;row<rows;row++) {
        const a=row/rows, b=(row+1)/rows;
        course(a,b,-edge,edge,0,0,tint.map(v=>v*.72));
        for (let column=-1;column<columns;column++) {
          const v=-edge+(column+(row%2)*.5)*step;
          const left=Math.max(-edge,v+.009), right=Math.min(edge,v+step-.009);
          if (right<=left) continue;
          const color=tint.map(t=>t*(.91+((row*13+(column+1)*7)%9)*.023));
          course(a,b-.008,left,right,.011,.039,color);
        }
        for (const v of [-edge,edge]) {
          const trim=[slope(a,v,.03),slope(b,v,.03),slope(b,v,-.086),slope(a,v,-.086)];
          facet(scene,frame,v>0?trim:trim.reverse(),tint.map(t=>t*.77),23);
        }
      }
      const rimX=side*(x+.028);
      box(scene,frame,[rimX,eave-.055,0],[.093,.112,depth+.29],tint.map(v=>v*.73),23);
    }
    box(scene,frame,[0,eave+rise+.048,0],[.174,.127,depth+.34],tint.map(v=>v*1.13),23);
    const chimney=[x*.54,z*.49], ch=eave+rise*.885;
    box(scene,frame,[chimney[0],eave+rise*.57,chimney[1]],[.35,rise*.63,.38],sandstone,23);
    for (const height of [ch-.24,ch-.12]) {
      box(scene,frame,[chimney[0],height,chimney[1]],[.362,.021,.394],[.55,.38,.35],23);
    }
    box(scene,frame,[chimney[0],ch,chimney[1]],[.49,.10,.486],valleyWood,23);
    box(scene,frame,[chimney[0],ch+.061,chimney[1]],[.32,.042,.30],tint,23);
  }

  function archedPanel(scene,frame,x,y,z,width,height,tint,border=valleyWood) {
    const arch=(w,h,base,layer)=>[
      [x-w*.5,base,layer],[x+w*.5,base,layer],
      ...Array.from({length:9},(_,i)=>{
        const angle=i*Math.PI/8;
        return [x+w*.5*Math.cos(angle),base+h*(.72+.28*Math.sin(angle)),layer];
      })
    ];
    facet(scene,frame,arch(width,height,y,z),border,23);
    facet(scene,frame,arch(width*.77,height*.86,y+height*.06,z-.018),tint,2);
    box(scene,frame,[x,y+height*.42,z-.037],[width*.10,height*.74,.024],border,23);
    box(scene,frame,[x,y+height*.62,z-.038],[width*.76,height*.07,.023],border,23);
  }

  function rafter(scene,frame,a,b,width,tint) {
    const [x,y,z]=a, [nextX,nextY]=b;
    const scale=width*.5/Math.hypot(nextX-x,nextY-y);
    const dx=(y-nextY)*scale, dy=(nextX-x)*scale;
    facet(scene,frame,[[x-dx,y-dy,z],[nextX-dx,nextY-dy,z],[nextX+dx,nextY+dy,z],[x+dx,y+dy,z]],tint,23);
  }

  function valleyHouse(scene, frame, width, depth, wall, roof, variant) {
    const w = width*.5, d = depth*.5;
    const eave=1.93+(variant%3)*.18;
    const rise=1.10+(variant%4)*.16;
    box(scene,frame,[0,.14,0],[width+.19,.29,depth+.22],wall.map(v=>v*.68),23);
    box(scene,frame,[0,eave*.52,0],[width,eave-.10,depth],wall,23);
    box(scene,frame,[0,eave-.08,0],[width+.14,.12,depth+.14],sandstone,23);
    gabledRoof(scene,frame,width+.37,depth+.29,eave,rise,roof);
    const whitewash=[.91,.81,.62];
    for (const side of [-1,1]) {
      box(scene,frame,[side*(w-.11),eave*.51,-d-.024],[.116,eave-.20,.067],valleyWood,23);
      rafter(scene,frame,[side*w,eave,-d-.17],[0,eave+rise,-d-.17],.13,whitewash);
      rafter(scene,frame,[side*w*.89,eave-.32,-d-.036],[side*w*.55,eave-.09,-d-.036],.07,valleyWood);
      rafter(scene,frame,[side*w*.17,eave+.13,-d-.168],[side*w*.57,eave+rise*.43,-d-.168],.086,whitewash);
      archedPanel(scene,frame,side*w*.54,.74,-d-.055,.53,.65,warmGlass,roof);
      box(scene,frame,[side*w*.54,.70,-d-.096],[.65,.106,.26],whitewash,23);
    }
    archedPanel(scene,frame,0,.19,-d-.055,.57,1.17,[.47,.29,.22],valleyWood);
    archedPanel(scene,frame,0,eave+.15,-d-.20,.38,.60,[.94,.60,.38],roof);
    box(scene,frame,[0,.12,-d-.26],[.79,.175,.44],sandstone,23);
    for (const side of [-1,1]) {
      box(scene,frame,[side*(w+.032),1.19,d*.08],[.071,.76,.72],valleyWood,23);
      box(scene,frame,[side*(w+.077),1.19,d*.08],[.027,.54,.51],warmGlass,2);
      box(scene,frame,[side*(w+.10),1.19,d*.08],[.033,.54,.053],whitewash,23);
      box(scene,frame,[side*(w+.11),.80,d*.08],[.24,.1,.89],whitewash,23);
      for (const z of [d*.08-.39,d*.08+.39]) {
        box(scene,frame,[side*(w+.056),1.20,z],[.076,.65,.15],roof,23);
        for (const y of [1.02,1.37]) box(scene,frame,[side*(w+.101),y,z],[.029,.035,.154],whitewash,23);
      }
      box(scene,frame,[side*(w+.012),.40,0],[.081,.059,depth+.045],wall.map(v=>v*.77),23);
    }
    box(scene,frame,[.14,.717,-d-.099],[.047,.047,.047],[.92,.64,.31],23);
  }

  const castleCream=[.95,.82,.67], castleGold=[.98,.72,.37];
  const throneSeat=[-1.58,2.85,1.34];

  function castleFrame(world, frame) {
    const [x,z]=castleSite;
    const up=villageGround(world,x,z)-.51;
    return ([a,y,b])=>frame([x+a,up+y,z+b]);
  }

  function keepWall(scene, frame, z, {x,half,sill,spring,rise}) {
    const low=2.74, high=6.17, w=3.26, depth=.25;
    const left=x-half, right=x+half;
    const limestone=scene.kingdomBake?27:23;
    for (const [a,b] of [[-w,left],[right,w]]) {
      box(scene,frame,[(a+b)*.5,(low+high)*.5,z],[b-a,high-low,depth],castleCream,limestone);
    }
    box(scene,frame,[x,(sill+low)*.5,z],[half*2,sill-low,depth],castleCream,limestone);
    const rim=(angle,inset=0)=>[x+(half+inset)*Math.cos(angle),spring+(rise+inset)*Math.sin(angle)];
    for (let i=0;i<22;i++) {
      const a=i*Math.PI/22,b=(i+1)*Math.PI/22;
      const [ax,ay]=rim(a), [bx,by]=rim(b);
      for (const side of [-1,1]) {
        const face=z+side*depth*.5;
        facet(scene,frame,[[ax,ay,face],[bx,by,face],[bx,high,face],[ax,high,face]],castleCream,limestone);
        const [ox,oy]=rim(a,.13), [px,py]=rim(b,.13);
        const edge=face+side*.029;
        facet(scene,frame,[[ax,ay,edge],[bx,by,edge],[px,py,edge],[ox,oy,edge]],
          i%4===2 ? castleGold : [.86,.70,.51],23);
      }
      facet(scene,frame,[[ax,ay,z-depth*.5],[ax,ay,z+depth*.5],[bx,by,z+depth*.5],[bx,by,z-depth*.5]],
        [.73,.58,.40],23);
    }
    for (const side of [-1,1]) {
      box(scene,frame,[x+side*(half+.072),(spring+sill)*.5,z],[.144,spring-sill,depth+.066],
        [.86,.70,.51],23);
    }
    box(scene,frame,[x,sill-.057,z],[half*2+.29,.115,depth+.21],[.89,.73,.51],23);
  }

  function buildThroneHall(scene, frame) {
    const cream=castleCream, gold=castleGold;
    const stone=[.63,.67,.77], wood=[.40,.26,.38], velvet=[.55,.126,.244];
    const carpet=[.63,.20,.35], indigo=[.34,.40,.66], pale=[.96,.88,.69];
    const piece=(position,size,color,kind=scene.kingdomBake?(color===cream?27:23):23)=>box(scene,frame,position,size,color,kind);
    // Both apertures are holes in the keep walls. The same floor, ceiling and
    // window trim are visible on approach, during the ceremony and on exit.
    keepWall(scene,frame,-1.655,{x:-.48,half:1.41,sill:2.82,spring:4.96,rise:1.08});
    keepWall(scene,frame,3.895,{x:-1.76,half:1.17,sill:3.69,spring:5.27,rise:.79});
    for (const side of [-1,1]) {
      piece([side*3.17,4.455,1.12],[.24,3.43,5.53],cream);
      piece([side*3.01,2.98,1.12],[.10,.37,5.49],stone);
      piece([side*3.01,5.77,1.12],[.105,.12,5.49],gold);
      for (const z of [-1.13,.67,2.62]) {
        turnedProfile(scene,frame,[side*2.97,2.76,z],[[.145,0],[.165,.13],[.095,.24],[.089,2.76],
          [.133,2.94],[.168,3.09]],pale,23,11);
        const wall=([x,y,a])=>frame([side*(3.01-a),y,z+x]);
        if (z!==.67) {
          piece([side*2.90,4.46,z],[.08,.064,.77],gold);
          facet(scene,wall,[[-.31,4.42,.03],[.32,4.42,.03],[.29,3.58,.062],[0,3.69,.094],
            [-.29,3.57,.062]],indigo,23);
          facet(scene,wall,[[0,4.20,.044],[.112,4.05,.052],[0,3.91,.061],[-.112,4.05,.052]],gold,23);
        }
        piece([side*2.82,4.38,z+.47],[.11,.24,.106],wood);
        ellipsoid(scene,frame,[side*2.74,4.58,z+.47],[.067,.125,.066],[1,.80,.51],2,9,6);
      }
    }
    piece([-.48,2.763,1.03],[2.44,.059,5.38],carpet);
    for (const side of [-1,1]) piece([-.48+side*1.15,2.798,1.03],[.034,.008,5.34],gold);
    for (let i=0;i<7;i++) {
      const z=-1.32+.80*i;
      for (const side of [-1,1]) piece([side*2.22,2.763,z],[1.51,.053,.771],i%2?stone:pale);
      if (i%2===0) piece([0,6.07,z],[6.40,.13,.148],wood);
    }
    piece([0,6.13,1.12],[6.36,.14,5.49],[.52,.37,.43]);
    const [x,y,z]=throneSeat;
    turnedProfile(scene,frame,[x,2.791,z],[[.89,0],[.93,.026],[.86,.076], [.77,.086]],gold,23,32);
    piece([x,y+.42,z],[.90,.16,.70],wood);
    piece([x,y+.53,z],[.81,.14,.62],velvet);
    box(scene,frame,[x,y+.93,z+.325],[.93,.93,.125],gold,23);
    piece([x,y+.94,z+.238],[.70,.79,.15],velvet);
    turnedProfile(scene,frame,[x,y+1.36,z+.326],[[.14,0],[.18,.065],[.09,.15],[.016,.20]],gold,23,15);
    for (const side of [-1,1]) {
      piece([x+side*.409,y+.19,z-.14],[.095,.38,.12],wood);
      piece([x+side*.42,y+.683,z-.061],[.12,.14,.63],gold);
      turnedProfile(scene,frame,[x+side*.43,y+1.30,z+.318],[[.047,0],[.09,.065],[.063,.129],[.025,.18]],gold,23,13);
    }
  }

  function buildCastle(scene,world,frame) {
    const [x,z]=castleSite;
    const up=villageGround(world,x,z)-.51;
    const castle=castleFrame(world,frame);
    const cream=castleCream, shade=[.71,.60,.67], gold=castleGold;
    const violet=[.365,.43,.68], blue=[.29,.54,.74];
    const stone=scene.kingdomBake?27:23;
    box(scene,castle,[0,-.63,0],[13.25,1.83,9.5],shade,stone);
    for (const side of [-1,1]) {
      for (let i=0;i<9;i++) {
        const a=-6.58+i*1.46, b=a+1.46, end=side*4.725;
        const base=u=>villageGround(world,x+u,z+end)-up-.15;
        facet(scene,castle,[[a,-1.46,end],[b,-1.46,end],[b,base(b),end],[a,base(a),end]],shade,23);
      }
    }
    box(scene,castle,[0,1.29,0],[11.94,2.65,8.32],cream,stone);
    box(scene,castle,[0,2.59,0],[12.22,.21,8.57],shade,stone);
    box(scene,castle,[0,2.73,0],[12.28,.066,8.63],cream,stone);
    if (!scene.kingdomBake) buildThroneHall(scene,castle);
    box(scene,castle,[0,6.22,1.12],[6.79,.24,5.73],gold,23);
    gabledRoof(scene,p=>castle([p[0],p[1],p[2]+1.12]),6.92,5.85,6.31,2.10,violet);
    const crest=(a,r,y=6.98)=>[Math.cos(a)*r,y+Math.sin(a)*r,-1.826];
    for (let i=0;i<20;i++) {
      const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
      facet(scene,castle,[crest(a,.40),crest(b,.40),[0,6.98,-1.826]],i%5<2?[.69,.42,.54]:warmGlass,23);
      facet(scene,castle,[crest(a,.52),crest(b,.52),crest(b,.39),crest(a,.39)],gold,23);
    }
    for(let i=0;i<12;i++) {
      const post=-5.61+i*1.02;
      box(scene,castle,[post,2.92,-4.20],[.46,.59,.49],cream,23);
      box(scene,castle,[post,2.92,4.20],[.46,.59,.49],cream,23);
      box(scene,castle,[post,3.23,-4.20],[.52,.073,.54],shade,23);
    }
    for (const side of [-1,1]) {
      archedPanel(scene,castle,side*3.03,.53,-4.19,.66,1.26,[.91,.59,.32],shade);
      archedPanel(scene,castle,side*2.48,3.91,-1.793,.68,1.72,[1.,.65,.32],shade);
      box(scene,castle,[side*1.13,.84,-4.23],[.31,2.20,.39],shade,23);
      box(scene,castle,[side*3.22,4.52,-1.505],[.17,2.91,.49],shade,23);
      box(scene,castle,[side*3.22,5.91,-1.505],[.23,.13,.54],gold,23);
      for (let i=0;i<4;i++) {
        const t=i/3*Math.PI;
        box(scene,castle,[side*.89*Math.cos(t),1.94+.59*Math.sin(t),-4.29],[.25,.19,.23],cream,23);
      }
    }
    if (!scene.kingdomBake) archedPanel(scene,castle,0,0,-4.23,1.99,2.48,[.46,.31,.31],shade);
    const stepBase=villageGround(world,x,z-castleStepsEnd)-up+.10;
    for (let i=0;i<=10;i++) {
      const front=mix(4.54,castleStepsEnd,i/10);
      const top=mix(.035,stepBase,i/10);
      const base=Math.min(top-.13,villageGround(world,x,z-front-.22)-up-.075);
      box(scene,castle,[0,(top+base)*.5,-front],[2.45,top-base,.404],shade,23);
      box(scene,castle,[0,top-.028,-front],[2.54,.071,.425],cream,23);
    }
    for (const [tx,tz,r,h,cone] of [
      [-5.56,-3.72,1.20,4.95,2.64],[5.56,-3.72,1.20,4.78,2.58],
      [-4.62,2.82,1.08,6.32,2.60],[4.62,2.66,1.05,5.99,2.81], [.72,4.11,1.25,8.1,3.17]
    ]) {
      const spot=[tx,0,tz];
      const towerRoof=tx<0?violet:blue;
      turnedProfile(scene,castle,spot,[[r*1.14,.05],[r*1.11,.37],[r,.62],[r*.94,h-.38],[r*1.13,h-.21],[r*1.14,h]],cream,23,28);
      const profile=[[r*1.15,h-.011],[r*1.19,h+.13],[r*.88,h+cone*.34],[r*.65,h+cone*.66],
        [r*.28,h+cone*.87],[.02,h+cone]];
      turnedProfile(scene,castle,spot,profile,towerRoof,23,28);
      for (const [radius,y] of profile.slice(1,-1)) {
        turnedProfile(scene,castle,spot,[[radius+.018,y-.03],[radius+.040,y+.004],[radius-.003,y+.036]],
          towerRoof.map(v=>v*1.13),23,28);
      }
      turnedProfile(scene,castle,spot,[[r*1.14,h-.155],[r*1.17,h-.112],[r*1.15,h-.05]],gold,23,28);
      for (const turn of [-.81,.18,1.25]) {
        const side=modelFrame([tx,0,tz],turn);
        archedPanel(scene,p=>castle(side(p)),0,h-1.78,-r*.96-.013,r*.50,1.17,warmGlass,shade);
      }
      box(scene,castle,[tx,h+cone+.21,tz],[.047,.66,.049],gold,23);
      ellipsoid(scene,castle,[tx,h+cone+.54,tz],[.10,.10,.10],gold,23,9,6);
      facet(scene,castle,[[tx+.024,h+cone+.45,tz],[tx+.024,h+cone+.054,tz],[tx+.91,h+cone+.27,tz+.31]],
        [.90,.44,.47],23);
    }
  }

  function buildVillage(scene, world, frame) {
    const cottages=[[-11.9,2],[-12.1,11.1],[-13.6,17.6],[-7.25,17.2],[-7.0,24.8],[-.6,21.5],[4.75,12.5],
      [-3.5,24.2],[-13.3,25.9],[-17.9,19.7],[20.7,18.5],[22.7,24.7],[1.9,-2],[23.3,6.1]];
    const walls=[[.77,.83,.68],[.93,.68,.48],[.90,.75,.72],[.69,.73,.88],[.87,.79,.56]];
    const roofs=[[.73,.35,.31],[.28,.45,.60],[.55,.39,.66],[.41,.58,.53]];
    groundShadow(scene,world,frame,castleSite[0],castleSite[1],8.7,6.0,.30);
    groundShadow(scene,world,frame,.15,7.04,4.3,4.1,.28);
    cottages.forEach(([x,z],i)=>{
      const y=villageGround(world,x,z);
      const scale=.82+(i*7%9)*.055;
      const place=modelFrame([x,y-.085,z],Math.sin(i*2.13)*.32,0,scale);
      groundShadow(scene,world,frame,x,z,2.18*scale,1.91*scale,.24);
      valleyHouse(scene,p=>frame(place(p)),2.53+(i*3%5)*.235,2.20+(i*7%6)*.15,
        walls[(i+world.seed)%walls.length],roofs[i%roofs.length],i);
    });

    const tower = [-7.65,villageGround(world,-7.65,22.5),22.5];
    turnedProfile(scene,frame,tower,[[.90,.02],[.99,.25],[.76,.38],[.72,2.85],[.88,3.03],[.88,3.16]],sandstone,23,16);
    turnedProfile(scene,frame,tower,[[.63,3.15],[.58,3.69]],warmGlass,2,16);
    turnedProfile(scene,frame,tower,[[.86,3.66],[.76,3.83],[.48,4.28],[.30,4.60],[.017,4.88]],copper,23,18);

    const random=randomGenerator(786+world.seed*119);
    const leaves=[[.41,.58,.37],[.61,.65,.34],[.64,.46,.58],[.32,.54,.46]];
    for (let i=0;i<33;i++) {
      const bank = i%3;
      const x=bank===0 ? -25.8+random()*11 : bank===1 ? 22+random()*11 : -11+random()*14;
      const z=bank===2 ? 35+random()*14 : -1+random()*35;
      const y=villageGround(world,x,z), h=1.06+random()*2.19;
      const color=leaves[i%leaves.length];
      groundShadow(scene,world,frame,x+.24,z,.61*h,.44*h,.18);
      turnedProfile(scene,frame,[x,y,z],[[.18,0],[.125,.24],[.080,h*.64]],valleyWood,23,8);
      ellipsoid(scene,frame,[x,y+h*.73,z],[h*.33,h*.41,h*.30],color,23,12,8);
      if (i%3!==0) ellipsoid(scene,frame,[x+h*.19,y+h*.61,z-.16],[h*.24,h*.29,h*.23],color.map(c=>c*1.11),23,10,7);
    }
    buildCastle(scene,world,frame);
    buildObservatoryGarden(scene,world,frame);
  }

  function buildWorkshop(scene, world, frame) {
    const {x,z,yaw,depth}=workshop;
    const base=villageGround(world,x,z)-.065;
    const transform=modelFrame([x,base,z],yaw);
    const local=point=>frame(transform(point));
    const wood=[.43,.263,.238], plaster=[.97,.81,.59], jade=[.29,.62,.65];
    const cream=[.96,.84,.67], ceramic=[.46,.60,.78], red=[.71,.36,.42];
    const width=4.42, eave=3.61, sill=1.11, head=3.20, opening=1.14;
    const piece=(at,size,tint,kind=scene.kingdomBake ? (tint===plaster?26:tint===sandstone?27:28) : 23)=>box(scene,local,at,size,tint,kind);
    groundShadow(scene,world,frame,x,z,3.26,3.31,.27);
    piece([0,-.03,0],[width+.24,.29,depth+.21],sandstone);
    for (let i=0;i<11;i++) {
      piece([(i-5)*.386,.117,0],[.374,.058,depth-.13],wood.map(value=>value*(1.39+(i%3)*.073)));
    }
    piece([0,eave-.08,0],[width,.14,depth],[.66,.48,.42]);
    if (!scene.kingdomBake) gabledRoof(scene,local,width+.31,depth+.25,eave,1.35,[.59,.29,.45]);
    for (const side of [-1,1]) {
      const wall=side*width*.5;
      piece([wall,eave*.5,0],[.16,eave,depth],plaster);
      piece([wall-side*.102,.26,0],[.07,.26,depth-.16],jade);
      piece([wall-side*.12,3.25,0],[.10,.13,depth],wood);
      const window=side*depth*.5;
      for (const dir of [-1,1]) {
        const edge=(width*.5+opening)*.5*dir;
        piece([edge,eave*.5,window],[width*.5-opening,eave,.16],plaster);
        piece([dir*(opening+.058),(sill+head)*.5,window],[.10,head-sill+.13,.30],jade);
        piece([dir*(opening+.37),(sill+head)*.5,window+side*.155],[.38,head-sill-.12,.10],jade);
        for (const y of [1.36,2.15,2.94]) {
          piece([dir*(opening+.37),y,window+side*.216],[.385,.046,.025],cream);
        }
      }
      piece([0,sill*.5,window],[opening*2,sill,.16],plaster);
      piece([0,(head+eave)*.5,window],[opening*2,eave-head,.16],plaster);
      piece([0,sill-.046,window],[opening*2+.24,.104,.42],cream);
      piece([0,head+.063,window],[opening*2+.28,.126,.286],jade);
      archedPanel(scene,local,0,eave+.15,window+side*.168,.75,.80,warmGlass,wood);
      piece([0,3.46,side*2.07],[width,.16,.14],wood);
    }
    for (const z of [-1.73,-.76,.21,1.17]) piece([0,3.46,z],[width,.145,.136],wood);
    // Furniture stays against the walls, leaving a wide flight corridor.
    piece([-1.58,.86,-.62],[.83,.135,2.00],wood);
    for (const z of [-1.47,.21]) piece([-1.58,.49,z],[.67,.71,.105],jade);
    for (const [x,z,r,color] of [[-1.47,-1.32,.19,ceramic],[-1.69,-.93,.23,red],[-1.45,-.32,.16,cream]]) {
      turnedProfile(scene,local,[x,.93,z],[[.46*r,0],[r,.14],[.75*r,.30],[.87*r,.34]],color,23,14);
    }
    piece([1.83,.70,.86],[.58,1.09,1.34],jade);
    piece([1.77,1.31,.86],[.69,.094,1.53],wood);
    for (const z of [.49,.84,1.15]) {
      box(scene,local,[1.71,1.46,z],[.32,.22,.12],z>.8?cream:red,23);
    }
    for (const [x,z] of [[1.8,-1.54],[-1.82,1.34]]) {
      piece([x,3.21,z],[.035,.39,.035],wood);
      turnedProfile(scene,local,[x,2.88,z],[[.08,0],[.16,.05],[.16,.19],[.075,.27]],warmGlass,2,11);
    }
    piece([.06,.162,.22],[1.56,.037,2.49],red);
    for (const x of [-.68,.68]) piece([x,.184,.22],[.049,.009,2.42],cream);
  }

  function buildStoryLanes(scene,world,frame) {
    const height=(x,z)=>villageGround(world,x,z);
    const sand=[.80,.68,.55];
    villageRoad(scene,frame,height,[[-10.4,-10.2],[-8.45,-2.2],[-7.7,3.08],[-6.45,8.2],[-5.4,12.2],[-3.0,15.22],[-.35,16.48]],1.60,sand);
    villageRoad(scene,frame,height,[[-13.9,25.4],[-11.35,24.8],[-11.1,21.84],[-10.96,19.8],[-11.0,16.03],[-8.75,13.58],[-5.7,10.48]],1.75,sand);
    villageRoad(scene,frame,height,[[-13.8,19.78],[-11.1,19.90],[-8.2,20.0]],1.20,[.79,.71,.60]);
    for (const [x,z,width,depth,yaw,tint,roof,variant] of [
      [-4.64,3.01,2.5,2.92,-.12,[.83,.73,.83],[.53,.37,.65],3],
      [-9.02,8.27,2.65,2.56,.19,[.88,.75,.55],[.67,.38,.36],2],
      [9.15,26.40,2.64,2.48,-.27,[.82,.71,.64],[.38,.58,.58],4]
    ]) {
      const place=modelFrame([x,height(x,z)-.082,z],yaw);
      groundShadow(scene,world,frame,x,z,1.91,1.79,.24);
      valleyHouse(scene,point=>frame(place(point)),width,depth,tint,roof,variant);
    }
    for (const [x,z] of [[-6.32,1.02],[-8.08,5.30],[-4.55,10.12],[-12.45,21.64],[-10.25,14.60],[-6.31,13.05],[.25,17.95]]) {
      const y=height(x,z);
      turnedProfile(scene,frame,[x,y,z],[[.15,0],[.15,.12],[.061,.23],[.056,1.29],[.115,1.34]],valleyWood,23,8);
      turnedProfile(scene,frame,[x,y+1.34,z],[[.12,0],[.13,.17],[.077,.24]],warmGlass,2,10);
      box(scene,frame,[x,y+1.57,z],[.28,.064,.25],roofBlue,23);
    }
    for (const [x,z] of [[-9.08,11.65],[-4.24,12.2],[-12.55,20.65],[-8.83,20.78],[1.24,15.87],[5.75,22.53]]) {
      const y=height(x,z);
      ellipsoid(scene,frame,[x,y+.19,z],[.51,.24,.34],[.37,.56,.38],23,10,7);
      for (let i=0;i<5;i++) {
        const a=i*Math.PI*.8;
        ellipsoid(scene,frame,[x+.34*Math.cos(a),y+.34+.045*(i%2),z+.24*Math.sin(a)],
          [.095,.085,.083],i%2?[.88,.57,.63]:[.98,.77,.42],23,8,5);
      }
    }
    const sign=[-6.50,height(-6.50,12.82),12.82];
    box(scene,frame,[sign[0],sign[1]+.56,sign[2]],[.086,1.12,.091],valleyWood,23);
    facet(scene,frame,[[sign[0]-.31,sign[1]+.73,sign[2]-.066],[sign[0]+.32,sign[1]+.73,sign[2]-.066],
      [sign[0]+.51,sign[1]+.83,sign[2]-.066],[sign[0]+.32,sign[1]+.93,sign[2]-.066],
      [sign[0]-.31,sign[1]+.93,sign[2]-.066]],[.62,.41,.28],23);
    buildWorkshop(scene,world,frame);
  }

  function buildObservatoryGarden(scene,world,frame) {
    const ground=(x,z)=>villageGround(world,x,z);
    const cream=[.90,.78,.58], leaves=[.40,.60,.36], brick=[.70,.43,.41];
    for (let i=0;i<10;i++) {
      const x=-4.20+i*.17, z=5.89+.14*Math.sin(i*.41);
      ellipsoid(scene,frame,[x,ground(x,z)+.067,z],[.126,.073,.22],i%3===0?cream:sandstone,23,9,5);
    }
    for (const z of [4.64,9.66]) {
      const x=-3.36, y=ground(x,z)+.12;
      turnedProfile(scene,frame,[x,y,z],[[.20,-.08],[.24,.055],[.32,.21],[.29,.24]],brick,23,14);
      ellipsoid(scene,frame,[x,y+.32,z],[.31,.17,.27],leaves,23,12,8);
      for (let i=0;i<8;i++) {
        const theta=i*Math.PI/4;
        const at=[x+.24*Math.cos(theta),y+.38+.07*Math.sin(i*2.1),z+.19*Math.sin(theta)];
        ellipsoid(scene,frame,at,[.077,.078,.074],i%3===0?[.91,.66,.36]:[.94,.55,.62],23,9,6);
      }
    }
    const bench=[-3.26,ground(-3.26,9.06),9.06];
    box(scene,frame,[bench[0],bench[1]+.38,bench[2]],[.42,.092,1.02],brick,23);
    box(scene,frame,[bench[0]+.18,bench[1]+.62,bench[2]],[.08,.31,1.01],brick,23);
    for (const z of [-.40,.40]) box(scene,frame,[bench[0],bench[1]+.19,bench[2]+z],[.26,.37,.075],valleyWood,23);
    const light=[-5.58,ground(-5.58,5.2),5.2];
    turnedProfile(scene,frame,light,[[.21,.00],[.18,.12],[.048,.26],[.045,1.12],[.13,1.17]],valleyWood,23,10);
    turnedProfile(scene,frame,light,[[.11,1.17],[.16,1.27],[.12,1.45]],warmGlass,2,12);
    turnedProfile(scene,frame,light,[[.17,1.45],[.14,1.54],[.045,1.59]],brick,23,12);
  }

  const walks = [
    [-4.87,7.36,.12,2.90,.11,1.15], [-3.81,10.6,1.54,1.82,2.6,.95],
    [-5.44,13.3,.24,2.13,1.32,1.07], [-.23,15.85,2.62,.30,3.88,1.02],
    [-10.05,15.53,2.22,-.64,.18,1.10], [4.26,23.28,1.36,2.65,4.9,.96]
  ];
  const walkSamples=48;
  const walkDistances=walks.map(([, ,dx,dz])=>{
    const distances=[0], step=Math.PI*2/walkSamples, radius=Math.hypot(dx,dz);
    for (let i=0;i<walkSamples;i++) {
      const a=(i+.5)*step;
      distances.push(distances[i]+step*Math.hypot(radius*Math.cos(a),.29*Math.sin(a)));
    }
    return distances;
  });
  const walkerBasis = new Float32Array(9);

  function coronationCrown() {
    const scene={vertices:[],indices:[]}, local=p=>p;
    const gold=[1,.76,.24];
    turnedProfile(scene,local,[0,0,0],[[.102,0],[.115,.014],[.122,.046],[.126,.057]],gold,0,24);
    const point=(r,t,y)=>[r*Math.cos(t),y,r*Math.sin(t)];
    for (let i=0;i<8;i++) {
      const t=(i+.5)*Math.PI/4, high=i%2?.099:.132;
      const a=point(.126,t-.337,.048), b=point(.126,t+.337,.048);
      const tip=point(.130,t,high);
      facet(scene,local,[a,b,tip],gold,0);
      facet(scene,local,[a,tip,point(.116,t,high-.014)],castleGold,0);
      ellipsoid(scene,local,tip,[.014,.014,.014],[1,.92,.58],0,6,5);
      ellipsoid(scene,local,point(.124,t,.037),[.016,.014,.016],i%2?[.72,.17,.32]:[.19,.58,.59],0,6,5);
    }
    return geometry(scene.vertices,scene.indices);
  }

  function actorBasis(site,yaw,pitch=0,scale=1) {
    const transform=modelFrame([0,0,0],yaw,0,scale,pitch);
    for (let col=0;col<3;col++) {
      const [x,y,z]=transform([+(col===0),+(col===1),+(col===2)]);
      for (let i=0;i<3;i++) walkerBasis[col*3+i]=site.scale*(site.basis[i]*x+site.basis[i+3]*y+site.basis[i+6]*z);
    }
    return walkerBasis;
  }

  function drawCoronation({world,approach}) {
    const kingdom=graphics.kingdom, cast=kingdom?.cast;
    if (!cast) return;
    const {site}=world, frame=castleFrame(world,p=>sitePoint(site,...p));
    // Release the crown at the existing narrative cue, including when reversing.
    const phase=approach<=.856 ? .38*clamp((approach-crownSceneStart)/(.856-crownSceneStart)) :
      approach<=crownLands ? mix(.38,.72,clamp((approach-.856)/(crownLands-.856))) :
      mix(.72,1,clamp((approach-crownLands)/(crownSceneEnd-crownLands)));
    const step=phase*(cast.props.length-1), i=Math.floor(step), t=step-i;
    const [crown,pitch,princess]=cast.props[i];
    const [nextCrown,nextPitch,nextPrincess]=cast.props[Math.min(i+1,cast.props.length-1)];
    kingdom.drawPose('king',phase,frame(cast.kingOrigin),actorBasis(site,cast.kingYaw));
    kingdom.drawPose('princess',phase,frame(princess.map((v,j)=>mix(v,nextPrincess[j],t))),actorBasis(site,cast.princessYaw));
    const mesh=graphics.crown ??= coronationCrown();
    const pipeline=graphics.walker, u=applyView(pipeline);
    bindPaintedMesh(pipeline,mesh);
    gl.uniform3fv(u.walkerOrigin,frame(crown.map((v,j)=>mix(v,nextCrown[j],t))));
    gl.uniformMatrix3fv(u.walkerBasis,false,actorBasis(site,cast.kingYaw,mix(pitch,nextPitch,t)));
    gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    unbindPaintedMesh(pipeline);
  }

  function drawVillageWalkers(world, approach) {
    const kingdom=graphics.kingdom;
    if (!kingdom?.cast) return;
    const eye=relativeEye(world.site);
    const draw=(x,z,size,heading,stride,principal=false)=>{
      if (!principal && Math.hypot(x-eye[0],z-eye[2],eye[1]*.68)>9.4) return;
      const origin=sitePoint(world.site,x,villageGround(world,x,z)+.035,z);
      const scale=world.site.scale*size;
      if (!kingdomInView(...origin,scale*1.4)) return;
      const turn=stride/(Math.PI*2);
      kingdom.drawPose('walker',turn-Math.floor(turn),origin,actorBasis(world.site,heading,0,size*.70));
    };
    if (approach>=streetReturn && approach<.975) {
      const {x,z, size,traveled}=crossingWalker(approach);
      draw(x,z,size,Math.atan2(-1,-.039),traveled*Math.PI/(.39*size),true);
    }
    for (const [index,[cx,cz,dx,dz,start,size]] of walks.entries()) {
      const angle=ambience*.265+start;
      const s=Math.sin(angle), c=Math.cos(angle), length=Math.hypot(dx,dz);
      const sx=-dz/length*.29, sz=dx/length*.29;
      const x=cx+dx*s+sx*c, z=cz+dz*s+sz*c;
      const heading=Math.atan2(dx*c-sx*s,dz*c-sz*s);
      const traveled=angle/(Math.PI*2), cycle=Math.floor(traveled);
      const sample=(traveled-cycle)*walkSamples, step=Math.floor(sample);
      const path=walkDistances[index];
      const distance=cycle*path[walkSamples]+mix(path[step],path[step+1],sample-step);
      draw(x,z,size,heading,distance*Math.PI/(.39*size)+index*.75);
    }
  }

  function buildObservatory(scene, frame) {
    const warmPlaster = [.94,.75,.53];
    const tealWood = [.39,.63,.48];
    const cream=[.93,.79,.57];
    const piece = (center,size,tint,kind=scene.kingdomBake?(tint===warmPlaster?26:tint===sandstone?27:28):23) => box(scene,frame,center,size,tint,kind);
    const west = -2.35, east = 3.2, south = 4.1, north = 10.5;
    const center = (south+north)*.5;
    const width = east-west, depth = north-south;
    piece([(west+east)*.5,-1.56,center],[width+.29,.22,depth+.32],sandstone);
    for (let i=0;i<17;i++) {
      const z = south+(i+.5)*depth/17;
      piece([(west+east)*.5,-1.405,z],[width-.13,.08,depth/17-.012],
        [.54+(i%4)*.027,.34+(i%4)*.017,.29+(i%4)*.012]);
    }
    piece([east,.54,center],[.18,3.99,depth],warmPlaster);
    for (const z of [south,north]) {
      piece([(west+east)*.5,.54,z],[width,3.99,.20],z===north ? [.57,.51,.61] : warmPlaster);
      piece([(west+east)*.5,.91,z-.12],[1.34,1.23,.08],valleyWood);
      piece([(west+east)*.5,.91,z-.17],[1.16,1.04,.036],warmGlass,2);
      for (const x of [.11,.74]) piece([x,.91,z-.196],[.065,1.07,.042],valleyWood);
    }
    archedPanel(scene,frame,-1.03,-1.36,south-.114,1.05,2.12,[.52,.28,.20],cream);
    for (let i=0;i<3;i++) piece([-1.03,-1.41-i*.095,south-.23-i*.17],[1.29,.14,.31],sandstone);

    // The opening through the western wall is empty, including on the way back out.
    const windowA = 6.21, windowB = 8.34, sill = -.08, lintel = 2.04;
    for (const [low,high] of [[south,windowA],[windowB,north]]) {
      piece([west,.54,(low+high)*.5],[.21,3.99,high-low],tealWood);
    }
    piece([west,(sill-1.45)*.5,(windowA+windowB)*.5],[.21,sill+1.45,windowB-windowA],tealWood);
    piece([west,(lintel+2.54)*.5,(windowA+windowB)*.5],[.21,2.54-lintel,windowB-windowA],tealWood);
    for (let y=.15;y<2.48;y+=.155) {
      for (const [low,high] of [[south,windowA-.07],[windowB+.07,north]]) {
        piece([west-.11,y,(low+high)*.5],[.021,.013,high-low],[.23,.41,.45]);
      }
    }
    for (const y of [sill,lintel]) piece([west-.048,y,center],[.44,.095,2.45],sandstone);
    for (const z of [windowA,windowB]) {
      piece([west-.067,.98,z],[.35,2.17,.108],cream);
      piece([west-.17,.98,z+(z<center ? -.22 : .22)],[.095,1.95,.31],[.29,.49,.54]);
      piece([west-.222,1.97,z+(z<center ? -.22 : .22)],[.052,.075,.32],valleyWood);
      for(let i=0;i<7;i++) piece([west-.223,.20+i*.235,z+(z<center ? -.22 : .22)],
        [.039,.037,.24],[.43,.65,.64]);
    }
    for (let i=0;i<11;i++) {
      const z=center-1.34+i*.267, arch=.075*(1-((z-center)/1.37)**2);
      facet(scene,frame,[[west+.20,2.43+arch,z],[west-.46,2.18+arch,z],[west-.46,2.185+arch,z+.271],
        [west+.20,2.43+arch,z+.271]],i%3===0?[.71,.37,.30]:[.64,.32,.30],23);
      piece([west-.50,2.147+arch,z+.122],[.095,.09,.26],cream);
    }
    for (const z of [south+.13,north-.13]) {
      piece([west-.025,.50,z],[.24,3.98,.155],valleyWood);
      const lantern = [west-.27,1.48,z];
      turnedProfile(scene,frame,lantern,[[.087,-.16],[.126,-.087],[.085,.09]],warmGlass,2,10);
      turnedProfile(scene,frame,lantern,[[.08,.06],[.15,.12],[.067,.22],[.019,.24]],valleyWood,18,10);
    }
    piece([west-.085,2.48,center],[.34,.19,depth+.27],valleyWood);
    piece([east-.08,2.52,center],[.27,.16,depth],valleyWood);
    piece([west-.25,-.21,center],[.25,.23,1.70],valleyWood);
    for (let i=0;i<19;i++) {
      const z=6.51+i*.086, x=west-.29-.06*Math.sin(i*3.6);
      const y=-.035+.064*Math.sin(i*2.8);
      turnedProfile(scene,frame,[x,y,z],[[.018,-.13],[.033,0],[.062,.09],[.024,.13]],
        i%3===0 ? [.73,.42,.59] : [.54,.64,.50],18,6);
    }
    const roofFrame = ([x,y,z])=>frame([x+(west+east)*.5,y,z+center]);
    if (!scene.kingdomBake) gabledRoof(scene,roofFrame,width+.53,depth+.49,2.54,1.78,[.74,.37,.34]);
    if (!scene.kingdomBake) for (const edge of [-1,1]) {
      rafter(scene,roofFrame,[edge*(width+.49)*.5,2.55,-depth*.5-.32],[0,4.32,-depth*.5-.32],.15,cream);
    }
    if (scene.kingdomBake) piece([.425,2.535,center],[width-.04,.082,depth-.10],[.48,.35,.35],28);
    for (const z of [4.3,5.86,8.78,10.28]) piece([.43,2.49,z],[width,.15,.15],valleyWood);

    // Furnishings give the eye an intermediate room view before looking down.
    if (!scene.kingdomBake) for (const y of [-1.09,-.44,.21,.86]) piece([2.40,y,9.42],[1.30,.072,1.37],valleyWood);
    if (!scene.kingdomBake) for (const z of [8.76,10.09]) piece([2.83,-.12,z],[.077,2.19,.086],tealWood);
    if (!scene.kingdomBake) for (let i=0;i<14;i++) {
      const row = Math.floor(i/5), slot = i%5;
      const y=-.88+row*.64, z=8.90+slot*.21, height=.28+(i%3)*.055;
      piece([2.54,y,z],[.36,height,.15],
        [[.65,.36,.40],[.47,.62,.64],[.71,.57,.44],[.56,.47,.62]][i%4]);
      piece([2.347,y,z],[.032,height+.017,.142],i%4===0?copper:tealWood);
      for (const edge of [-1,1]) piece([2.324,y+edge*(height*.5-.043),z],[.016,.017,.128],sandstone);
    }
    for (const z of [south+.19,north-.19,8.72,5.82]) {
      piece([east-.17,.61,z],[.11,3.28,.068],[.51,.35,.34]);
    }
    piece([east-.155,-.83,center],[.10,.07,depth-.11],[.51,.35,.34]);
    piece([1.17,2.19,6.17],[.038,.55,.038],valleyWood);
    turnedProfile(scene,frame,[1.17,1.82,6.17],[[.26,-.04],[.29,.012],[.23,.08],[.11,.18],[.075,.20]],copper);
    turnedProfile(scene,frame,[1.17,1.82,6.17],[[0,-.046],[.23,-.042],[.23,-.031]],warmGlass,2);
    piece([2.57,.88,6.14],[.067,1.16,1.49],valleyWood);
    piece([2.527,.88,6.14],[.037,1.05,1.37],[.75,.70,.75]);
    for (let i=0;i<9;i++) {
      const theta = (i+.4)*2.4;
      piece([2.50,.90+Math.sin(theta)*.39,6.14+Math.cos(theta)*.55],[.021,.028,.028],[.38,.26,.38]);
    }
    piece([.48,-1.345,6.15],[3.57,.047,3.75],[.49,.31,.43]);
    for (const z of [4.42,7.88]) piece([.48,-1.318,z],[3.39,.017,.038],[.73,.50,.58]);
    for (const x of [-1.12,2.08]) piece([x,-1.318,6.15],[.037,.017,3.48],[.73,.50,.58]);
  }

  const carrierPlanes = {
    notebook:[1,paperHeight], chart:[1,1.12], terminal:[2,20.35], slate:[2,16.3],
    station:[2,2.06], cabin:[2,1.92], relay:[2,4.15], orbit:[2,3.75]
  };

  function carrierProjector(world, aspect) {
    const [,origin,aim] = world.landing?.track.at(-1) ?? [1,[0,0,0],[0,0,1]];
    const [axis,depth] = carrierPlanes[world.carrier];
    const [yaw,pitch] = cameraAngles(origin,aim);
    const dock = new Float32Array(9);
    setView(yaw,pitch,0,dock);
    const focal = vistaFocal();
    return (u,v,height=depth) => {
      const x = (2*u-1)*focal*aspect, up = (1-2*v)*focal;
      const ray = [0,1,2].map(i=>x*dock[i]+up*dock[i+3]+dock[i+6]);
      const distance = (height-origin[axis])/ray[axis];
      return origin.map((value,i)=>value+distance*ray[i]);
    };
  }

  function buildNotebook(scene, world, frame, aspect) {
    const compact = aspect < .95;
    // Back-project the page corners onto the tabletop once. The same geometry
    // is seen from across the room and keeps the accessible ink inside its margins.
    const point = carrierProjector(world,aspect);
    const left = compact ? .040 : .070, seam = compact ? .947 : .494, right = compact ? 1.62 : .914;
    const top = compact ? .205 : .209, bottom = compact ? .893 : .878;
    const paper = paperHeight;
    const quad = (x1,z1,x2,z2,y) => [point(x1,z1,y),point(x1,z2,y),point(x2,z2,y),point(x2,z1,y)];
    const sheet = (x1,z1,x2,z2,y,color) => facet(scene,frame,quad(x1,z1,x2,z2,y),color,19);
    const corners = quad(left-.02,top-.016,right+.018,bottom+.02,paper-.048);
    const edges = axis=>corners.map(p=>p[axis]);
    const [minX,maxX] = [Math.min(...edges(0))-.16,Math.max(...edges(0))+.24];
    const [minZ,maxZ] = [Math.min(...edges(2))-.22,Math.max(...edges(2))+.24];
    const deskX=(minX+maxX)*.5, deskZ=(minZ+maxZ)*.5;
    box(scene,frame,[deskX,-.322,deskZ],[maxX-minX,.092,maxZ-minZ],[.57,.34,.24],18);
    box(scene,frame,[deskX,-.285,deskZ],[maxX-minX-.034,.026,maxZ-minZ-.034],[.61,.36,.25],18);
    box(scene,frame,[deskX,-.432,deskZ],[maxX-minX-.11,.15,maxZ-minZ-.10],[.41,.235,.21],18);
    for (const x of [minX+.12,maxX-.14]) {
      for (const z of [minZ+.13,maxZ-.13]) {
        box(scene,frame,[x,-.91,z],[.10,1.01,.11],[.48,.26,.22],18);
      }
    }
    facet(scene,frame,corners,[.34,.19,.29],19);
    const block = quad(left-.007,top-.004,right+.006,bottom+.008,paper-.027);
    for (let i=0;i<block.length;i++) {
      const a=block[i], b=block[(i+1)%block.length];
      facet(scene,frame,[a,b,[b[0],paper-.075,b[2]],[a[0],paper-.075,a[2]]],[.69,.53,.47],19);
    }
    sheet(left,top,seam,bottom,paper,[.982,.929,.848]);
    sheet(seam,top,right,bottom,paper,[.966,.893,.787]);
    // Darken the valley fold and lift its shoulders off the paper plane.
    sheet(seam-.005,top,seam+.006,bottom,paper+.002,[.74,.58,.50]);
    sheet(seam-.012,top,seam-.005,bottom,paper+.002,[.84,.71,.62]);
    sheet(seam-.022,top,seam-.012,bottom,paper+.002,[.92,.85,.75]);
    sheet(seam+.006,top,seam+.014,bottom,paper+.002,[.84,.72,.60]);
    sheet(seam+.014,top,seam+.025,bottom,paper+.002,[.92,.83,.70]);
    sheet(left+.018,top+.018,seam-.033,top+.020,paper+.002,[.73,.55,.49]);
    sheet(left+.018,bottom-.029,seam-.033,bottom-.027,paper+.002,[.73,.55,.49]);
    for (let i=0;i<13;i++) {
      const y = top+.046+i*.041;
      sheet(left+.018,y,seam-.032,y+.00135,paper+.002,[.90,.83,.75]);
      if (i>8) sheet(seam+.035,y,right-.019,y+.0016,paper+.002,[.87,.78,.65]);
    }
    const cx=mix(seam,right,.50), cy=top+.242;
    const width = compact ? .19 : .105;
    drawFieldSketch((points,depth,color) => {
      const shape = points.map(([x,y])=>point(cx+x*width,cy+y*.161,paper+depth));
      facet(scene,frame,shape,color,19);
    });
    const marker = point(seam+.045,bottom+.032,paper-.039);
    box(scene,frame,marker,[.12,.017,.047],[.58,.29,.43],19);
    if (scene.warmStudy) {
      const patch=(y,corners,center,opacity)=>{
        const base=scene.vertices.length/10;
        const gold=[1,.853,.498], m=world.site.basis;
        for (const [scale,weight] of [[.06,opacity],[.69,opacity*.62],[1,0]]) {
          for (const [x,z] of corners) {
            const location=frame([mix(center[0],x,scale),y,mix(center[1],z,scale)]);
            scene.vertices.push(...location,m[3],m[4],m[5],...gold,-1-weight);
          }
        }
        for (let k=0;k<8;k++) {
          const next=Math.floor(k/4)*4+(k+1)%4;
          scene.indices.push(base+k,base+next,base+k+4,base+next,base+next+4,base+k+4);
        }
      };
      const w=maxX-minX,d=maxZ-minZ;
      const at=(x,z)=>[minX+x*w,minZ+z*d];
      patch(-.270,[at(.04,.72),at(.18,.94),at(.91,.57),at(.69,.30)],at(.46,.61),.52);
      const [a,b,c,dst]=quad(left+.025,top+.013,seam-.020,bottom-.005,paper);
      const tone=(x,z)=>[mix(mix(a[0],dst[0],x),mix(b[0],c[0],x),z),
        mix(mix(a[2],dst[2],x),mix(b[2],c[2],x),z)];
      patch(paper+.0028,[tone(.03,.07),tone(.62,.10),tone(.91,.39),tone(.07,.44)],tone(.47,.23),.32);
    }
    const cup = point(left+.04,top-.062,-.27);
    turnedProfile(scene,frame,cup,[[.10,0],[.115,.042],[.144,.18],[.148,.196],[.13,.196],[.124,.169]],
      [.47,.56,.59],18,20);
    turnedProfile(scene,frame,cup,[[0,.15],[.122,.15]],valleyWood,19,20);
  }

  function drawFieldSketch(polygon) {
    const ink = [.56,.39,.46];
    const stroke = (path,width,color,depth) => {
      for (let i=1;i<path.length;i++) {
        const [x,y]=path[i-1], [endX,endY]=path[i];
        const length=Math.hypot(endX-x,endY-y);
        const dx=(y-endY)*width/length, dy=(endX-x)*width/length;
        polygon([[x+dx,y+dy],[x-dx,y-dy],[endX-dx,endY-dy],[endX+dx,endY+dy]],depth,color);
      }
    };
    const circle = (x,y,r) => Array.from({length:65},(_,i) => {
      const angle = i*Math.PI/32;
      return [x+r*Math.cos(angle),y+r*Math.sin(angle)];
    });
    polygon(circle(0,0,.917),.003,[.936,.837,.757]);
    polygon(circle(-.28,-.29,.21),.005,[.94,.73,.61]);
    stroke(circle(0,0,.976),.005,ink,.013);
    const ridge = (height, amplitude, frequency) => Array.from({length:38},(_,i)=>{
      const x=(i/37-.5)*1.78, taper=Math.sqrt(1-(x/.96)**2);
      return [x,taper*(height+amplitude*Math.cos(x*frequency)+.085*Math.sin(x*frequency*1.8))];
    });
    for (const [height,amplitude,freq,color,layer] of [
      [.16,.19,8,[.76,.64,.69],.007], [.39,.13,11,[.68,.55,.64],.009], [.59,.09,15,[.75,.62,.66],.011]
    ]) {
      const edge=ridge(height,amplitude,freq);
      for (let i=1;i<edge.length;i++) {
        const [x,y]=edge[i-1], [nextX,nextY]=edge[i];
        const bottom=u=>Math.sqrt(.917**2-u**2);
        polygon([[x,y],[x,bottom(x)],[nextX,bottom(nextX)],[nextX,nextY]],layer,color);
      }
      stroke(edge,.006,ink,layer+.001);
    }
    const river = [[.07,.38],[-.01,.50],[.25,.60],[.26,.68],[.09,.74],[.31,.86]];
    stroke(river,.027,[.89,.77,.78],.014);
    stroke(river,.006,[.96,.85,.81],.015);
    for (const [x,y,s] of [[-.60,-.37,.032],[.14,-.58,.049],[.54,-.35,.036],[.38,-.69,.020]]) {
      polygon([[x,y-s],[x+s*.45,y],[x,y+s],[x-s*.45,y]],.014,ink);
    }
    for (const angle of [0,Math.PI*.5,Math.PI,Math.PI*1.5]) {
      const mark=r=>[r*Math.cos(angle),r*Math.sin(angle)];
      stroke([mark(1.012),mark(1.083)],.006,ink,.013);
    }
  }

  const carrierColors = {
    chart:    [[.086,.14,.235],[.48,.42,.37],[.61,.77,.99]],
    terminal: [[.055,.143,.164],[.30,.47,.46],[.44,.91,.82]],
    slate:    [[.92,.78,.75],[.53,.32,.42],[.70,.44,.51]],
    station:  [[.057,.121,.192],[.24,.36,.49],[.49,.80,1.]],
    cabin:    [[.082,.117,.159],[.37,.28,.24],[.95,.69,.41]],
    relay:    [[.066,.132,.177],[.30,.35,.40],[.56,.88,.97]],
    orbit:    [[.063,.102,.180],[.24,.30,.47],[.64,.77,.99]]
  };

  function buildCarrier(scene, world, frame, aspect) {
    const {carrier,landing,hue} = world;
    const compact=aspect<.95;
    const project=carrierProjector(world,aspect);
    const [axis,plane]=carrierPlanes[carrier];
    const against=axis===1 ? -1 : 1;
    const [face,metal,light]=carrierColors[carrier];
    const hologram = carrier==='orbit' || carrier==='relay' || carrier==='station';
    const accent = carrier==='relay' && hue>.52 ? [1,.71,.48] :
      carrier==='orbit' && hue>.48 ? [.86,.69,1.] :
      carrier==='cabin' && hue<.35 ? [.57,.93,.87] : light;
    const left=compact ? .047 : .077;
    const edge=compact ? .953 : !landing ? .503 : carrier==='slate' ? .857 : .911;
    const top=compact ? .214 : .198, bottom=compact ? .874 : .868;
    const clip=carrier==='slate' ? .022 : .011;
    let shape=[[left+clip,top],[edge-clip,top],[edge,top+.024],[edge,bottom-.024],
      [edge-clip,bottom],[left+clip,bottom],[left,bottom-.024],[left,top+.024]];
    if (carrier==='orbit') shape=[[left+.047,top+.008],[edge-.030,top],[edge,top+.07],[edge-.014,bottom-.17],
      [edge-.052,bottom-.09],[left+.020,bottom-.022],[left,bottom-.047],[left,top+.083]];
    if (carrier==='relay') shape=[[left+.021,top],[edge-.044,top],[edge,top+.071],[edge,bottom-.135],
      [edge-.085,bottom-.053],[left+.042,bottom],[left,bottom-.065],[left,top+.037]];
    if (carrier==='chart') shape=[[left+.018,top],[edge-.121,top],[edge,top+.178],[edge,bottom-.122],
      [edge-.083,bottom],[left+.021,bottom],[left,bottom-.056],[left,top+.043]];
    if (carrier==='slate') shape=[[left+.042,top+.009],[edge-.078,top],[edge,top+.082],
      [edge-.017,bottom-.038],[edge-.052,bottom],[left+.032,bottom],[left,bottom-.056],[left,top+.072]];
    const panel = (points, offset, tint, kind=20) => {
      facet(scene,frame,points.map(([u,v])=>project(u,v,plane+offset*against)),tint,kind);
    };
    const inset=(x,y,amount)=>[mix(x,(left+edge)*.5,amount),mix(y,(top+bottom)*.5,amount)];
    const lip = shape.map(([x,y])=>inset(x,y,hologram ? .014 : .027));
    const screen = shape.map(([x,y])=>inset(x,y,hologram ? .021 : .051));
    for (let i=0;i<shape.length;i++) {
      const j=(i+1)%shape.length;
      const depth = hologram ? .076 : carrier==='slate' ? .34 : .16;
      const housing=[project(...shape[i],plane+depth*against),project(...shape[j],plane+depth*against),
        project(...lip[j],plane-.025*against),project(...lip[i],plane-.025*against)];
      if (!hologram || i>=3 && i<=6) facet(scene,frame,housing,i%3===1?metal.map(c=>c*.75):metal,18);
      if (!hologram || i%3!==1) panel([lip[i],lip[j],screen[j],screen[i]],-.025,accent,carrier==='slate'?18:2);
    }
    panel(screen,0,face,hologram ? 21 : carrier==='slate' ? 19 : 20);
    const strip=(u1,v1,u2,v2,color,kind=20) =>
      panel([[u1,v1],[u2,v1],[u2,v2],[u1,v2]],-.005,color,kind);
    const rule=face.map((value,i)=>mix(value,accent[i],carrier==='slate'?.205:.38));
    const innerLeft=left+.028, innerRight=edge-.028;
    if (!hologram) {
      strip(innerLeft,top+.077,innerRight-.06,top+.079,rule);
      strip(innerLeft,bottom-.061,innerRight-.06,bottom-.059,rule);
    }
    for (let i=0;i<5;i++) {
      const x=innerRight-i*.016-(hologram ? .045 : 0);
      strip(x-.009,bottom-.031,x,bottom-.028,i===2?accent:rule,carrier==='slate'?20:2);
    }
    if (!compact && landing) {
      const center = carrier==='slate'?.674:.723;
      const cy=.493, rx=.119, ry=.172;
      const graph = (points,color,kind) => panel(points.map(([x,y])=>[center+x*rx,cy+y*ry]),-.009,color,kind);
      const circle = (a,r,s=0) => [r*Math.cos(a),r*Math.sin(a)+s];
      for(let i=0;i<56;i++) {
        const a=i*Math.PI/28,b=(i+1)*Math.PI/28;
        if(carrier==='terminal' && i%8===5) continue;
        graph([circle(a,1),circle(b,1),circle(b,.987),circle(a,.987)],accent,carrier==='slate'?19:2);
        const outline = theta=>carrier==='slate' ? .49+.21*Math.cos(theta*6) :
          carrier==='chart' ? .55+.21*Math.sin(theta*.75) : .61+.14*Math.sin(theta*8.);
        const r=outline(a), next=outline(b);
        graph([circle(a,r),circle(b,next),circle(b,next-.033),circle(a,r-.033)],accent,carrier==='slate'?19:2);
        if(i%7===0) graph([circle(a,1.075),circle(a+.018,1.075),circle(a+.018,1.174),circle(a,1.174)],rule,20);
      }
      if (carrier==='chart') {
        const stars=[[-.41,-.24],[-.14,-.02],[.31,-.35],[.44,.042],[.19,.27],[-.16,.39],[-.41,-.24]];
        for(let i=1;i<stars.length;i++) {
          const [x,y]=stars[i-1],[a,b]=stars[i];
          graph([[x,y-.008],[a,b-.008],[a,b+.008],[x,y+.008]],rule,20);
          graph([[x-.011,y],[x,y-.016],[x+.011,y],[x,y+.016]],accent,2);
        }
      }
      strip(center-.121,.725,center+.121,.727,rule);
    }
    if(axis===1) {
      for (const [u,v] of [[left+.05,top+.065],[edge-.057,top+.065],[left+.05,bottom-.079],[edge-.057,bottom-.079]]) {
        const [x,y,z]=project(u,v,plane-.11);
        box(scene,frame,[x,(y+.12)*.5,z],[.14,y-.12,.14],metal,18);
      }
      return;
    }
    const [x,y,z]=project((left+edge)*.5,bottom,plane+.16);
    const foot = landing ? (carrier==='slate'?-.88:-.62) : y-.96;
    const length=Math.max(.14,y-foot);
    const spec=Math.abs(project(edge,bottom)[0]-project(left,bottom)[0]);
    if(carrier==='slate') {
      box(scene,frame,[x,foot+length*.5,z+.078],[spec*.68,length,.38],metal,18);
      box(scene,frame,[x,foot+.18,z+.078],[spec*.82,.22,.63],metal,18);
    } else {
      for (const u of [mix(left,edge,.2),mix(left,edge,.80)]) {
        const [x,,depth]=project(u,bottom-.005,plane+.18);
        box(scene,frame,[x,foot+length*.5,depth],[.14,length,.33],metal,18);
      }
    }
    box(scene,frame,[x,foot+.08,z],[spec*.96,.19,.78],metal,18);
    if (carrier==='relay' || carrier==='orbit') {
      const collar=project(edge+.041,bottom,plane+.42);
      box(scene,frame,[collar[0],collar[1]-.28,collar[2]],[.13,.73,.11],metal,1);
      box(scene,frame,[collar[0],collar[1]+.11,collar[2]],[.082,.10,.066],accent,2);
    }
  }

  function buildValleyMesh(world, aspect) {
    const scene = {vertices:[], indices:[]};
    const frame = ([x,y,z]) => sitePoint(world.site,x,y,z);
    buildCloudDeck(scene,world,frame);
    buildValleyGround(scene,world,frame);
    if (world.carrier==='notebook') {
      // Each part fits a 16-bit index range, including on WebGL 1 phones.
      const part=()=>({start:scene.indices.length,vertex:scene.vertices.length/10});
      scene.sections=[{start:0,vertex:0},part()];
      buildVillage(scene,world,frame);
      scene.sections.push(part());
      buildStoryLanes(scene,world,frame);
      scene.interiorStart = scene.indices.length;
      scene.sections.push(part());
      buildObservatory(scene,frame);
      buildNotebook(scene,world,frame,aspect);
    } else {
      const layout={chart:buildHighland,terminal:buildMirrorLab,slate:buildWisteria};
      layout[world.carrier](scene,world,frame);
      buildCarrier(scene,world,frame,aspect);
    }
    return scene;
  }

  function buildSiteMesh(world, aspect) {
    const scene = {vertices:[], indices:[]};
    const project = ([x,y,z]) => sitePoint(world.site,x,y,z);
    if (world.place === 'station') {
      const {yaw,pitch} = world.site;
      for (const depth of [gateDepth,-2.65]) {
        const center = project([0,0,depth]);
        guideRing(scene,center,3.76,yaw,pitch,[.43,.85,1.],depth === gateDepth ? .88 : .42);
      }
      const point = (angle, depth) => [3.62*Math.cos(angle),3.62*Math.sin(angle),depth];
      for (let i=0;i<40;i++) {
        const a=i*Math.PI/20, b=a+Math.PI/20;
        const tint = i%5 < 2 ? [.14,.224,.34] : [.095,.15,.24];
        facet(scene,project,[point(b,gateDepth),point(a,gateDepth),point(a,3.9),point(b,3.9)],tint,1);
        if (i%5 === 0) {
          facet(scene,project,[point(a+.019,gateDepth+.3),point(a+.049,gateDepth+.3),
            point(a+.049,2.2),point(a+.019,2.2)],[.23,.60,.83],2);
        }
      }
    } else if (world.place==='cabin') {
      // A beveled courier airlock follows the outline of its real opening.
      const corners = [[-3.12,-1.68],[-2.18,-2.37],[2.18,-2.37],[3.12,-1.68],[3.12,1.68],[2.18,2.37],[-2.18,2.37],[-3.12,1.68]];
      const strip = (a,b,scale,z) => [[a[0]*scale,a[1]*scale,z],[b[0]*scale,b[1]*scale,z]];
      for (let i=0;i<corners.length;i++) {
        const a=corners[i], b=corners[(i+1)%corners.length];
        const [inA,inB]=strip(a,b,1,gateDepth);
        const [outA,outB]=strip(a,b,1.16,gateDepth-.7);
        const [glowA,glowB]=strip(a,b,1.022,gateDepth-.11);
        const [backA,backB]=strip(a,b,1.17,gateDepth+.62);
        facet(scene,project,[inA,inB,outB,outA],metals.hull,1);
        facet(scene,project,[outA,outB,backB,backA],metals.dark,1);
        facet(scene,project,[inA,inB,glowB,glowA],[1,.64,.37],2);
        const [endA,endB] = strip(a,b,1.22,4.5);
        facet(scene,project,[inB,inA,endA,endB],i%2 ? [.14,.19,.26] : [.21,.25,.33],1);
      }
    }
    buildCarrier(scene,world,project,aspect);
    return scene;
  }

  // Orbital interiors retain depth behind their physical docking apertures.
  function buildVistaMesh(world, photo, aspect) {
    const scene = {vertices:[], indices:[]};
    const rows=32, columns=44;
    const artAspect = photo.naturalWidth/photo.naturalHeight;
    const cropX = Math.min(1,aspect/artAspect), cropY = Math.min(1,artAspect/aspect);
    const wideCrop = ['garden','laboratory'].includes(world.roomType) ? .64 : .54;
    const focal = vistaFocal();
    const extend = axis => axis * (1.26 + .65*axis**6);
    for (let row=0;row<=rows;row++) {
      const rowPosition = 1-2*row/rows;
      const y = extend(rowPosition);
      const v = .5-y*.5*cropY;
      for (let column=0;column<=columns;column++) {
        const x = extend(2*column/columns-1);
        const across = x*.5+.5, down = .5-y*.5;
        const u = (1-cropX)*wideCrop + across*cropX;
        const glass = 1-smooth(.47,.93,Math.hypot((u-.63)*1.66,(v-.37)*1.55));
        const depth = mix(mix(4.9,37.,glass),2.65,smooth(.57,1.06,down));
        scene.vertices.push(x*aspect*focal*depth,y*focal*depth,depth,u,v,x,y);
        if(row<rows && column<columns) {
          const a = row*(columns+1)+column, b = a+columns+1;
          scene.indices.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    return scene;
  }

  function uploadVista(photo) {
    // Pad to power-of-two dimensions for mipmaps without resampling the artwork.
    const buffer = graphics.roomUpload ??= document.createElement('canvas');
    const {naturalWidth:width,naturalHeight:height} = photo;
    const paddedWidth = 2**Math.ceil(Math.log2(width));
    const paddedHeight = 2**Math.ceil(Math.log2(height));
    buffer.width = paddedWidth;
    buffer.height = paddedHeight;
    const ctx = buffer.getContext('2d',{alpha:false});
    ctx.drawImage(photo,0,0);
    const right = paddedWidth-width, bottom = paddedHeight-height;
    if (right) ctx.drawImage(photo,width-1,0,1,height,width,0,right,height);
    if (bottom) ctx.drawImage(photo,0,height-1,width,1,0,height,width,bottom);
    if (right && bottom) ctx.drawImage(photo,width-1,height-1,1,1,width,height,right,bottom);
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D,graphics.roomMap);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
    filterDetailTexture();
    graphics.roomTexels = [(width-1)/paddedWidth,(height-1)/paddedHeight,.5/paddedWidth,.5/paddedHeight];
    graphics.vistaPhoto = photo;
    buffer.width = buffer.height = 1;
  }

  function drawVista(arrival, photo, opacity) {
    if (!photo || opacity < .005) return;
    const {world} = arrival;
    const aspect = viewWidth/viewHeight;
    const mesh = graphics.vistaMesh;
    if (graphics.vistaPhoto !== photo) uploadVista(photo);
    if (mesh.photo !== photo || mesh.aspect !== aspect) {
      fillMesh(mesh,buildVistaMesh(world,photo,aspect));
      mesh.photo = photo;
      mesh.aspect = aspect;
    }
    const pipeline = graphics.vista, u = applyView(pipeline);
    gl.uniformMatrix3fv(u.siteBasis,false,world.site.basis);
    gl.uniform3fv(u.siteEye,relativeEye(world.site));
    gl.uniform4fv(u.roomTexels,graphics.roomTexels);
    gl.uniform3f(u.aperture,world.place === 'station' ? 1 : 2,gateDepth,
      world.place === 'station' ? 3.02 : 3.12);
    gl.uniform1f(u.vistaOpacity,opacity);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);
    gl.enableVertexAttribArray(pipeline.position);
    gl.vertexAttribPointer(pipeline.position,3,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(pipeline.uv);
    gl.vertexAttribPointer(pipeline.uv,2,gl.FLOAT,false,28,12);
    gl.enableVertexAttribArray(pipeline.matte);
    gl.vertexAttribPointer(pipeline.matte,2,gl.FLOAT,false,28,20);
    gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    gl.disableVertexAttribArray(pipeline.uv);
    gl.disableVertexAttribArray(pipeline.matte);
  }

  function atmosphereAt(altitude) {
    return (1-smooth(11.95,16.35,altitude))*smooth(9.27,10.85,altitude);
  }

  function surfaceWeather({world,approach,height}) {
    if (world.carrier!=='notebook') return {
      air:atmosphereAt(height), daylight:smooth(.468,.545,approach),
      ground:smooth(.448,.519,approach), structure:smooth(.502,.545,approach)
    };
    const structure = smooth(.607,.656,approach);
    if (approach>=panoramaStart) return {air:0,daylight:1,ground:1,structure};
    // Begin extinction only after crossing the same shell drawn around the globe.
    // The lower edge of the cloud deck reveals the site on the other side.
    const altitude = height/(world.radius*(atmosphereShell-1));
    const air = (1-smooth(.875,1,altitude))*smooth(.757,.875,altitude);
    const daylight = 1-smooth(.79,.89,altitude);
    const ground = 1-smooth(.83,.905,altitude);
    return {air,daylight,ground,structure};
  }

  function drawArrival(arrival, photo, speed, cleanDepth = false, backdrop=null) {
    const {world, approach, surface} = arrival;
    const structure = surface ? arrival.structure : smooth(.035,.20,approach);
    gl.depthMask(true);
    if (!cleanDepth) gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);

    if (photo) drawVista(arrival,photo,smooth(.065,.27,approach));
    const kingdom=world.carrier==='notebook' && graphics.kingdom;
    const styled=kingdom?.ready && kingdom.draw(world,approach,arrival.daylight,structure,
      relativeEye(world.site),ambience,flightTier>=4 && !fullKingdomLod,backdrop);
    if (backdrop && !styled) backdrop();
    if (structure > .004) {
      if (styled) {
        if (approach>.915) drawStudyBook(world);
      } else drawArrivalStructure(arrival,structure);
    }
    if (world.carrier==='notebook' && approach>=.669 && approach<roomClearance) {
      if (approach>=.821 && approach<.914) drawCoronation(arrival);
      else drawVillageWalkers(world, approach);
    }

    const clouds = world.carrier==='notebook' && !styled ?
      smooth(.07,.72,arrival.daylight)*(1-smooth(.662,.700,approach)) : 0;
    if (clouds>.001) {
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      const u=applyView(graphics.cloudSea);
      bindQuad(graphics.cloudSea);
      gl.uniform2f(u.cloudSea,clouds,ambience);
      gl.uniformMatrix3fv(u.cloudBasis,false,world.site.basis);
      gl.uniform3fv(u.cloudEye,relativeEye(world.site));
      gl.drawArrays(gl.TRIANGLES,0,6);
    }

    if (surface && approach > .24 && approach < .80) {
      const u = applyView(graphics.entry);
      const air = arrival.air;
      gl.uniform4f(u.entry,air,speed,arrival.height,ambience);
      if (air>.001) {
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        bindQuad(graphics.entry);
        gl.uniformMatrix3fv(u.cloudBasis,false,world.site.basis);
        gl.uniform3fv(u.cloudEye,relativeEye(world.site));
        gl.drawArrays(gl.TRIANGLES,0,6);
      }
    }
  }

  function drawStudyBook(world) {
    const aspect=viewWidth/viewHeight;
    if (graphics.study?.aspect!==aspect) {
      const frame=point=>sitePoint(world.site,...point);
      const scene={vertices:[],indices:[],warmStudy:true};
      buildNotebook(scene,world,frame,aspect);
      const mesh=graphics.study ??= geometry([],[]);
      fillMesh(mesh,scene);
      mesh.aspect=aspect;
    }
    drawSceneryMesh(graphics.study,1,null,0,graphics.village);
  }

  function drawArrivalStructure({world,approach}, strength) {
    const aspect = viewWidth/viewHeight;
    const cache = graphics.siteMeshes;
    const cached = cache.findIndex(mesh=>mesh.world===world && mesh.aspect===aspect);
    let mesh;
    if (cached>=0) {
      [mesh] = cache.splice(cached,1);
    } else {
      // Keep recent stops ready for reversals without retaining the whole route.
      mesh = cache.length===3 ? cache.shift() : geometry([],[]);
      const scene = world.landing ? buildValleyMesh(world,aspect) : buildSiteMesh(world,aspect);
      fillMesh(mesh,scene);
      mesh.world = world;
      mesh.aspect = aspect;
      mesh.interiorStart = scene.interiorStart;
      mesh.entryCloudEnd = scene.entryCloudEnd ?? 0;
      mesh.lamp = world.carrier==='notebook' ? sitePoint(world.site,1.17,1.75,6.17) : null;
    }
    cache.push(mesh);
    const notebook=world.carrier==='notebook';
    const inside=notebook && approach>=roomClearance;
    const first=inside ? mesh.interiorStart : approach>=.625 ? mesh.entryCloudEnd : 0;
    drawSceneryMesh(mesh,strength,mesh.lamp,first,notebook ? graphics.village : graphics.scenery);
  }

  function carrierReveal(world) {
    return world.carrier==='notebook' ? studyReveal : world.landing ? notebookReveal : .83;
  }

  function dockedBook() {
    if (!active || !currentCard?.matches('[data-space-carrier="notebook"][data-space-docked]')) return null;
    const world=worlds[currentIndex];
    const aspect=viewWidth/viewHeight, compact=aspect<.95;
    const project=carrierProjector(world,aspect);
    const top=compact?.205:.209, bottom=compact?.893:.878;
    const edge=u=>[top,bottom].map(v=>{
      const point=sitePoint(world.site,...project(u,v)).map((axis,i)=>axis-eye[i]);
      const dot=offset=>point.reduce((total,axis,i)=>total+axis*basis[i+offset],0);
      const depth=dot(6);
      return [.5+.5*(dot(0)/depth+lens[0])/(lens[2]*aspect),.5-.5*(dot(3)/depth+lens[1])/lens[2]];
    });
    return {id:currentCard.dataset.courseId,sheet:{
      left:edge(compact?.040:.070),hinge:edge(compact?.947:.494),right:edge(compact?1.62:.914)
    }};
  }

  function alignCarrier(arrival, scroll) {
    if (!arrival || arrival.approach < carrierReveal(arrival.world)) return;
    const {card,anchor,left} = entries[arrival.stop];
    const aspect = viewWidth/viewHeight;
    const compact = aspect < .95;
    // These are the ink margins in space.css, projected from the same paper plane.
    const u = compact ? .10 : .114;
    const v = viewHeight <= 700 && viewWidth <= 860 ? .26 : compact ? .29 : .27;
    const point = carrierProjector(arrival.world,aspect)(u,v);
    const relative = sitePoint(arrival.world.site,...point).map((coordinate,i)=>coordinate-eye[i]);
    const dot = offset => relative[0]*basis[offset]+relative[1]*basis[offset+1]+relative[2]*basis[offset+2];
    const depth = dot(6);
    const x = (.5+.5*(dot(0)/depth+lens[0])/(lens[2]*aspect))*viewWidth;
    const y = (.5-.5*(dot(3)/depth+lens[1])/lens[2])*viewHeight;
    const snap = value => Math.round(value*viewDpr)/viewDpr;
    card.style.setProperty('--space-ink-x',(snap(x)-left).toFixed(3)+'px');
    card.style.setProperty('--space-ink-y',(snap(y)+scroll-anchor).toFixed(3)+'px');
  }

  function createFlightSound(AudioContext) {
    const context=new AudioContext();
    const output=context.createGain();
    output.gain.value=0;
    output.connect(context.destination);
    const noise=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*Math.min(1,i/320,(samples.length-i)/320);
    function layer(type,frequency) {
      const source=context.createBufferSource(), filter=context.createBiquadFilter();
      const pan=context.createStereoPanner(), gain=context.createGain();
      source.buffer=noise; source.loop=true;
      filter.type=type; filter.frequency.value=frequency;
      gain.gain.value=0;
      source.connect(filter).connect(gain).connect(pan).connect(output);
      source.start();
      return {filter, pan, gain:gain.gain};
    }
    const wind=layer('lowpass',460), river=layer('bandpass',1130), airscrew=layer('bandpass',93);
    const room=layer('lowpass',280);
    const reflections=context.createDelay(.5), echo=context.createGain();
    reflections.delayTime.value=.23; echo.gain.value=.19;
    reflections.connect(echo).connect(output);
    const approachSound={approach:0,birdTime:0,tick:-Infinity};
    let outputTimer=0;
    let wanted=false;
    function tone(frequency,end,duration,volume,pan,inside=false) {
      const start=context.currentTime, voice=context.createOscillator();
      const level=context.createGain(), position=context.createStereoPanner();
      position.pan.value=pan;
      voice.frequency.setValueAtTime(frequency,start);
      voice.frequency.exponentialRampToValueAtTime(end,start+duration*.59);
      level.gain.setValueAtTime(.00001,start);
      level.gain.exponentialRampToValueAtTime(volume,start+duration*.19);
      level.gain.exponentialRampToValueAtTime(.00001,start+duration);
      voice.connect(level).connect(position).connect(output);
      if (inside) position.connect(reflections);
      voice.start(); voice.stop(start+duration);
    }
    const set=(parameter,value,seconds=.17)=>parameter.setTargetAtTime(value,context.currentTime,seconds);
    return {
      setEnabled(enabled) {
        if (wanted===enabled) return;
        wanted=enabled;
        clearTimeout(outputTimer);
        if (enabled) context.resume().catch(()=>{});
        set(output.gain,enabled?2.92:0,.044);
        if (!enabled) outputTimer=setTimeout(()=>context.suspend().catch(()=>{}),210);
      },
      update(arrival,speed) {
        if (!wanted || context.state!=='running') return;
        const now=context.currentTime;
        if (arrival && now-approachSound.tick<.035) return;
        approachSound.tick=now;
        const p=arrival?.world.carrier==='notebook' ? arrival.approach : 0;
        const outside=smooth(.475,.581,p)*(1-smooth(.965,.992,p));
        const hall=smooth(.833,.847,p)*(1-smooth(.891,.910,p));
        const pressure=clamp(Math.abs(speed)*.72);
        const nearAir=outside*(1-.86*hall);
        set(wind.gain,nearAir*(.032+.107*pressure+.021*smooth(.57,.63,p)*(1-smooth(.63,.71,p))));
        set(wind.filter.frequency,255+pressure*870+130*smooth(.65,.73,p));
        set(airscrew.gain,nearAir*(.011+.079*pressure));
        set(airscrew.filter.frequency,58+pressure*126);
        const resting=smooth(.967,.992,p);
        set(room.gain,hall*.045+resting*.015);
        let water=0, waterPan=0;
        if (nearAir>.01 && p>.64) {
          const [x,y,z]=relativeEye(arrival.world.site);
          const delta=riverAt(z,arrival.world.hue)-x;
          water=Math.exp(-Math.hypot(delta,(y+1.58)*1.65)/6.6);
          const source=sitePoint(arrival.world.site,x+delta,y,z);
          waterPan=clamp((source[0]-eye[0])*basis[0]+(source[1]-eye[1])*basis[1]+
            (source[2]-eye[2])*basis[2],-1,1);
        }
        set(river.gain,nearAir*water*.104);
        set(river.pan.pan,waterPan);
        if (p>.676 && p<.815 && now>approachSound.birdTime && Math.abs(p-approachSound.approach)>.00004) {
          tone(1960,2720,.29,.013,-.57);
          approachSound.birdTime=now+1.75;
        }
        if (approachSound.approach > .806 && approachSound.approach < .845 && p>=.845 && p<.866) {
          tone(392,386,1.42,.029,.17,true);
          tone(592,581,.96,.014,.22,true);
        }
        approachSound.approach=p;
      }
    };
  }

  let flightSound;
  const soundPreference='ai_learning_space_muted';
  let kingdomMuted=false;
  try { kingdomMuted=localStorage.getItem(soundPreference)==='true'; } catch { /* Current session still works. */ }
  function updateKingdomMute() {
    if (!kingdomSound) return;
    const enabled=Boolean(flightSound)&&!kingdomMuted;
    const label=enabled?'静音':'开启童话航线声音';
    kingdomSound.setAttribute('aria-pressed',String(enabled));
    kingdomSound.setAttribute('aria-label',label);
    kingdomSound.title=label;
    flightSound?.setEnabled(enabled && active && !document.hidden && !worldSequence?.active);
  }
  addEventListener('spaceaudiochange',event=>{
    kingdomMuted=event.detail;
    updateKingdomMute();
  });
  kingdomSound?.addEventListener('click',()=>{
    const Context=window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    kingdomMuted=Boolean(flightSound)&&!kingdomMuted;
    flightSound ??= createFlightSound(Context);
    try { localStorage.setItem(soundPreference,String(kingdomMuted)); } catch { /* Current session still works. */ }
    dispatchEvent(new CustomEvent('spaceaudiochange',{detail:kingdomMuted}));
    renderDirty=true;
    schedule();
  });

  function releaseKingdomMeshes() {
    if (!graphics) return;
    const meshes=[graphics.crown,graphics.study];
    const removed=new Set();
    for (const mesh of meshes) {
      if (!mesh) continue;
      for (const buffer of [mesh.vertexBuffer,mesh.indexBuffer]) {
        if (removed.has(buffer)) continue;
        removed.add(buffer);
        gl.deleteBuffer(buffer);
      }
    }
    if (removed.size) graphics.buffers=graphics.buffers.filter(buffer=>!removed.has(buffer));
    graphics.crown=graphics.study=null;
  }

  let kingdomModule;
  function warmKingdom() {
    const onReady=()=>{releaseKingdomMeshes();renderDirty=true;schedule();};
    if (graphics.kingdom) {
      graphics.kingdom.resume();
      graphics.kingdom.warm(onReady);
      return;
    }
    if (graphics.kingdomLoading) return;
    const target=graphics;
    target.kingdomLoading=true;
    if (target.ice===undefined) {
      try {
        const flag='#define NOTEBOOK_SURFACE\n';
        const pass=pipeline(flag+meshVertex,flag+meshFragment,
          ['viewBasis','lens','aspect','cameraPosition','body','style','surfaceMap','geologyMap']);
        pass.uv=gl.getAttribLocation(pass.program,'texcoord');
        gl.useProgram(pass.program);
        gl.uniform1i(pass.uniforms.surfaceMap,1);
        gl.uniform1i(pass.uniforms.geologyMap,2);
        target.ice=pass;
      } catch {
        // The regular planet shader remains available on limited drivers.
        target.ice=null;
      }
    }
    const file='space-worlds/kingdom.js';
    const local=new URL(file+'?v=kingdom-light-4',document.baseURI).href;
    kingdomModule ??= import(globalThis.spaceEmbeddedAssets?.[file] ?? local).catch(error=>{
      kingdomModule=null;
      throw error;
    });
    kingdomModule.then(({spaceKingdom})=>{
      if (target!==graphics || !gl) return;
      graphics.kingdom=spaceKingdom.create(gl,{
        pipeline,applyView,projection,entryVertex,bindQuad,sitePoint,inView:kingdomInView,frustum:kingdomFrustum
      });
      if (active && !worldSequence?.active && !motion.matches && onNotebookLeg(cameraProgress)) {
        graphics.kingdom.warm(onReady);
      }
    }).catch(error=>{
      target.kingdomLoading=false;
      console.warn('童话王国素材加载失败：',error.message);
    });
  }

  function drawKingdomSky() {
    if (!graphics.daylightGrid) {
      // The gradient varies slowly in screen space, including near the horizon.
      const vertices=[], columns=24, rows=18;
      for (let y=0;y<rows;y++) for (let x=0;x<columns;x++) {
        const a=x*2/columns-1,b=(x+1)*2/columns-1,c=y*2/rows-1,d=(y+1)*2/rows-1;
        vertices.push(a,c,b,c,b,d,a,c,b,d,a,d);
      }
      graphics.daylightGrid={
        render:pipeline(kingdomSkyVertex,kingdomSkyFragment,['viewBasis','lens','aspect','skyDepth']),
        vertex:upload(gl.ARRAY_BUFFER,new Float32Array(vertices)),count:vertices.length/2
      };
    }
    const {render,vertex,count}=graphics.daylightGrid, u=applyView(render);
    gl.uniform1f(u.skyDepth,.99995);
    gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
    gl.enableVertexAttribArray(render.position);
    gl.vertexAttribPointer(render.position,2,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }

  // A conservative test against the actual off-centre, rolled frustum.
  // Rays through all four corners must stay *inside* the globe's tangent
  // cone. Its convexity covers every interior ray as well. Leave margin for
  // the coarsest faceted sphere, limb alpha, and near/far clipping.
  function notebookCoversSky(world) {
    if (world.carrier!=='notebook' || world.kind!==2 || world.opacity!==1) return false;
    const dx=world.x-eye[0], dy=world.y-eye[1], dz=world.z-eye[2];
    const side=dx*basis[0]+dy*basis[1]+dz*basis[2];
    const up=dx*basis[3]+dy*basis[4]+dz*basis[5];
    const forward=dx*basis[6]+dy*basis[7]+dz*basis[8];
    const distance=Math.hypot(dx,dy,dz), radius=world.radius;
    if (distance<=radius || distance+radius>=159) return false;
    const limit=distance*distance-(.975*radius)**2;
    for (let i=0;i<4;i++) {
      const x=(i&1 ? 1 : -1)*lens[2]*viewWidth/viewHeight-lens[0];
      const y=(i&2 ? 1 : -1)*lens[2]-lens[1];
      const depth=side*x+up*y+forward, rayLength2=x*x+y*y+1;
      if (depth<=0 || depth*depth<=limit*rayLength2 ||
          (distance-radius)**2<=.21*.21*rayLength2) return false;
    }
    return true;
  }

  function paintSky(value, speed, scroll) {
    const townIndex=worlds.findIndex(w=>w.carrier==='notebook');
    if (townIndex>=0 && value>=townIndex-1.21 && value<=townIndex+.08 && !motion.matches) warmKingdom();
    else if (townIndex<0 || value<townIndex-1.63 || value>townIndex+.45) {
      if (graphics.kingdom?.ready) releaseKingdomMeshes();
      graphics.kingdom?.release();
    }
    const [x, y, z] = eye;
    const {index, phase, cruise, style, arrival} = placeCamera(value, speed);
    const audible=townIndex>=0 && !motion.matches && value>=townIndex-1.05 && value<=townIndex+.04;
    if (kingdomSound && kingdomSound.hidden===audible) kingdomSound.hidden=!audible;
    flightSound?.setEnabled(audible && !kingdomMuted);
    flightSound?.update(arrival,speed);
    if (!motion.matches) updateFlightStatus(value,arrival);
    if (arrival?.world.id!=='old-2') alignCarrier(arrival,scroll);
    if (projectCopy) photoFor(worlds[index+1].roomType);
    const opening=arrival?.world.id==='old-2' && stationPair();
    const photo = arrival && !opening ? photoFor(arrival.world.roomType) : null;
    const daylight = arrival?.daylight ?? 0;
    const room = arrival && arrival.approach > (arrival.surface ? .922 : .70);
    const study = arrival?.world.carrier==='notebook';
    insideRoom = (study || !!photo) && arrival.approach >= .993;
    const localSky = daylight >= .999 || insideRoom || (study && arrival.approach >= roomClearance);
    root.toggleAttribute('data-space-descent',!!arrival?.surface && (study ? !!(arrival.air || daylight) : arrival.approach>=.388));
    root.toggleAttribute('data-space-cloud',!!arrival?.surface &&
      ((arrival.approach<panoramaStart && arrival.air>.63) || (study && arrival.approach>=.517 && arrival.approach<.657)));
    if (room) {
      if (root.dataset.spaceRoom !== arrival.world.place) root.dataset.spaceRoom = arrival.world.place;
    } else if (root.hasAttribute('data-space-room')) {
      root.removeAttribute('data-space-room');
    }
    const distance = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z);
    if (distance > .001) trailDirection.set([(eye[0] - x) / distance, (eye[1] - y) / distance, (eye[2] - z) / distance]);
    const trailLength = speed * cruise * 6.1;
    trailTravel.set([trailDirection[0] * trailLength, trailDirection[1] * trailLength, trailDirection[2] * trailLength]);
    const detailEye = arrival?.orbitEye && !localSky ? eye.slice() : null;
    if (detailEye) eye.set(arrival.orbitEye);
    const planets = [], moons = [];
    // All bodies stay in world coordinates. The four neighboring stops span the visible range.
    for (let i = index + 2; !localSky && i >= Math.max(0, index - 1); i--) {
      const world = worlds[i];
      if (!world) continue;
      const depth = world.z - eye[2];
      const ground = arrival?.world === world ? arrival.ground ?? 0 : 0;
      const opacity = (1-smooth(46,110,depth))*smooth(-15,-8,depth)*(1-ground)*(1-smooth(.64,.99,daylight));
      if (opacity < .001) continue;
      if (inView(world.x, world.y, world.z, world.radius * (world.kind === 3 ? 2.16 : atmosphereShell))) {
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
    const covered=planets.length===1 && notebookCoversSky(planets[0]);
    const uniforms = applyView(graphics.sky);
    bindQuad(graphics.sky);
    gl.uniform1f(uniforms.journey, value);
    gl.uniform1f(uniforms.cruise, cruise);
    gl.uniform1f(uniforms.ambience, ambience);
    gl.uniform1f(uniforms.daylight,daylight);
    gl.uniform1f(uniforms.storySky,study ? 1 : 0);
    if (daylight > 0) gl.uniform3fv(uniforms.skyMist,arrival.world.site.mist);
    if (!localSky && cruise > .001) {
      gl.uniform3fv(uniforms.veilCenter, routeOffset(index, .62, 4, 2));
      gl.uniform3fv(uniforms.veilTint, style.tint);
    }
    const backdrop=daylight>=.999 && study && !photo && graphics.kingdom?.ready ? drawKingdomSky : null;
    if (!backdrop && !covered) gl.drawArrays(gl.TRIANGLES,0,6);
    if (!root.hasAttribute('data-space-ready')) root.dataset.spaceReady = 'true';
    if (localSky) {
      drawArrival(arrival,photo,speed,true,backdrop);
      return;
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    if (!covered && daylight < .68) drawSparks(false, cruise, 1-smooth(.18,.68,daylight));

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
    if (daylight < .96 && !(index===0 && stationPair())) drawScenery(index, phase);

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
    if (!covered) for (const planet of planets) drawSphere(planet, 1);
    gl.disableVertexAttribArray(graphics.mesh.uv);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (daylight < .71) drawSparks(true, cruise, 1-smooth(.11,.71,daylight));
    if (detailEye) eye.set(detailEye);
    if (!opening && arrival?.approach > .035) drawArrival(arrival,photo,speed);
  }

  function photoFor(type) {
    const sources = roomSources[type];
    const source = viewWidth / viewHeight < .84 ? sources?.[1] ?? sources?.[0] : sources?.[0];
    if (!source) return null;
    if (!roomPhotos.has(source)) {
      const photo = new Image();
      photo.alt = '';
      const plate = {photo, decoded:false};
      const ready = () => {
        plate.decoded = true;
        if (active) {
          renderDirty = true;
          schedule();
        }
      };
      if (!photo.decode) photo.addEventListener('load', ready, {once:true});
      photo.src = source;
      if (photo.decode) photo.decode().then(ready, () => {});
      roomPhotos.set(source, plate);
    }
    const plate = roomPhotos.get(source);
    return plate.decoded ? plate.photo : null;
  }

  function hideRoom() {
    insideRoom = false;
    root.removeAttribute('data-space-room');
    root.removeAttribute('data-space-descent');
    root.removeAttribute('data-space-cloud');
  }

  function inView(x, y, z, radius) {
    const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2];
    const side = dx * basis[0] + dy * basis[1] + dz * basis[2];
    const up = dx * basis[3] + dy * basis[4] + dz * basis[5];
    const forward = dx * basis[6] + dy * basis[7] + dz * basis[8];
    if (forward + radius <= 0) return false;
    const horizontal = lens[2] * viewWidth / viewHeight;
    return Math.abs(side + lens[0] * forward) < horizontal * Math.max(forward, 0) + radius * (1 + horizontal + Math.abs(lens[0])) &&
      Math.abs(up + lens[1] * forward) < lens[2] * Math.max(forward, 0) + radius * (1 + lens[2] + Math.abs(lens[1]));
  }

  function kingdomFrustum(site,eye) {
    const horizontal=lens[2]*viewWidth/viewHeight, vertical=lens[2];
    const local=(x,y,z)=>[0,3,6].map(i=>x*site.basis[i]+y*site.basis[i+1]+z*site.basis[i+2]);
    const normals=[[-.18/site.scale,0,0,1],
      [0,1,0,horizontal+lens[0]],[0,-1,0,horizontal-lens[0]],
      [0,0,1,vertical+lens[1]],[0,0,-1,vertical-lens[1]]];
    const planes=normals.map(([offset,x,y,z])=>{
      const normal=local(x*basis[0]+y*basis[3]+z*basis[6],
        x*basis[1]+y*basis[4]+z*basis[7],x*basis[2]+y*basis[5]+z*basis[8]);
      return [offset-normal[0]*eye[0]-normal[1]*eye[1]-normal[2]*eye[2],normal,normal.map(Math.abs)];
    });
    return (center,extent)=>planes.every(([offset,n,a])=>offset+
      center[0]*n[0]+center[1]*n[1]+center[2]*n[2]+extent[0]*a[0]+extent[1]*a[1]+extent[2]*a[2]>0);
  }

  function kingdomInView(x,y,z,radius) {
    const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2];
    const d=dx*basis[6]+dy*basis[7]+dz*basis[8];
    if (d+radius<.18) return false;
    const h=lens[2]*viewWidth/viewHeight, v=lens[2];
    const px=dx*basis[0]+dy*basis[1]+dz*basis[2]+lens[0]*d;
    const py=dx*basis[3]+dy*basis[4]+dz*basis[5]+lens[1]*d;
    return Math.abs(px)<h*d+radius*Math.hypot(1,h+Math.abs(lens[0])) &&
      Math.abs(py)<v*d+radius*Math.hypot(1,v+Math.abs(lens[1]));
  }

  const formatPosition = number => String(number).padStart(2, '0');
  function measureLayout() {
    const width = innerWidth;
    const height = innerHeight;
    const density = devicePixelRatio || 1;
    const resized = width!==viewWidth || height!==viewHeight || density!==viewDpr;
    viewWidth = width;
    viewHeight = height;
    viewDpr = density;
    const scroll = window.scrollY;
    const focused = document.activeElement;
    const cards = [...courseRoot.querySelectorAll('[data-course-id]')];
    const routeChanged = !worlds.length || entries.length !== cards.length ||
      cards.some((card, i) => card.dataset.courseId !== entries[i].id);
    if (routeChanged) {
      requestedIndex = null;
      clearNavigation();
      const offset=cards[0]?.dataset.courseId==='old-2' ? 1 : 0;
      worlds = cards.map((card, i) => createWorld(card.dataset.courseId, i+offset));
      // The backup stop uses the same flight path at the end of every category.
      worlds.push(createWorld(null, cards.length+offset));
      if (graphics) graphics.routeMesh.index = -1;
    }
    cards.forEach((card, i) => {
      if (card.hasAttribute('data-space-place')) return;
      card.dataset.spacePlace = worlds[i].place;
      const label = document.createElement('p');
      label.className = 'space-site-name';
      label.textContent = worlds[i].name;
      card.prepend(label);
      if (worlds[i].site) {
        const surface = document.createElement('div');
        surface.className = 'space-transmission';
        surface.append(...card.children);
        card.append(surface);
      }
      worldSequence?.mountEntry(card);
    });
    entries = cards.map(card => {
      const rect = card.getBoundingClientRect();
      return {card, id:card.dataset.courseId, anchor:scroll+rect.top, height:rect.height, left:rect.left};
    });
    closingAnchor = scroll + backup.getBoundingClientRect().top;
    resumeLink.hidden = document.getElementById('continue-link').hidden;
    resumeLink.title = document.getElementById('next').textContent;
    courseSlider.max = Math.max(0, entries.length - 1);
    if (focused?.isConnected && courseRoot.contains(focused) && document.activeElement !== focused) {
      focused.focus({preventScroll:true});
    }
    if (resized) resizeCanvas();
    return routeChanged;
  }

  function scrollProgress(scroll) {
    if (!entries.length) return 0;
    const next = entries.findIndex(entry => entry.anchor > scroll);
    if (next === 0) return 0;
    if (next < 0) return entries.length - 1;
    const from = entries[next - 1].anchor;
    return next - 1 + clamp((scroll - from) / (entries[next].anchor - from));
  }

  function courseInDirection(step) {
    if (requestedIndex !== null) return requestedIndex + step;
    // The old 6.4% dock margin swallows several seconds of the approach.
    // Next after a scrub should resume the visible leg, not open lesson 2.
    if (manualStop && !currentCard && !Number.isInteger(progress)) {
      return step > 0 ? Math.ceil(progress) : Math.floor(progress);
    }
    const nearest = Math.round(progress);
    const margin = projectCopy ? dockingMargin : .003;
    if (Math.abs(progress - nearest) < margin) return nearest + step;
    return step > 0 ? Math.ceil(progress) : Math.floor(progress);
  }

  function updateFlightStatus(value, arrival) {
    const nearest = Math.round(value);
    flightStatus.hidden = !projectCopy || (arrival ? arrival.approach >= (arrival.world.carrier==='notebook' ? .996 : arrival.surface ? .989 : .87) : Math.abs(value-nearest) <= .126);
    if (flightStatus.hidden) return;
    const lower = Math.floor(value);
    const forward = flightDirection > 0;
    const from = lower + (forward ? 0 : 1), to = lower + (forward ? 1 : 0);
    const fraction = forward ? value - lower : lower + 1 - value;
    const cellEntry = entries[to]?.id==='old-5' ? '接近未知囚室入口' : null;
    let stage = fraction < .23 ? '离开' + worlds[from].name :
      fraction < .69 ? flightPaths[worlds[lower + 1].path].cruise : cellEntry ?? arrivalLabels[worlds[to].place];
    if (arrival?.surface && arrival.approach > .16) {
      const {carrier,survey,landmark,portal,room,focus} = arrival.world.landing;
      const story = carrier==='notebook';
      const stages = story ? villageShots : [
        [.29,'接近星球','回到轨道'],
        [.370,'进入大气层','飞离大气层'],
        [.448,'大气渐亮','穿出外层大气'],
        [panoramaStart,'穿过云层','从云海升起'],
        [descentStart,'高空俯瞰'+survey,'掠过'+survey+'上空'],
        [.745,'锁定'+landmark,'离开'+landmark+'上空'],
        [.887,'降向'+landmark,'飞离'+landmark],
        [.922,portal,'退出'+landmark],
        [notebookFocus,room,'转向外侧'],
        [1,focus,'起身离开']
      ];
      const shot = stages.find(([end]) => arrival.approach < end);
      if (shot) stage = shot[arrival.stop === to ? 1 : 2];
      if (story && arrival.approach<panoramaStart) {
        const inbound = arrival.stop===to;
        if (arrival.daylight>0) stage = inbound ? '穿过外层大气' : '从云海升起';
        else if (arrival.air>.12) stage = inbound ? '大气渐亮' : '穿出外层大气';
        else if (arrival.air>0) stage = inbound ? '进入大气层' : '飞离大气层';
        else stage = inbound ? '接近星球' : '回到轨道';
      }
    } else if (arrival && arrival.stop===to && arrival.approach>.57) {
      stage=cellEntry ?? boardingLabels[arrival.world.place];
    }
    const name = i => {
      const ordinal=starLessonIds.indexOf(entries[i]?.id);
      return ordinal<0 ? '序幕' : formatPosition(ordinal+1);
    };
    const leg = name(from) + ' → ' + name(to);
    if (flightStage.textContent !== stage) flightStage.textContent = stage;
    if (flightLeg.textContent !== leg) flightLeg.textContent = leg;
  }

  function updateCourseState(value, scroll) {
    projectCopy = !motion.matches && !contextLost && !!gl && viewHeight >= 590 &&
      entries.every(entry => entry.height <= viewHeight + 1);
    root.toggleAttribute('data-space-projection', projectCopy);
    stationShell(value);
    // After launch, keep the original bounded approach and notebook gestures.
    root.toggleAttribute('data-kingdom-swipe', boundedSwipe && projectCopy &&
      stationPair() && value<=1.002);
    const index = entries.length ? clamp(Math.round(value), 0, entries.length - 1) : -1;
    const n=starLessonIds.indexOf(entries[index]?.id)+1;
    // Departure has its own launch button; only the first course retains the manual arrows.
    previousCourse.hidden=nextCourse.hidden=!(active&&n===1);
    corners.group.hidden=!(active&&n>0&&!worldSequence?.active);
    root.toggleAttribute('data-journey-course',active&&n>0);
    if(n>0&&corners.group.dataset.lesson!==String(n))corners.setLesson(n);
    const arrival = projectCopy ? arrivalAt(value) : null;
    const atCarrier = arrival?.stop === index;
    const atStop = !projectCopy || (atCarrier && arrival.approach >= (arrival.world.carrier==='notebook' ? .997 : arrival.surface ? .990 : .918));
    const card = atStop && value < entries.length - .5 ? entries[index]?.card ?? null : null;
    if (index !== currentIndex || card !== currentCard) {
      currentCard?.removeAttribute('aria-current');
      currentCard = card;
      currentCard?.setAttribute('aria-current', 'true');
      currentIndex = index;
    }
    const from = atStop ? index : flightDirection > 0 ? Math.floor(value) : Math.ceil(value);
    const lesson = starLessonIds.indexOf(entries[clamp(from, 0, entries.length - 1)]?.id);
    const text = index < 0 ? '—' : lesson < 0 ? '序幕' : formatPosition(lesson + 1) + ' / ' + formatPosition(journeyIds.length+1);
    if (positionLabel.textContent !== text) positionLabel.textContent = text;
    const navigationIndex = requestedIndex ?? index;
    if (Number(courseSlider.value) !== navigationIndex) courseSlider.value = navigationIndex;
    const sliderLabel = entries[navigationIndex]?.card.querySelector('h3').textContent ?? '无课程';
    if (courseSlider.getAttribute('aria-valuetext') !== sliderLabel) courseSlider.setAttribute('aria-valuetext', sliderLabel);
    setDisabled(previousCourse, courseInDirection(-1) < 0);
    setDisabled(nextCourse, courseInDirection(1) >= entries.length);

    const nearby = [];
    if (projectCopy) {
      const lower = Math.max(0, Math.floor(value));
      for (let i = lower; i < Math.min(entries.length, lower + 2); i++) {
        const {card: neighbor} = entries[i];
        const world = worlds[i];
        const approach = atCarrier && i === index ? arrival.approach : 0;
        const opacity = smooth(carrierReveal(world),world.carrier==='notebook' ? .999 : world.landing ? .994 : .90,approach);
        if (neighbor.dataset.spaceCarrier !== world.carrier) neighbor.dataset.spaceCarrier = world.carrier;
        neighbor.style.setProperty('--space-copy-alpha', opacity.toFixed(3));
        neighbor.toggleAttribute('data-space-docked', neighbor === card);
        nearby.push(neighbor);
      }
    }
    for (const old of styledCards) {
      if (!nearby.includes(old)) clearCard(old);
    }
    styledCards = nearby;
    worldSequence?.updateBook(card?.dataset.spaceCarrier==='notebook'?card.dataset.courseId:null,entries[index+1]?.id);
  }

  function setDisabled(button, disabled) {
    const value = String(disabled);
    if (button.getAttribute('aria-disabled') !== value) button.setAttribute('aria-disabled', value);
  }

  function clearCard(card) {
    card.style.removeProperty('--space-copy-alpha');
    card.style.removeProperty('--space-ink-x');
    card.style.removeProperty('--space-ink-y');
    card.removeAttribute('data-space-docked');
    card.removeAttribute('data-space-carrier');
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

  function releaseTownDrag() {
    townDrag = null;
    manualStop = false;
  }

  function beginTownDrag(event) {
    if (event.pointerType!=='touch' || !event.isPrimary) {
      if (townDrag) {townDrag=null;cameraVelocity=0;}
      return;
    }
    if (!active || stationHeld || worldSequence?.active || !root.hasAttribute('data-kingdom-swipe') ||
        window.visualViewport?.scale>1.01 || event.target.closest?.(
          'input,textarea,select,dialog,.space-course-nav,.site-header,.theme-switch,.space-book-next,.journey-corners,#kingdom-perf')) return;
    // A new finger brakes the displayed frame, not the previous fling target.
    const height=viewHeight, start=clamp(cameraProgress,0,1);
    const length=3.9*height;
    const cursor=villageFlightTime(start,swipeTravel)*length;
    cameraVelocity=0;
    manualStop=true;
    kingdomMirrorY=window.scrollY;
    townDrag={id:event.pointerId, x:event.clientX,y:event.clientY, previous:event.clientY,
      time:event.timeStamp, stamp:event.timeStamp, start, length, height,
      cursor, target:cursor, speed:0, peak:0, moved:false};
  }

  function moveTownDrag(event) {
    const drag=townDrag;
    if (!drag || event.pointerId!==drag.id) return;
    if (!drag.moved) {
      const dx=Math.abs(event.clientX-drag.x), dy=Math.abs(event.clientY-drag.y);
      if (Math.max(dx,dy)<6) return;
      if (dx>dy) {townDrag=null;return;} // horizontal book turn
      drag.moved=true;
    }
    const delta=drag.previous-event.clientY;
    if (!delta) return;
    const dt=Math.max(1,event.timeStamp-drag.time);
    const speed=clamp(delta/dt,-4,4);
    // Forget the previous direction immediately, including after a pause.
    drag.speed=drag.speed*delta<=0 || dt>90 ? speed : mix(drag.speed,speed,1-Math.exp(-dt/36));
    drag.peak=Math.max(drag.peak,Math.abs(speed));
    drag.previous=event.clientY;
    drag.time=event.timeStamp;
    drag.target=clamp(drag.target+delta,0,drag.length);
    schedule();
  }

  function endTownDrag(event) {
    const drag=townDrag;
    if (!drag || event.pointerId!==drag.id) return;
    if (event.type==='pointercancel' || !drag.moved) {townDrag=null;cameraVelocity=0;return;}
    moveTownDrag(event);
    const distance=drag.y-drag.previous;
    const v=drag.speed*clamp((94-event.timeStamp+drag.time)/70);
    // The release can add at most 38% of the drag, 7.5% of a viewport,
    // or 55ms of recent velocity, whichever is smallest. A hold adds zero.
    const limit=Math.min(Math.abs(distance)*.38,drag.height*.075);
    const previous=drag.target;
    drag.target=clamp(previous+clamp(v*55,-limit,limit),0,drag.length);
    drag.id=null;
    swallowedTap=true;
    kingdomProfiler?.gesture?.('end',{distance,peak:drag.peak,coast:drag.target-previous,
      from:drag.start,progress:cameraProgress});
    schedule();
  }

  function advanceTownDrag(now) {
    const drag=townDrag;
    if (!drag?.moved) return;
    const elapsed=clamp(now-drag.stamp,1,66);
    drag.stamp=now;
    drag.cursor=mix(drag.cursor,drag.target,1-Math.exp(-elapsed/(drag.id===null?38:26)));
    if (Math.abs(drag.target-drag.cursor)<.065) {
      drag.cursor=drag.target;
      if (drag.id===null) townDrag=null;
    } else schedule();
    const position=swipeTravel(drag.cursor/drag.length);
    const y=mix(entries[0].anchor,entries[1].anchor,position);
    if (Math.abs(window.scrollY-y)>=.5) window.scrollTo({top:y,behavior:'instant'});
    return position;
  }

  function interruptFlightWithWheel(event) {
    stopFollowingNavigation();
    if (!event.cancelable || event.ctrlKey || event.shiftKey || !event.deltaY) return;
    // Apply the first wheel delta after canceling, so it cannot race an already submitted scroll.
    const unit = event.deltaMode === 2 ? viewHeight : event.deltaMode === 1 ? 16 : 1;
    event.preventDefault();
    window.scrollBy({top: event.deltaY * unit, behavior: 'instant'});
  }

  function goToCourse(index, immediate = false, insideRoute = false) {
    const entry = entries[index];
    if (!entry) return;
    holdStation(false);
    releaseTownDrag();
    if (!insideRoute && worldSequence?.open(entry.id,immediate)) return;
    requestedIndex = index;
    const flatDeparture=stationPair() && index===1 && (!gl || !projectCopy || contextLost) && scrollProgress(window.scrollY)<1;
    if (immediate || motion.matches || (contextLost && !flatDeparture)) {
      clearNavigation();
      cameraProgress = -1;
      cameraVelocity = 0;
      thrust = 0;
      window.scrollTo({top: entry.anchor, behavior: 'instant'});
    } else {
      const start = window.scrollY;
      if (!navigation) addEventListener('wheel', interruptFlightWithWheel, {passive: false});
      const position = scrollProgress(start);
      const distance = Math.abs(index-position);
      const landing = worlds[index]?.place === 'settlement';
      const departing = worlds[Math.round(progress)]?.place === 'settlement';
      const origin=entries[index-1]?.anchor;
      const sameLeg=origin!==undefined && start>=origin-1 && position<index;
      const village=projectCopy && worlds[index]?.carrier==='notebook' && sameLeg ? {
        origin,time:villageFlightTime((continuousKingdomCamera && cameraProgress>=index-1 && cameraProgress<index ?
          cameraProgress : position)-index+1)
      } : null;
      const paced=flatDeparture ? 1800*distance : village ? throneFlightDuration*(1-village.time) : (landing ? 7280 : departing ? 4500 : 2580)*distance**.78;
      const duration=clamp(paced,360,village ? throneFlightDuration : 7850);
      navigation = {start,elapsed:0,stamp:0,duration,landing,village};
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
    const destination = document.getElementById('continue-link');
    if(index<0 && !destination.hidden && destination.target==='_self'){
      location.assign(destination.href);
      return;
    }
    goToCourse(index, changedCategory || Math.abs(index - currentIndex) > 1);
  }

  function advanceNavigation(now) {
    if (!navigation) return;
    const target = entries[requestedIndex].anchor;
    // Cap unusually long frames without serializing or delaying fresh input.
    navigation.elapsed += navigation.stamp ? Math.min(112, now - navigation.stamp) : 16;
    navigation.stamp = now;
    const t = motion.matches ? 1 : clamp(navigation.elapsed / navigation.duration);
    // Reserve part of the automatic flight for the survey. Native gestures still
    // run directly along the route, including when they interrupt this pacing.
    const surveyTime = smooth(.57,.75,t)-smooth(.79,.97,t);
    const {village,start,landing}=navigation;
    const travel = village ? villageTravel(mix(village.time,1,t)) : landing ? t+.51*t*(1-t)-.040*surveyTime : t;
    // A 23.1 s flight spans only about 1114 CSS pixels on a typical phone.
    // scrollY rounds to pixels; feeding it back into the camera quantizes both
    // progress and turn velocity. Keep the authored clock as the source of
    // truth and mirror only the document position. Re-read both anchors so a
    // toolbar resize in mid-flight cannot move the path under the camera.
    const driven = village && continuousKingdomCamera;
    const origin = driven ? entries[requestedIndex-1].anchor : (village?.origin ?? start);
    window.scrollTo({top:mix(origin,target,travel),behavior:'instant'});
    if (t === 1) clearNavigation();
    else schedule();
    if (driven) return requestedIndex - 1 + travel;
  }

  function draw(now) {
    frame = 0;
    if (!active || document.hidden || worldSequence?.active) return;
    const changed = layoutDirty;
    let routeChanged = false;
    if (changed) {
      layoutDirty = false;
      routeChanged = measureLayout();
    }
    if (routeChanged || motion.matches || contextLost) releaseTownDrag();
    const swipePosition = advanceTownDrag(now);
    const flightPosition = swipePosition ?? advanceNavigation(now);
    let scroll = window.scrollY;
    if (stationHeld && stationPair() && !navigation && scroll>entries[0].anchor+1) {
      window.scrollTo({top:entries[0].anchor,behavior:'instant'});
      scroll=window.scrollY;
    }
    let value = flightPosition ?? scrollProgress(scroll);
    // A tap to pause or a final paint must not round the last camera target
    // back to a whole CSS pixel. Preserve this logical stop through reflow
    // only if the user hasn't scrolled, and only on the first lesson leg.
    if (scroll === kingdomMirrorY && flightPosition == null && requestedIndex === null &&
        !routeChanged && !motion.matches && projectCopy) {
      value = progress;
      if (changed) {
        const i = Math.floor(value);
        const y = mix(entries[i].anchor,entries[i+1]?.anchor ?? entries[i].anchor,value-i);
        if (Math.abs(y-scroll) >= 1) {
          window.scrollTo({top:y,behavior:'instant'});
          scroll = window.scrollY;
        }
      }
    }
    if (manualStop && swipePosition==null && scroll!==kingdomMirrorY) releaseTownDrag();
    kingdomMirrorY = projectCopy && (manualStop || continuousKingdomCamera && onNotebookLeg(value)) ? scroll : null;
    if (requestedIndex !== null && (!entries[requestedIndex] ||
      (flightPosition == null || !navigation) && Math.abs(scroll - entries[requestedIndex].anchor) < 2)) {
      requestedIndex = null;
      clearNavigation();
    }

    // The copy follows the same position as the camera, including its short settle.
    const previousValue = progress;
    const increment = value - previousValue;
    progress = value;
    const reduce = motion.matches;
    const elapsed = lastDraw ? Math.max(1, now - lastDraw) : 16.7;
    const oldCamera = cameraProgress, oldThrust = thrust;
    const natural = !reduce && !routeChanged && !!gl && !contextLost && oldCamera >= 0 && Math.abs(increment) < 1.8;
    const rate = natural ? Math.abs(increment) * 1000 /
      (flightPosition != null ? Math.min(elapsed,112) : clamp(elapsed,16,120)) : 0;
    const targetThrust = rate / (rate + .87);
    thrust = natural ? mix(thrust, targetThrust, 1 - Math.exp(-elapsed / (targetThrust > thrust ? 35 : 110))) : 0;
    if (thrust < .009 && !targetThrust) thrust = 0;
    const remaining = value - oldCamera;
    const seconds = Math.min(elapsed,66)/1000;
    if (flightPosition != null) {
      // The automatic path is already eased. Re-filtering with the manual
      // deadband would snap the camera by up to .00065 on a slow shot and
      // amplify roll when the elapsed frame time changes. Preserve native
      // input's damped response only after takeover.
      cameraProgress = value;
      cameraVelocity = natural && (navigation || townDrag) ? (value-oldCamera)*1000/Math.min(elapsed,112) : 0;
    } else if (natural && projectCopy && !navigation && (onNotebookLeg(value) || onNotebookLeg(oldCamera))) {
      // Solve the damped motion for this frame. A new target can brake and
      // reverse the shuttle immediately while preserving its current velocity.
      const stiffness = mix(23,34,thrust);
      const offset = -clamp(remaining,-.26,.26);
      const impulse = cameraVelocity+stiffness*offset;
      const decay = Math.exp(-stiffness*seconds);
      cameraProgress = oldCamera-offset+(offset+impulse*seconds)*decay;
      cameraVelocity = (cameraVelocity-stiffness*impulse*seconds)*decay;
      if (Math.abs(cameraProgress-value)<.00045 && Math.abs(cameraVelocity)<.009) {
        cameraProgress = value;
        cameraVelocity = 0;
      }
    } else {
      const response = 1-Math.exp(-1000*seconds/mix(52,32,thrust));
      cameraProgress = natural && Math.abs(remaining)>.00065 ? oldCamera+clamp(remaining*response,-.18,.18) : value;
      cameraVelocity = natural ? (cameraProgress-oldCamera)/seconds : 0;
    }
    if (cameraProgress<0 || cameraProgress>entries.length) {
      cameraProgress = clamp(cameraProgress,0,entries.length);
      cameraVelocity = 0;
    }
    // A slow return stroke and a resumed roll can move much less than the
    // wheel deadband, especially on high-refresh displays.
    if (flightPosition!=null && swipePosition==null) {
      flightDirection = 1;
    } else if (!routeChanged && oldCamera >= 0 && Math.abs(cameraProgress - oldCamera) > (manualStop?1e-8:.0004)) {
      flightDirection = Math.sign(cameraProgress - oldCamera);
    }
    const settling = cameraProgress !== value || thrust !== 0;
    if (stationPair() && !stationHeld && !navigation && !townDrag && !worldSequence?.active &&
        requestedIndex===null && value<=.00001 && cameraProgress<=.00001) holdStation(true);
    updateCourseState(cameraProgress, scroll);
    queueGraphics();
    if (!gl || contextLost || worlds.length < 2 || reduce) updateFlightStatus(cameraProgress,null);
    if (!gl || contextLost || worlds.length < 2) return;
    if (reduce && graphics.reducedWorld === worlds[0]) return;

    const weight = 1 - Math.exp(-elapsed / 57);
    lookX = reduce ? 0 : mix(lookX, pointerX, weight);
    lookY = reduce ? 0 : mix(lookY, pointerY, weight);
    const looking = !reduce && Math.hypot(lookX - pointerX, lookY - pointerY) > .006;
    const inMotion = natural && (cameraProgress !== oldCamera || thrust !== 0);
    const notebookLeg = onNotebookLeg(cameraProgress);
    kingdomProfiler?.setVisible(notebookLeg && !reduce);
    const kingdomApproach = notebookLeg ? arrivalAt(cameraProgress) : null;
    // On wide mouse-driven screens the SW benchmark did not improve the
    // extreme tail. Preserve the former threshold there by default.
    const stableKingdomResolution = kingdomResolutionMode !== 'legacy' &&
      (holdKingdomBuffer || kingdomResolutionMode==='stable' || kingdomResolutionMode==='slow' || viewWidth<760 || kingdomCoarsePointer.matches);
    const kingdomRoute = stableKingdomResolution && notebookLeg &&
      (kingdomApproach?.world.carrier==='notebook' || worlds[Math.ceil(cameraProgress)]?.carrier==='notebook');
    if (kingdomRoute !== kingdomMoving) {
      clearTimeout(detailTimer);
      detailTimer=0;
      kingdomMoving=kingdomRoute;
      kingdomLastResize=-Infinity;
    }
    const bookDocked=()=>currentCard?.dataset.courseId==='old-3' &&
      Math.abs(window.scrollY-(entries[currentIndex]?.anchor??Infinity))<2;
    function queueKingdomRestore() {
      if (quality===1 || detailTimer) return;
      detailTimer=setTimeout(()=>{
        detailTimer=0;
        // A stall alone is never a stop; the rendered book may intentionally
        // have no more frames once it enters its docked aperture.
        if (!active || document.hidden || worldSequence?.active || navigation ||
            (!bookDocked() && Math.abs(scrollProgress(window.scrollY)-cameraProgress)>.00065)) return;
        useQuality(1);
        schedule();
      },300);
    }
    if (kingdomRoute && !inMotion && !navigation &&
        Math.abs(value-cameraProgress)<=.00065) queueKingdomRestore();
    if (!renderDirty && !(!reduce && (changed || cameraProgress !== oldCamera || oldThrust !== thrust || looking))) {
      kingdomProfiler?.pause();
      scheduleAmbience();
      return;
    }
    if (inMotion) {
      if (drawingFlight) {
        frameCost = frameCost ? mix(frameCost,elapsed,.25) : elapsed;
        // Only the first lesson changes. Downshift on sustained missed frames;
        // be slower to upgrade so a short quiet shot doesn't cause oscillation.
        slowFrames = frameCost > 38 ? slowFrames+1 : 0;
        steadyFrames = frameCost < 27 ? steadyFrames+1 : 0;
        if (slowFrames >= 3 && flightTier < flightScales.length-1) {
          flightTier++;
          slowFrames = 0;
        } else if (steadyFrames >= (kingdomRoute?25:14) && flightTier > 0) {
          flightTier--;
          steadyFrames = 0;
        }
        // The village briefly slows for the crossing; detached frame spikes
        // after a quiet shot must not wait for several slow samples to recover.
        if (kingdomRoute && fastKingdomRecovery && (elapsed>88 || frameCost>58) &&
            now-kingdomLastResize>170) flightTier=Math.max(flightTier,5);
      }
      const arrival = kingdomApproach ?? arrivalAt(cameraProgress);
      const closeSurface = arrival?.surface && arrival.approach >= .526;
      const mobile = viewWidth < 600;
      const kingdom=arrival?.world.carrier==='notebook' && graphics.kingdom?.ready;
      const softwareBudget=kingdom && !graphics.multisampled && flightTier>=5 && frameCost>39;
      const detailShot=kingdom && (arrival.approach>.835 && arrival.approach<.891 || arrival.approach>.971);
      const minimum=closeSurface ? (softwareBudget && !detailShot ? (mobile?.66:.45) : (mobile?.82:.57)) :
        (mobile?.61:.47);
      const nextScale=Math.max(Math.min(1,minimum/nativeScale()),flightScales[flightTier]);
      if (!kingdomRoute) {
        useQuality(nextScale);
        clearTimeout(detailTimer);
        detailTimer = setTimeout(() => {
          drawingFlight = false;
          if (active && !document.hidden) {
            useQuality(1);
            renderDirty = true;
            schedule();
          }
        }, 170);
      } else {
        if (detailTimer) {
          clearTimeout(detailTimer);
          detailTimer=0;
        }
        if (holdKingdomBuffer) {
          // Fix only pixel density. Leave the adaptive tier/scene LOD live, so
          // this diagnostic does not forcibly switch their authored policy.
          useQuality(Math.min(1,(mobile ? .82 : .57)/nativeScale()));
        } else {
          const recovering = fastKingdomRecovery && (elapsed>88 || frameCost>58);
          const wait=nextScale < quality ? (recovering?170:260) : 680;
          // A protected close-up takes its original minimum without delay.
          const detailFloor=Math.min(1,minimum/nativeScale());
          if (nextScale!==quality && (now-kingdomLastResize>=wait || (detailShot && detailFloor>quality))) {
            useQuality(nextScale);
            kingdomLastResize=now;
          }
        }
      }
    }
    drawingFlight = inMotion;
    if (!reduce) ambience += Math.min(elapsed, 145) / 1000;
    paintSky(reduce ? 0 : cameraProgress,thrust,scroll);
    if (kingdomRoute && !navigation && bookDocked()) queueKingdomRestore();
    if (kingdomProfiler && notebookLeg && !reduce) {
      kingdomProfiler.sample(now, flightStatus.hidden
        ? (kingdomApproach?.approach >= .989 ? '书页衔接' : '序幕起航')
        : flightStage.textContent,Boolean(looking || inMotion || settling || navigation),cameraProgress,flightTier>=4 && !fullKingdomLod);
      if (!looking && !settling && !navigation) kingdomProfiler.pause();
    }
    graphics.reducedWorld = reduce ? worlds[0] : null;
    renderDirty = false;
    lastDraw = now;
    if (looking || settling || (kingdomRoute && inMotion && !navigation && quality!==1)) schedule();
    else scheduleAmbience();
  }

  function scheduleAmbience() {
    if (ambientTimer || !active || document.hidden || motion.matches || !gl || contextLost || insideRoom) return;
    ambientTimer = setTimeout(() => {
      ambientTimer = 0;
      if (active && !document.hidden && !motion.matches && !insideRoom) {
        renderDirty = true;
        schedule();
      }
    }, Math.max(64,Math.round(40/flightScales[flightTier])));
  }

  function useQuality(value) {
    if (value === quality) return;
    quality = value;
    resizeCanvas();
  }

  function schedule() {
    if (active && !frame && !document.hidden && !worldSequence?.active) frame = requestAnimationFrame(draw);
  }

  function invalidateLayout() {
    if (!active) return;
    layoutDirty = true;
    schedule();
  }

  function pause() {
    releaseTownDrag();
    root.removeAttribute('data-kingdom-swipe');
    kingdomProfiler?.setVisible(false);
    kingdomProfiler?.pause();
    flightSound?.update(null,0);
    flightSound?.setEnabled(false);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(graphicsFrame);
    clearTimeout(detailTimer);
    clearTimeout(ambientTimer);
    clearNavigation();
    requestedIndex = null;
    frame = graphicsFrame = lastDraw = ambientTimer = 0;
    cameraProgress = -1;
    cameraVelocity = 0;
    kingdomMirrorY = null;
    thrust = 0;
    flightTier = graphics?.multisampled ? 1 : 3;
    frameCost = slowFrames = steadyFrames = 0;
    detailTimer=0;
    kingdomLastResize=-Infinity;
    kingdomMoving=false;
    drawingFlight = false;
  }

  function parkCanvas() {
    graphics?.kingdom?.release();
    releaseKingdomMeshes();
    if (gl && (canvas.width>1 || canvas.height>1)) canvas.width=canvas.height=1;
  }

  function releaseCourseState() {
    graphics?.kingdom?.release();
    releaseKingdomMeshes();
    if (kingdomSound) kingdomSound.hidden=true;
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
    hideRoom();
    entries.forEach(({card}) => {
      const surface = card.querySelector('.space-transmission');
      if (surface) surface.replaceWith(...surface.children);
      card.removeAttribute('data-space-place');
      card.querySelector('.space-site-name')?.remove();
      card.querySelector('.space-world-launch')?.remove();
    });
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
    const routeModeChanged = active !== nextActive;
    currentTheme = theme;
    const anchor = persist ? restoreFrame ? pendingAnchor : readingAnchor() : null;
    if (anchor && !anchoringState) {
      anchoringState = [root.style.overflowAnchor, document.body.style.overflowAnchor];
      root.style.overflowAnchor = 'none'; document.body.style.overflowAnchor = 'none';
    }
    active = nextActive;
    if(!active){corners.group.hidden=true;root.removeAttribute('data-journey-course');}
    holdStation(nextActive && !location.hash && !(anchor?.element?.dataset.courseId && anchor.element.dataset.courseId!=='old-2'));
    root.removeAttribute('data-station-near');
    root.removeAttribute('data-station-flat');
    root.dataset.theme = theme;
    if (routeModeChanged) {
      layoutDirty = true;
      render();
    }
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
        if (active && layoutDirty) {
          // Destination surfaces affect card height, so restore after they have been attached.
          layoutDirty = false;
          measureLayout();
        }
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
    if (meta) meta.content = theme === 'space' ? '#080d17' : theme === 'form' ? '#f3f0e8' : '#f6f6f0';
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
      graphics?.kingdom?.resume();
      useQuality(1);
      renderDirty = true;
      progress = -1;
      invalidateLayout();
    } else {
      pause();
      releaseCourseState();
    }
  }

  if (typeof spaceWorlds!=='undefined') worldSequence=spaceWorlds.create({
    mount:story, courses:courseRoot, active:()=>active, reduce:()=>motion.matches,
    book:dockedBook,
    card:id=>courseRoot.querySelector('[data-course-id="'+id+'"]'),
    course:id=>courses.find(course=>course.id===id),
    status:id=>state[id],
    toggle:toggleCourse,
    notice:notify,
    refresh:invalidateLayout,
    freeze:pause,
    park:parkCanvas,
    unpark:()=>{graphics?.kingdom?.resume();resizeCanvas();},
    previous:()=>moveToCourse(-1),
    hasCourse:id=>entries.some(entry=>entry.id===id),
    adjacent:(id,step)=>entries[entries.findIndex(entry=>entry.id===id)+step]?.id,
    leave:id=>{
      if (layoutDirty) {layoutDirty=false;measureLayout();}
      const index=entries.findIndex(entry=>entry.id===id);
      goToCourse(index,true,true);
      renderDirty=true;
      schedule();
    }
  });

  choices.forEach(button => button.addEventListener('click', () => select(button.dataset.themeChoice)));
  courseRoot.addEventListener('click',event=>{
    if (!active || !event.target.closest?.('[data-station-launch]')) return;
    if (layoutDirty || !entries.length) {layoutDirty=false;measureLayout();}
    if (stationPair()) goToCourse(1,false,true);
  });
  // Hash destinations and the backup link remain deliberate navigation.
  document.addEventListener('click',event=>{
    if (stationHeld && event.target.closest?.('a[href^="#"]')) holdStation(false);
  },true);
  previousCourse.addEventListener('click', () => moveToCourse(-1));
  nextCourse.addEventListener('click', () => moveToCourse(1));
  courseSlider.addEventListener('input', () => goToCourse(Number(courseSlider.value), true));
  resumeLink.addEventListener('click', resumeStudy);
  courseRoot.addEventListener('focusin', event => {
    if (!active || !projectCopy || worldSequence?.active || !event.target.matches(':focus-visible')) return;
    const card = event.target.closest('[data-course-id]');
    if (card && !card.hasAttribute('data-space-docked')) goToCourse(entries.findIndex(entry => entry.card === card), true);
  });
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', invalidateLayout, {passive: true});
  addEventListener('touchmove', stopFollowingNavigation, {passive: true});
  // Clear on capture: the diagnostic panel owns its own pointerdown events.
  // A missing synthetic click from a drag must not absorb the next tap.
  addEventListener('pointerdown',()=>{swallowedTap=false;},{capture:true,passive:true});
  addEventListener('pointerdown', event => {
    if (!courseNav.contains(event.target)) stopFollowingNavigation();
    beginTownDrag(event);
  }, {passive: true});
  addEventListener('pointermove', moveTownDrag, {passive:true});
  addEventListener('pointerup', endTownDrag, {passive:true});
  addEventListener('pointercancel', endTownDrag, {passive:true});
  addEventListener('wheel',releaseTownDrag,{passive:true});
  addEventListener('click', event=>{
    if (!swallowedTap || !event.detail) return;
    swallowedTap=false;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key) ||
      (event.code === 'Space' && !event.target.closest?.('button, a, input'))) {
      releaseTownDrag();
      stopFollowingNavigation();
    }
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
    clearTimeout(detailTimer);
    clearTimeout(ambientTimer);
    detailTimer = ambientTimer = 0;
    drawingFlight = false;
    useQuality(1);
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
    hideRoom();
    delete root.dataset.spaceReady;
    root.dataset.renderer = 'fallback';
    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    gl = graphics = null;
    contextLost = false;
    quality = 1;
    schedule();
  });
  addEventListener('pagehide', event=>{
    pause();
    if(!event.persisted){
      parkCanvas();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  });
  addEventListener('pageshow', invalidateLayout);
  select(['classic', 'space', 'form'].includes(root.dataset.theme) ? root.dataset.theme : 'classic', false);
  const routeParams=new URLSearchParams(location.search), world=routeParams.get('world');
  const stationReturn=routeParams.get('home')==='station'||['dusk','nine','midnight'].includes(world);
  const direct=Number(routeParams.get('lesson'));
  if(active&&stationReturn){
    history.scrollRestoration='manual';
    measureLayout();
    goToCourse(0,true,true);holdStation(true);
    const clean=new URL(location.href);clean.searchParams.delete('world');clean.searchParams.delete('home');clean.hash='';
    history.replaceState(null,'',clean);
  } else if(active&&Number.isInteger(direct)&&direct>=1&&direct<=5){
    history.scrollRestoration='manual';
    measureLayout();
    const index=entries.findIndex(entry=>entry.id===starLessonIds[direct-1]);
    goToCourse(index,true,true);
    if(direct>=2)entries[index]?.card.querySelector('.space-world-launch')?.click();
  }
  if (active && ['cell','comic','dragon','room'].includes(world)) {
    measureLayout();
    if (world==='cell') worldSequence?.open('old-5',true);
    else if (world==='dragon') worldSequence?.openDragon();
    else if (world==='room') worldSequence?.openRoom();
    else worldSequence?.openComic();
  }
})();
