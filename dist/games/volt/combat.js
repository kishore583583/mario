// Name, color, time between shots, damage, aim tolerance, magazine, trait.
export const guns=[
 ['Pulse SMG','#36eeff',.089,1,.04,36,'Rapid fire'],
 ['Scatter','#ffb448',.52,5,.125,7,'Wide spread'],
 ['Rail Lance','#ff4eaa',.67,9,.033,6,'Piercing beam'],
 ['Arc Coil','#bb88ff',.36,3,.068,12,'Chain lightning'],
 ['Nova Cannon','#ff6542',.74,7,.052,5,'Blast radius'],
 ['Twin Comet','#aaff5d',.16,2,.048,24,'Dual bolts'],
 ['Cryo Ray','#83bbff',.11,1,.058,32,'Freezes targets'],
 ['Swarm','#ffe460',.43,3,.108,10,'Homing volley']
].map(([name,color,delay,damage,range,cap,trait])=>({name,color,delay,damage,range,cap,trait}))

export function match(n,world,loadout=[0,3]){
 const players=Array.from({length:n},(_,i)=>({
  i,x:n===1?.5:i?.74:.26,y:.46,id:loadout[i],score:0,ammo:guns.map(g=>g.cap),
  reload:guns.map(()=>0),cool:0,flash:0,swap:0,seen:0,down:false,pointer:null
 }))
 return {players,n,world,t:0,wave:1,sent:0,total:n===1?10:14,next:.6,life:8,combo:0,bots:[],over:false}
}
export function change(p,id=(p.id+1)%guns.length){
 if(id===p.id||!guns[id])return
 p.id=id;p.swap=.2;p.cool=Math.max(p.cool,.16);p.flash=0
}
export function fire(r,p,sx,sy,emit){
 const k=p.id,g=guns[k]
 if(p.cool>0||p.reload[k]>0||!p.ammo[k])return
 p.cool=g.delay;p.flash=1
 if(--p.ammo[k]===0)p.reload[k]=.94
 const dist=(a,b)=>Math.hypot((a.x-b.x)*sx,(a.y-b.y)*sy)
 const near=r.bots.filter(b=>!b.dead&&b.u>.08).sort((a,b)=>dist(p,a.p)-dist(p,b.p))
 const hits=near.filter(b=>dist(p,b.p)<=b.size+g.range)
 const first=hits[0],targets=first?[first]:[]
 if(k===1||k===2)targets.push(...hits.slice(1))
 if(k===7)targets.push(...near.filter(b=>first&&b!==first&&dist(p,b.p)<.32).slice(0,2))
 if(k===3&&first)for(let j=0;j<3;j++){
  const from=targets.at(-1)
  const next=near.find(b=>!targets.includes(b)&&dist(from.p,b.p)<.43)
  if(!next)break
  targets.push(next)
 }
 const center=first?.p||p
 if(k===4)targets.push(...near.filter(b=>b!==first&&dist(center,b.p)<.225+b.size))
 emit('shot',{player:p.i,k,aim:{x:p.x,y:p.y},ends:targets.map(b=>({...b.p}))})
 for(const b of targets){
  const crit=dist(p,b.p)<b.size*.42
  b.hp-=g.damage+(crit?1:0);b.flash=.09
  if(k===6)b.ice=.68
  if(b.hp<=0){
   b.dead=true;p.score+=(b.boss?800:100)+Math.min(r.combo++,12)*10+(crit?25:0)
  }
  emit(b.dead?'kill':'hit',{p:{...b.p},size:b.size,player:p.i,k,boss:b.boss,crit})
 }
}
export function step(r,dt,sx,sy,emit){
 if(r.over)return
 r.t+=dt
 if(r.sent<r.total&&r.t>=r.next){
  const i=r.sent++,boss=i===r.total-1,heavy=!boss&&i%4===3
  const hp=boss?(20+r.wave*6)*r.n:heavy?7+r.wave:2+r.wave
  r.bots.push({i,boss,heavy,hp,max:hp,u:0,flash:0,ice:0,
   x:boss?.5:r.n===2?.17+i%2*.46+(i*17%21)/95:.16+(i*19%29)/42,
   y:boss?.39:.19+((i*11+r.wave*3)%17)/38})
  r.next=r.t+(1.32-r.wave*.14-r.world*.11)/(r.n===2?1.37:1)+(i===r.total-2?1:0)
 }
 for(const b of r.bots){
  b.ice=Math.max(0,b.ice-dt);b.flash=Math.max(0,b.flash-dt)
  b.u+=dt*(b.ice?.22:1)/(b.boss?8.8:5.9-r.wave*.52-r.world*.4)
  const f=Math.min(1,b.u*2.5),phase=b.u*8+b.i
  b.p={x:.5+(b.x-.5)*f+Math.sin(phase)*(b.boss?.17:.062)*f,y:.45+(b.y-.45)*f+Math.cos(phase*1.4)*.048*f}
  b.size=(.026+.081*b.u**1.6)*(b.boss?1.86:b.heavy?1.22:1)
 }
 for(const p of r.players){
  p.cool=Math.max(0,p.cool-dt);p.flash=Math.max(0,p.flash-dt*9);p.swap=Math.max(0,p.swap-dt)
  p.reload.forEach((left,i)=>{if(left>0&&!(p.reload[i]=Math.max(0,left-dt)))p.ammo[i]=guns[i].cap})
  if(p.down||p.tap)fire(r,p,sx,sy,emit)
  p.tap=false
 }
 for(const b of r.bots)if(!b.dead&&b.u>=1){
  b.dead=true;r.combo=0;r.life=Math.max(0,r.life-(b.boss?4:1));emit('breach',b)
 }
 r.bots=r.bots.filter(b=>!b.dead)
 if(!r.life){r.over=true;return}
 if(r.sent===r.total&&!r.bots.length){
  if(r.wave===3)r.over=true
  else{r.wave++;r.next=r.t+1.75;r.sent=0;emit('wave',r.wave)}
 }
}
