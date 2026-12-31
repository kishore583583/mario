// Four original action squad heroes share the existing control and combat engine.
export const ACTION_HERO_START=77;
export const ACTION_HERO_IDS=Object.freeze([77,78,79,80]);
export const ACTION_POSES=Object.freeze(['idle','runA','runB','shoot','jump','crouch','special','win']);
export function actionPoseIndex(kind='idle',frame=0){
 if(kind==='run')return 1+(Math.abs(frame)%2);
 return ({idle:0,shoot:3,jump:4,fall:4,crouch:5,kick:6,special:6,win:7})[kind]??0;
}
export function actionPoseSlot(id,kind='idle',frame=0){return (id-ACTION_HERO_START)*8+actionPoseIndex(kind,frame);}
export function actionEnemySlot(kind,ice=false){return kind==='boss'?(ice?7:6):(ice?3:0)+({rover:0,drone:1,turret:2}[kind]??0);}
export function blasterVisualPose({finished=false,crouching=false,air=false,casting=false,walking=false,firing=false}={}){
 // Continue the locomotion animation while firing so auto-fire does not
 // freeze characters in a shooting stance for the whole level.
 return finished?'win':crouching?'crouch':air?'jump':casting?'special':walking?'run':firing?'shoot':'idle';
}

export const actionExtraSlot=(id,pose)=>(id-ACTION_HERO_START)*2+(pose==='crouchRun'?1:0);
export function actionRobotArt(o,index){
 if(o.robotKind==='boss'&&o.wall)return {atlas:'reinforcements',slot:index===1||index===3?7:6};
 if(index>=2||o.robotKind==='mini'||o.robotKind==='scout'){
  if(o.robotKind==='boss')return {atlas:'reinforcements',slot:index===3?7:6};
  if(o.robotKind==='scout'&&index<2)return {atlas:'reinforcements',slot:8};
  return {atlas:'reinforcements',slot:(index%2)*3+(o.flying?1:o.robotKind==='turret'?2:0)};
 }
 return {atlas:'original',slot:actionEnemySlot(o.robotKind,index===1)};
}
