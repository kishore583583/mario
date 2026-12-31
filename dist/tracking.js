// Session-only matching using motion prediction, clothing-color histogram and body scale.
// No faces, images, or descriptors are sent to a server.
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

export function similarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0.5;
  let dot = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    s1 += a[i] * a[i];
    s2 += b[i] * b[i];
  }
  return s1 * s2 ? clamp(dot / Math.sqrt(s1 * s2), 0, 1) : 0.5;
}

// One-to-one body assignment across the ENTIRE camera image. Spatial motion
// is a short-term clue, never a player zone. The registered clothing/body
// signature stays with the player through a side swap or a missing frame.
function shapeDifference(a, b) {
  if (!a || !b) return 0.12;
  let n = 0, sum = 0;
  for (let i = 0; i < a.length; i++) {
    if (Number.isFinite(a[i]) && Number.isFinite(b[i])) {
      sum += Math.min(0.7, Math.abs(Math.log(Math.max(0.03, a[i]) / Math.max(0.03, b[i]))));
      n++;
    }
  }
  return n ? sum / n : 0.12;
}

function appSimilarity(s, d) {
  const anchor = similarity(s.anchorAppearance || s.appearance, d.appearance);
  const recent = similarity(s.appearance, d.appearance);
  const top = 0.76 * anchor + 0.24 * recent;
  if (!s.anchorLower || !d.lowerAppearance) return top;
  return 0.72 * top + 0.28 * similarity(s.anchorLower, d.lowerAppearance);
}

export function matchTracks(slots, dets, now) {
  const results = [];
  const missing = 0.88;

  function cost(s, d) {
    if (!s.registered) return 0.1;
    const gap = Math.max(0, (now - s.lastSeen) / 1000);
    const dt = Math.min(gap, 0.55);
    const predX = clamp(s.x + (s.vx || 0) * dt, 0, 1);
    const predY = clamp(s.y + (s.vy || 0) * dt, 0, 1);
    const dx = d.x - predX;
    const dy = d.y - predY;
    const spatial = Math.hypot(dx, dy * 0.65);
    const app = appSimilarity(s, d);
    const quality = Math.min(s.appearanceQuality ?? 1, d.appearanceQuality ?? 1);
    const spatialWeight = gap < 0.6 ? 0.85 : gap < 1.5 ? 0.42 : 0.14;
    const colorWeight = quality > 0.62 ? 1.48 : 0.95;
    const shape = shapeDifference(s.anchorShape || s.shape, d.shape);
    const size = Math.min(1, Math.abs(Math.log(Math.max(0.01, d.size) / Math.max(0.01, s.size))));
    // Refuse a contradictory, reliable clothing match rather than stealing
    // another player's avatar. Near-identical outfits can still use motion.
    if (quality > 0.62 && app < 0.28) return Infinity;
    return spatialWeight * spatial + colorWeight * (1 - app) + 0.30 * shape + 0.055 * size;
  }

  const costs = slots.map((s) => dets.map((d) => cost(s, d)));

  function visit(i, used, a, total) {
    if (i === slots.length) {
      results.push({ pairs: a, cost: total });
      return;
    }
    visit(i + 1, used, a.concat(-1), total + missing);
    for (let j = 0; j < dets.length; j++) {
      if (!used.has(j) && costs[i][j] < missing) {
        used.add(j);
        visit(i + 1, used, a.concat(j), total + costs[i][j]);
        used.delete(j);
      }
    }
  }

  visit(0, new Set(), [], 0);
  results.sort((a, b) => a.cost - b.cost);
  const best = results[0] || { pairs: slots.map(() => -1), cost: Infinity };
  const margins = best.pairs.map((j, i) => {
    const alt = results.find((r) => r.pairs[i] !== j);
    return alt ? alt.cost - best.cost : 1;
  });
  const ambiguousSlots = best.pairs.map((j, i) => {
    if (j < 0) return false;
    const gap = now - (slots[i].lastSeen || 0);
    return margins[i] < (gap > 800 ? 0.085 : 0.05);
  });
  const pairs = best.pairs.map((j, i) => (ambiguousSlots[i] ? -1 : j));
  return {
    pairs,
    ambiguousSlots,
    margins,
    ambiguous: ambiguousSlots.some(Boolean),
    margin: margins.length ? Math.min(...margins) : 1,
  };
}

function leanValue(d) {
  const L = d.l;
  if (!L) return 0;
  const raw = (l) => l && (l.visibility ?? 1) > 0.32;
  if (!raw(L[11]) || !raw(L[12])) return 0;
  const sh = (L[11].x + L[12].x) / 2;
  if (raw(L[23]) && raw(L[24])) return -(sh - (L[23].x + L[24].x) / 2) / Math.max(0.06, d.size);
  if (raw(L[0])) return -(L[0].x - sh) / Math.max(0.06, d.size);
  return 0;
}

