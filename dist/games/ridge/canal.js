import * as T from '../animal-run/vendor/three.module.min.js'
import {crossing,half} from './crossings.js?v=59'

// A low resolution mirrored view per rider. Only update it near a crossing.
// Project in world space so a cached reflection stays attached to the bank.
export function canal(r,scene,terrain,n,X,Y){
 const cam=new T.PerspectiveCamera(),focus=new T.Vector3()
 const targets=Array.from({length:n},()=>({
  rt:new T.WebGLRenderTarget(n===1?384:240,192),
  matrix:new T.Matrix4(),last:-100,zone:-1
 }))
 const u={clock:{value:0},reflected:{value:null},mirror:{value:new T.Matrix4()}}
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:`
 varying vec3 world;
 void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,fragmentShader:`
 uniform sampler2D reflected;
 uniform float clock;
 uniform mat4 mirror;
 varying vec3 world;
 void main(){
  vec2 p=world.xz;
  float t=clock;
  float a=sin(12.*p.y+2.1*t+sin(p.x*2.+t))*.48+sin(24.*p.y-1.3*t+p.x*2.3)*.24+sin(6.*p.x+p.y*35.+t*3.)*.16;
  float b=sin(p.y*4.+t+sin(p.x*1.5-t))*.55+cos(14.*p.x+5.*p.y-t)*.24;
  vec4 v=mirror*vec4(world,1.);
  vec2 uv=.5+.5*v.xy/v.w+vec2(b*.007,a*.022);
  vec3 sky=texture2D(reflected,clamp(uv,vec2(.003),vec2(.997))).rgb;
  vec3 eye=normalize(cameraPosition-world);
  float fresnel=pow(1.-abs(eye.y),3.);
  vec3 c=mix(vec3(.022,.21,.24)+a*.042,sky,.33+.56*fresnel);
  c+=vec3(1.,.72,.36)*smoothstep(.62,.85,a)*smoothstep(.05,.62,b)*1.45;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 const water=new T.Mesh(new T.PlaneGeometry(98,30),mat)
 water.rotation.x=-Math.PI/2;terrain.add(water)
 function view(camera,s,i,t){
  const z=crossing(s+14),h=Y(z)-.69,cache=targets[i]
  water.visible=false
  if(z-s>81||s-z>half(z)+6)return
  water.scale.y=(half(z)+1)/15
  water.position.set(X(z),h,-z)
  if(cache.zone!==z||t-cache.last>(n===2?.155:.094)||cam.aspect!==camera.aspect){
   cam.fov=camera.fov+12;cam.aspect=camera.aspect;cam.near=.1;cam.far=132
   cam.updateProjectionMatrix()
   cam.position.copy(camera.position);cam.position.y=2*h-cam.position.y
   camera.getWorldDirection(focus);focus.y*=-1;focus.add(cam.position)
   cam.up.set(0,-1,0);cam.lookAt(focus);cam.updateMatrixWorld()
   cache.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   const bg=scene.background,flip=bg.repeat.y,offset=bg.offset.y
   bg.repeat.y=-1;bg.offset.y=1
   r.setRenderTarget(cache.rt);r.render(scene,cam);r.setRenderTarget(null)
   bg.repeat.y=flip;bg.offset.y=offset
   cache.zone=z;cache.last=t
  }
  u.clock.value=t;u.reflected.value=cache.rt.texture;u.mirror.value=cache.matrix
  water.visible=true
 }
 return {view,dispose(){targets.forEach(o=>o.rt.dispose())}}
}
