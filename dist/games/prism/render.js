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
const skies=['eclipse','jade'].map(name=>{const img=new Image();img.src='./'+name+'.webp';return img})
const bot=paint(400,400,drone)
function vista(w,h,jade){
 return paint(w,h,c=>{
  c.fillStyle=grad(c,0,h*.56,'#040722',jade?'#064451':'#362478',jade?'#ffb484':'#ff87ac');c.fillRect(0,0,w,h)
  for(let i=0;i<490;i++)circle(c,(i*353.6)%w,(i*i*3.54)%(h*.5),i%4*.44,'#daedff99')
  const x=w*.55,y=h*.265,r=h*.156
  fog(c,x,y,r*2.5,jade?'#ffce68':'#ff63df')
  circle(c,x,y,r+3,'#ffe1b8');circle(c,x,y,r,grad(c,y-r,y+r,jade?'#fffbd5':'#080921',jade?'#ff8a68':'#48255e'))
  for(let j=0;j<4;j++){
   const base=h*(.44+j*.045)
   for(let i=0;i<70;i++){
    const X=i*w/65,Y=base-(.3+.7*Math.abs(sin(i*71+j)))*Math.abs(X/w-.5)*h*.65
    const a=['#785888','#413a70','#25284f','#111631'][j]
    if(jade){c.fillStyle=a;c.fillRect(X,Y,w*.022,base-Y);c.fillStyle='#5afae055';c.fillRect(X,Y,3,base-Y)}
    else{poly(c,a,[X-w*.12,base],[X,Y],[X+w*.08,base]);poly(c,'#f2a9eb40',[X,Y],[X+w*.08,base],[X+w*.023,base])}
   }
  }
  c.fillStyle=grad(c,h*.46,h,'#aa79cf','#1a224c','#05081e');c.fillRect(0,h*.46,w,h*.54)
 })
}
export function renderer(bg,fx){
 const c=bg.getContext('2d'),g=fx.getContext('2d')
 let w,h,m,sky,jade,burst=[],flash=0
 function effect(b,type,i){
  if(type==='miss')flash=.38
  const col=type==='shield'?'#ffb943':type==='miss'?'#ff426a':colors[i]
  for(let k=0;k<39;k++){
   const v=.13+Math.random()*.76
   burst.push({x:b.p.x*w,y:b.p.y*h,dx:cos(k*2.4)*m*v,dy:sin(k*2.4)*m*v,life:.19+Math.random()*.45,col:k%3?col:'#ffedba'})
  }
 }
 function draw(r,swords,dt){
  const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(1250000/(innerWidth*innerHeight)))
  const W=Math.round(innerWidth*scale),H=Math.round(innerHeight*scale)
  if(w!==W||h!==H||r.world!==jade){
   w=bg.width=fx.width=W;h=bg.height=fx.height=H;m=Math.min(w,h);jade=r.world;sky=vista(w,h,jade);burst=[]
  }
  const t=r.clock,accent=jade?'#45ffca':'#68e6ff'
  const img=skies[jade]
  if(img.naturalWidth){
   const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)
   const width=img.naturalWidth*scale,height=img.naturalHeight*scale
   c.drawImage(img,(w-width)*.5,(h-height)*.48,width,height)
  }else c.drawImage(sky,0,0)
  g.clearRect(0,0,w,h)
  const proj=(x,y,z)=>[w*.5+x*w/z,h*.46+y*h/z]
  // Perspective causeway and moving buttresses
  poly(c,grad(c,h*.46,h,'#67559b','#171936','#070919'),proj(-3,2,190),proj(3,2,190),proj(3,2,2),proj(-3,2,2))
  for(let i=20;i>=0;i--){
   const z=3+i*4-(t*11%4)
   if(z<1)continue
   line(c,proj(-3,2,z),proj(3,2,z),h*.009/z,'#91acff99')
   for(const side of [-1,1]){
    const a=side*3.38,b=side*4.94,Y=jade?.86:1.35
    poly(c,'#0c1031',proj(a,2,z),proj(a,Y,z),proj(b,Y,z),proj(b,2,z))
    poly(c,'#363464',proj(a,2,z),proj(a,Y,z),proj(a,Y,z+1),proj(a,2,z+1))
    line(c,proj(a,1.6,z),proj(a,Y,z),h*.05/z,accent)
    line(c,proj(side*3.7,Y+.22,z),proj(side*4.3,Y+.22,z),h*.066/z,'#ffbb7c')
    if(z<18)fog(c,...proj(a,Y,z),h*.49/z,accent+'88')
    for(const lane of [1.3,2.8,3])line(c,proj(side*lane,2,z),proj(side*lane,2,z+3.8),h*(lane===3?.13:.026)/z,lane===3?accent:'#7b7ef4')
   }
  }
  fog(c,w*.5,h*.46,m*.25,jade?'#ffba8277':'#c09bff77')
  for(const b of [...r.bots].reverse()){
   const x=w*b.p.x,y=h*b.p.y,R=m*b.size
   fog(c,x,y,R*1.9,'#ff703544')
   c.save();c.translate(x,y);c.rotate(.22*sin(t*3+b.i))
   c.drawImage(bot,-1.47*R,-1.47*R,2.94*R,2.94*R)
   if(b.heavy||b.u>.53){
    c.strokeStyle=b.heavy?'#ffb43d':b.u>.92?'#ff394f':'#80fff4';c.lineWidth=Math.max(2,R*.037)
    for(let j=0;j<4;j++){const a=j*1.57+t;c.beginPath();c.arc(0,0,R*1.22,a,a+(b.heavy?1.48:.51));c.stroke()}
   }
   if(b.hurt>0)fog(c,0,0,R*2,'#fff6de')
   c.restore()
  }
  g.lineCap='round';g.globalCompositeOperation='lighter'
  for(const [i,s] of swords.entries()){
   const a=[s.base.x*w,s.base.y*h],b=[s.tip.x*w,s.tip.y*h],col=colors[i]
   s.trail.push([a,b,t]);s.trail=s.trail.filter(p=>t-p[2]<.145).slice(-14)
   for(const [u,v,k] of s.trail)line(g,u,v,m*.023,col+'16')
   fog(g,a[0],a[1],m*.23,col+'88')
   for(const [width,alpha] of [[.095,'13'],[.064,'27'],[.039,'48'],[.023,'cc']])line(g,a,b,m*width,col+alpha)
   line(g,a,b,m*.011,'white');fog(g,...b,m*.065,col+'aa')
   g.globalCompositeOperation='source-over'
   const hilt=[a[0]+(b[0]-a[0])*.14,a[1]+(b[1]-a[1])*.14]
   line(g,a,hilt,m*.034,'#11152b');line(g,a,hilt,m*.017,'#8998b1');circle(g,...hilt,m*.016,col)
   g.globalCompositeOperation='lighter'
  }
  for(const p of burst){
   p.life-=dt;p.dy+=dt*m*1.15;p.x+=dt*p.dx;p.y+=dt*p.dy
   g.globalAlpha=Math.min(1,Math.max(0,p.life*5));line(g,[p.x,p.y],[p.x-p.dx*.026,p.y-p.dy*.026],m*.004,p.col)
  }
  g.globalAlpha=1;burst=burst.filter(p=>p.life>0)
  if(flash>0){g.fillStyle='rgba(255,20,44,'+flash+')';g.fillRect(0,0,w,h);flash-=dt*1.6}
 }
 return {draw,effect}
}