// Head orientation is a local relative landmark measurement, not face
// identity or absolute body size. A mirrored view makes left = backward.
export function tvHeadDirection(s,d,now){
 const l=d.l||[],visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??1)>.35&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
 const nose=l[0];
 let pair=null,scale=1;
 if(visible(l[7])&&visible(l[8])&&Math.abs(l[7].x-l[8].x)>=Math.max(.005,d.size*.035))pair=[l[7],l[8]];
 else if(visible(l[2])&&visible(l[5])&&Math.abs(l[2].x-l[5].x)>=Math.max(.004,d.size*.022)){pair=[l[2],l[5]];scale=.65;}
 let yaw;
 if(visible(nose)&&pair){
  const width=Math.abs(pair[0].x-pair[1].x);
  yaw=-(nose.x-(pair[0].x+pair[1].x)/2)/width*scale;
 }else if(visible(nose)&&visible(l[11])&&visible(l[12])&&[2,5,7,8].some(i=>visible(l[i]))){
  // In a side profile the far eye/ear can disappear. Relative nose-to-shoulder location is a fallback.
  yaw=-(nose.x-(l[11].x+l[12].x)/2)/Math.max(.012,d.size*.48);
 }else{
  if(now-(s.tvFaceAt??-Infinity)<=280)return s.tvFaceDirection||1;
  // A confidently visible torso can keep strolling even if the face turns or is briefly occluded.
  s.tvFaceFrames=0;s.tvFaceDirection=1;return visible(l[11])&&visible(l[12])?1:0;
 }
 // Each player has their own centered calibration; no adult-height preset.
 if(s.tvYawNeutral==null)s.tvYawNeutral=clamp(yaw,-.10,.10);
 const relative=yaw-s.tvYawNeutral;
 const current=s.tvFaceDirection||1;
 const candidate=relative< (current<0?-.065:-.145)?-1:1;
 if(s.tvFaceCandidate===candidate)s.tvFaceFrames=(s.tvFaceFrames||0)+1;
 else{s.tvFaceCandidate=candidate;s.tvFaceFrames=1;}
 if(s.tvFaceFrames>=2)s.tvFaceDirection=candidate;
 s.tvFaceAt=now;
 return s.tvFaceDirection||1;
}

// TV mode uses upper-body gestures, not the active march/knee-kick state machine.
const tvVisible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??1)>.35&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
function tvArm(l,unit,aspect){
 const points=[],raised=[],resting=[];
 for(const [shoulder,elbow,wrist] of [[11,13,15],[12,14,16]]){
  const a=l[shoulder],b=l[elbow],c=l[wrist];if(!tvVisible(a)||!tvVisible(c))continue;
  const dx=(c.x-a.x)*aspect,dy=c.y-a.y,ex=tvVisible(b)?(b.x-a.x)*aspect:null;
  // A natural slightly lowered or raised arm counts. Visible elbow or a long wrist reach.
  if(Math.abs(dx)>unit*.52&&Math.abs(dy)<unit*.30&&(ex===null?Math.abs(dx)>unit*.72:Math.sign(dx)===Math.sign(ex)&&Math.abs(ex)>Math.abs(dx)*.15)){
   points.push(-Math.sign(dx));continue;
  }
  if(dy < -Math.max(.008,unit*.16))raised.push(wrist);
  else if(dy>unit*.11)resting.push(wrist);
 }
 const wide=points.includes(1)&&points.includes(-1);
 return {point:wide?2:points[0]||0,raised:raised.length,resting:resting.length};
}

