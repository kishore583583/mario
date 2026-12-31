import {coinField} from "./coins.js?v=59"
import {canal} from './canal.js?v=59'
import {lodges} from './lodge.js?v=59'
import {bankDistance,distance,onDeck,crossing,hole} from './crossings.js?v=59'
import {autumn} from './autumn.js?v=59'
import {forest} from './forest.js?v=57'
import {trailFX} from '../fx/trail.js?v=56'
import * as T from '../animal-run/vendor/three.module.min.js'
import {center,height,width,lengths} from './race.js?v=59'
import {makeBike} from './riders60.js'
export function engine(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true}),cam=new T.PerspectiveCamera(59,1,.08,200)
 r.toneMapping=T.ACESFilmicToneMapping;r.setScissorTest(true)
 const sky=new T.TextureLoader().load('ridge.png');sky.colorSpace=T.SRGBColorSpace
 const fx=trailFX(r,false)
 const bikes=[makeBike(0),makeBike(1)]
 let dispose=()=>{}
 return (l,events,n)=>{
 dispose();fx.reset()
 const scene=new T.Scene(),w=width(l),L=lengths[l],X=s=>center(s,l),Y=s=>height(s,l)
 scene.background=sky;scene.fog=new T.FogExp2(0xffc6a4,.013)
 const terrain=new T.Group();scene.add(terrain)
 const water=canal(r,scene,terrain,n,X,Y)
 dispose=()=>{water.dispose();terrain.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()})}
 let seed=887+l
 function rand(){return (seed=seed*16807%2147483647)/2147483647}
 scene.add(new T.HemisphereLight(0xffeee6,0x8276ae,1.6))
 for(const [c,p,x,y,z] of [[0xffbc7a,2.35,8,6,-12],[0xb4dfff,1,-4,4,2]]){
 const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)}
 function paint(size,f){
 const c=document.createElement('canvas');c.width=c.height=size;f(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex}
 const dirt=paint(512,(g,d)=>{
 g.fillStyle='#ece8e1';g.fillRect(0,0,d,d)
 for(let i=0;i<16000;i++){g.fillStyle=rand()<.65?'#461b1030':'#fffdf4a0';g.fillRect(rand()*d,rand()*d,rand()*3,rand()*5)}
 })
 dirt.wrapS=dirt.wrapT=T.RepeatWrapping;dirt.anisotropy=4
 const pos=[],uv=[],idx=[],col=[],offset=[-85,-32,-18,-10,-w-1,-w,-w+.4,-3,-2.7,-2,-1,0,1,2,2.7,3,w-.4,w,w+1,10,18,32,85]
 for(let s=-22;s<=L+170;s+=1){
 for(let j=0;j<offset.length;j++){
 const x=offset[j],a=Math.abs(x),d=Math.max(0,a-w),k=pos.length/3,b=k+offset.length
 pos.push(X(s)+x,onDeck(s)?Y(s)-(a<=w&&distance(s)>4?.095:2.4):Y(s)+d*(.095+.12*Math.sin(s*.09+x*.15)+rand()*.065),-s);uv.push(x/6,s/6)
 const color=new T.Color(d>0?(a>12?0x754b48:0x9a4623):a>=w?0x794330:a===2.7||a===1?0xbd7046:0xd48b56)
 const dapples=.5+.24*Math.sin(s*.83+x*.48)+.16*Math.cos(s*1.67+x)+.1*Math.cos(2.4*s-x*1.3)
 const shade=(.55+.52*dapples)*(1-.29*Math.min(1,a/w)**3)
 col.push(...color.multiplyScalar(shade*(.9+rand()*.2)).toArray())
 if(j<offset.length-1&&s<L+170)idx.push(k,k+1,b,b,k+1,b+1)
 }}
 const geo=new T.BufferGeometry()
 for(let [key,arr,size] of [['position',pos,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 geo.setIndex(idx);geo.computeVertexNormals()
 terrain.add(new T.Mesh(geo,new T.MeshStandardMaterial({map:dirt,vertexColors:true})))
 const leaves=autumn(terrain,X,Y,w)
 const birch=new T.Texture();birch.colorSpace=T.SRGBColorSpace
 const maple=new T.TextureLoader().load('fall-trees.webp',tex=>{birch.image=tex.image;birch.needsUpdate=true})
 maple.colorSpace=T.SRGBColorSpace
 maple.repeat.x=.584;birch.repeat.x=.414;birch.offset.x=.586
 const trees={maple,birch}
 const batches=[],groups=new Map(),box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,1),plane=new T.PlaneGeometry()
 function put(geom,c,x,y,z,a,b,d,rx=0,ry=0,rz=0){
 const chunk=Math.floor(-z/64),key=geom.id+"_"+c+"_"+chunk;if(!groups.has(key))groups.set(key,{chunk,c,geom,items:[]})
 const obj=new T.Object3D();obj.position.set(x,y,z);obj.scale.set(a,b,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();groups.get(key).items.push(obj.matrix)}
 forest(l,L,w,rand,({s,offset,rise,height:h,species,span,yaw,tilt})=>{
  if(bankDistance(s)<1||s>crossing(s)&&bankDistance(s)<15&&Math.abs(offset)<w+11)return
  // Lean into the trail from the base of the trunk.
  put(plane,species,X(s)+offset-h*.5*Math.sin(tilt),Y(s)+rise+h*.49,-s,span,h,1,0,yaw,tilt)
 })
 for(let s=-14;s<L+120;s+=1.5){
 for(let t of [-1,1]){
 if(bankDistance(s)<1)continue
 const d=rand()*16,x=X(s)+t*(w+3+d),y=Y(s)
 if(bankDistance(s)>15&&rand()<.26)put(rock,0x774442,x,y-1,-s,1+d*.17,.7+rand()*d*.46,2+rand()*3,rand()*.4,rand(),rand()*.2)
 const edge=X(s)+t*(w+.42)
 put(rock,0x965538,edge,y,-s,.38,.13+rand()*.18,.36,0,rand())
 if((s+14)%18===0){
 put(box,0x362437,edge,y+.8,-s,.065,1.6,.065)
 put(box,0xff5323,edge+t*.25,y+1.33,-s,.5,.38,.04)}
 }}
 for(let t of [-1,1])put(box,0x362437,X(L)+t*(w+.1),Y(L)+3,-L,.25,6,.25)
 for(let j=0;j<20;j++)for(let k=0;k<2;k++)put(box,(j+k)%2?0x101427:0xfffdec,X(L)-w+(j+.5)*w/10,Y(L)+5+k*w/10,-L,w/10,.56,.24)
 const coins=coinField(terrain,X,Y)
 const camp=lodges(terrain,L,w,X,Y,put,box,paint,rand,l)
 for(let {c,chunk,geom,items} of groups.values()){
 const mat=c===0xffc46d||c===0xff5820?new T.MeshBasicMaterial({color:c,toneMapped:false}):trees[c]?new T.MeshBasicMaterial({map:trees[c],alphaTest:.43,side:T.DoubleSide,toneMapped:false}):new T.MeshStandardMaterial({color:c})
 const m=new T.InstancedMesh(geom,mat,items.length);items.forEach((a,i)=>m.setMatrixAt(i,a));terrain.add(m);batches.push({chunk,m})}
 const slope=s=>Math.atan((Y(s+1)-Y(s-1))*.5),yaw=s=>-Math.atan((X(s+1)-X(s-1))*.5)
 const props=events.map(({s,x,kind,span})=>{
 const g=new T.Group();terrain.add(g);g.position.set(X(s)+x,Y(s),-s);g.rotation.set(slope(s),yaw(s),0,'YXZ')
 function part(c,x,y,z,a,b,d,angle=0,lit=false,geom=box){
 const m=new T.Mesh(geom,lit?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshStandardMaterial({color:c}))
 m.position.set(x,y,z);m.scale.set(a,b,d);m.rotation.x=angle;g.add(m);return m}
 if(kind==='boost'){
 part(0x005259,0,.045,0,span*2,.065,4.5)
 for(let j=-1;j<=1;j++)for(let t of [-1,1])part(0x61ffef,t*.65,.1,j*1.35,1.6,.05,.39,0,true).rotation.y=-t*.5
 }else if(kind==='ramp'){
 for(let j=0;j<9;j++)part(j%2?0x954523:0xc7814c,0,.77-j*.09,.21+j*.43,span*2,.15,.42,.2)
 for(let t of [-1,1])part(0xff9d19,t*1.68,.42,1.94,.12,.21,4,.21,true)
 }else if(kind==='star'){
 part(0xffbb22,0,1.38,0,1,1,1,0,true,new T.TorusGeometry(.84,.085,10,40))
 part(0xffec75,0,1.38,0,.43,.63,.23,0,true,new T.OctahedronGeometry())
 }else if(kind==='log'){
 part(0x572a1d,0,.32,0,1,span*2,1,0,false,new T.CylinderGeometry(.36,.34,1,18)).rotation.z=1.571
 for(let t of [-1,1]){
  part(0xe2ae69,t*span,.32,0,1,.042,1,0,false,new T.CylinderGeometry(.306,.306,1,20)).rotation.z=1.571
  part(0x64321c,t*1.32,.59,0,1,.46,1,0,false,new T.CylinderGeometry(.064,.107,1,9)).rotation.z=t*.78
 }
 for(let t of [-1,1])part(0xff5522,t*1.87,.32,0,1,.18,1,0,true,new T.CylinderGeometry(.38,.38,1,18)).rotation.z=1.571
 }else part(0x403446,0,.22,0,1.18,.78,.92,0,false,rock)
 return g})
 const soft=paint(64,g=>{let a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'white');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,64,64)})
 const shadows=bikes.slice(0,n).map(b=>{
 scene.add(b.root)
 const m=new T.Mesh(plane,new T.MeshBasicMaterial({map:soft,transparent:true,color:0x240e18,depthWrite:false}));terrain.add(m)
 const dust=Array.from({length:16},()=>{const d=new T.Sprite(new T.SpriteMaterial({color:0xffc588,map:soft,transparent:true,depthWrite:false}));terrain.add(d);return d})
 return {m,dust}})
 let lastTime=0,quality=n===2?.82:1,slow=0
 return players=>{
 const t=Math.max(...players.map(p=>p.time));const frameDt=t-lastTime;fx.step(frameDt);lastTime=t
 slow=Math.max(-90,Math.min(6,slow+(frameDt>.043?1:-1)))
 if(slow===6){quality=Math.max(.65,quality-.12);slow=0}
 if(slow===-90){quality=Math.min(1,quality+.06);slow=0}
 const scale=quality*Math.min(1.6,devicePixelRatio,Math.sqrt(2400000/(innerWidth*innerHeight)))
 let W=Math.floor(innerWidth*scale/n)*n,H=Math.floor(innerHeight*scale)
 if(canvas.width!==W||canvas.height!==H)r.setSize(W,H,false)
 players.forEach((p,i)=>{
 const {s,x,y}=p,b=bikes[i],{m,dust}=shadows[i],o=events[p.next],deck=o?.kind==='ramp'&&Math.abs(o.x-x)<o.span?Math.max(0,.85-(o.s-s)*.22):0
 b.root.position.set(X(s)+x,Y(s)+.86+y+deck-.75*(1-Math.cos(p.bank)),-s)
 b.root.rotation.set(slope(s)+p.pitch+p.angle+deck*.22,yaw(s)-Math.atan(p.vx/p.v),-p.bank,'YXZ');b.update(p)
 m.position.set(X(s)+x,Y(s)+.04,-s);m.scale.set(1.35,3.1,1);m.rotation.set(slope(s)-Math.PI/2,yaw(s),0,'YXZ');m.material.opacity=.8/(1+y)
 if(p.landings!==(p.seen||0)||p.hit>0&&!p.wasHit){
   fx.emit(X(s)+x,Y(s)+.12,-s+.45,.75+p.impact*.52);p.seen=p.landings
 }
 p.wasHit=p.hit>0
 dust.forEach((d,j)=>{
  const f=(p.time*1.9+j/16)%1,force=p.impact+p.slip*.85+Math.abs(p.lean)*.38
  const behind=.67+f*3.5
  d.position.set(X(s-behind)+x+Math.sin(j*83)*f*(.58+force)-p.vx*f*.24,Y(s-behind)+.12+f*(.53+force),-s+behind)
  d.scale.setScalar(.29+f*(.8+force));d.material.opacity=p.air||p.done||onDeck(s)?0:(1-f)*(.26+.34*force)*Math.min(1,p.v/9)
 })
 })
 cam.aspect=W/n/H;cam.updateProjectionMatrix()
 sky.repeat.x=Math.min(1,cam.aspect/2);sky.offset.x=(1-sky.repeat.x)*.5
 players.forEach(({s,x,y,i})=>{
 coins(players[i],t,L)
 camp(s,t)
 leaves(players[i],t,players)
 batches.forEach(({chunk,m})=>m.visible=chunk*64<s+97&&chunk*64+64>s-18)
 props.forEach((m,j)=>m.visible=events[j].s>s-4&&events[j].s<s+100)
 players.forEach(q=>bikes[q.i].root.visible=q.i===i||Math.abs(q.x-x)>1||q.s>s+2)
 const p=players[i]
 const blend=Math.max(0,Math.min(1,(21-bankDistance(s))/21))
 const reveal=blend*blend*(3-2*blend),lift=3.05*reveal
 const back=4.9+reveal*(cam.aspect<1?4.2:2.35)
 cam.position.set(X(s-back)+x*.74,Y(s)+2.65+lift+y*.53-p.compression*.56+p.hit*.12*Math.sin(p.time*62),-s+back)
 cam.lookAt(X(s+7)+x*.76,Y(s)+.64+y*.5,-s-7)
 water.view(cam,s,i,t)
 r.setViewport(i*W/n,0,W/n,H);r.setScissor(i*W/n,0,W/n,H);r.render(scene,cam);fx.draw(cam)})
 }
 }
}
