// Original synthesized effects. Stereo shots and impacts.
let ac,bus,noise,muted=false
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
export function audio(type,b){
 if(!bus||!ac||type==='hit')return
 const out=pan(b.aim?.x??b.p?.x??.5)
 if(type==='shot'){
  const [pitch,end,length,kind]=[
   [520,75,.13,'triangle'],[168,42,.32,'sine'],[1710,90,.48,'triangle'],
   [820,190,.29,'sawtooth'],[145,26,.55,'sine'],[680,114,.2,'triangle'],
   [1140,540,.14,'sine'],[330,1260,.26,'triangle']
  ][b.k]
  sweep(out,kind,pitch,end,length,.24)
  sweep(out,'air',b.k===4?730:4100,210,length,.47)
  sweep(out,'sine',120,43,.11,.23)
 }else if(type==='kill'||type==='breach'){
  sweep(out,'air',type==='kill'?2900:990,75,b.boss?.85:.37,.58)
  sweep(out,'sine',type==='kill'?177:89,31,.31,.33)
 }else sweep(out,'triangle',210,810,.14,.11)
}