function tvBodyGesture(s,d,now){
 const l=d.l||[],unit=Math.max(.045,d.size),aspect=d.aspect||1;
 const a=tvArm(l,unit,aspect),head=tvHeadDirection(s,d,now);
 const dt=clamp((now-(s.lastBodyTime??now-100))/1000,.04,.55);
 const prev=s.lastGestureSize??unit,baseline=s.baseline??d.y;
 const scaleShift=Math.abs(Math.log(unit/Math.max(.045,prev)))>.16||Math.abs(Math.log(unit/Math.max(.045,s.gestureSize??unit)))>.27;
 const delta=baseline-d.y,velocity=((s.lastBodyY??d.y)-d.y)/dt;
 const kneeAngle=(h,k,f)=>{
  if(![h,k,f].every(i=>tvVisible(l[i])))return null;
  const u=[(l[h].x-l[k].x)*aspect,l[h].y-l[k].y],v=[(l[f].x-l[k].x)*aspect,l[f].y-l[k].y];
  const norm=Math.hypot(...u)*Math.hypot(...v);
  return norm>.0002?Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/norm,-1,1))*180/Math.PI:null;
 };
 const k1=kneeAngle(23,25,27),k2=kneeAngle(24,26,28);
 const bent=k1!==null&&k2!==null&&k1<148&&k2<148;
 const dip=!scaleShift&&delta < -Math.max(.012,unit*.17);
 if(dip||(bent&&delta < -unit*.06)){
  s.duckFrames=(s.duckFrames||0)+1;s.duckReleaseFrames=0;
  if(s.duckFrames>=2)s.duck=true;
 }else{
  s.duckFrames=0;
  if(!bent&&(delta> -Math.max(.009,unit*.09)||scaleShift)){
   s.duckReleaseFrames=(s.duckReleaseFrames||0)+1;
   if(s.duckReleaseFrames>=2)s.duck=false;
  }else s.duckReleaseFrames=0;
 }
 if(scaleShift&&!s.duck&&!dip){s.baseline=d.y;s.gestureSize=unit;s.tvBodyArmed=false;}
 else if(!s.duck&&!dip&&Math.abs(delta)<unit*.11&&Math.abs(velocity)<.1){
  s.baseline=lerp(baseline,d.y,.055);s.gestureSize=lerp(s.gestureSize??unit,unit,.045);
 }
 const blocked=!!s.duck||dip;
 let jump=false,jumpKind='normal',shoot=false,shootDirection=0;
 if(blocked){
  s.tvRaiseFrames=0;s.tvPowerFrames=0;s.tvBodyArmed=false;
 }else{
  // Either visible hand can rearm on lowering, even if the other wrist is hidden.
  if(a.raised===0){s.tvRaiseFrames=0;if(a.resting||a.point)s.tvRaiseArmed=true;}
  else if(!a.point){
   s.tvRaiseFrames=(s.tvRaiseFrames||0)+1;
   if(s.tvRaiseFrames>=2&&s.tvRaiseArmed!==false&&now-(s.tvJumpAt??-Infinity)>=420){
    jump=true;jumpKind=a.raised>=2?'leap':'normal';s.tvRaiseArmed=false;
   }
  }else s.tvRaiseFrames=0;
  if(!scaleShift&&Math.abs(delta)<unit*.09&&Math.abs(velocity)<.15)s.tvBodyArmed=true;
  if(!jump&&!scaleShift&&!a.point&&s.tvBodyArmed&&delta>Math.max(.011,unit*.14)&&velocity>.065&&now-(s.tvJumpAt??-Infinity)>=420)jump=true;
  if(jump){s.tvJumpAt=now;s.tvBodyArmed=false;s.tvRaiseArmed=false;}
  const point=!jump&&!a.raised?a.point:0;
  if(point&&point===s.tvPowerCandidate)s.tvPowerFrames=(s.tvPowerFrames||0)+1;
  else{s.tvPowerCandidate=point;s.tvPowerFrames=point?1:0;}
  // A wide-arm pose fires in the strolling direction; sideways points aim independently.
  if(point&&s.tvPowerFrames>=3&&now-(s.tvPowerAt??-Infinity)>=680){
   s.tvPowerAt=now;shoot=true;shootDirection=point===2?(head||1):point;
  }
 }
 s.lastBodyY=d.y;s.lastBodyTime=now;s.lastGestureSize=unit;
 const direction=blocked?0:head;
 return {jump,jumpKind,kick:false,duck:!!s.duck,shoot,shootDirection,walkStrength:direction?.52:0,direction,
  action:blocked?'Duck':jump?(jumpKind==='leap'?'High jump':'Jump'):a.raised?'Raise / jump':a.point?'Power':direction<0?'Back':direction>0?'Forward':'Stop',
  confidence:d.appearanceQuality??1,timestamp:now,playerId:s.slotIndex??0,kneeReady:k1!==null&&k2!==null,marchEnergy:0};
}

export function resetGestures(s, d, now) {
  Object.assign(s, {
    baseline: d.y,
    neutralLean: leanValue(d),
    lastBodyY: d.y,
    lastBodyTime: now,
    gestureSize: d.size,
    lastGestureSize: d.size,
    sizeEMA: d.size,
    depthSettling: 0,
    bodyArmed: false,
    landFrames: 0,
    handArmed: false,
    handHigh: 0,
    handLow: 0,
    duck: false,
    duckFrames: 0,
    duckReleaseFrames: 0,
    duckReleaseAt: -Infinity,
    walkUntil: 0,
    walkCadence: 0.72,
    stepLatch: 0,
    lastStepLeg: 0,
    lastStepTime: 0,
    lastWalkTime: 0,
    bounceDir: 0,
    bouncePeaks: [],
    lastBounceY: d.y,
    marchEnergy: 0,
    kickArmed: false,
    kickLatched: false,
    kickHigh: 0,
    kickLow: 0,
    kickSide: 0,
    kneeBaseL: undefined,
    kneeBaseR: undefined,
    lean: 0,
    leanFrames: 0,
    leanCandidate: 0,
    direction: 0,
    tvYawNeutral: undefined, tvRaiseArmed: true, tvRaiseFrames: 0, tvBodyArmed: false, tvJumpAt: -Infinity, tvFaceDirection: 1, tvFaceFrames: 0, tvFaceCandidate: 1, tvFaceAt: -Infinity, tvPowerFrames: 0, tvPowerCandidate: 0, tvPowerAt: -Infinity,
    bodyHistory: [{ t: now, y: d.y }],
  });
}

