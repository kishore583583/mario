import * as T from '../animal-run/vendor/three.module.min.js'
// One depth-aware pass per viewport. Reuse the target so neither view samples the other.
export function compositor(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={colorTex:{value:target.texture},zTex:{value:target.depthTexture},pixel:{value:new T.Vector2()},strength:{value:1},weather:{value:0},clock:{value:0}}
 const shader=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 tc;
 uniform sampler2D colorTex,zTex;
 uniform vec2 pixel;
 uniform float strength,weather,clock;
 float depthAt(vec2 p){return 20./(250.-texture2D(zTex,p).r*249.92);}
 void main(){
 vec3 c=texture2D(colorTex,tc).rgb;
 float depth=depthAt(tc);
 float occlusion=0.;
 vec3 bloom=vec3(0.);
 vec3 local=c;
 for(int j=0;j<8;j++){
 float a=float(j)*2.39996;
 vec2 dir=vec2(cos(a),sin(a));
 float radius=1.3+float(j)*.92;
 vec3 sampleColor=texture2D(colorTex,tc+pixel*dir*radius*1.7).rgb;
 float lum=dot(sampleColor,vec3(.2126,.7152,.0722));
 bloom+=sampleColor*smoothstep(.78,1.42,lum);
 if(depth<42.){
 float delta=depth-depthAt(tc+pixel*dir*radius*clamp(7./depth,.5,1.4));
 occlusion+=smoothstep(.018,.13,delta)*(1.-smoothstep(.17,.65,delta));
 }
 if(j<4)local+=texture2D(colorTex,tc+pixel*dir*.82).rgb;
 }
 c=mix(c,local*.2,.29);
 c*=1.-.044*occlusion*strength;
 c+=bloom*.013*strength;
 if(weather>.5&&weather<1.5){
  float sky=smoothstep(130.,230.,depth);
  c*=mix(vec3(.96,1.,1.09),vec3(.46,.62,.89),sky);
  c*=1.-.11*smoothstep(.36,1.3,dot(c,vec3(.21,.72,.07)));
 }else if(weather>1.5){
  float grey=dot(c,vec3(.23,.67,.10));
  float rain=step(1.5,weather);
  vec3 haze=mix(vec3(.48,.63,.85),vec3(.16,.25,.4),rain);
  float mist=smoothstep(19.,138.,depth);
  vec3 cloud=mix(haze*.63,haze*1.3,clamp(1.-tc.y+.11*sin(tc.x*9.+clock*.23),0.,1.));
  c=mix(c,mix(c,vec3(grey),.57)*vec3(.71,.9,1.13),mist);
  c=mix(c,cloud,mist*(.51+.11*rain));
 }
 c*=1.-.26*dot(tc-.5,tc-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03
 return (scene,cam,i,w,h,budget,weather,t)=>{
 uniforms.weather.value=weather;uniforms.clock.value=t
 const k=renderer.getPixelRatio()*budget
 const W=Math.ceil(w*k),H=Math.ceil(h*k)
 target.setSize(W,H);uniforms.pixel.value.set(1/W,1/H)
 renderer.setRenderTarget(target);renderer.render(scene,cam)
 renderer.setRenderTarget(null);renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h)
 renderer.render(screen,camera)
 }
}
