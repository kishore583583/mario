// Single-player expression controls. Only current landmarks/scores are used;
// no face recognition, comparison, recording or persistent biometric data.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function faceSignal(result,aspect=1){
 if(result?.faceLandmarks?.length!==1)return null;
 const l=result.faceLandmarks[0],a=l?.[33],b=l?.[263],nose=l?.[1],chin=l?.[152],top=l?.[10];
 if(![a,b,nose,chin,top].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))return null;
 const dx=(b.x-a.x)*aspect,dy=b.y-a.y;
 if(Math.hypot(dx,dy)<.075||Math.abs(dx)<.035)return null;
 const categories=result.faceBlendshapes?.[0]?.categories;
 if(!categories?.length)return null;
 const scores=Object.fromEntries(categories.map(c=>[c.categoryName,c.score]));
 const get=k=>Number.isFinite(scores[k])?scores[k]:null;
 const left=get('eyeBlinkLeft'),right=get('eyeBlinkRight'),brow=get('browInnerUp');
 if([left,right,brow].some(x=>x===null))return null;
 const roll=Math.atan2(dx<0?-dy:dy,Math.abs(dx))*180/Math.PI;
 return {roll,left,right,brow,x:1-nose.x,y:nose.y,landmarks:l};
}
export function resetFaceActions(s){
 Object.assign(s,{browArmed:false,browSince:null,blinkStart:null,firstBlinkAt:null,eyesOpen:false,dir:0,filteredRoll:0});
}
const empty=(ready=false)=>({ready,direction:0,walkStrength:0,jump:false,special:false,action:ready?'Ready':'Look straight ahead'});
export function faceControl(s,signal,now,{blinkPower=false,tutorial=false,autoMove=false}={}){
 if(!signal){Object.keys(s).forEach(k=>delete s[k]);return empty();}
 if(!s.calibrated){
  // Accept only a relaxed, comfortably front-facing baseline. Three samples
  // let a child naturally straighten their head instead of matching a fixed rig.
  if(Math.abs(signal.roll)>28||Math.max(signal.left,signal.right)>.50){s.samples=[];return empty();}
  (s.samples??=[]).push(signal);
  if(s.samples.length<3)return empty();
  const avg=key=>s.samples.reduce((v,p)=>v+p[key],0)/s.samples.length;
  s.baseRoll=avg('roll');s.baseBrow=avg('brow');s.samples=[];s.calibrated=true;resetFaceActions(s);
 }
 const relative=clamp(signal.roll-s.baseRoll,-45,45),weight=Math.abs(relative)>14?.70:.42;
 s.filteredRoll=(s.filteredRoll||0)*(1-weight)+relative*weight;
 const mag=Math.abs(s.filteredRoll);
 // Selfie mirror: image roll to the right is the player's on-screen left.
 if(mag>(s.dir?6:10))s.dir=-Math.sign(s.filteredRoll);else s.dir=0;
 const direction=s.dir||(autoMove?1:0);
 const out={...empty(true),direction,walkStrength:s.dir?clamp(mag/20,.45,1):direction?.66:0,action:direction<0?'Back':direction?'Forward':'Stop'};
 if(tutorial){resetFaceActions(s);return empty(true);}
 // Jump is a touch action only. Talking, yawning and smiling never trigger it.
 const browHigh=signal.brow>Math.max(.62,s.baseBrow+.32),browLow=signal.brow<Math.max(.36,s.baseBrow+.15);
 if(browLow){s.browArmed=true;s.browSince=null;}
 else if(browHigh&&s.browArmed){
  s.browSince??=now;
  if(now-s.browSince>=240&&now-(s.lastPower??-Infinity)>=1200){out.special=true;s.lastPower=now;s.browArmed=false;s.browSince=null;}
 }else s.browSince=null;
 // Optional double blink: two short closures, distinct reopenings, and a
 // deliberate second blink. Never act while eyes are closed or on one blink.
 if(!blinkPower){s.blinkStart=null;s.firstBlinkAt=null;s.eyesOpen=false;}
 else{
  const closed=Math.min(signal.left,signal.right)>.67,open=Math.max(signal.left,signal.right)<.35;
  if(s.firstBlinkAt!=null&&now-s.firstBlinkAt>800)s.firstBlinkAt=null;
  if(closed&&s.eyesOpen){s.blinkStart??=now;s.eyesOpen=false;}
  if(open){
   if(s.blinkStart!=null){
    const duration=now-s.blinkStart;
    if(duration>=85&&duration<=500){
     const gap=s.firstBlinkAt==null?Infinity:s.blinkStart-s.firstBlinkAt;
     if(gap>=100&&gap<=650&&duration>=140&&now-(s.lastPower??-Infinity)>=1200){out.special=true;s.lastPower=now;s.firstBlinkAt=null;}
     else s.firstBlinkAt=now;
    }else s.firstBlinkAt=null;
    s.blinkStart=null;
   }
   s.eyesOpen=true;
  }
 }
 if(out.special)out.action='Power';
 return out;
}