export function updateTrack(s, d, now, learn = true) {
  const gap = (now - (s.lastSeen || now - 100)) / 1000;
  const dt = clamp(gap, 0.04, 0.8);
  if (s.registered) {
    if (gap > 0.7) {
      s.vx = 0;
      s.vy = 0;
    } else {
      s.vx = lerp(s.vx || 0, clamp((d.x - s.x) / dt, -1.6, 1.6), 0.55);
      s.vy = lerp(s.vy || 0, clamp((d.y - s.y) / dt, -1.6, 1.6), 0.55);
    }
  } else {
    s.vx = 0;
    s.vy = 0;
    resetGestures(s, d, now);
    s.anchorAppearance = d.appearance?.slice() || null;
    s.appearance = d.appearance?.slice() || null;
    s.anchorLower = d.lowerAppearance?.slice() || null;
    s.anchorShape = d.shape?.slice() || null;
  }
  s.registered = true;
  s.x = d.x;
  s.y = d.y;
  s.size = d.size;
  s.present = true;
  s.missFrames = 0;
  s.lastSeen = now;
  s.shape = d.shape;
  s.appearanceQuality = d.appearanceQuality ?? 1;
  s.landmarks = d.l;
  if (learn && d.appearance && (d.appearanceQuality ?? 1) > 0.65 && similarity(s.anchorAppearance, d.appearance) > 0.70) {
    if (!s.appearance) s.appearance = d.appearance.slice();
    else s.appearance = s.appearance.map((v, i) => lerp(v, d.appearance[i], 0.04));
  }
}

