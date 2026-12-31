import * as T from '../animal-run/vendor/three.module.min.js'

// Repaint only on resize so the lunar disk stays circular on phones and TVs.
export function nightSky(scene){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 scene.background=texture
 return aspect=>{
  const w=Math.round(900*aspect)
  if(canvas.width===w&&canvas.height===900)return
  canvas.width=w;canvas.height=900
  let seed=164
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const sky=g.createLinearGradient(0,0,0,490)
  for(const [p,c] of [[0,'#080f32'],[.34,'#263978'],[.6,'#8462a3'],[.78,'#f09c8e'],[1,'#595483']])sky.addColorStop(p,c)
  g.fillStyle=sky;g.fillRect(0,0,w,900)
  for(let i=0;i<w*.25;i++){
   g.fillStyle='rgba(217,239,255,'+(.12+.72*random())+')'
   const size=.6+1.6*random()
   g.fillRect(w*random(),300*random(),size,size)
  }
  const x=w*.545,y=111,r=Math.min(57,w*.095)
  const halo=g.createRadialGradient(x,y,0,x,y,r*3.8)
  halo.addColorStop(0,'#fff7dfe0');halo.addColorStop(.31,'#b5dbff66');halo.addColorStop(1,'#afdfff00')
  g.fillStyle=halo;g.fillRect(0,0,w,450)
  g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip()
  const moon=g.createLinearGradient(0,y-r,0,y+r)
  moon.addColorStop(0,'#fffde8');moon.addColorStop(1,'#ffd9ac')
  g.fillStyle=moon;g.fillRect(x-r,y-r,r*2,r*2)
  g.fillStyle='#ab7a660d'
  for(let i=0;i<65;i++){
   g.beginPath();g.arc(x+r*(random()*2-1),y+r*(random()*2-1),r*random()*.22,0,Math.PI*2);g.fill()
  }
  g.restore()
  for(let layer=0;layer<3;layer++){
   g.beginPath();g.moveTo(0,900)
   for(let a=0;a<w+5;a+=4){
    const b=a-w*.5+layer*156
    g.lineTo(a,295+layer*37+28*Math.sin(b*.015)+12*Math.sin(b*.042)+5*Math.sin(b*.104)-Math.abs(a/w-.5)*117+random()*4)
   }
   g.lineTo(w,900);g.closePath()
   g.fillStyle=['#76649a','#5a5085','#443d72'][layer];g.fill()
  }
  texture.needsUpdate=true
 }
}
