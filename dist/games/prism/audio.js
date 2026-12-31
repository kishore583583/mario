// Original synthesized effects. Each blade has an independent motor and stereo position.
let ac,bus,noise,muted=false
const voices=[]
export function unlock(){
 try{
  if(!ac){
   ac=new AudioContext()
   bus=ac.createGain();bus.gain.value=muted?0:.57
   const limiter=ac.createDynamicsCompressor()
   bus.connect(limiter).connect(ac.destination)
   noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
   const data=noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(ac.state!=='running')ac.resume().catch(()=>{})
 }catch{}
}
export function mute(on){muted=on;if(bus)bus.gain.setTargetAtTime(on?0:.57,ac.currentTime,.018)}
function pan(x){
 if(!ac.createStereoPanner)return bus
 const p=ac.createStereoPanner();p.pan.value=Math.max(-.85,Math.min(.85,x*1.7-.85));p.connect(bus);return p
}
function sweep(out,kind,start,end,duration,level){
 const t=ac.currentTime,g=ac.createGain()
 let src,frequency
 if(kind==='air'){
  src=ac.createBufferSource();src.buffer=noise
  const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=1.7;src.connect(f).connect(g);frequency=f.frequency
 }else{src=ac.createOscillator();src.type=kind;src.connect(g);frequency=src.frequency}
 frequency.setValueAtTime(start,t);frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 g.connect(out);src.start(t);src.stop(t+duration+.01)
}
export function quiet(){
 for(const v of voices){
  const t=ac.currentTime;v.g.gain.setTargetAtTime(0,t,.022)
  for(const o of v.osc)o.stop(t+.14)
 }
 voices.length=0
}
export function ignite(n){
 quiet();unlock();if(!ac||!bus)return
 for(let i=0;i<n;i++){
  const f=i?87:104,out=pan(n===1?.5:i?.8:.2)
  const g=ac.createGain(),filter=ac.createBiquadFilter()
  filter.frequency.value=420;g.gain.value=.018;filter.connect(g).connect(out)
  const osc=[1,1.027,2.02].map((k,j)=>{
   const o=ac.createOscillator();o.type=j?'triangle':'sawtooth';o.frequency.value=f*k;o.connect(filter);o.start();return o
  })
  voices.push({f,g,filter,osc,out,last:0})
  sweep(out,'air',230,4300,.52,.37);sweep(out,'triangle',65,690,.38,.16)
 }
}
export function motion(i,b,t){
 const v=voices[i];if(!v)return
 const k=Math.min(1,b.speed*.23),now=ac.currentTime
 v.g.gain.setTargetAtTime(.022+.061*k,now,.048)
 v.filter.frequency.setTargetAtTime(320+1360*k,now,.045)
 v.osc.forEach((o,j)=>o.detune.setTargetAtTime(k*540+Math.sin(now*8+j)*14,now,.045))
 if(v.out.pan)v.out.pan.setTargetAtTime(Math.max(-.85,Math.min(.85,b.tip.x*1.7-.85)),now,.065)
 if((b.pierce||b.speed>1.35)&&t-v.last>195){
  v.last=t;sweep(v.out,'air',b.pierce?5400:1950+2200*k,210,.36,.28+k*.34)
  sweep(v.out,'triangle',v.f*(b.pierce?7:3.7),69,.24,.11)
 }
}
export function clash(b,type){
 if(!ac||!bus)return
 const out=pan(b.p.x)
 if(type==='miss'){sweep(out,'triangle',175,32,.48,.39);return}
 const shield=type==='shield',pierce=b.cut.pierce
 sweep(out,'air',shield?7300:5000,shield?1500:380,.31,.92)
 sweep(out,'sine',pierce?290:149,39,.34,.48)
 sweep(out,'triangle',shield?1980:pierce?1450:850,shield?820:120,.19,.19)
 sweep(out,'air',800,110,.52,.42)
}
