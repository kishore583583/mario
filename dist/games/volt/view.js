import {guns} from './combat.js'
const tau=Math.PI*2,{sin,cos}=Math
export const colors=['#21bfff','#ff284e']
function fog(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function poly(c,col,...pts){
 c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p)
 c.closePath();c.fillStyle=col;c.fill()
}
function line(c,a,b,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
}
function circle(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function paint(w,h,fn){
 const a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'));return a
}
function grad(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,h)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function drone(c){
 c.translate(200,200)
 const shell=grad(c,-85,73,'#ffffff','#96b0cd','#354465','#090d21','#586488')
 const dark='#081027'
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  poly(c,dark,[40,-36],[150,-112],[124,43],[42,88])
  poly(c,shell,[50,-33],[125,-79],[151,-57],[116,36],[47,56])
  c.save();c.translate(117,-18);c.scale(.74,1)
  for(const [r,col] of [[68,shell],[56,dark],[49,'#ff6336'],[44,dark],[24,shell],[14,dark]])circle(c,0,0,r,col)
  for(let j=0;j<12;j++){c.rotate(tau/12);poly(c,'#405571',[24,0],[41,5],[41,13],[24,4])}
  c.restore()
  poly(c,shell,[19,40],[90,24],[112,69],[58,98],[27,75])
  line(c,[74,58],[98,51],6,'#ff6030')
  c.restore()
 }
 circle(c,0,0,89,shell);circle(c,0,-2,75,dark)
 for(let i=0;i<24;i++){c.rotate(tau/24);line(c,[0,63],[0,70],4,i%3?'#476086':'#ffa654')}
 circle(c,0,0,54,'#ff6534');circle(c,0,0,49,dark)
 circle(c,0,0,38,grad(c,-32,35,'#ff9973','#6e1234','#fc471e'))
 fog(c,0,0,83,'#ff3104ed');circle(c,0,0,21,'#fff2ba');circle(c,-9,-13,9,'white')
 poly(c,shell,[-83,-42],[-57,-91],[42,-106],[82,-50],[45,-63],[-26,-61])
 line(c,[-47,-77],[35,-85],5,'#203253')
}
const sprite=paint(400,400,drone)
const skies=['city','reactor'].map(name=>{const img=new Image();img.src='./'+name+'.webp';return img})
const team=['#49faff','#ff637e']
const styles=[
 // Width, barrel spacing, barrel count, cooling vents, shell.
 [1,0,1,5,'#ccecff'],[1.24,31,2,3,'#ffbd6c'],[.73,0,1,7,'#e8d6f9'],[1,33,2,4,'#aa92ff'],
 [1.35,0,1,3,'#fb7545'],[.84,44,2,6,'#a5cb5d'],[1,0,1,5,'#b7f2ff'],[1.16,35,3,4,'#ffd66c']
]
function weapon(c,p,x,y,angle,scale,t){
 const k=p.id,col=guns[k].color,[width,gap,n,vents,shell]=styles[k]
 const steel=grad(c,0,210,'#9eabc8','#34415a','#101628','#465573'),ink='#090d1b'
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale*width,scale)
 c.translate(0,Math.sin(p.swap/.2*Math.PI)*125+p.flash*(k===4?36:14))
 for(let j=0;j<n;j++){
  c.save();c.translate(gap*(j-(n-1)/2),0)
  const R=n>1?13:k===4?30:22
  poly(c,ink,[-R,0],[R,0],[R+14,132],[-R-14,132])
  poly(c,steel,[-R*.8,3],[R*.8,3],[R,106],[-R,106])
  for(let i=0;i<5;i++){
   const z=7+i*15
   c.fillStyle=ink;c.fillRect(-R-2,z,R*2+4,8)
   c.fillStyle=i%2===0||k===3?col:'#7986a2';c.fillRect(-R,z+2,R*2,3)
  }
  if(k===3||k===6)fog(c,0,24,63,col+'99')
  c.restore()
 }
 const y0=k===2?116:72
 poly(c,ink,[-35,y0-20],[35,y0-20],[73,171],[117,485],[-117,485],[-73,171])
 poly(c,steel,[-29,y0-15],[29,y0-15],[56,180],[75,410],[-75,410],[-56,180])
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  poly(c,shell,[30,y0],[45,y0+10],[74,162],[93,342],[66,298],[52,155])
  poly(c,'#1a243a',[45,y0+10],[67,y0+30],[108,310],[93,342],[74,162])
  line(c,[53,154],[73,300],5,col)
  poly(c,'#252e43',[14,190],[42,180],[66,322],[30,357])
  for(let j=0;j<vents;j++)line(c,[23+j*2,205+j*15],[45+j*2,199+j*15],7,ink)
  for(const [a,b] of [[55,135],[72,253],[41,301]]){circle(c,a,b,4,ink);circle(c,a,b,2,'#8897b2')}
  c.restore()
 }
 for(let j=0;j<5;j++)line(c,[-28-j*2,y0+8+j*10],[28+j*2,y0+8+j*10],6,ink)
 if(k===2||k===4||k===3){
  for(const [R,v] of [[45,ink],[41,shell],[36,'#1b2440'],[29,ink],[23,col],[18,'#0b1224']])circle(c,0,140,R,v)
  fog(c,0,140,26,col);circle(c,0,140,4,'white')
 }else{
  poly(c,ink,[-32,122],[32,122],[39,160],[-39,160])
  c.fillStyle=col;c.fillRect(-24,134,48*p.ammo[k]/guns[k].cap,10)
 }
 if(k===6||k===7)for(let i=0;i<3;i++)circle(c,(i-1)*19,186,6,col)
 c.fillStyle=ink;c.fillRect(-12,196,24,153)
 for(let i=0;i<9;i++){c.fillStyle=col;c.fillRect(-6,205+i*14,12,7)}
 if(p.flash){
  c.globalCompositeOperation='lighter';c.globalAlpha=p.flash
  fog(c,0,4,110,col);fog(c,0,0,56,'#ffffff')
  for(let j=0;j<6;j++){
   c.rotate(tau/6+t*.01)
   poly(c,col+'c0',[-12,0],[0,-(j%2?65:113)],[12,0])
  }
 }
 c.restore()
}
function enemy(c,b,t,w,h,m){
 const R=b.size*m,x=b.p.x*w,y=b.p.y*h,col=b.ice?'#70edff':b.boss?'#ff3ea2':b.heavy?'#ffc056':'#ff6531'
 c.save();c.translate(x,y);c.rotate(.16*sin(t*3+b.i))
 fog(c,0,0,R*1.7,col+'66')
 for(const side of [-1,1]){
  c.save();c.scale(side,1);c.scale(R,R)
  if(b.boss||b.heavy){
   const r=b.boss?1.63:1.17
   poly(c,'#121833',[.35,-.1],[r,-.9],[r*.92,.41],[.43,.56])
   poly(c,'#6b7596',[.58,-.17],[r,-.9],[r*.92,-.31],[.49,.22])
   line(c,[r*.72,-.3],[r*.92,-.53],.075,col)
   circle(c,r*.8,.18,.24,'#121423');circle(c,r*.8,.18,.14,col)
  }
  fog(c,.85,.36,.34,'#40cfff')
  c.restore()
 }
 c.drawImage(sprite,-R*1.38,-R*1.38,2.76*R,2.76*R)
 if(b.ice||b.flash>0||b.boss)fog(c,0,0,R*1.24,b.flash>0?'#ffffff':col+'a0')
 c.restore()
 c.fillStyle='#080d21';c.fillRect(x-R,y-R*1.02,R*2,5)
 c.fillStyle=col;c.fillRect(x-R,y-R*1.02,R*2*b.hp/b.max,4)
}
function beam(c,a,b,k,col,m){
 const W=m*[.004,.005,.019,.006,.023,.005,.012,.008][k]
 const path=[a]
 for(let j=1;j<10;j++){
  const f=j/10,s=k===3?(Math.random()-.5)*m*.081:k===7?sin(f*Math.PI)*m*.085:0
  path.push([a[0]+(b[0]-a[0])*f+s*.5,a[1]+(b[1]-a[1])*f-s])
 }
 path.push(b)
 for(const [size,shade] of [[W*4,col+'32'],[W*1.7,col+'ad'],[W*.55,'white']]){
  c.lineWidth=size;c.strokeStyle=shade;c.beginPath();c.moveTo(...a)
  for(const z of path)c.lineTo(...z)
  c.stroke()
 }
}
export function renderer(scene,canvas){
 const c=scene.getContext('2d'),g=canvas.getContext('2d')
 let shots=[],bits=[],rings=[],t=0,flash=0
 function reset(){shots=[];bits=[];rings=[];flash=0}
 function effect(type,b){
  if(type==='shot'){
   shots.push({...b,age:0,ttl:[.085,.13,.24,.18,.2,.105,.115,.22][b.k]})
   if(b.k===4)rings.push({p:b.ends[0]||b.aim,size:.225,age:0,col:guns[4].color})
   return
  }
  if(type==='breach')flash=.38
  const kill=type==='kill',col=type==='breach'?'#ff3458':guns[b.k].color
  if(kill)rings.push({p:b.p,size:b.size*1.85,age:0,col})
  for(let j=0;j<(kill?b.boss?92:40:7);j++){
   const a=Math.random()*tau,v=.08+Math.random()*(kill?.76:.43)
   bits.push({p:b.p,age:0,dx:v*cos(a),dy:v*sin(a),life:(kill?.58:.22)*(.4+Math.random()),col:j%3?col:'#ffdb89',metal:kill&&j%5===0})
  }
 }
 function draw(r,dt){
  t+=dt
  const scale=Math.min(devicePixelRatio,1.55,Math.sqrt(1450000/(innerWidth*innerHeight)))
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale),m=Math.min(w,h)
  if(scene.width!==w||scene.height!==h){scene.width=canvas.width=w;scene.height=canvas.height=h}
  const img=skies[r.world]
  if(img.naturalWidth){
   const k=Math.max(w/img.naturalWidth,h/img.naturalHeight)*1.045
   c.drawImage(img,(w-img.naturalWidth*k)*.5+sin(t*.46)*w*.011,(h-img.naturalHeight*k)*.5+cos(t*.7)*h*.008,img.naturalWidth*k,img.naturalHeight*k)
  }
  c.fillStyle='#03072442';c.fillRect(0,0,w,h)
  for(let j=0;j<95;j++){
   const x=w*((j*.618+1+t*.018)%1),y=h*((j*.419+t*(.45+j%4*.23))%1)
   if(r.world)circle(c,x,h-y,1+j%3,'#ffad6388')
   else line(c,[x,y],[x-3,y+h*.024],1.2,'#9edcfc63')
  }
  for(const b of [...r.bots].reverse())enemy(c,b,t,w,h,m)
  const xy=p=>[p.x*w,p.y*h]
  const origins=r.players.map(p=>{
   const side=r.n===1?.72:p.i?.82:.18
   const x=w*(side*.7+p.x*.3),y=h*(.62+p.y*.145)+m*.005*sin(t*3)
   const angle=Math.atan2(p.x*w-x,Math.max(.28*h,y-p.y*h))
   return {x,y,angle:Math.max(-.82,Math.min(.82,angle))}
  })
  g.clearRect(0,0,w,h);g.lineCap='round';g.globalCompositeOperation='lighter'
  for(const s of shots){
   const o=origins[s.player],a=[o.x,o.y],col=guns[s.k].color
   g.globalAlpha=Math.max(0,1-s.age/s.ttl)
   const targets=s.ends.length?s.ends:[s.aim]
   for(const [j,p] of targets.entries()){
    const b=xy(p)
    if(s.k===1)for(let k=-3;k<=3;k++)beam(g,a,[b[0]+k*m*.034,b[1]+sin(k*4)*m*.061],1,col,m)
    else if(s.k===5)for(const side of [-1,1])beam(g,[a[0]+side*m*.036,a[1]],b,5,col,m)
    else beam(g,s.k===3&&j?xy(targets[j-1]):a,b,s.k,col,m)
    fog(g,...b,m*(s.k===4?.15:.067),col)
   }
   s.age+=dt
  }
  shots=shots.filter(s=>s.age<s.ttl)
  for(const o of rings){
   const [x,y]=xy(o.p),f=o.age/.39
   g.globalAlpha=1-f;g.strokeStyle=o.col;g.lineWidth=m*.007
   g.beginPath();g.arc(x,y,m*o.size*Math.sqrt(f),0,tau);g.stroke()
   fog(g,x,y,o.size*m,o.col+'b0');o.age+=dt
  }
  rings=rings.filter(o=>o.age<.39)
  for(const b of bits){
   const f=b.age,x=b.p.x*w+m*b.dx*f,y=b.p.y*h+m*(b.dy*f+.59*f*f)
   g.globalAlpha=1-f/b.life
   if(b.metal){
    g.save();g.translate(x,y);g.rotate(f*12);g.globalCompositeOperation='source-over'
    poly(g,'#8899b9',[-m*.012,0],[0,-m*.016],[m*.018,0],[0,m*.013]);g.restore()
   }else line(g,[x,y],[x-m*b.dx*.04,y-m*b.dy*.04],m*.0035,b.col)
   b.age+=dt
  }
  bits=bits.filter(b=>b.age<b.life);g.globalAlpha=1;g.globalCompositeOperation='source-over'
  for(const p of r.players){
   const o=origins[p.i]
   weapon(g,p,o.x,o.y,o.angle,m*(r.n===1?.00116:.001),t)
  }
  for(const p of r.players){
   const [x,y]=xy(p),R=m*(.025+p.flash*.012),color=team[p.i]
   g.save();g.translate(x,y)
   for(const [size,col] of [[5,'#04071ba0'],[2.4,color]]){
    g.strokeStyle=col;g.lineWidth=size
    g.beginPath();g.arc(0,0,R,0,tau);g.stroke()
    for(let k=0;k<4;k++){line(g,[R*.7,0],[R*1.4,0],size,col);g.rotate(tau/4)}
   }
   circle(g,0,0,3,'white');g.restore()
  }
  if(flash>0){g.fillStyle='rgba(250,25,72,'+flash+')';g.fillRect(0,0,w,h);flash-=dt*1.6}
 }
 return {draw,effect,reset}
}
