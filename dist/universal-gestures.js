import {naturalHop} from './family-motion.js?v=69'
// Normalized body-relative controls shared by both adventure campaigns.
// All discrete gestures are debounced and require release to re-arm.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??1)>.35&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
export function resetUniversal(s){s.hop=null;s.universal=null;}
export function universalBodyGesture(s,d,now,{standing=true,autoMove=true,autoFire=false,crouchMove=false,diagonalAim=false}={}){
 const l=d.l||[],u=Math.max(.045,d.size||.12),a=d.aspect||1;
 const g=s.universal??=( {lean:0,dir:0,neutral:null,baseY:d.y,baseSize:u,frames:{},armed:{jump:false,special:false,pause:false},at:{},pauseSince:null,duck:false} );
 const both=(i,j)=>visible(l[i])&&visible(l[j]);
 const mid=(i,j,k)=>(l[i][k]+l[j][k])/2;
 const torso=both(11,12),hips=both(23,24),cx=torso?mid(11,12,'x'):d.x;
 let lean=torso&&hips?-(cx-mid(23,24,'x'))*a/u:torso&&visible(l[0])?-(l[0].x-cx)*a/u:0;
 if(g.neutral===null)g.neutral=clamp(lean,-.08,.08);
 const relativeLean=lean-g.neutral;
 // Strong intentional motion gets a faster filter; near-neutral noise
 // still receives smoothing and the existing hysteresis.
 const leanWeight=Math.abs(relativeLean)>.21?.75:.48;
 g.lean=g.lean*(1-leanWeight)+relativeLean*leanWeight;
 let candidate=Math.abs(g.lean)>(g.dir?.05:.085)?Math.sign(g.lean):0;
 const count=(key,on)=>g.frames[key]=on?(g.frames[key]||0)+1:0;
 if(candidate===g.candidate){if(count('lean',true)>=2)g.dir=candidate;}else{g.candidate=candidate;g.frames.lean=1;}
 if(Math.abs(relativeLean)>.19&&candidate!==0&&Math.sign(relativeLean)===candidate&&torso&&hips)g.dir=candidate;
 const arms=[[11,13,15],[12,14,16]].map(([i,j,k])=>{
  const sh=l[i],el=l[j],w=l[k];if(!visible(sh)||!visible(w))return null;
  const dx=(w.x-sh.x)*a/u,dy=(w.y-sh.y)/u,ex=visible(el)?(el.x-sh.x)*a/u:0;
  const out=(sh.x<cx?-1:1)*dx;
  const forward=Number.isFinite(w.z)&&Number.isFinite(sh.z)&&(sh.z-w.z)*a/u>.32&&Math.abs(dx)<.70&&Math.abs(dy)<.60;
  const quality=Math.min(sh.visibility??1,w.visibility??1),strong=quality>=.62;
  return {strong,strongRaise:strong&&dy<-.32,strongWide:strong&&out>.64&&Math.abs(dy)<.32&&(!visible(el)||Math.sign(ex)===Math.sign(dx)),strongForward:strong&&forward&&(sh.z-w.z)*a/u>.48,diagonal:out>.30&&dy<-.26&&dy>-.95,raised:dy<-.19,wide:out>.48&&Math.abs(dy)<.42&&(!visible(el)||Math.sign(ex)===Math.sign(dx)),cross:(sh.x<cx?w.x>cx+.012*u:w.x<cx-.012*u)&&dy>-.12&&dy<.75,forward,down:dy>.05,dir:-Math.sign(dx)};
 });
 const valid=arms.filter(Boolean),raised=valid.filter(x=>x.raised).length;
 const raise=raised===2,wide=valid.length===2&&valid.every(x=>x.wide),cross=valid.length===2&&valid.every(x=>x.cross);
 const knee=(h,k,f)=>{if(![h,k,f].every(i=>visible(l[i])))return null;const x=(l[h].x-l[k].x)*a,y=l[h].y-l[k].y,z=(l[f].x-l[k].x)*a,w=l[f].y-l[k].y;return Math.acos(clamp((x*z+y*w)/Math.max(.000001,Math.hypot(x,y)*Math.hypot(z,w)),-1,1))*180/Math.PI};
 const knees=[knee(23,25,27),knee(24,26,28)],bent=knees.every(x=>x!==null&&x<148),delta=(g.baseY-d.y)/u;
 const shift=Math.abs(Math.log(u/g.baseSize))>.24;
 if(shift){g.baseSize=u;g.baseY=d.y;g.duck=false;}
 const dip=!shift&&(standing?(delta<-.17||(bent&&delta<-.055)):delta<-.16);
 if(count('duck',dip)>=2||(dip&&delta<-.29&&torso))g.duck=true;
 if(count('unduck',!dip&&(!standing||!bent))>=2)g.duck=false;
 if(!g.duck&&!dip&&Math.abs(delta)<.1){g.baseY=g.baseY*.96+d.y*.04;g.baseSize=g.baseSize*.96+u*.04;}
 // Do not arm on a partial/occluded pose. Require both hands down after tracking acquisition.
 if(valid.length===2&&raised===0&&!wide&&!cross)g.armed.jump=true;
 if(valid.length===2&&!wide)g.armed.special=true;
 if(valid.length===2&&!cross){g.armed.pause=true;g.pauseSince=null;}
 if(cross)g.pauseSince??=now;else g.pauseSince=null;
 let pause=false,jump=false,special=false,shoot=false;
 if(cross&&g.armed.pause&&count('cross',true)>=3&&now-g.pauseSince>=450){pause=true;g.armed.pause=false;}else if(!cross)count('cross',false);
 const jumpFrames=count('raise',raise&&!cross&&!dip&&!g.duck);
 if((jumpFrames>=2||(jumpFrames===1&&valid.every(x=>x.strongRaise)))&&g.armed.jump&&now-(g.at.jump??-Infinity)>=550){jump=true;g.armed.jump=false;g.at.jump=now;}
 if(standing&&naturalHop(s,d,now)&&!cross&&now-(g.at.jump??-Infinity)>=380){
  jump=true;g.duck=false;g.armed.jump=false;g.at.jump=now
 }
 const wideFrames=count('wide',wide&&!cross&&!raise&&!g.duck);
 if((wideFrames>=2||(wideFrames===1&&valid.every(x=>x.strongWide)))&&g.armed.special&&now-(g.at.special??-Infinity)>=850){special=true;g.armed.special=false;g.at.special=now;}
 const diagonal=diagonalAim&&!raise&&!wide&&!cross?valid.find(x=>x.diagonal):null;
 const attack=diagonal||valid.find(x=>x.forward)||(!wide?valid.find(x=>x.wide):null);
 const attackFrames=count('attack',!!attack&&!wide&&!cross&&!raise&&(!g.duck||crouchMove));
 const fireHeld=attackFrames>=2||(attackFrames===1&&!!(attack?.strongForward||attack?.strongWide||(diagonal&&attack?.strong)));
 if(fireHeld&&now-(g.at.shoot??-Infinity)>=300){shoot=true;g.at.shoot=now;}
 if(autoFire&&!cross&&!raise&&!wide&&(!g.duck||crouchMove)&&now-(g.at.shoot??-Infinity)>=300){shoot=true;g.at.shoot=now;}
 const direction=(g.duck&&!crouchMove)||cross?0:g.dir||(autoMove?1:0);
 return {jump,jumpKind:'leap',duck:g.duck,shoot:shoot&&!special&&!jump&&!pause,fireHeld:fireHeld&&!special&&!jump&&!pause,aimUp:!!diagonal,shootDirection:attack?.forward?(g.dir||0):attack?.dir||direction||0,special,pause,direction,walkStrength:direction?(g.dir?.88:.76):0,kneeReady:knees.every(x=>x!==null),confidence:d.appearanceQuality??1,action:cross?'Cross arms':g.duck?'Duck':jump?'Jump':special?'Special power':shoot?'Attack':direction<0?'Back':direction?'Forward':'Stop',timestamp:now};
}
