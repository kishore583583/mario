import * as T from '../animal-run/vendor/three.module.min.js'
const ball=new T.SphereGeometry(1,16,12),unit=new T.Vector3(0,1,0),tube=new T.CylinderGeometry(1,1,1,9),mats=new Map()
export function makeBike(i){
 const root=new T.Group(),pivot=new T.Group()
 root.add(pivot);pivot.position.y=-.86
 const dark=0x102036,color=i?0x12c6cc:0xff4b0c,trim=i?0xf5f0c2:0xffc033,metal=0xabbbc8
 function shape(group,geo,c,x,y,z){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===metal?.26:.66,metalness:c===metal?.68:.03}))
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);group.add(m);return m
 }
 function blob(c,x,y,z,w,h,d){const m=shape(pivot,ball,c,x,y,z);m.scale.set(w,h,d);return m}
 function rod(group,c,r,a,b){
  const m=shape(group,tube,c,0,0,0)
  function pose(a,b){
   let from=new T.Vector3(...a),to=new T.Vector3(...b)
   m.position.lerpVectors(from,to,.5);m.scale.set(r,from.distanceTo(to),r);m.quaternion.setFromUnitVectors(unit,to.sub(from).normalize())
  }
  pose(a,b);return pose
 }
 const line=(...args)=>rod(pivot,...args)
 const wheels=[]
 for(let s of [-1,1]){
  const w=new T.Group();w.position.set(0,.365,.61*s);pivot.add(w);wheels.push(w)
  for(let [r,d,c] of [[.319,.05,0x10131a],[.281,.012,trim],[.106,.009,metal]])shape(w,new T.TorusGeometry(r,d,9,38),c,0,0,0).rotation.y=Math.PI/2
  for(let j=0;j<7;j++){let y=.28*Math.cos(j*.45),z=.28*Math.sin(j*.45);rod(w,metal,.004,[0,-y,-z],[0,y,z])}
  line(dark,.027,[.065*s,.36,.61],[0,.39,.04])
  line(color,.025,[.065*s,.36,.61],[0,.75,.17])
  line(trim,.034,[s*.073,.36,-.61],[s*.073,.73,-.49])
  line(metal,.022,[s*.073,.73,-.49],[s*.073,.9,-.44])
 }
 line(color,.052,[0,.39,.04],[0,.84,-.45]);line(color,.045,[0,.78,.18],[0,.85,-.45])
 line(dark,.031,[0,.38,.04],[0,.98,.24]);blob(dark,0,.975,.22,.093,.04,.177)
 line(dark,.031,[0,.8,-.46],[0,1.04,-.49]);line(dark,.02,[-.4,1.04,-.49],[.4,1.04,-.49])
 const torso=blob(color,0,1.284,-.065,.23,.391,.18);torso.rotation.x=-.81
 blob(dark,0,1.02,.16,.19,.125,.158)
 const pack=blob(dark,0,1.362,.035,.167,.257,.098);pack.rotation.x=-.81
 blob(trim,0,1.436,.075,.09,.017,.016)
 blob(dark,0,1.61,-.366,.174,.201,.198)
 blob(i?0x9753eb:trim,0,1.68,-.37,.194,.167,.218)
 blob(dark,0,1.658,-.38,.202,.035,.225)
 blob(color,0,1.757,-.509,.20,.031,.226)
 for(let k of [-1,1])blob(dark,k*.067,1.767,-.252,.028,.045,.092)
 // Maya's braid follows the helmet, trailing behind as the bike banks.
 const braid=new T.Group()
 if(i===1){
  braid.name='Maya braid'
  pivot.add(braid);braid.position.set(0,1.605,-.186)
  for(let j=0;j<10;j++){
   const r=.061-.0034*j
   const strand=shape(braid,ball,j===8?0x25e4db:j%2?0x512819:0x713821,(j%2-.5)*.035,-j*.025,j*.053)
   strand.scale.set(r,r*.96,r*1.46)
  }
  for(const side of [-1,1]){
   blob(0x54eee1,.147*side,1.694,-.231,.034,.046,.029)
   line(0x9659f5,.082,[side*.257,1.337,-.25],[side*.297,1.29,-.25])
  }
 }
 const legs=[]
 for(let s of [-1,1]){
  line(color,.081,[s*.165,1.45,-.25],[s*.36,1.22,-.25]);line(dark,.06,[s*.36,1.22,-.25],[s*.34,1.04,-.49])
  blob(dark,s*.34,1.04,-.49,.061,.07,.07)
  const hip=[s*.098,1.013,.15],knee=[s*.18,.74,-.16],foot=[s*.165,.42,.05]
  const thigh=line(dark,.099,hip,knee),shin=line(0x30465c,.079,knee,foot),crank=line(metal,.017,[0,.39,.04],foot)
  const pad=blob(dark,...knee,.10,.11,.105),shoe=blob(trim,...foot,.072,.053,.122)
  legs.push(a=>{
   foot[1]=.45+s*.135*Math.sin(a);foot[2]=.04+s*.135*Math.cos(a)
   knee[1]=.72+s*.085*Math.sin(a);knee[2]=-.16+s*.093*Math.cos(a)
   pad.position.set(...knee);shoe.position.set(...foot)
   thigh(hip,knee);shin(knee,foot);crank([0,.39,.04],foot)
  })
 }
 return {root,update(p){
  if(i===1){
   braid.rotation.y=-p.lean*.63+.10*Math.sin(p.time*7.4)
   braid.rotation.x=.32-.032*p.v+.12*Math.sin(p.time*9)+p.compression*1.45
  }
  for(const w of wheels)w.rotation.x=-p.roll;wheels[0].rotation.y=-p.steer*.95;wheels[0].position.y=p.compression*.24;wheels[1].position.y=p.compression*.16;pivot.position.y=-.86-p.compression*.22;for(const f of legs)f(p.air||p.brake>.1?0:p.spin*.32);torso.position.y=1.284-p.compression*.6-.055*Math.abs(p.lean)+.013*Math.sin(p.spin*.64)}}
}
