import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
const V=T.Vector3,PI=Math.PI
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export async function build(canvas,animals,quality,colors){
 const r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 r.shadowMap.enabled=quality!==2;r.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.2,130),mirror=camera.clone()
 const sun=new T.DirectionalLight(0xffedc7,2.7);sun.position.set(-12,18,-10);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:65});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;scene.add(sun,new T.HemisphereLight(0xe3f8ff,0xe0ae89,1.3))
 const sky=texture(512,256,(g,w,h)=>{let grad=g.createLinearGradient(0,0,0,256);['#3275af','#79cde3','#ffdfaa','#ffbf76','#64676e'].forEach((c,i)=>grad.addColorStop([0,.33,.49,.55,1][i],c));g.fillStyle=grad;g.fillRect(0,0,w,h)})
 sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;scene.background=sky;scene.environmentIntensity=.62
 scene.fog=new T.Fog(0xffdbaa,19,85)
 const root=new T.Group();scene.add(root)
 let n=animals.length,edge=6.5,seed=33
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const std=(color,extra={})=>new T.MeshStandardMaterial({color,...extra})
 function mesh(g,m,x=0,y=0,z=0,parent=scene){let a=new T.Mesh(g,m);a.position.set(x,y,z);a.receiveShadow=true;parent.add(a);return a}
 const grain=texture(256,256,g=>{for(let i=0;i<65536;i++){let a=106+rand()*43;g.fillStyle='rgb('+a+','+a+',245)';g.fillRect(i%256,i>>8,1,1)}})
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,18)
 const road=mesh(new T.PlaneGeometry(13,108),std(0x414e5a,{normalMap:grain,roughness:.81}),0,0,-40);road.rotation.x=-PI/2
 let tiles={},dummy=new T.Object3D(),box=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,1)
 function put(x,y,z,w,h,d,c,type='box',tilt=0){(tiles[type]??=[]).push([x,y,z,w,h,d,c,tilt])}
 const paints=[0xe89874,0xf2c691,0x54a9a1,0x8196bc,0xcf6f67,0xf6d6aa]
 for(let s of [-1,1]){
 put(8*s,.08,-40,3,.16,110,0xdac8ae);put(6.52*s,.11,-40,.18,.23,110,0xffebce)
 for(let j=0;j<16;j++){
 let z=6-j*6,h=5+Math.floor(rand()*4)*2,c=paints[Math.floor(rand()*6)]
 put(12*s,h/2,z,5.7,h,5.94,c);put(12*s,h,z,6,.35,6,0xffeacc);put(s*15,h+2,z,5,5,5,0x627788)
 for(let y=4;y<h;y+=2)for(let k=-1;k<=1;k++){put(s*9.1,y,z+1.65*k,.15,1.25,1.04,0x244557);put(s*9,y-.68,z+1.65*k,.32,.11,1.28,0xffe6c2)}
 put(9.06*s,1.48,z,.16,2.5,5.3,0x204356)
 for(let k=-3;k<=3;k++)put(s*8.55,2.95,z+k*.76,1.35,.17,.76,k%2?0xfff3d9:c,'box',s*.19)
 for(let k of [-2,0,2])put(8.92*s,1.52,z+k,.12,2.5,.1,0xfbbf65,'light')
 if(j%2===0){
 put(7.42*s,2.1,z,.34,4.2,.34,0x624b38)
 for(let k=0;k<7;k++)put(s*7.42+rand()*2-1,4+rand()*2,z+rand()*3-1.5,1.2+rand(),1.1+rand(),1.4,[0x2a7459,0x67a44f,0xa2c958][k%3],'tree')
 }else{
 put(7*s,2.5,z,.13,5,.13,0x254254);put(6.5*s,5,z,1.14,.12,.14,0x254254);put(6*s,4.9,z,.55,.14,.38,0xffdd93,'light')
 put(7.65*s,.45,z+1.5,1.1,.55,2,0x995c47);put(7.65*s,.97,z+1.5,.68,.47,1.15,0x78a64c,'tree')
 }
 }
 }
 for(let [key,v] of Object.entries(tiles)){
 let m=std(0xffffff,key==='light'?{emissive:0xffac52,emissiveIntensity:2.1}:{})
 let ins=new T.InstancedMesh(key==='tree'?leaf:box,m,v.length)
 v.forEach(([x,y,z,w,h,d,c,t],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.z=t;dummy.updateMatrix();ins.setMatrixAt(i,dummy.matrix);ins.setColorAt(i,new T.Color(c))})
 ins.castShadow=key==='tree';ins.receiveShadow=true;ins.frustumCulled=false;root.add(ins)
 }
 const dash=texture(16,128,g=>{g.fillStyle='white';g.fillRect(0,0,16,65)});dash.wrapT=T.RepeatWrapping;dash.repeat.y=22
 const lines=Array.from({length:3},()=>{let m=mesh(new T.PlaneGeometry(.075,100),std(0xffefbf,{map:dash,alphaTest:.5}),0,.018,-40);m.rotation.x=-PI/2;return m})
 const shade=texture(64,64,g=>{let a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#000a');a.addColorStop(1,'#0000');g.fillStyle=a;g.fillRect(0,0,64,64)})
 const loader=new GLTFLoader()
 const runners=await Promise.all(animals.map(async(name,i)=>{
 const asset=await loader.loadAsync('models/'+name+'.glb'),a=asset.scene,holder=new T.Group()
 scene.add(holder);holder.add(a)
 let bounds=new T.Box3().setFromObject(a),size=bounds.getSize(new V()),scale=Math.min(1.75/size.y,2.35/size.x,3.2/size.z)
 a.scale.multiplyScalar(scale);a.position.copy(bounds.getCenter(new V())).multiplyScalar(-scale);a.position.y=-bounds.min.y*scale
 holder.rotation.y=PI
 let morph
 if(name==='fox'){
 const data=new Float32Array(await (await fetch('models/stride.bin')).arrayBuffer())
 a.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count*6===data.length){o.geometry.morphAttributes.position=[0,1].map(j=>new T.BufferAttribute(data.slice(j*data.length/2,(j+1)*data.length/2),3));o.updateMorphTargets();morph=o}})
 }
 a.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}})
 let mixer=new T.AnimationMixer(a),clip=asset.animations.find(c=>c.name==='Run')
 if(clip)mixer.clipAction(clip).play()
 const shadow=mesh(new T.PlaneGeometry(2.3,3.25),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.035,0);shadow.rotation.x=-PI/2
 const marker=mesh(new T.RingGeometry(.94,1,40),new T.MeshBasicMaterial({color:colors[i]}),0,.05,0);marker.rotation.x=-PI/2
 return {holder,mixer,morph,shadow,marker}
 }))
 const rings=new T.TorusGeometry(.42,.122,8,22),ball=new T.OctahedronGeometry(.62),gold=std(0xffcf38,{metalness:.45,roughness:.21,emissive:0xfa8300,emissiveIntensity:.83})
 const kinds=['coin','coin','coin','Magnet','gate','coin','coin','Shield','block','coin','2×','coin','block','coin','coin','block']
 const labels={}
 for(const k of ['Shield','Magnet','2×']){
 const t=texture(128,128,g=>{g.fillStyle='#102d41';g.beginPath();g.arc(64,64,55,0,2*PI);g.fill();g.fillStyle='white';g.font='bold 60px system-ui';g.textAlign='center';g.fillText(k==='2×'?k:k[0],64,85)})
 labels[k]=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false})
 }
 const items=[]
 for(let i=0;i<n;i++)kinds.forEach((k,j)=>{
 let a
 if(k==='block'||k==='gate'){
 a=mesh(box,std(k==='gate'?0x337aff:0xeb462c));a.scale.set(2.35,.74,.42)
 for(let l=-2;l<=2;l++){let stripe=mesh(box,std(0xfff2c2),l*.19,0,.52,a);stripe.scale.set(.07,.98,.08);stripe.rotation.z=-.18}
 }else a=mesh(k==='coin'?rings:ball,k==='coin'?gold:std({Magnet:0xff4eab,Shield:0x27e0ff,'2×':0x9b68ff}[k],{emissive:0x482580}))
 if(labels[k]){let icon=new T.Sprite(labels[k]);icon.position.y=.94;icon.scale.setScalar(1.05);a.add(icon)}
 a.castShadow=true;items.push({a,i,j,k})
 })
 const drops=new T.BufferGeometry(),coords=new Float32Array(1200*3)
 for(let i=0;i<coords.length;i++)coords[i]=rand()
 drops.setAttribute('position',new T.BufferAttribute(coords,3))
 let uniforms={time:{value:0},wet:{value:0}}
 let particles=new T.Points(drops,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
 uniform float time,wet;void main(){vec3 p=position;p.y=fract(p.y-time*mix(.09,1.24,wet))*10.;p.x=fract(p.x+time*.062)*22.-11.;p.z=fract(p.z+time*.15)*36.-29.;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(55./max(1.,-v.z),2.,13.);}`,
 fragmentShader:`uniform float wet;void main(){vec2 p=gl_PointCoord-.5;if(abs(p.x+p.y*.16)>mix(.42,.09,wet))discard;gl_FragColor=mix(vec4(.96,.64,.13,.83),vec4(.62,.86,1.,.55),wet);}`}))
 particles.frustumCulled=false;scene.add(particles)
 const hdr=r.extensions.has('EXT_color_buffer_float')&&quality!==2
 const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType}),reflection=new T.WebGLRenderTarget(384,216)
 const post=new T.Scene(),pcam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={frame:{value:target.texture},refl:{value:reflection.texture},px:{value:new T.Vector2()},wet:uniforms.wet,clock:uniforms.time,q:{value:quality===2?0:1}}
 const filter=new T.ShaderMaterial({uniforms:u,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 uniform sampler2D frame,refl;uniform vec2 px;uniform float wet,clock,q;varying vec2 v;
 void main(){vec2 d=v-.5;vec3 c=texture2D(frame,v).rgb;float edge=smoothstep(.32,.68,length(d));
 vec2 sun=vec2(.63,.78);float dist=length((v-sun)*vec2(1.6,1.));
 if(q>.5){
 vec3 glow=vec3(0.);float shaft=0.;
 for(int i=1;i<=6;i++){float a=float(i);vec2 off=vec2(cos(a*2.4),sin(a*2.4))*a*px*1.85;
 glow+=max(texture2D(frame,v+off).rgb-vec3(1.05),0.);
 shaft+=smoothstep(.75,1.25,texture2D(frame,mix(v,sun,a*.13)).r);
 }
 c+=glow*.049+vec3(1.,.78,.42)*shaft*.035*(1.-wet)*exp(-dist*3.);
 c=mix(c,texture2D(frame,v-d*.018).rgb,.22*edge);
 float road=(1.-smoothstep(.15,.47,v.y))*(1.-smoothstep(.13,.46,abs(d.x)*.77+v.y*.36));
 c+=texture2D(refl,vec2(v.x,1.-v.y+sin(v.y*630.+clock*4.)*.003)).rgb*wet*road*.19;
 }
 c+=vec3(1.,.68,.27)*exp(-dist*12.)*(1.-wet);
 c*=mix(vec3(1.05,1.01,.95),vec3(.69,.83,1.),wet)*(1.-edge*.21);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}`})
 mesh(new T.PlaneGeometry(2,2),filter,0,0,0,post)
 let ratio=quality===2?.8:quality===1?1.65:1.25,frames=0,slow=0
 function resize(){
 const w=innerWidth,h=innerHeight
 r.setPixelRatio(Math.min(devicePixelRatio,ratio,1600/w));r.setSize(w,h,false)
 target.setSize(canvas.width,canvas.height);u.px.value.set(1/canvas.width,1/canvas.height)
 camera.aspect=w/h;camera.position.set(0,5.1,Math.max(8,3.2*n/(w/h)));camera.lookAt(0,1,-7);camera.updateProjectionMatrix()
 mirror.copy(camera);mirror.position.y*=-1;mirror.lookAt(0,-1,-7)
 }
 function trim(count){n=count;const gap=Math.min(3.1,11.8/n)
 runners.forEach(({holder,shadow,marker},i)=>{for(let a of [holder,shadow,marker]){a.position.x=(i-(n-1)/2)*gap;a.visible=i<n}})
 lines.forEach((a,i)=>{a.visible=i<n-1;a.position.x=(i+1-n/2)*gap})
 items.forEach(o=>{o.base=o.a.position.x=runners[o.i].holder.position.x})
 }
 trim(n);resize()
 function reset(){for(let o of items){o.at=14+o.j*5.6;o.a.visible=o.i<n;o.hit=false}}
 function draw(d,dt,ds,weather,pick){
 const time=uniforms.time.value+=dt
 const wet=uniforms.wet.value=weather===3?1:weather===0?Math.max(0,Math.min(1,Math.sin(time*.13-1)*2)):0
 particles.visible=weather!==1;drops.setDrawRange(0,wet>.4?1200:100)
 sun.intensity=2.65-wet*1.9;scene.backgroundIntensity=1-wet*.48
 scene.fog.color.setRGB(.98-wet*.6,.77-wet*.29,.57+wet*.05)
 root.position.z=d%12;dash.offset.y=-d*.22;grain.offset.y=-d*.1667
 for(let i=0;i<n;i++){let o=runners[i];const runner=ds[i]
 o.base=(i-(n-1)/2)*Math.min(3.1,11.8/n)
 o.holder.position.x=o.shadow.position.x=o.marker.position.x=o.base+runner.x
 o.holder.scale.y+=((runner.duck>0?.43:1)-o.holder.scale.y)*Math.min(1,dt*20)
 o.marker.material.opacity=runner.dash>0?.95:.56
 o.marker.material.transparent=true
 o.marker.scale.setScalar(runner.dash>0?1.26:1)
 o.mixer.update(dt*(runner.dash>0?1.8:1.16));o.holder.position.y=ds[i].y
 if(o.morph){let wave=Math.sin(d*1.95);o.morph.morphTargetInfluences[0]=Math.max(0,wave);o.morph.morphTargetInfluences[1]=Math.max(0,-wave);o.holder.position.y+=Math.abs(wave)*.09}}
 for(let o of items){
 if(o.i>=n)continue
 const a=o.a,k=o.k,p=ds[o.i]
 if(d-o.at>6){o.at+=kinds.length*5.6;o.hit=false;a.visible=true}
 if(o.hit)continue
 const z=d-o.at;a.position.z=z
 const offset=k==='coin'&&o.j%4===2?(o.j%8===2?-.77:.77):0;a.position.x=o.base+offset
 a.position.y=k==='gate'?1.52:k==='block'?.4:k==='coin'&&o.j%4===1?2.42:1.02
 if(k!=='block'&&k!=='gate')a.rotation.y=Math.sin(time*3+o.j)*.89
 const magnet=p.power==='Magnet'&&k==='coin'
 if(z>1.3){o.hit=true;a.visible=false;continue}
 if((!offset||magnet||Math.abs(p.x-offset)<.54)&&z>=(magnet?-4:(k==='block'||k==='gate')?-.42:-1.15)&&(k!=='coin'||magnet||Math.abs(a.position.y-(p.y+.98))<1.32)){pick(o.i,k);a.visible=false;o.hit=true}
 }
 frames++;if(quality===0&&frames<100&&dt>.035)slow++
 if(frames===90&&slow>30){ratio=.83;u.q.value=0;resize()}
 if(wet>.01&&u.q.value&&frames%2===0){road.visible=false;r.setRenderTarget(reflection);r.render(scene,mirror);road.visible=true}
 r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);r.render(post,pcam)
 }
 function dispose(){for(let s of [scene,post])s.traverse(a=>{a.geometry?.dispose();a.material?.map?.dispose();a.material?.dispose();a.skeleton?.dispose();if(a.isInstancedMesh)a.dispose()});sky.dispose();grain.dispose();reflection.dispose();target.dispose();r.dispose()}
 return {draw,reset,trim,resize,dispose}
}
