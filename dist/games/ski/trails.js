import * as T from '../animal-run/vendor/three.module.min.js'
// Each section shares the previous section's edge. A gap is left during airtime.
export function trails(scene,ground){
 const count=1000,geo=new T.BufferGeometry(),verts=new Float32Array(count*12),uv=[],indices=[]
 for(let i=0;i<count;i++){
  const j=i*4
  uv.push(0,0,1,0,0,1,1,1)
  indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 geo.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{wet:{value:0}},
 vertexShader:`varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float u;uniform float wet;
 void main(){
 float line=smoothstep(.57,.78,u);
 float a=smoothstep(0.,.22,u)*(1.-smoothstep(.78,1.,u));
 vec3 ice=mix(vec3(.31,.41,.57),vec3(.08,.17,.28),wet);
 gl_FragColor=vec4(mix(ice,vec3(1.32,1.34,1.4),line),a*(.56+.22*wet));
 }`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=-1;scene.add(mesh)
 // Low irregular banks and displaced clods on the outside edge.
 const bank=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.93,color:0xe2efff}),1200)
 bank.receiveShadow=true;bank.frustumCulled=false;scene.add(bank)
 const obj=new T.Object3D()
 let head=0
 function scatter(p,s,side){
  const force=Math.abs(p.turn),rnd=Math.random
  const num=1+Math.floor(6*force)
  for(let j=0;j<num;j++){
   const r=j===0?.041+force*.042:.009+.038*rnd()
   const off=side*(.29+.07*force+(j?rnd()**2*(.17+force*.64):0))
   const x=p.x+off*Math.cos(p.yaw),z=s-off*Math.sin(p.yaw)-.17*rnd()
   obj.position.set(x,ground(x,z)+.017,-z)
   obj.scale.set(r*1.13,r*(.46+rnd()*.55),j===0?.18:r*1.42)
   obj.rotation.set(.27*rnd(),-p.yaw,.51*rnd())
   obj.updateMatrix();bank.setMatrixAt(head,obj.matrix)
   head=(head+1)%1200;bank.count=Math.min(1200,bank.count+1)
  }
  bank.instanceMatrix.needsUpdate=true
 }
 const prev=new Map()
 let cursor=0,length=0
 function reset(){bank.count=head=0;cursor=length=0;prev.clear();geo.setDrawRange(0,0)}
 reset()
 return {reset,step(p,s,wet){
  mat.uniforms.wet.value=wet?1:0
  if(p.lift){prev.delete(p.i);return}
  const before=prev.get(p.i)
  if(before&&s-before.s<.085)return
  const yaw=p.yaw,edges=[]
  if(!wet&&Math.abs(p.turn)>.08)scatter(p,s,-Math.sign(p.turn))
  for(let side of [-1,1]){
   const width=.088+.065*Math.abs(p.turn)+.018*p.powder
   const edge=[]
   for(let q of [-1,1]){
    const off=.18*side+width*q,x=p.x+off*Math.cos(yaw),z=s-off*Math.sin(yaw)
    edge.push(x,ground(x,z)+.041,-z)
   }
   if(before&&s-before.s<1.3){
    verts.set(before.edges[edges.length],cursor*12);verts.set(edge,cursor*12+6)
    cursor=(cursor+1)%count;length=Math.min(count,length+1)
   }
   edges.push(edge)
  }
  prev.set(p.i,{s,edges});geo.setDrawRange(0,length*6);geo.attributes.position.needsUpdate=true
 }}
}
