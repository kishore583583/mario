import {naturalHop,teamPairs} from '../../family-motion.js?v=69'
import {faceControl,faceSignal} from '../../face-controls.js'
import {cameraCaptureConstraints} from '../../tracking.js?v=40';
import {matchTracks,updateTrack,motionGesture,resetGestures} from './tracking.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t;
function confidence(l){return l&&(l.visibility===undefined||l.visibility>.30)}

function sampleColors(points,data){
 const hist=new Float32Array(16);
 for(const [px,py] of points){
  const x=clamp(Math.round(px*159),0,159),y=clamp(Math.round(py*99),0,99),i=(y*160+x)*4,r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),v=max,d=max-min,sat=max?d/max:0;
  if(sat<.22){hist[12+Math.min(3,Math.floor(v*4))]++}else{let hue=d?(max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d):0;hue=(hue+6)%6;hist[Math.min(11,Math.floor(hue*2))]++}
 }
 const sum=hist.reduce((a,b)=>a+b,0)||1;return Array.from(hist,v=>v/sum);
}
function clothingFeature(l,data){
 const hi=confidence(l[23])&&confidence(l[24]),sx=(l[11].x+l[12].x)/2,sy=(l[11].y+l[12].y)/2;
 const hx=hi?(l[23].x+l[24].x)/2:sx,hy=hi?(l[23].y+l[24].y)/2:sy+Math.abs(l[11].x-l[12].x)*1.35;
 // Inside the torso only; no face images or face recognition.
 const points=[],sw=Math.max(.016,Math.abs(l[11].x-l[12].x)*.35);
 for(let row=1;row<=5;row++){const t=.13+row*.095,cy=lerp(sy,hy,t),cx=lerp(sx,hx,t);for(let k=-4;k<=4;k++)points.push([cx+sw*k/4,cy]);}
 return sampleColors(points,data);
}
function lowerClothing(l,data){
 if(![23,24,25,26].every(i=>confidence(l[i])))return null;
 const points=[],w=Math.max(.008,Math.abs(l[23].x-l[24].x)*.18);
 for(const [hip,knee] of [[23,25],[24,26]])for(let row=1;row<=4;row++){const t=row*.115;for(let k=-2;k<=2;k++)points.push([lerp(l[hip].x,l[knee].x,t)+w*k/2,lerp(l[hip].y,l[knee].y,t)])}
 return sampleColors(points,data);
}
function poseDescriptor(l,data){
 const sy=(l[11].y+l[12].y)/2,sx=(l[11].x+l[12].x)/2,hi=confidence(l[23])&&confidence(l[24]);
 const hy=hi?(l[23].y+l[24].y)/2:sy+Math.abs(l[11].x-l[12].x)*1.2,hx=hi?(l[23].x+l[24].x)/2:sx;
 const size=Math.max(.065,Math.hypot(hy-sy,hx-sx)),aspect=(video.videoWidth||640)/(video.videoHeight||480);
 const len=(a,b)=>confidence(l[a])&&confidence(l[b])?Math.hypot((l[a].x-l[b].x)*aspect,l[a].y-l[b].y)/size:null;
 const shape=[len(11,12),len(23,24),len(11,13),len(12,14),len(23,25),len(24,26)];
 const appearanceQuality=Math.min(l[11].visibility??1,l[12].visibility??1,hi?Math.min(l[23].visibility??1,l[24].visibility??1):.55);
 return {x:1-sx,y:hi?(sy+hy)/2:sy,shoulderY:sy,size,aspect,appearance:clothingFeature(l,data),lowerAppearance:lowerClothing(l,data),shape,appearanceQuality,l};
}
const video=document.querySelector('#cam'),scratch=document.createElement('canvas');scratch.width=160;scratch.height=100
const sample=scratch.getContext('2d',{willReadFrequently:true})
let face=false,faceState={}
let stream,model,slots,stable,prev,registered,last,token=0
export function calibrate(n){slots=Array.from({length:n},()=>({registered:false}));registered=false;stable=0;prev=-1;last=0}
export function close(){token++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.pause();video.srcObject=null;model?.close();model=null}
export async function open(n,onConnected=()=>{},control="standing"){
 close();face=control==='face';faceState={}
 if(face&&n!==1)throw Error('Face mode needs one player')
 const own=token;const useFace=face;calibrate(n)
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires Safari on an HTTPS site. Touch play is available.')
 const constraints=cameraCaptureConstraints(n)
 let feed
 try{feed=await navigator.mediaDevices.getUserMedia({...constraints,video:{...constraints.video,facingMode:{exact:'user'}}})}
 catch(e){
  if(!['OverconstrainedError','NotFoundError'].includes(e?.name))throw e
  feed=await navigator.mediaDevices.getUserMedia(constraints)
 }
 if(own!==token){feed.getTracks().forEach(t=>t.stop());return}
 const track=feed.getVideoTracks()[0]
 if(track?.getSettings?.().facingMode==='environment'){feed.getTracks().forEach(t=>t.stop());throw Error('Front camera unavailable')}
 stream=feed;video.srcObject=feed;await video.play()
 if(own!==token)return
 onConnected()
 const z=track.getCapabilities?.().zoom
 if(z)await track.applyConstraints({advanced:[{zoom:z.min}]}).catch(()=>{})
 // Same model and alternate CDN as Birthy's other body-motion games.
 const sources=['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21','https://unpkg.com/@mediapipe/tasks-vision@0.10.21']
 let error
 for(const url of sources){
  if(own!==token)return
  let timer,expired=false
  try{
   const task=(async()=>{
    const mod=await import(url+'/vision_bundle.mjs'),files=await mod.FilesetResolver.forVisionTasks(url+'/wasm')
    const m=useFace?await mod.FaceLandmarker.createFromOptions(files,{
     baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},
     runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true,minFaceDetectionConfidence:.45,minFacePresenceConfidence:.45,minTrackingConfidence:.45
    }):await mod.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:Math.min(4,n+1),minPoseDetectionConfidence:.36,minPosePresenceConfidence:.36,minTrackingConfidence:.36})
    if(expired||own!==token){m.close();return null}return m
   })()
   const m=await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Motion tracking timed out'))},22000)})])
   if(!m)return
   model=m;return
  }catch(e){error=e}finally{clearTimeout(timer)}
 }
 throw error||Error('Motion tracker unavailable')
}
export function read(t,standing,gentle){
 if(!model||video.readyState<2||t-last<44||video.currentTime===prev)return
 prev=video.currentTime;last=t;const res=model.detectForVideo(video,t)
 if(face){
  const f=faceSignal(res,video.videoWidth/(video.videoHeight||1)),out=faceControl(faceState,f,t)
  const actions=[]
  if(out.direction)actions.push([0,out.direction<0?'left':'right'])
  if(out.special)actions.push([0,'boost'])
  return {registered:out.ready,detected:f?1:0,actions,jumps:[],people:f?[{x:f.x,y:f.y,size:.19,present:out.ready}]:[]}
 }
 sample.drawImage(video,0,0,160,100)
 const pix=sample.getImageData(0,0,160,100).data,ds=(res.landmarks||[]).filter(l=>confidence(l[11])&&confidence(l[12])).map(l=>poseDescriptor(l,pix)).sort((a,b)=>a.x-b.x)
 stable=ds.length?stable+1:0
 if(stable>=2)registered=true
 const jumps=[],actions=[]
 if(registered){
 const {pairs,margins}=teamPairs(slots,ds,t,matchTracks)
 slots.forEach((s,i)=>{
 const d=ds[pairs[i]]
 if(!d){s.present=!!s.registered&&t-s.lastSeen<350;s.missed=!s.present;return}
 if(s.missed){s.hop=null;resetGestures(s,d,t);s.missed=false}
 updateTrack(s,d,t,margins[i]>.2);s.gentle=gentle
 const l=d.l
 s.rest??=d.shoulderY
 const down=(d.shoulderY-s.rest)/d.size
 if(Math.abs(down)<.16)s.rest+=.02*(d.shoulderY-s.rest)
 const lean=(((l[23].x+l[24].x)/2)-(1-d.x))*d.aspect/d.size
 const hands=confidence(l[15])&&confidence(l[16])
 const wide=hands&&Math.abs(l[15].x-l[16].x)*d.aspect>2.3*d.size&&Math.abs(l[15].y-d.shoulderY)<.45*d.size&&Math.abs(l[16].y-d.shoulderY)<.45*d.size
 const cross=hands&&(l[15].x-l[16].x)*(l[11].x-l[12].x)<0&&Math.abs(l[15].y-d.y)<.55*d.size&&Math.abs(l[16].y-d.y)<.55*d.size
 s.crossAt=cross?(s.crossAt||t):0
 if(!cross)s.pausedOnce=false
 if(cross&&t-s.crossAt>650&&!s.pausedOnce){actions.push([i,'pause']);s.pausedOnce=true}
 if(wide&&!s.wide)actions.push([i,'boost'])
 s.wide=wide
 const gesture=motionGesture(s,d,t,standing)
 if(!standing){
  // Seated players may have no visible hips. Use mirrored shoulder travel and head offset.
  s.seatX??=d.x
  const width=Math.max(.05,Math.abs(l[11].x-l[12].x))
  const shift=(d.x-s.seatX)/width
  const tilt=confidence(l[0])?(1-l[0].x-d.x)/width:0
  const turn=shift+.8*tilt
  if(Math.abs(turn)>.14)actions.push([i,turn>0?'right':'left'])
  if(gesture.duck||down>.24)actions.push([i,'duck'])
 }else if(confidence(l[23])&&confidence(l[24])&&Math.abs(lean)>.16)actions.push([i,lean>0?'right':'left'])
 if(standing&&down>.29)actions.push([i,'duck'])
 const hop=standing&&naturalHop(s,d,t)
 if(!cross&&(hop||gesture.jump&&down<.2&&!wide)&&t-(s.jumpTime??-Infinity)>=380){s.jumpTime=t;jumps.push(i)}
 })}
 return {registered,stable,actions,jumps,detected:ds.length,people:registered?slots:ds}
}
