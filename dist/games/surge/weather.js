import * as T from '../animal-run/vendor/three.module.min.js'
import {height,path} from './play.js?v=64'

// Seamless value noise at three scales. Pack pore occlusion and roughness together.
export function relief(ctx,kind,rand){
 const N=512,size=N*N,raw=ctx.getImageData(0,0,N,N).data
 const h=new Float32Array(size),noise=new Float32Array(size)
 for(const grid of [4,16,64]){
  const values=Float32Array.from({length:grid*grid},rand)
  const get=(x,y)=>values[(x%grid)+(y%grid)*grid]
  for(let i=0;i<size;i++){
   const u=(i%N)*grid/N,v=(i>>9)*grid/N,x=u|0,y=v|0
   let a=u-x,b=v-y;a=a*a*(3-2*a);b=b*b*(3-2*b)
   noise[i]+=((get(x,y)*(1-a)+get(x+1,y)*a)*(1-b)+(get(x,y+1)*(1-a)+get(x+1,y+1)*a)*b)*(grid===4?.55:grid===16?.3:.15)
  }
 }
 const normal=new Uint8Array(size*4),packed=new Uint8Array(size*4)
 for(let i=0;i<size;i++)h[i]=raw[i*4+1]/255+noise[i]*.21
 for(let i=0;i<size;i++){
  const j=i*4,x=i%N
  const dx=(h[x?i-1:i+511]-h[x===511?i-511:i+1])*2.6
  const dy=(h[(i+512)%size]-h[(i+size-512)%size])*2.6
  const inv=127/Math.hypot(dx,dy,1)
  normal[j]=128+dx*inv;normal[j+1]=128+dy*inv;normal[j+2]=128+inv
  normal[j+3]=packed[j+3]=255
  packed[j]=Math.min(255,76+h[i]*275)
  packed[j+1]=kind==='road'?Math.max(39,Math.min(236,141+(noise[i]-.5)*550+Math.abs(dx)*68)):165+84*noise[i]
 }
 function texture(data){
  const map=new T.DataTexture(data,N,N)
  map.flipY=true;map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
  return map
 }
 const mask=texture(packed)
 return {normalMap:texture(normal),roughnessMap:mask,aoMap:mask,aoMapIntensity:.92}
}

// Mirror a reduced set of objects in the local tangent plane of the winding road.
export function pavement(road){
 const target=new T.WebGLRenderTarget(384,216),mirror=new T.PerspectiveCamera()
 const projection=new T.Matrix4(),amount={value:0}
 mirror.layers.set(1)
 road.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{wetMirror:{value:target.texture},wetProjection:{value:projection},wetness:amount})
  shader.fragmentShader='uniform sampler2D wetMirror; uniform mat4 wetProjection; uniform float wetness;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec4 pMirror=wetProjection*vec4(-vViewPosition,1.);
   vec2 uvMirror=.5+.5*pMirror.xy/max(.001,pMirror.w);
   uvMirror += normal.xy*vec2(.013,.021);
   float shine=wetness*(1.-smoothstep(.2,.76,roughnessFactor));
   vec3 reflected=texture2D(wetMirror,uvMirror).rgb;
   outgoingLight=mix(outgoingLight,reflected,shine*.42)+reflected*shine*.29;
   #include <opaque_fragment>`)
 }
 const normal=new T.Vector3(),point=new T.Vector3(),dir=new T.Vector3()
 return (renderer,scene,cam,s,stage,scale)=>{
  const resolution=scale>.75?24:12
  target.setSize(resolution*16,resolution*9)
  amount.value=stage===3?1:.32
  const center=s+4
  normal.set(0,1,(height(center+1)-height(center-1))*.5).normalize()
  point.set(0,height(center),-center)
  cam.updateMatrixWorld()
  mirror.position.copy(cam.position).sub(point).reflect(normal).add(point)
  mirror.up.copy(cam.up).reflect(normal)
  mirror.lookAt(cam.getWorldDirection(dir).reflect(normal).add(mirror.position))
  mirror.projectionMatrix.copy(cam.projectionMatrix)
  mirror.updateMatrixWorld()
  projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse).multiply(cam.matrixWorld)
  const bg=scene.background,auto=renderer.shadowMap.autoUpdate
  scene.background=scene.fog.color;renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
  renderer.shadowMap.autoUpdate=auto;scene.background=bg
 }
}

export function foliage(map,clock){
 const mat=new T.MeshStandardMaterial({map,alphaTest:.41,side:T.DoubleSide,roughness:.88})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.windTime=clock
  shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=instanceMatrix[3].z*.49+windTime*1.68;
   transformed.x+=uv.y*uv.y*(.019*sin(phase+uv.y*3.)+.008*sin(phase*2.4+uv.x*11.));
   transformed.y+=.005*uv.y*sin(phase*2.+uv.x*15.);
  `)
  // Approximate thin leaf scattering with a warm, wrapped backlight.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if NUM_DIR_LIGHTS > 0
    float transmit=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),3.);
    float wrapLight=clamp(.42-.58*dot(normal,directionalLights[0].direction),0.,1.);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.18)*(.21+wrapLight+transmit*.56);
   #endif
   #include <opaque_fragment>`)
 }
 return mat
}
export function leaves(batch){
 const shape=new T.Shape()
 shape.moveTo(0,-.6)
 for(const [x,y] of [[-.12,-.24],[-.52,-.12],[-.34,.04],[-.41,.33],[-.13,.2],[0,.63],[.13,.2],[.41,.33],[.34,.04],[.52,-.12],[.12,-.24],[0,-.6]])shape.lineTo(x,y)
 const draw=batch(new T.ShapeGeometry(shape),480,new T.MeshBasicMaterial({side:T.DoubleSide}))
 const palette=[0xf56a28,0xffac39,0xe33d26,0xd99342]
 return (p,t)=>{
  for(let j=Math.floor(p.s)-10;j<p.s+45;j++)for(let k=0;k<7;k++){
   const id=j*7+k,phase=id*4.231,f=(t*(.14+.036*Math.sin(phase))+Math.abs(Math.sin(phase*9)))%1
   const air=k<3,s=j+.55*Math.sin(phase+t*.8)*(air?1:0)
   const x=air?5*Math.sin(phase)+1.5*Math.sin(t*.88+phase)+f*1.4:(k%2?1:-1)*(3.36+.59*Math.cos(phase))
   if(!air&&p.level.holes.some(g=>s>=g.a&&s<g.b))continue
   const r=.1+.06*Math.abs(Math.cos(id))
   draw(path(s)+x,height(s)+(air?.06+(1-f)*7:.032),-s,r,r*1.4,r,palette[Math.abs(id)%4],air?phase+t*2.2:Math.PI/2+Math.atan((height(s+1)-height(s-1))/2),phase,air?t*3+phase:phase)
  }
 }
}
