import * as T from '../animal-run/vendor/three.module.min.js'
const V=T.Vector3,up=new V(0,1,0),ball=new T.SphereGeometry(1,24,16),capsule=new T.CapsuleGeometry(.5,1,6,12),materials=new Map()
function mesh(o,c,g){
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===0x15263b?.34:.72,metalness:c===0x516377?.65:.035,emissive:c===0xffab2a?0x532305:c===0x62e4ec?0x093643:0}))
 let b=new T.Mesh(g,materials.get(c));b.castShadow=b.receiveShadow=true;o.add(b);return b
}
function oval(o,c,x,y,z,w,h,d){
 const b=mesh(o,c,ball);b.scale.set(w,h,d);b.position.set(x,y,z);return b
}
function link(o,c,r){
 const b=mesh(o,c,capsule)
 return (a,z)=>{b.position.lerpVectors(a,z,.5);b.quaternion.setFromUnitVectors(up,z.clone().sub(a).normalize());b.scale.set(2*r,a.distanceTo(z)*.65,2*r)}
}
export function rider(scene,i){
 const root=new T.Group(),body=new T.Group(),col=i?0x0084ae:0xdf3215,accent=i?0x62e4ec:0xffab2a,ink=0x15263b
 scene.add(root);root.add(body)
 const legs=[]
 for(let k of [-1,1]){
 const x=k*.176
 const shape=new T.Shape()
 shape.moveTo(-.047,-.89);shape.lineTo(-.047,.86);shape.quadraticCurveTo(0,1,.047,.86);shape.lineTo(.047,-.89);shape.quadraticCurveTo(0,-.95,-.047,-.89)
 const blade=new T.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:3,steps:1})
 blade.rotateX(-Math.PI/2);blade.computeVertexNormals()
 const ski=mesh(root,ink,blade);ski.position.set(x,.035,0)
 oval(root,col,x,.054,-.91,.06,.029,.185).rotation.x=.4
 oval(root,accent,x,.05,.77,.058,.014,.16)
 oval(root,ink,x,.16,-.018,.085,.147,.198)
 for(let y of [.18,.235])oval(root,accent,x,y,-.014,.091,.027,.12)
 const shin=link(root,0x223853,.091),thigh=link(root,ink,.107),knee=oval(root,0x223853,x,0,0,.099,.115,.104)
 const shoulder=link(body,col,.083),forearm=link(body,col,.076),glove=oval(body,ink,0,0,0,.068,.083,.086)
 const pole=link(body,0x516377,.011),tip=oval(body,ink,0,0,0,.045,.012,.046)
 legs.push((flex,turn,swing,air)=>{
 let kneePos=new V(x+turn*.112,.525-flex*.42,-.18-flex*.8)
 knee.position.copy(kneePos);shin(new V(x,.235,0),kneePos)
 thigh(kneePos,new V(k*.115+turn*.175,.88-flex,.03))
 const elbow=new V(k*(.32+air*.095),.21+air*.25,.04+swing*k)
 const hand=new V(k*(.39+air*.16),.11+air*.39+k*turn*.06,-.16+swing*k)
 shoulder(new V(k*.19,.46,0),elbow);forearm(elbow,hand);glove.position.copy(hand)
 tip.position.set(k*(.55+air*.39),-.73+flex+air*.41,.83-swing*k)
 pole(hand,tip.position)
 })
 }
 oval(body,ink,0,.02,0,.212,.135,.155)
 for(let j=0;j<6;j++)oval(body,j===4?accent:col,0,.1+j*.077,0,.204+j*.008,.104,.157+j*.005)
 oval(body,col,0,.525,.062,.247,.11,.171)
 oval(body,ink,0,.576,0,.147,.107,.143)
 oval(body,0xeab18c,0,.714,-.046,.147,.16,.155)
 oval(body,ink,0,.766,-.052,.173,.169,.184)
 oval(body,accent,0,.803,-.05,.176,.147,.183)
 oval(body,ink,0,.75,-.052,.182,.042,.196)
 oval(body,0xe8f0fa,0,.865,-.052,.026,.09,.157)
 for(let k of [-1,1])oval(body,ink,k*.154,.695,-.035,.031,.073,.068)
 // Contoured pack, piping and safety patch
 oval(body,ink,0,.31,.165,.162,.226,.077)
 oval(body,i?0x164862:0x542737,0,.296,.198,.139,.18,.064)
 oval(body,accent,0,.38,.254,.076,.012,.008)
 const shade=new T.Group();scene.add(shade)
 for(let j=1;j<=6;j++){
 let b=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x162754,opacity:.062,transparent:true,depthWrite:false}))
 b.scale.set(.18+j*.055,.38+j*.093,1);shade.add(b)
 }
 return {root,body,shade,cam:new T.PerspectiveCamera(59,1,.08,250),i,animate(p,t){
 let air=Math.min(1,p.lift),tuck=Math.min(1,p.tuck*5+(p.flip?air:0)),flex=.064+.115*tuck+.132*Math.abs(p.turn)+.15*air+.019*Math.sin(t*6+i)+.023*Math.sin(p.base*5)
 body.position.set(p.turn*.175,.88-flex,.035);body.rotation.set(-.28-flex*.54-.48*tuck,-p.yaw*.42,-p.turn*.41)
 legs.forEach(fn=>fn(flex,p.turn,.078*Math.sin(t*4+i)+p.turn*.12,air))
 shade.children.forEach(o=>o.material.opacity=.061/(1+p.lift))
 }}
}
