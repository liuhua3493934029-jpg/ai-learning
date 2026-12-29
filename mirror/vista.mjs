import * as T from './vendor/three.module.js'
// Reuse the motionless sky and city only while the actual view remains fixed.
// During an orbit a single direct pass avoids rebuilding a full-screen target every frame.
export function vista(renderer,scene,camera,sky,terrace){
 const back=new T.Scene(),target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:false})
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,uniforms:{plate:{value:target.texture}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:'uniform sampler2D plate;varying vec2 st;void main(){gl_FragColor=texture2D(plate,st);}'
 }))
 layer.frustumCulled=false;layer.renderOrder=-90
 scene.add(layer)
 renderer.info.autoReset=false
 let previous,repeat=0,valid=false
 renderer.domElement.addEventListener('webglcontextrestored',()=>valid=false)
 function draw(key){
  renderer.info.reset()
  if(key!==previous){
   previous=key;valid=false;repeat=0
  }
  if(!valid&&++repeat===3){
   const canvas=renderer.domElement
   const density=Math.min(1,Math.sqrt(1050000/(canvas.width*canvas.height)))
   target.setSize(Math.floor(canvas.width*density),Math.floor(canvas.height*density))
   back.add(sky,terrace)
   renderer.setRenderTarget(target)
   renderer.render(back,camera)
   renderer.setRenderTarget(null)
   valid=true
  }
  layer.visible=valid
  if(!valid&&sky.parent!==scene)scene.add(sky,terrace)
  renderer.render(scene,camera)
 }
 draw.invalidate=()=>{previous=undefined;repeat=0;valid=false}
 return draw
}
