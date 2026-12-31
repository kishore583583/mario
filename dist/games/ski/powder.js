import * as T from '../animal-run/vendor/three.module.min.js'
// Bake small lobes of shaded powder once. Each moving puff samples the texture at a different rotation.
export function powderMaterial(){
 const n=128,rgba=new Uint8Array(n*n*4)
 const lobes=Array.from({length:54},(_,i)=>{
  const a=i*2.4,r=Math.sqrt(i/54)*.74
  return [Math.cos(a)*r,Math.sin(a)*r,.39-.26*r+.1*Math.sin(i*13)]
 })
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1
  let density=0
  for(const [cx,cy,r] of lobes){
   const f=Math.max(0,1-((x-cx)**2+(y-cy)**2)/(r*r))
   density+=f*f
  }
  const grain=Math.random()*.14,lum=.85-.16*y+.07*x+grain
  rgba.set([Math.min(255,232*lum),Math.min(255,244*lum),Math.min(255,255*lum+9),Math.round(255*(1-Math.exp(-density*.56)))],4*(i+j*n))
 }
 const map=new T.DataTexture(rgba,n,n);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:1},puff:{value:map}},
 vertexShader:`uniform float scale;attribute float radius,opacity;varying float a;varying vec2 rot;varying float fine;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 float angle=position.z*41.+opacity*.8;
 rot=vec2(cos(angle),sin(angle));fine=1.-step(.16,radius);
 gl_PointSize=clamp(radius*scale/max(.1,-p.z),1.,235.);
 a=opacity*smoothstep(.65,2.65,-p.z);
 if(a<.003)gl_Position=vec4(2.,2.,2.,1.);
 }`,
 fragmentShader:`varying float a,fine;varying vec2 rot;uniform sampler2D puff;
 void main(){
 vec2 d=gl_PointCoord-.5;
 vec4 cloud=texture2D(puff,mat2(rot.x,rot.y,-rot.y,rot.x)*d+.5);
 float edge=1.-smoothstep(.37,.5,length(d));
 vec3 col=mix(vec3(.34,.48,.7),vec3(1.48,1.51,1.56),smoothstep(.50,1.,cloud.g-.24*d.y));
 gl_FragColor=vec4(mix(col,vec3(1.7),fine),a*edge*mix(cloud.a,1.,fine));
 }`})
}
