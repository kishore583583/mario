// Original arcade challenge stages, using shared child-friendly combat mechanics.
export const BLASTER_LEVELS=['assault','fortress','foundry','citadel'];
export const BLASTER_LENGTHS={assault:22600,fortress:24200,foundry:23200,citadel:25100};
export const BLASTER_NAMES={assault:'Jungle Assault',fortress:'Frozen Fortress',foundry:'Molten Foundry',citadel:'Orbital Citadel'};
export const BLASTER_THEME={
 assault:{index:0,step:570,wall:false,accent:'#ffc76b'},
 fortress:{index:1,step:550,wall:true,accent:'#7ee7ff'},
 foundry:{index:2,step:530,wall:true,accent:'#ff985c'},
 citadel:{index:3,step:520,wall:true,accent:'#c89bff'}
};
export const BLASTER_DIFFICULTIES=Object.freeze({
 family:Object.freeze({step:1,hp:1,boss:1,cadence:1,projectile:1,windup:1,grace:1.65}),
 arcade:Object.freeze({step:.90,hp:1.25,boss:1.25,cadence:.85,projectile:1.18,windup:.9,grace:1.45}),
 expert:Object.freeze({step:.81,hp:1.55,boss:1.50,cadence:.72,projectile:1.35,windup:.8,grace:1.2})
});
export const blasterDifficulty=key=>BLASTER_DIFFICULTIES[key]||BLASTER_DIFFICULTIES.family;
export const WEAPONS=[
 {name:'Star blaster',color:'#ffdb70',rate:.40,speed:900,damage:1,spread:[0],radius:9},
 {name:'Rapid blaster',color:'#ffb264',rate:.14,speed:1050,damage:1,spread:[0],radius:7},
 {name:'Tri-spread',color:'#6fffd4',rate:.42,speed:850,damage:1,spread:[-.22,0,.22],radius:9},
 {name:'Laser beam',color:'#73deff',rate:.24,speed:1750,damage:2,spread:[0],radius:6,pierce:true},
 {name:'Energy cannon',color:'#f5a1ff',rate:.60,speed:660,damage:4,spread:[0],radius:20},
 {name:'Homing stars',color:'#f7f68c',rate:.35,speed:700,damage:2,spread:[0],radius:11,homing:true}
];
export const bossPhase=o=>o.hp/o.maxHp>2/3?1:o.hp/o.maxHp>1/3?2:3;
export function robotGeometry(o){
 const base=o.robotKind==='boss'?(o.wall?{height:300,halfWidth:146}:{height:235,halfWidth:105}):o.robotKind==='mini'?{height:70,halfWidth:39}:o.robotKind==='scout'?{height:76,halfWidth:46}:o.robotKind==='drone'?{height:96,halfWidth:55}:o.robotKind==='turret'?{height:107,halfWidth:61}:{height:111,halfWidth:62};
 const scale=o.sizeScale||1;return {height:base.height*scale,halfWidth:base.halfWidth*scale};
}
// Deterministic spring arcs with a grounded recovery period; no animation
// dependent collision drift or frame-rate-dependent randomness.
export function blasterEnemyMotion(o,time){
 const seed=(o.base%997)/997,kind=o.robotKind;
 if(o.flying){const scout=kind==='scout',f=scout?1.7:.95;return {x:o.base+Math.sin(time*f+seed*6.28)*(scout?120:94),y:o.baseY+Math.sin(time*f*1.5+seed*6.28)*(scout?58:43),squash:1};}
 if(kind==='turret'||o.wall)return {x:o.base,y:o.baseY,squash:1};
 const boss=kind==='boss',mini=kind==='mini',period=boss?4.1:mini?2.3:3.2,phase=((time/period+seed)%1+1)%1,u=Math.max(0,Math.min(1,(phase-.25)/.65));
 const lift=phase>.25&&phase<.90?Math.sin(Math.PI*u)**2:0;
 const height=boss?52:mini?114:60;
 const squash=phase>.13&&phase<.25?1-.12*Math.sin((phase-.13)/.12*Math.PI):phase>.90?1-.10*Math.sin((phase-.90)/.1*Math.PI):1+lift*.065;
 return {x:o.base+Math.sin(time*(boss?.65:mini?1.35:.9)+seed*6.28)*(boss?32:mini?108:68),y:o.baseY-height*lift,squash};
}
export function claimBlasterCapsule(o,playerId,teamSize){
 if(o.taken||o.type!=='capsule')return false;
 o.claimed??=[];if(o.claimed.includes(playerId))return false;
 o.claimed.push(playerId);o.taken=o.claimed.length>=teamSize;return true;
}
export function robotCenter(o){return o.y-robotGeometry(o).height*.53;}
export function chooseBlasterAngle(origin,face,objects,forcedUp=false){
 if(forcedUp)return -.68;
 const targets=objects.filter(o=>o.robotKind&&!o.hit&&!o.taken&&(o.x-origin.x)*face>20&&(o.x-origin.x)*face<650&&Math.abs(robotCenter(o)-origin.y)<440);
 // Deal with close ground threats first; otherwise lead a flying target
 // with a shallow or steep diagonal. No extra gesture is required.
 targets.sort((a,b)=>Math.hypot(a.x-origin.x,robotCenter(a)-origin.y)+(a.flying?0:-90)-Math.hypot(b.x-origin.x,robotCenter(b)-origin.y)-(b.flying?0:-90));
 const target=targets[0];if(!target)return 0;
 const dy=robotCenter(target)-origin.y,dx=Math.abs(target.x-origin.x);
 if(!target.flying&&!target.wall&&Math.abs(dy)<45)return 0;
 return Math.max(-1.05,Math.min(.65,Math.atan2(dy,dx)));
}
export function blasterVelocity(face,speed,angle=0,spread=0){const a=angle+Math.atan(spread);return {vx:face*Math.cos(a)*speed,vy:Math.sin(a)*speed};}
export function buildBlasterWorld(level,ground=665,players=1,viewWidth=1600,screenWidth=viewWidth,difficultyKey="family"){
 const theme=BLASTER_THEME[level],end=BLASTER_LENGTHS[level],o=[],team=Math.max(1,Math.min(4,players)),difficulty=blasterDifficulty(difficultyKey);
 const enemy=(x,kind,y=ground)=>{const boss=kind==='boss',flying=['drone','scout'].includes(kind),wall=boss&&theme.wall,maxHp=Math.ceil(boss?(([75,92,105,120][theme.index])+Math.max(0,team-1)*30)*difficulty.boss:(kind==='turret'?5:['scout','mini','drone'].includes(kind)?2:3)*difficulty.hp);return {type:'enemy',robotKind:kind,x,base:x,y,baseY:y,hp:maxHp,maxHp,flying,wall,guardian:boss,sizeScale:1+.045*(team-1),face:-1,dodged:[],bumped:[],nextThrow:0};};
 // First encounter is visible in the opening camera rather than down an empty corridor.
 const opening=Math.max(screenWidth*.40+175,Math.min(950,viewWidth*.77));
 for(let n=0,x=opening;x<end-2200;n++,x+=Math.round(theme.step*difficulty.step)){
   const h=n%4===1?145:95; o.push({type:'platform',x:x+180,y:ground-h,w:230+(n%3)*38,h:42});
   // Reachable stair-stepped ledges, bonus routes and smooth lifts. The main
   // ground path stays open and no lift is required to finish the stage.
   if(n%2===0){
    const ledge={type:'platform',x:x+315,y:ground-h-95,w:175,h:42};
    if(n%4===2)ledge.motion={x:ledge.x,y:ledge.y,ax:42,ay:26,rate:.78,phase:n*.5};
    o.push(ledge);
    if(!ledge.motion&&n%6===0)o.push({type:'capsule',kind:'power',x:ledge.x,y:ledge.y-55});
   }
   if(n%5===1){const lift={type:'platform',x:x+410,y:ground-112,w:148,h:42};lift.motion={x:lift.x,y:lift.y,ax:24,ay:40,rate:.85,phase:n*.4};o.push(lift);}
   if(n%5===2)o.push(enemy(x+180,'turret',ground-h));
   const kind=n%5===3?'turret':n%3===1?'drone':'rover';
   o.push(enemy(x,kind,kind==='drone'?ground-135-(n%3)*35:ground));
   if(n%3===0)o.push(enemy(x+Math.min(270,viewWidth*.15),'mini'));
   if(n===0)o.push(enemy(x+Math.min(125,viewWidth*.13),'scout',ground-205));
   if(n%4===1)o.push(enemy(x+275,'scout',ground-220-(theme.index%2)*50));
   if(team>=2&&n%3===2)o.push(enemy(x+310,'mini'));
   if(team>=3&&n%3===1)o.push(enemy(x+380,'drone',ground-190));
   if(team>=4&&n%4===3)o.push(enemy(x+345,'turret'));
   if(difficultyKey==='expert'&&n%5===2)o.push(enemy(x+210,'scout',ground-280));
   if(n%9===0)o.push({type:'capsule',kind:'mech',x:x+420,y:ground-65});
   if(n%3===0)o.push({type:'capsule',kind:'weapon',x:x-290,y:ground-56});
   if(n%4===1)o.push({type:'capsule',kind:'health',x:x+380,y:ground-56});
   if(n%5===2)o.push({type:'capsule',kind:'shield',x:x-250,y:ground-56});
   if(n%9===6)o.push({type:'capsule',kind:'life',x:x+365,y:ground-55});
   if(n%3===2)o.push({type:'capsule',kind:'power',x:x+390,y:ground-56});
   if(n%4===2)o.push({type:'kickbrick',x:x-145,y:ground-76,w:72,h:76,spent:false,bump:0});
 }
 o.push({type:'capsule',kind:'health',x:end-1850,y:ground-55},{type:'capsule',kind:'power',x:end-1500,y:ground-55},{type:'capsule',kind:'shield',x:end-1100,y:ground-55},enemy(end-475,'boss'));
 return o;
}
export function damageRobot(o,amount){if(o.hit)return false;o.hp=Math.max(0,o.hp-amount);return o.hp===0;}
export function canFinishBlaster(objects){return objects.some(o=>o.robotKind==='boss'&&o.hit);}
