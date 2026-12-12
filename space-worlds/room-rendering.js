/* Room-specific lighting and edge resolve. Both render tiers use the same geometry and artwork. */
const spaceRoomRendering=(()=>{
  function vertexLighting(T,camera,room) {
    const uniforms={
      roomHemisphere:{value:new T.Vector3()},
      roomSky:{value:new T.Color()},
      roomGround:{value:new T.Color()},
      roomSunDirection:{value:new T.Vector3()},
      roomSunColor:{value:new T.Color()},
      roomFillDirection:{value:new T.Vector3()},
      roomFillColor:{value:new T.Color()},
      roomPortalPosition:{value:new T.Vector3()},
      roomPortalColor:{value:new T.Color()},
      roomPortalStrength:{value:0}
    };
    const roomToView=new T.Matrix4();

    function material(options) {
      const surface=new T.MeshBasicMaterial(options);
      surface.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader=`
          uniform vec3 roomHemisphere, roomSky, roomGround;
          uniform vec3 roomSunDirection, roomSunColor, roomFillDirection, roomFillColor;
          varying vec3 roomFrontLight, roomSurface, roomNormal;
          #ifdef DOUBLE_SIDED
            varying vec3 roomBackLight;
          #endif
          vec3 roomIrradiance(vec3 n) {
            return (mix(roomGround,roomSky,.5+.5*dot(n,roomHemisphere)) +
              roomSunColor*max(dot(n,roomSunDirection),0.) +
              roomFillColor*max(dot(n,roomFillDirection),0.)) * .31830988618;
          }
        `+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          roomSurface = mvPosition.xyz;
          roomNormal = normalize(normalMatrix * normal);
          #ifdef FLIP_SIDED
            roomNormal *= -1.;
          #endif
          roomFrontLight = roomIrradiance(roomNormal);
          #ifdef DOUBLE_SIDED
            roomBackLight = roomIrradiance(-roomNormal);
          #endif
        `);
        shader.fragmentShader=`
          uniform vec3 roomPortalPosition, roomPortalColor;
          uniform float roomPortalStrength;
          varying vec3 roomFrontLight, roomSurface, roomNormal;
          #ifdef DOUBLE_SIDED
            varying vec3 roomBackLight;
          #endif
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 incident = roomFrontLight;
          #ifdef DOUBLE_SIDED
            incident = gl_FrontFacing ? roomFrontLight : roomBackLight;
          #endif
          if (roomPortalStrength > 0.) {
            vec3 toPortal = roomPortalPosition - roomSurface;
            float distanceSq = dot(toPortal,toPortal);
            if (distanceSq < 36.) {
              vec3 n = normalize(roomNormal);
              #ifdef DOUBLE_SIDED
                n *= gl_FrontFacing ? 1. : -1.;
              #endif
              float d = sqrt(max(distanceSq,.0001));
              float falloff = max(1. - distanceSq*distanceSq/1296., 0.);
              float energy = falloff*falloff/max(pow(d,1.9),.01);
              incident += .31830988618 * roomPortalStrength * roomPortalColor *
                energy * max(dot(n,toPortal/d),0.);
            }
          }
          outgoingLight *= incident;
          #include <opaque_fragment>
        `);
      };
      return surface;
    }

    function update(ambient,sun,fill,portal) {
      roomToView.multiplyMatrices(camera.matrixWorldInverse,room.matrixWorld);
      uniforms.roomHemisphere.value.set(0,1,0).transformDirection(roomToView);
      uniforms.roomSky.value.copy(ambient.color).multiplyScalar(ambient.intensity);
      uniforms.roomGround.value.copy(ambient.groundColor).multiplyScalar(ambient.intensity);
      uniforms.roomSunDirection.value.copy(sun.position).sub(sun.target.position).transformDirection(roomToView);
      uniforms.roomSunColor.value.copy(sun.color).multiplyScalar(sun.intensity);
      uniforms.roomFillDirection.value.copy(fill.position).sub(fill.target.position).transformDirection(roomToView);
      uniforms.roomFillColor.value.copy(fill.color).multiplyScalar(fill.intensity);
      uniforms.roomPortalStrength.value=portal.intensity;
      if(portal.intensity>0) {
        uniforms.roomPortalPosition.value.copy(portal.position).applyMatrix4(roomToView);
        uniforms.roomPortalColor.value.copy(portal.color);
      }
    }

    return {material,update};
  }

  function edgeResolve(T,renderer) {
    const screen=new T.Scene(), camera=new T.Camera();
    const sourceOrigin=new T.Vector2(), pixel=new T.Vector2(1,1);
    const data=new T.BufferGeometry();
    data.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    const filter=new T.ShaderMaterial({
      depthTest:false,depthWrite:false,toneMapped:false,
      extensions:{derivatives:true},
      uniforms:{image:{value:null},texel:{value:pixel}},
      vertexShader:`
        varying vec2 uvFrame;
        void main() {
          uvFrame = position.xy*.5+.5;
          gl_Position = vec4(position.xy,0.,1.);
        }
      `,
      fragmentShader:`
        uniform sampler2D image;
        uniform vec2 texel;
        varying vec2 uvFrame;
        const vec3 luminance = vec3(.299,.587,.114);
        void main() {
          vec3 center = texture2D(image,uvFrame).rgb;
          float middle = dot(center,luminance);
          vec2 gradient = vec2(dFdx(middle),dFdy(middle));
          float contrast = abs(gradient.x)+abs(gradient.y);
          if (contrast > max(.055,middle*.13)) {
            vec2 edge = vec2(-gradient.y,gradient.x);
            vec2 span = edge/max(max(abs(edge.x),abs(edge.y)),.001) * texel * .92;
            vec3 along = (texture2D(image,uvFrame-span).rgb + texture2D(image,uvFrame+span).rgb) * .5;
            center = mix(center,along,.71);
          }
          // The copied framebuffer already uses the display color space.
          gl_FragColor = vec4(center,1.);
        }
      `
    });
    const triangle=new T.Mesh(data,filter);
    triangle.frustumCulled=false;
    screen.add(triangle);
    let image;

    function resize(width,height) {
      if(image?.image.width===width && image.image.height===height) return;
      image?.dispose();
      image=new T.FramebufferTexture(width,height);
      filter.uniforms.image.value=image;
      pixel.set(1/width,1/height);
    }

    function draw() {
      renderer.copyFramebufferToTexture(sourceOrigin,image);
      const clear=renderer.autoClear;
      renderer.autoClear=false;
      renderer.render(screen,camera);
      renderer.autoClear=clear;
    }

    function dispose() {
      image?.dispose();
      filter.dispose();
      data.dispose();
    }

    return {resize,draw,dispose};
  }

  return {vertexLighting,edgeResolve};
})();