export function motionGesture(s, d, now, standing, easy=false) {
  if(standing&&easy)return tvBodyGesture(s,d,now);
  const tvEasy=false;
  let jump = false;
  let kick = false;
  let walkStrength = 0;
  const raw = (l) => l && (l.visibility ?? 1) > 0.35;
  const legRaw = (l) => l && (l.visibility ?? 1) > 0.25 && l.x>=0 && l.x<=1 && l.y>=0 && l.y<=1;
  const L = d.l;
  const dt = clamp((now - (s.lastBodyTime || now - 100)) / 1000, 0.04, 0.55);
  const rawUnit = Math.max(0.065, d.size);
  const unitEMA = s.sizeEMA === undefined ? rawUnit : lerp(s.sizeEMA, rawUnit, 0.42);
  s.sizeEMA = unitEMA;
  const unit = unitEMA;
  const lastSize = s.lastGestureSize ?? unit;
  const reference = s.gestureSize ?? unit;

  const kneeAngle = (hip, knee, ankle) => {
    if (![hip, knee, ankle].every((i) => legRaw(L[i]))) return null;
    const a = L[hip], b = L[knee], c = L[ankle];
    const ax = (a.x - b.x) * (d.aspect || 1), ay = a.y - b.y;
    const cx = (c.x - b.x) * (d.aspect || 1), cy = c.y - b.y;
    const m = Math.hypot(ax, ay) * Math.hypot(cx, cy);
    return m > 0.0006 ? Math.acos(clamp((ax * cx + ay * cy) / m, -1, 1)) * 180 / Math.PI : null;
  };

  const kl = kneeAngle(23, 25, 27);
  const kr = kneeAngle(24, 26, 28);
  const partialBody = standing && (kl === null || kr === null);
  // Both knees bending distinguishes a deliberate squat from moving nearer
  // the camera even if the torso projection changes.
  const bent =
    standing &&
    kl !== null &&
    kr !== null &&
    kl < 152 &&
    kr < 152 &&
    kl < (s.kneeAngleL ?? 170) - 11 &&
    kr < (s.kneeAngleR ?? 170) - 11;

  if (standing && !s.duck && kl !== null && kr !== null && kl > 154 && kr > 154) {
    s.kneeAngleL = s.kneeAngleL === undefined ? kl : lerp(s.kneeAngleL, kl, 0.065);
    s.kneeAngleR = s.kneeAngleR === undefined ? kr : lerp(s.kneeAngleR, kr, 0.065);
  }

  // Smooth tolerance so normal gentle marching bob does not falsely trigger depthSettling.
  const scaleChange =
    !bent &&
    (Math.abs(Math.log(unit / Math.max(0.065, lastSize))) > 0.095 ||
      Math.abs(Math.log(unit / Math.max(0.065, reference))) > 0.19);
  s.lastGestureSize = unit;

  if (scaleChange && !s.duck) {
    s.gestureSize = unit;
    s.depthSettling = 2;
    s.baseline = d.y;
    s.lastBodyY = d.y;
    s.bodyArmed = false;
    s.landFrames = 0;
    s.duckFrames = 0;
    s.bodyHistory = [{ t: now, y: d.y }];
  } else if (s.depthSettling > 0) {
    s.depthSettling--;
    s.baseline = d.y;
    s.lastBodyY = d.y;
    s.bodyArmed = false;
    s.landFrames = 0;
    s.bodyHistory = [{ t: now, y: d.y }];
  } else {
    s.gestureSize = lerp(reference, unit, 0.045);
  }

  // Maintain short vertical history buffer for reliable low-FPS mobile jump detection.
  if (!Array.isArray(s.bodyHistory)) s.bodyHistory = [];
  s.bodyHistory.push({ t: now, y: d.y });
  while (s.bodyHistory.length > 5 || (s.bodyHistory.length > 1 && now - s.bodyHistory[0].t > 460)) {
    s.bodyHistory.shift();
  }
  const oldest = s.bodyHistory[0];
  const histDt = Math.max(0.05, (now - oldest.t) / 1000);
  const histRise = oldest.y - d.y;

  const verticalReady = !(s.depthSettling > 0 || scaleChange);
  const v = verticalReady ? ((s.lastBodyY ?? d.y) - d.y) / dt : 0;
  const peakV = verticalReady ? Math.max(v, histRise / histDt) : 0;
  const height = verticalReady ? (s.baseline ?? d.y) - d.y : 0;
  const enter = tvEasy?Math.max(.015,unit*.20):Math.max(standing ? 0.034 : 0.028, unit * (standing ? 0.23 : 0.19));
  const leave = Math.max(0.012, unit * 0.10);
  const duckCandidate = verticalReady && height < -enter;

  // Crouching is a held state with hysteresis (2 frames enter / 2 frames exit).
  if (duckCandidate) {
    s.duckFrames = (s.duckFrames || 0) + 1;
    s.duckReleaseFrames = 0;
    if (s.duckFrames >= 2) s.duck = true;
  } else if (verticalReady && height > -leave) {
    s.duckFrames = 0;
    s.duckReleaseFrames = (s.duckReleaseFrames || 0) + 1;
    if (s.duck && s.duckReleaseFrames >= 2) {
      s.duck = false;
      s.duckReleaseAt = now;
    }
  } else {
    s.duckFrames = 0;
    s.duckReleaseFrames = 0;
  }

  const duck = !!s.duck;
  const recovering = now - (s.duckReleaseAt ?? -Infinity) < 260;
  const crouchBlocked = duck || duckCandidate || recovering;
  if (crouchBlocked) {
    s.walkUntil = 0;
    s.stepLatch = 0;
    s.kickArmed = false;
    s.kickHigh = 0;
    s.kickLow = 0;
    s.handArmed = false;
    s.handHigh = 0;
    s.handLow = 0;
    s.bodyArmed = false;
    s.landFrames = 0;
  }

  // Both real and hand jumps are blocked until after a crouch has ended.
  const margin = tvEasy?-Math.max(.008,unit*.10):standing ? 0.020 : 0.035;
  const hand =
    (raw(L[15]) && L[15].y < L[11].y + margin) ||
    (raw(L[16]) && L[16].y < L[12].y + margin);
  const wristL = raw(L[15]), wristR = raw(L[16]);
  const lowMargin=tvEasy?Math.max(.025,unit*.24):.072;
  const lowL = wristL && L[15].y > L[11].y + lowMargin;
  const lowR = wristR && L[16].y > L[12].y + lowMargin;
  // When a child's lower body/one arm is cropped, allow the visible
  // lowered hand to re-arm the jump rather than insisting on both wrists.
  const down = partialBody ? (wristL || wristR) && (!wristL || lowL) && (!wristR || lowR) : lowL && lowR;

  if (!crouchBlocked && !s.kickLatched) {
    if (hand) {
      s.handHigh = (s.handHigh || 0) + 1;
      s.handLow = 0;
      if (s.handHigh >= 2 && s.handArmed) {
        s.handArmed = false;
        jump = true;
      }
    } else if (down) {
      s.handLow = (s.handLow || 0) + 1;
      s.handHigh = 0;
      if (s.handLow >= 2) s.handArmed = true;
    } else {
      s.handHigh = 0;
      s.handLow = 0;
    }

    if (standing) {
      const threshold = Math.max(tvEasy?.014:.022, unit * 0.16);
      if (verticalReady && s.bodyArmed && height > threshold && peakV > 0.07) {
        jump = true;
        s.bodyArmed = false;
        s.handArmed = false;
        s.landFrames = 0;
      }
      if (!s.bodyArmed && Math.abs(height) < threshold * 0.55 && Math.abs(v) < 0.20) {
        s.landFrames = (s.landFrames || 0) + 1;
        if (s.landFrames >= 2) s.bodyArmed = true;
      } else if (Math.abs(height) >= threshold * 0.55) {
        s.landFrames = 0;
      }
      if (jump) {
        s.bodyArmed = false;
        s.handArmed = false;
        s.landFrames = 0;
        s.walkUntil = 0;
      }
      if (s.bodyArmed && Math.abs(v) < 0.10 && Math.abs(height) < threshold * 0.72) {
        s.baseline = lerp(s.baseline ?? d.y, d.y, 0.024);
      }
    } else if (Math.abs(v) < 0.08 && Math.abs(height) < leave) {
      s.baseline = lerp(s.baseline ?? d.y, d.y, 0.024);
    }
  }

  s.lastBodyY = d.y;
  s.lastBodyTime = now;

  // Standing locomotion:
  // 1) Primary alternating knee lift (child-friendly low thresholds).
  // 2) Secondary gentle rhythmic bounce-march fallback for small kids or partial leg visibility.
  // High-knee kick stays cleanly separated from ordinary marching.
  const kneeReady = raw(L[23]) && raw(L[24]) && legRaw(L[25]) && legRaw(L[26]);

  if (kneeReady && !crouchBlocked && !jump) {
    const left = (L[25].y - L[23].y) / unit;
    const right = (L[26].y - L[24].y) / unit;
    if (s.kneeBaseL === undefined) {
      s.kneeBaseL = standing ? Math.max(0.55, left) : left;
      s.kneeBaseR = standing ? Math.max(0.55, right) : right;
    }
    const lr = s.kneeBaseL - left;
    const rr = s.kneeBaseR - right;
    const neutral = Math.abs(lr) < 0.055 && Math.abs(rr) < 0.055;
    const side =
      lr > 0.060 && lr > rr + 0.042 ? 1 : rr > 0.060 && rr > lr + 0.042 ? -1 : 0;
    const high =
      side === 1
        ? lr > 0.28 && Math.abs(rr) < 0.20
        : side === -1
        ? rr > 0.28 && Math.abs(lr) < 0.20
        : false;

    if (neutral) {
      s.kickLow = (s.kickLow || 0) + 1;
      s.kickHigh = 0;
      s.kickSide = 0;
      s.stepLatch = 0;
      if (s.kickLow >= 3) {
        s.kickArmed = true;
        s.kickLatched = false;
        s.kneeBaseL = lerp(s.kneeBaseL, left, 0.045);
        s.kneeBaseR = lerp(s.kneeBaseR, right, 0.045);
      }
    } else {
      s.kickLow = 0;
      if (high) {
        if (s.kickSide !== side) {
          s.kickSide = side;
          s.kickHigh = 0;
        }
        s.kickHigh = (s.kickHigh || 0) + 1;
        if (
          s.kickHigh >= 2 &&
          s.kickArmed &&
          !s.kickLatched &&
          now - (s.lastWalkTime || -10000) > 420 &&
          Math.abs(v) < 0.38
        ) {
          kick = true;
          s.kickArmed = false;
          s.kickLatched = true;
          s.walkUntil = 0;
          s.bodyArmed = false;
          s.handArmed = false;
        }
      } else {
        s.kickHigh = 0;
        s.kickSide = 0;
      }

      if (standing && side && !s.kickLatched && Math.abs(v) < 0.42 && s.stepLatch !== side) {
        const gap = now - (s.lastStepTime || 0);
        const alternating = !!s.lastStepLeg && side !== s.lastStepLeg && gap < 1100;
        if (!high || alternating) {
          s.walkUntil = now + 580;
          s.lastWalkTime = now;
          s.walkCadence = alternating ? clamp(1.12 - gap / 1900, 0.68, 1.0) : 0.72;
        }
        s.lastStepLeg = side;
        s.lastStepTime = now;
        s.stepLatch = side;
      }
    }
    if (standing && !s.kickLatched && !kick && now < (s.walkUntil || 0)) {
      walkStrength = s.walkCadence || 0.72;
    }
  } else {
    s.kickHigh = 0;
    s.kickLow = 0;
    s.kickSide = 0;
    s.kickArmed = false;
    // Keep brief momentum if knees briefly flicker out of view mid-march.
    if (standing && !crouchBlocked && !jump && now < (s.walkUntil || 0)) {
      walkStrength = (s.walkCadence || 0.65) * 0.85;
    }
  }

  // Gentle low-amplitude vertical march cadence fallback when standing.
  // Helps small kids or partial frames whose knees stay close to neutral while jogging in place.
  if (standing && !crouchBlocked && !jump && !kick && !s.kickLatched && verticalReady) {
    const dy = (s.lastBounceY ?? d.y) - d.y;
    const minOsc = Math.max(0.0045, unit * 0.028);
    const maxOsc = Math.max(0.022, unit * 0.16);
    if (!Array.isArray(s.bouncePeaks)) s.bouncePeaks = [];
    if (Math.abs(dy) >= minOsc && Math.abs(height) < maxOsc) {
      const sign = Math.sign(dy);
      if (s.bounceDir && sign !== s.bounceDir) {
        s.bouncePeaks.push(now);
      }
      s.bounceDir = sign;
      s.lastBounceY = d.y;
    } else if (Math.abs(dy) < minOsc * 0.45) {
      s.lastBounceY = lerp(s.lastBounceY ?? d.y, d.y, 0.2);
    }
    s.bouncePeaks = s.bouncePeaks.filter((t) => now - t < 1150);
    s.marchEnergy = clamp(s.bouncePeaks.length / 3, 0, 1);
    if (walkStrength === 0 && s.bouncePeaks.length >= 2) {
      walkStrength = clamp(0.56 + (s.bouncePeaks.length - 2) * 0.14, 0.56, 0.88);
      s.walkUntil = Math.max(s.walkUntil || 0, now + 420);
      s.lastWalkTime = now;
    }
  } else {
    s.marchEnergy = 0;
  }

  // A deliberate lean relative to the player's own starting posture is
  // required in couch mode. Neutral pose, reversals and noisy detections stop
  // immediately; two consistent observations are required to start a new lean.
  const measured = leanValue(d);
  if (s.neutralLean === undefined) s.neutralLean = measured;
  const nx = measured - s.neutralLean;
  s.lean = lerp(s.lean || 0, nx, 0.60);
  const leanThresh = standing ? 0.22 : 0.20;
  const candidate =
    Math.abs(nx) > leanThresh && Math.abs(s.lean) > 0.13 && Math.sign(nx) === Math.sign(s.lean)
      ? Math.sign(nx)
      : 0;
  if (candidate === 0) {
    s.direction = 0;
    s.leanFrames = 0;
    s.leanCandidate = 0;
  } else if (candidate !== s.leanCandidate) {
    s.direction = 0;
    s.leanCandidate = candidate;
    s.leanFrames = 1;
  } else {
    s.leanFrames = (s.leanFrames || 0) + 1;
    if (s.leanFrames >= 2) s.direction = candidate;
  }

  const direction = s.direction || 0;
  // Upper-body fallback while feet leave the frame: a deliberate lean
  // can steer without requiring a visible marching step. Neutral stops.
  if (partialBody && direction && !crouchBlocked && !jump && !kick && !s.kickLatched) {
    walkStrength=Math.max(walkStrength,.72);
  }
  let finalDirection =
    duck || duckCandidate || kick || s.kickLatched
      ? 0
      : standing
      ? walkStrength
        ? direction < 0
          ? -1
          : 1
        : 0
      : direction;

  const shoot=false,shootDirection=0;
  return {
    jump,
    kick,
    duck,
    shoot,
    shootDirection,
    walkStrength,
    direction: finalDirection,
    confidence: d.appearanceQuality ?? 1,
    timestamp: now,
    playerId: s.slotIndex ?? 0,
    kneeReady,
    marchEnergy: s.marchEnergy || 0,
  };
}

