import {PERSPECTIVE_LEVELS,DEFAULT_VIEW,joins,gapBetween} from './perspective.mjs';
// The world is an explicit graph of walkable nodes. Bridges and lift change connectivity;
// visual meshes never determine movement, so the fox cannot accidentally fall.
export const LEVELS=[
 {name:'Rosewater Terrace',subtitle:'The first light',accent:'#bf774d',sky:['#ffd7b6','#fff2d9','#a6ded0'],
  nodes:{start:[-4.35,1,2],dock:[-2.15,1,2],span:[0,1,2],landing:[2.15,1,2],turn:[3.65,1,2],step1:[3.65,1.45,1.14],step2:[3.65,1.9,.28],garden:[3.65,2.2,-.58],exit:[3.65,2.2,-2.0]},
  fixed:[['start','dock'],['landing','turn'],['turn','step1'],['step1','step2'],['step2','garden'],['garden','exit']],
  bridges:[{id:'rose',at:'span',initial:1,aligned:0,ends:['dock','landing'],label:'Turn bridge'}],exit:'exit',gems:['turn','garden']},
 {name:'Moonmist Sanctuary',subtitle:'The way home',accent:'#6d819c',sky:['#c5b6f4','#e9d9ff','#a7e6ed'],
  nodes:{start:[-4.35,1,2],dock:[-2.1,1,2],span:[0,1,2],lift:[2.25,1,2],moon:[2.25,2.7,-.15],garden:[2.25,2.7,-2.25],exit:[4.25,2.7,-2.25]},
  fixed:[['start','dock'],['garden','exit']],
  bridges:[{id:'rose',at:'span',initial:1,aligned:0,ends:['dock','lift'],liftEnd:'low',label:'Turn sun bridge'},{id:'moon',at:'moon',initial:0,aligned:1,ends:['lift','garden'],liftEnd:'high',label:'Turn moon bridge'}],
  lift:{node:'lift',low:1,high:2.7},exit:'exit',gems:['lift','garden']},
 {name:'Indraloka Sky Court',subtitle:'The rainbow passage',accent:'#ba7821',sky:['#c9eaff','#fff0bf','#efb7e2'],animal:'elephant',
 nodes:{start:[-4.35,1,2.3],dock:[-2.15,1,2.3],light:[0,1,2.3],landing:[2.25,1,2.3],moon:[2.25,1,.15],garden:[2.25,1,-2.05],exit:[4.35,1,-2.05]},
 fixed:[['start','dock'],['garden','exit']],bridges:[{id:'moon',at:'moon',initial:0,aligned:1,ends:['landing','garden'],label:'Turn lotus bridge'}],
 alignment:{yaw:0,pitch:.57,tolerance:.13,points:[[-4.2,2.53,-.65],[-2.25,3.78,-.65]],edges:[['dock','light'],['light','landing']]},exit:'exit',gems:['landing','garden']},
 {name:'Lotus Lake of Svarga',subtitle:'The sacred garden',accent:'#937138',sky:['#69d7e0','#e0f9dd','#ffc6a0'],animal:'cow',
 nodes:{start:[-4.4,1,1.9],dock:[-2.15,1,1.9],span:[0,1,1.9],lift:[2.25,1,1.9],light:[2.25,2.85,-.3],garden:[2.25,2.85,-2.45],exit:[4.5,2.85,-2.45]},
 fixed:[['start','dock'],['garden','exit']],bridges:[{id:'rose',at:'span',initial:1,aligned:0,ends:['dock','lift'],liftEnd:'low',label:'Turn golden bridge'}],
 lift:{node:'lift',low:1,high:2.85},
 alignment:{yaw:Math.PI/2,pitch:.57,tolerance:.13,points:[[-2.2,2.4,-1.05],[-2.2,3.65,.9]],edges:[['lift','light'],['light','garden']],liftHigh:true},exit:'exit',gems:['lift','garden']}
,...PERSPECTIVE_LEVELS];
export function newPuzzle(index=0){return {index,node:'start',angles:Object.fromEntries(LEVELS[index].bridges.map(b=>[b.id,b.initial])),lift:0,aligned:false,view:{...DEFAULT_VIEW},crossed:[],gems:[],moves:0,complete:false};}
export function position(state,id){const p=[...LEVELS[state.index].nodes[id]];if(id===LEVELS[state.index].lift?.node)p[1]=state.lift?LEVELS[state.index].lift.high:LEVELS[state.index].lift.low;return p;}
export function links(state){
 const level=LEVELS[state.index],list=level.fixed.map(e=>[...e]);
 for(const b of level.bridges){
  if(state.angles[b.id]!==b.aligned)continue;
  for(const end of b.ends){if(end===level.lift?.node&&b.liftEnd&&state.lift!==(b.liftEnd==='high'?1:0))continue;list.push([b.at,end]);}
 }
 if(level.perspective){list.push(...(state.lift?level.highLinks??[]:level.lowLinks??[]).map(e=>[...e]));for(const seam of joins(level,state.view))list.push([seam.a,seam.b]);}
 if(level.alignment&&state.aligned){for(const e of level.alignment.edges){if(level.alignment.liftHigh&&e.includes(level.lift?.node)&&!state.lift)continue;list.push([...e]);}}
 return list;
}
export const angleDifference=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export function alignmentScore(state,yaw,pitch){const a=LEVELS[state.index].alignment;if(!a)return 0;return Math.max(0,1-Math.hypot(angleDifference(yaw,a.yaw),pitch-a.pitch)/.78);}
export function alignView(state,yaw,pitch){const a=LEVELS[state.index].alignment;if(!a||state.complete||state.aligned||angleDifference(yaw,a.yaw)>a.tolerance||Math.abs(pitch-a.pitch)>a.tolerance)return false;state.aligned=true;state.moves++;return true;}
export function setView(state,yaw,pitch){state.view={yaw,pitch};return joins(LEVELS[state.index],state.view);}
export function opticalSeam(state,a,b){return LEVELS[state.index].seams?.find(s=>(s.a===a&&s.b===b)||(s.a===b&&s.b===a))??null;}
export function opticalFocus(state){const level=LEVELS[state.index];if(!level.perspective)return null;
 const candidates=level.seams.flatMap(s=>{const a=route(state,s.a),b=route(state,s.b);if(!a&&!b)return [];if(state.crossed.includes(s.id)&&a&&b)return [];return [{seam:s,from:a&&(!b||a.length<=b.length)?s.a:s.b,to:a&&(!b||a.length<=b.length)?s.b:s.a,open:joins(level,state.view).some(j=>j.id===s.id),distance:Math.min(a?.length??999,b?.length??999),crossed:state.crossed.includes(s.id)}]});
 return candidates.sort((a,b)=>Number(a.crossed)-Number(b.crossed)||a.distance-b.distance)[0]??null;
}
export function seamById(state,id){return LEVELS[state.index].seams?.find(s=>s.id===id);}
export function perspectiveCloseness(state,seam){const l=LEVELS[state.index];return Math.max(0,1-gapBetween(l.nodes[seam.a],l.nodes[seam.b],state.view)/2.7);}
export function neighbors(state,node=state.node){return links(state).flatMap(([a,b])=>a===node?[b]:b===node?[a]:[])}
export function route(state,target){
 if(!LEVELS[state.index].nodes[target])return null;
 const q=[[state.node]],seen=new Set([state.node]);while(q.length){const path=q.shift(),at=path.at(-1);if(at===target)return path;for(const n of neighbors(state,at))if(!seen.has(n)){seen.add(n);q.push([...path,n]);}}
 return null;
}
export function turnBridge(state,id){const bridge=LEVELS[state.index].bridges.find(b=>b.id===id);if(!bridge||state.node===bridge.at||state.complete)return false;state.angles[id]=1-state.angles[id];state.moves++;return true;}
export function moveLift(state){const lift=LEVELS[state.index].lift;if(!lift||state.complete)return false;state.lift=1-state.lift;state.moves++;return true;}
export function arrive(state,node){if(!neighbors(state).includes(node)||state.complete)return false;const seam=opticalSeam(state,state.node,node);if(seam&&!state.crossed.includes(seam.id))state.crossed.push(seam.id);state.node=node;state.moves++;const level=LEVELS[state.index];if(level.gems.includes(node)&&!state.gems.includes(node))state.gems.push(node);if(node===level.exit&&level.gems.every(g=>state.gems.includes(g)))state.complete=true;return true;}
export function guidance(state){
 const level=LEVELS[state.index];if(state.complete)return 'The path is complete.';
 if(level.perspective){
  if(level.lift&&state.node===level.lift.node){if(!state.lift)return 'Raise the lift to the upper terraces.';}
  const focus=opticalFocus(state);if(focus&&!focus.open)return 'Rotate and tilt the world until the two glowing balcony ends touch. Look for a gold and blue pair.';
  if(focus?.open)return 'The balconies touch in this view. Tap the bright join to cross, then rotate for the next one.';
  if(!route(state,level.exit))return level.lift&&!state.lift?'Reach the lift, then raise it.':'Explore the connected terraces and turn any disconnected bridge.';
  if(!level.gems.every(g=>state.gems.includes(g)))return 'Collect every golden seed, including the side gardens, before entering the gate.';
  return 'Walk to the golden gate.';
 }
 if(state.index===0){if(!route(state,'landing')&&!['landing','turn','step1','step2','garden','exit'].includes(state.node))return 'Turn the bridge until it joins the two terraces.';return 'Follow the stepping stones up to the golden gate.';}
 if(state.index===2){if(!state.aligned)return 'Swipe the sky to line up the two golden halos. The rainbow path will appear.';if(!route(state,'garden'))return 'Drag the lotus bridge until it joins the second courtyard.';return 'Gather both golden seeds and enter the jewel palace.';}
 if(state.index===3){if(['start','dock','span'].includes(state.node)){if(state.lift)return 'Lower the lotus lift to the first garden.';if(!route(state,'lift'))return 'Turn the golden bridge toward the lotus lift.';return 'Walk onto the lotus lift.';}if(state.node==='lift'&&!state.lift)return 'Drag the lift up to the higher terrace.';if(!state.aligned)return 'Orbit the garden until the two golden halos overlap.';return 'Follow the luminous path to the lotus shrine.';}
 if(['start','dock','span'].includes(state.node)){if(state.lift)return 'Lower the lift to the first terrace.';if(!route(state,'lift'))return 'Turn the sun bridge to reach the lift.';return 'Walk onto the lift.';}
 if(state.node==='lift'&&!state.lift)return 'Raise the lift to the upper garden.';
 if(!route(state,'garden')&&['lift','moon'].includes(state.node))return 'Turn the moon bridge to connect the upper gardens.';
 return 'Follow the path to the moon gate.';
}
