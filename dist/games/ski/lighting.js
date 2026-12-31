import * as T from '../animal-run/vendor/three.module.min.js'
export function snowSurface(){
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.69,metalness:0})
 material.userData.wet={value:0}
 material.onBeforeCompile=shader=>{
 shader.uniforms.wetSnow=material.userData.wet
 shader.fragmentShader='uniform float wetSnow;\n'+shader.fragmentShader
 shader.vertexShader='varying vec3 world;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n world=position;')
 shader.fragmentShader='varying vec3 world;\n'+` float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
`+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 p=world.xz;
 float d=distance(cameraPosition,world);
 float field=noise(p*.29)+.38*noise(p*1.1);
 float ridge=noise(p*vec2(1.7,5.6)+field*2.);
 float grain=hash(floor(p*68.));
 float variation=(ridge-.5)*.079+(grain-.5)*.047;
 float lightBand=smoothstep(.23,.77,noise(vec2(p.x*.12,(p.y+1.8*p.x)*.19))+.14*field);
 diffuseColor.rgb=mix(vec3(.32,.45,.68),vec3(.77,.81,.88),lightBand*.72)*(1.-.29*wetSnow)+variation;
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(.54+.18*ridge,.13+.2*ridge,wetSnow);
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=vec3(1.,.86,.65)*step(.996,grain)*.74*exp(-.12*d);
 `)
 }
 return material
}
export function flurries(scene){
 const points=new T.BufferGeometry(),data=new Float32Array(11500*3)
 for(let i=0;i<data.length;i++)data[i]=Math.random()
 points.setAttribute('position',new T.BufferAttribute(data,3))
 const uniforms={time:{value:0},pixels:{value:1},rain:{value:0},wind:{value:0}}
 const snow=new T.Points(points,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
 vertexShader:`uniform float time,pixels,rain,wind;varying float opacity;
 void main(){
 vec3 a=position*vec3(60.,17.,45.);
 a.x+=time*mix(1.,4.,rain)-2.5*cos(time*.76)-.48*cos(time*1.89)+sin(time*.8+a.z)*(1.-rain)*1.4;
 a.y-=time*mix(.65+position.x*1.1,14.+position.z*6.,rain);
 vec3 p=mod(a-cameraPosition,vec3(60.,17.,45.))-vec3(30.,5.,42.)+cameraPosition;
 vec4 view=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*view;
 gl_PointSize=clamp(pixels*mix(.018+.032*position.y,.36,rain)/max(1.,-view.z),1.,mix(8.,34.,rain));
 opacity=mix(.86,.47,rain)*smoothstep(1.,4.,-view.z)*(1.-smoothstep(19.,40.,-view.z));
 }`,fragmentShader:`varying float opacity;uniform float rain,wind;void main(){
 vec2 d=gl_PointCoord-.5;
 d.x=mix(d.x,(d.x-d.y*(.19+.08*wind))*9.,rain);
 gl_FragColor=vec4(.92,.97,1.,opacity*(1.-smoothstep(.04,.5,length(d))));}`}))
 snow.frustumCulled=false;scene.add(snow)
 const update=(t,h,mode,gust)=>{
 points.setDrawRange(0,mode===0?2400:Math.floor((mode===1?9500:7400)+1750*Math.sin(t*.41)))
 uniforms.rain.value=mode===2?1:0;uniforms.wind.value=gust;uniforms.time.value=t;uniforms.pixels.value=h}
 update.points=snow;return update
}
