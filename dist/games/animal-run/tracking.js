// Session-only matching using motion prediction, clothing-color histogram and body scale.
// No faces, images, or descriptors are sent to a server.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
export function similarity(a,b){
  if(!a||!b||a.length!==b.length)return .5;
  let dot=0,s1=0,s2=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];s1+=a[i]*a[i];s2+=b[i]*b[i]}
  return s1*s2?clamp(dot/Math.sqrt(s1*s2),0,1):.5;
}
// One-to-one body assignment across the ENTIRE camera image. Spatial motion
// is a short-term clue, never a player zone. The registered clothing/body
// signature stays with the player through a side swap or a missing frame.
function shapeDifference(a,b){
 if(!a||!b)return .12;
 let n=0,sum=0;for(let i=0;i<a.length;i++)if(Number.isFinite(a[i])&&Number.isFinite(b[i])){sum+=Math.min(.7,Math.abs(Math.log(Math.max(.03,a[i])/Math.max(.03,b[i]))));n++}
 return n?sum/n:.12;
}
function appSimilarity(s,d){
 const anchor=similarity(s.anchorAppearance||s.appearance,d.appearance);
 const recent=similarity(s.appearance,d.appearance);
 const top=.75*anchor+.25*recent;
 if(!s.anchorLower||!d.lowerAppearance)return top;
 return .72*top+.28*similarity(s.anchorLower,d.lowerAppearance);
}
export function matchTracks(slots,dets,now){
 const results=[],missing=.82;
 function cost(s,d){
   if(!s.registered)return .1;
   const gap=Math.max(0,(now-s.lastSeen)/1000),dt=Math.min(gap,.55);
   const dx=d.x-clamp(s.x+(s.vx||0)*dt,0,1),dy=d.y-clamp(s.y+(s.vy||0)*dt,0,1);
   const spatial=Math.hypot(dx,dy*.65),app=appSimilarity(s,d);
   const quality=Math.min(s.appearanceQuality??1,d.appearanceQuality??1);
   const spatialWeight=gap<.45?.82:gap<1.2?.38:.12;
   const colorWeight=quality>.65?1.45:1.0;
   const shape=shapeDifference(s.anchorShape||s.shape,d.shape);
   const size=Math.min(1,Math.abs(Math.log(Math.max(.01,d.size)/Math.max(.01,s.size))));
   // Refuse a contradictory, reliable clothing match rather than stealing
   // another player's avatar. Near-identical outfits can still use motion.
   if(quality>.65&&app<.30)return Infinity;
   return spatialWeight*spatial+colorWeight*(1-app)+.32*shape+.055*size;
 }
 const costs=slots.map(s=>dets.map(d=>cost(s,d)));
 function visit(i,used,a,total){
   if(i===slots.length){results.push({pairs:a,cost:total});return}
   visit(i+1,used,a.concat(-1),total+missing);
   for(let j=0;j<dets.length;j++)if(!used.has(j)&&costs[i][j]<missing){used.add(j);visit(i+1,used,a.concat(j),total+costs[i][j]);used.delete(j)}
 }
 visit(0,new Set(),[],0);results.sort((a,b)=>a.cost-b.cost);
 const best=results[0]||{pairs:slots.map(()=>-1),cost:Infinity};
 const margins=best.pairs.map((j,i)=>{const alt=results.find(r=>r.pairs[i]!==j);return alt?alt.cost-best.cost:1});
 const ambiguousSlots=best.pairs.map((j,i)=>j>=0&&margins[i]<(now-slots[i].lastSeen>600?.105:.065));
 const pairs=best.pairs.map((j,i)=>ambiguousSlots[i]?-1:j);
 return {pairs,ambiguousSlots,margins,ambiguous:ambiguousSlots.some(Boolean),margin:Math.min(...margins)};
}
function leanValue(d){
 const L=d.l;if(!L)return 0;
 const raw=l=>l&&((l.visibility??1)>.35);
 if(!raw(L[11])||!raw(L[12]))return 0;
 const sh=(L[11].x+L[12].x)/2;
 if(raw(L[23])&&raw(L[24]))return -(sh-(L[23].x+L[24].x)/2)/Math.max(.06,d.size);
 if(raw(L[0]))return -(L[0].x-sh)/Math.max(.06,d.size);
 return 0;
}
export function resetGestures(s,d,now){
 Object.assign(s,{baseline:d.y,neutralLean:leanValue(d),lastBodyY:d.y,lastBodyTime:now,gestureSize:d.size,lastGestureSize:d.size,depthSettling:0,bodyArmed:false,landFrames:0,
 handArmed:false,handHigh:0,handLow:0,duck:false,duckFrames:0,duckReleaseFrames:0,duckReleaseAt:now,walkUntil:0,stepLatch:0,lastStepLeg:0,lastStepTime:0,lastWalkTime:0,kickArmed:false,kickLatched:false,kickHigh:0,kickLow:0,kickSide:0,kneeBaseL:undefined,kneeBaseR:undefined,lean:0,leanFrames:0,leanCandidate:0,direction:0});
}
export function updateTrack(s,d,now,learn=true){
 const gap=(now-(s.lastSeen||now-100))/1000,dt=clamp(gap,.05,.8);
 if(s.registered){
   if(gap>.6){s.vx=0;s.vy=0;}else{s.vx=lerp(s.vx||0,clamp((d.x-s.x)/dt,-1.5,1.5),.58);s.vy=lerp(s.vy||0,clamp((d.y-s.y)/dt,-1.5,1.5),.58)}
 }else{
   s.vx=0;s.vy=0;resetGestures(s,d,now);
   s.anchorAppearance=d.appearance?.slice()||null;s.appearance=d.appearance?.slice()||null;s.anchorLower=d.lowerAppearance?.slice()||null;s.anchorShape=d.shape?.slice()||null;
 }
 s.registered=true;s.x=d.x;s.y=d.y;s.size=d.size;s.present=true;s.lastSeen=now;s.shape=d.shape;s.appearanceQuality=d.appearanceQuality??1;s.landmarks=d.l;
 if(learn&&d.appearance&&(d.appearanceQuality??1)>.65&&similarity(s.anchorAppearance,d.appearance)>.68){
   if(!s.appearance)s.appearance=d.appearance.slice();else s.appearance=s.appearance.map((v,i)=>lerp(v,d.appearance[i],.045));
 }
}
export function motionGesture(s,d,now,standing){
 let jump=false,kick=false,walkStrength=0;
 const raw=l=>l&&((l.visibility??1)>.35),L=d.l;
 const dt=clamp((now-(s.lastBodyTime||now-100))/1000,.05,.5);
 const unit=Math.max(.065,d.size);
 const lastSize=s.lastGestureSize??unit,reference=s.gestureSize??unit;
 const kneeAngle=(hip,knee,ankle)=>{
   if(![hip,knee,ankle].every(i=>raw(L[i])))return null;
   const a=L[hip],b=L[knee],c=L[ankle],ax=(a.x-b.x)*(d.aspect||1),ay=a.y-b.y,cx=(c.x-b.x)*(d.aspect||1),cy=c.y-b.y;
   const m=Math.hypot(ax,ay)*Math.hypot(cx,cy);return m>.0006?Math.acos(clamp((ax*cx+ay*cy)/m,-1,1))*180/Math.PI:null;
 };
 const kl=kneeAngle(23,25,27),kr=kneeAngle(24,26,28);
 // Both knees bending distinguishes a deliberate squat from moving nearer
 // the camera even if the torso projection changes.
 const bent=standing&&kl!==null&&kr!==null&&kl<150&&kr<150&&kl<(s.kneeAngleL??170)-12&&kr<(s.kneeAngleR??170)-12;
 if(standing&&!s.duck&&kl!==null&&kr!==null&&kl>155&&kr>155){s.kneeAngleL=s.kneeAngleL===undefined?kl:lerp(s.kneeAngleL,kl,.07);s.kneeAngleR=s.kneeAngleR===undefined?kr:lerp(s.kneeAngleR,kr,.07);}
 const scaleChange=!bent&&(Math.abs(Math.log(unit/Math.max(.065,lastSize)))>.065||Math.abs(Math.log(unit/Math.max(.065,reference)))>.16);
 s.lastGestureSize=unit;
 if(scaleChange&&!s.duck){
   // Walking toward the lens changes apparent scale/height. Recalibrate the
   // vertical baseline rather than treating that camera motion as a jump.
   s.gestureSize=unit;s.depthSettling=3;s.baseline=d.y;s.lastBodyY=d.y;s.bodyArmed=false;s.landFrames=0;s.duckFrames=0;
 }else if(s.depthSettling>0){s.depthSettling--;s.baseline=d.y;s.lastBodyY=d.y;s.bodyArmed=false;s.landFrames=0}
 else s.gestureSize=lerp(reference,unit,.045);
 const verticalReady=!(s.depthSettling>0||scaleChange);
 const v=verticalReady?((s.lastBodyY??d.y)-d.y)/dt:0;
 const height=verticalReady?(s.baseline??d.y)-d.y:0;
 const enter=Math.max(standing?.035:.028,unit*(standing?.24:.20));
 const leave=Math.max(.012,unit*.10);
 const duckCandidate=verticalReady&&height < -enter;
 // Crouching is a held state, not a repeated action. Use different enter and
 // exit thresholds, and require two stable observations on both edges.
 if(duckCandidate){
   s.duckFrames=(s.duckFrames||0)+1;s.duckReleaseFrames=0;
   if(s.duckFrames>=2)s.duck=true;
 }else if(verticalReady&&height>-leave){
   s.duckFrames=0;s.duckReleaseFrames=(s.duckReleaseFrames||0)+1;
   if(s.duck&&s.duckReleaseFrames>=2){s.duck=false;s.duckReleaseAt=now;}
 }else{s.duckFrames=0;s.duckReleaseFrames=0;}
 const duck=!!s.duck;
 const recovering=now-(s.duckReleaseAt??-Infinity)<260;
 const crouchBlocked=duck||duckCandidate||recovering;
 if(crouchBlocked){
   s.walkUntil=0;s.stepLatch=0;s.kickArmed=false;s.kickHigh=0;s.kickLow=0;
   s.handArmed=false;s.handHigh=0;s.handLow=0;s.bodyArmed=false;s.landFrames=0;
 }
 // Both real and hand jumps are blocked until after a crouch has ended.
 const margin=standing?.018:.035;
 const hand=raw(L[15])&&L[15].y<L[11].y+margin||raw(L[16])&&L[16].y<L[12].y+margin;
 const down=raw(L[15])&&L[15].y>L[11].y+.075&&raw(L[16])&&L[16].y>L[12].y+.075;
 if(!crouchBlocked&&!s.kickLatched){
   if(hand){s.handHigh=(s.handHigh||0)+1;s.handLow=0;if(s.handHigh>=2&&s.handArmed){s.handArmed=false;jump=true}}
   else if(down){s.handLow=(s.handLow||0)+1;s.handHigh=0;if(s.handLow>=2)s.handArmed=true}
   else{s.handHigh=0;s.handLow=0}
   if(standing){
     const threshold=s.gentle?Math.max(.013,unit*.10):Math.max(.022,unit*.16);
     if(verticalReady&&s.bodyArmed&&height>threshold&&v>.075){jump=true;s.bodyArmed=false;s.handArmed=false;s.landFrames=0}
     if(!s.bodyArmed&&Math.abs(height)<threshold*.50&&Math.abs(v)<.18){s.landFrames=(s.landFrames||0)+1;if(s.landFrames>=2)s.bodyArmed=true}else if(Math.abs(height)>=threshold*.5)s.landFrames=0;
     if(jump){s.bodyArmed=false;s.handArmed=false;s.landFrames=0;s.walkUntil=0;}
     if(s.bodyArmed&&Math.abs(v)<.10&&Math.abs(height)<threshold*.75)s.baseline=lerp(s.baseline??d.y,d.y,.025);
   }else if(Math.abs(v)<.08&&Math.abs(height)<leave)s.baseline=lerp(s.baseline??d.y,d.y,.025);
 }
 s.lastBodyY=d.y;s.lastBodyTime=now;
 // A kick is an edge-triggered action. A fully visible neutral stance for
 // three observations must re-arm it; holding a knee or tracking jitter
 // cannot trigger another kick. Marching and high-knee kicks do not overlap.
 if(raw(L[23])&&raw(L[24])&&raw(L[25])&&raw(L[26])&&!crouchBlocked&&!jump){
   const left=(L[25].y-L[23].y)/unit,right=(L[26].y-L[24].y)/unit;
   if(s.kneeBaseL===undefined){s.kneeBaseL=standing?Math.max(.58,left):left;s.kneeBaseR=standing?Math.max(.58,right):right}
   const lr=s.kneeBaseL-left,rr=s.kneeBaseR-right;
   const neutral=Math.abs(lr)<.10&&Math.abs(rr)<.10;
   const side=lr>.105&&lr>rr+.085?1:rr>.105&&rr>lr+.085?-1:0;
   const high=side===1?lr>.29&&Math.abs(rr)<.20:side===-1?rr>.29&&Math.abs(lr)<.20:false;
   if(neutral){
     s.kickLow=(s.kickLow||0)+1;s.kickHigh=0;s.kickSide=0;s.stepLatch=0;
     if(s.kickLow>=3){s.kickArmed=true;s.kickLatched=false;s.kneeBaseL=lerp(s.kneeBaseL,left,.045);s.kneeBaseR=lerp(s.kneeBaseR,right,.045)}
   }else{
     s.kickLow=0;
     if(high){
       if(s.kickSide!==side){s.kickSide=side;s.kickHigh=0}
       s.kickHigh=(s.kickHigh||0)+1;
       if(s.kickHigh>=2&&s.kickArmed&&!s.kickLatched&&now-(s.lastWalkTime||-10000)>480&&Math.abs(v)<.38){
         kick=true;s.kickArmed=false;s.kickLatched=true;s.walkUntil=0;s.bodyArmed=false;s.handArmed=false;
       }
     }else{s.kickHigh=0;s.kickSide=0}
     if(standing&&side&&!s.kickLatched&&Math.abs(v)<.38&&s.stepLatch!==side){
       const gap=now-(s.lastStepTime||0),alternating=!!s.lastStepLeg&&side!==s.lastStepLeg&&gap<760;
       if(!high||alternating){s.walkUntil=now+420;s.lastWalkTime=now;s.walkCadence=alternating?clamp(1.15-gap/1700,.65,1):.72}
       s.lastStepLeg=side;s.lastStepTime=now;s.stepLatch=side;
     }
   }
   if(standing&&!s.kickLatched&&!kick&&now<(s.walkUntil||0))walkStrength=s.walkCadence||.72;
 }else{
   s.kickHigh=0;s.kickLow=0;s.kickSide=0;s.walkUntil=0;
   s.kickArmed=false;
 }
 // A deliberate lean relative to the player's own starting posture is
 // required in couch mode. A neutral pose, reversals and noisy detections stop
 // immediately; two consistent observations are required to start a new lean.
 const measured=leanValue(d);
 if(s.neutralLean===undefined)s.neutralLean=measured;
 const nx=measured-s.neutralLean;
 s.lean=lerp(s.lean||0,nx,.60);
 const candidate=Math.abs(nx)>.20&&Math.abs(s.lean)>.13&&Math.sign(nx)===Math.sign(s.lean)?Math.sign(nx):0;
 if(candidate===0){s.direction=0;s.leanFrames=0;s.leanCandidate=0}
 else if(candidate!==s.leanCandidate){s.direction=0;s.leanCandidate=candidate;s.leanFrames=1}
 else {s.leanFrames=(s.leanFrames||0)+1;if(s.leanFrames>=2)s.direction=candidate}
 const direction=s.direction||0;
 return {jump,kick,duck,walkStrength,direction:duck||duckCandidate||kick||s.kickLatched?0:standing?(walkStrength?(direction<0?-1:1):0):direction};
}