// Time AFTER inference, not the entire frame period. Never deliberately
// penalize a slow inference with another proportional delay: yield just
// enough for rendering. Faster devices still have a bounded target rate.
export function inferenceDelay(durationMs, players=1){
 const duration=clamp(Number.isFinite(durationMs)?durationMs:40,1,600);
 const target=players>2?15:players===2?20:24;
 const yieldMs=duration>110?14:8;
 return Math.round(clamp(Math.max(yieldMs,1000/target-duration),8,60));
}
export function cameraCaptureConstraints(players=1,hands=false){
 const wide=players>2;
 return {audio:false,video:{facingMode:{ideal:'user'},width:{ideal:hands?480:wide?960:640},height:{ideal:hands?360:wide?540:360},frameRate:{ideal:30,max:30}}};
}
// Bounded physics catch-up: no single long/stalled frame can tunnel through
// obstacles, but occasional camera inference need not slow the whole world.
export function physicsSteps(seconds){
 let left=clamp(Number.isFinite(seconds)?seconds:0,0,.12);
 const steps=[];while(left>1e-6){const step=Math.min(1/30,left);steps.push(step);left-=step;}return steps;
}

// One close-up hand, mirrored to match the selfie preview. Finger shapes are
// rotation independent: use finger segment angles/distances, not screen Y.
export function handSignal(l,aspect=1){
 if(!Array.isArray(l)||l.length!==21||l.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return null;
 const vec=(a,b)=>[(l[b].x-l[a].x)*aspect,l[b].y-l[a].y];
 const dist=(a,b)=>Math.hypot(...vec(a,b));
 const size=Math.max(.001,dist(0,9));
 if(size<.035)return null;
 const extended=(m,p,d,t)=>{
  const a=vec(m,p),b=vec(p,d),c=vec(d,t);
  const cos=(u,v)=>(u[0]*v[0]+u[1]*v[1])/Math.max(.000001,Math.hypot(...u)*Math.hypot(...v));
  return cos(a,b)>.32&&cos(b,c)>.32&&dist(0,t)>dist(0,p)+size*.15;
 };
 const f=[[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]].map(a=>extended(...a));
 const n=f.filter(Boolean).length;
 const v=f[0]&&f[1]&&!f[2]&&!f[3]&&dist(8,12)>size*.14;
 const pinch=dist(4,8)<size*.24&&(f[1]||f[2]||f[3]);
 // Strict thumb-only test to avoid changing the user's reliable closed-fist
 // duck. A thumbs-up projects clearly above the folded knuckles, outside
 // the index-finger base, and has an extended tip.
 const thumbHigh=l[4].y<Math.min(l[5].y,l[6].y,l[9].y)-size*.10;
 const thumbOnly=n===0&&thumbHigh&&dist(2,4)>size*.43&&dist(4,5)>size*.50;
 const fist=n===0&&!pinch&&!thumbOnly;
 // Correct the front-camera orientation mapping using live device feedback.
 // The sign changes steering, including jump direction; edge-on stays neutral.
 const [ix,iy]=vec(0,5),[px,py]=vec(0,17);
 const face=(ix*py-iy*px)/(size*size);
 const facing=face>.28?-1:face<-.28?1:0;
 // Finger reach along the palm axis, in palm lengths, including depth.
 const v3=(a,b)=>[...vec(a,b),((l[b].z||0)-(l[a].z||0))*aspect];
 const axis=v3(0,9),den=Math.max(.000001,axis.reduce((sum,x)=>sum+x*x,0));
 const reach=[[5,8],[9,12],[13,16],[17,20]].map(([m,t])=>v3(m,t).reduce((sum,x,i)=>sum+x*axis[i],0)/den);
 const shape=thumbOnly?'reverse':fist?'duck':pinch?'kick':!facing&&n>=2?'edge':v?'leap':n===3?'shoot':n===4?(facing===-1?'reverse':'forward'):'neutral';
 return {x:1-(l[0].x+l[5].x+l[9].x+l[13].x+l[17].x)/5,y:(l[0].y+l[9].y)/2,shape,face,facing,reach,extended:n};
}
export function handControl(s,signal,now,{fastFire=false}={}){
 if(!signal){Object.assign(s,{direction:0,shape:'neutral',candidate:null,frames:0,armed:false,travelUntil:0,actionDirection:0,flickSample:null,flickUntil:0,edgeAt:0,lastTravel:0,shootSince:null,pendingFlick:null});return {direction:0,walkStrength:0,duck:false,jump:false,leap:false,kick:false,shoot:false};}
 // Flick = quick extension of at least two fingers while palm orientation
 // stays steady. Reject wrist rotation and ordinary full-fist release.
 const prev=s.flickSample;
 let flick=false;
 if(signal.reach&&prev&&signal.facing&&signal.facing===prev.facing&&Math.abs(signal.face-prev.face)<.45){
  const elapsed=now-prev.at;
  const changed=signal.reach.slice(0,3).filter((x,i)=>x-prev.reach[i]>.24).length;
  const tightFist=prev.shape==='duck'&&prev.reach.slice(0,3).every(x=>x<.12);
  flick=elapsed>=16&&elapsed<=320&&changed>=2&&signal.extended>=2&&signal.shape!=='kick'&&signal.shape!=='duck'&&signal.shape!=='leap'&&!(tightFist&&signal.extended===4)&&now-(s.lastAction??-Infinity)>380&&s.armed;
 }
 s.flickSample=signal.reach?{reach:signal.reach,face:signal.face,facing:signal.facing,shape:signal.shape,at:now}:null;
 // Three fingers can be either the peak of a quick wiggle or a held
 // shooting sign. Wait briefly before committing to either action.
 if(signal.shape==='shoot'){
  if(s.shootSince==null)s.shootSince=now;
  if(flick)s.pendingFlick={at:now,direction:signal.facing||s.lastTravel||1};
  flick=false;
 }else{
  const pending=s.pendingFlick;
  if(pending&&now-pending.at<=420&&signal.facing===pending.direction&&signal.shape!=='leap'&&signal.shape!=='kick'&&signal.extended<3)flick=true;
  s.pendingFlick=null;s.shootSince=null;
 }
 if(s.candidate===signal.shape)s.frames=(s.frames||0)+1;else{s.candidate=signal.shape;s.frames=1;}
 let jump=false,leap=false,kick=false,shoot=false;
 if(flick){
  jump=true;s.lastAction=now;s.armed=false;s.flickUntil=now+350;
  s.actionDirection=signal.facing||s.direction||s.lastTravel||1;
  s.direction=s.actionDirection;s.lastTravel=s.direction;s.travelUntil=now+850;s.shape=signal.shape;
 }
 if(s.frames>=2&&!flick){
  const previous=s.shape||'neutral';
  if(['neutral','forward','reverse','duck','edge'].includes(signal.shape)&&now>=(s.flickUntil||0))s.armed=true;
  if(s.armed&&previous!==signal.shape&&now-(s.lastAction??-Infinity)>380){
   if(['jump','leap','kick'].includes(signal.shape)){
    jump=signal.shape==='jump';leap=signal.shape==='leap';kick=signal.shape==='kick';
    s.actionDirection=signal.facing||(leap?(s.direction||s.lastTravel||1):s.direction||0);
    s.travelUntil=now+(leap?1300:jump?850:0);s.armed=false;s.lastAction=now;
   }
  }
  s.shape=signal.shape;
  if(s.shape==='shoot'){s.direction=0;if(now-(s.shootSince??now)>=(fastFire?150:420)&&now-(s.lastShot??-Infinity)>=(fastFire?220:520)){shoot=true;s.lastShot=now;s.pendingFlick=null;s.armed=false;}}
  else if(s.shape==='forward'){s.direction=1;s.lastTravel=1}
  else if(s.shape==='reverse'){s.direction=-1;s.lastTravel=-1}
  else if(s.shape==='edge'){if(!s.edgeAt)s.edgeAt=now;if(now-s.edgeAt>220)s.direction=0;}
  else if(['jump','leap'].includes(s.shape)&&now<(s.travelUntil||0))s.direction=s.actionDirection||0;
  else s.direction=0;
 }
 if(signal.shape!=='edge')s.edgeAt=0;
 const flickActive=now<(s.flickUntil||0);
 // A quick flick may finish with bent fingers; carry initial takeoff.
 if(flickActive&&!['forward','reverse','kick'].includes(s.shape))s.direction=s.actionDirection||0;
 return {direction:s.direction||0,walkStrength:s.direction?(s.shape==='leap'&&!flickActive?1.25:1):0,duck:s.shape==='duck'&&!flickActive,jump,leap,kick,shoot,shootDirection:signal.facing||s.lastTravel||1,fireHeld:fastFire&&signal.shape==='shoot'&&s.shape==='shoot'&&s.frames>=2&&now-(s.shootSince??now)>=150&&!flickActive,flick:flickActive};
}
