// An optical join is a view-dependent edge between separate 3D surfaces.
// Geometry is never spawned, moved, or teleported by the camera. The projected
// endpoints must coincide before the path opens, and it disconnects when viewed
// from another angle. A crossing is animated only with the matching view held.
export const DEFAULT_VIEW={yaw:Math.PI/4,pitch:.57};
export function rayEnd(p,yaw,pitch,d){return [p[0]+Math.cos(yaw)*d,p[1]+Math.tan(pitch)*d,p[2]+Math.sin(yaw)*d];}
export function projectPoint(p,yaw,pitch){const sa=Math.sin(yaw),ca=Math.cos(yaw),sb=Math.sin(pitch),cb=Math.cos(pitch),d=p[0]*ca+p[2]*sa;return [p[0]*sa-p[2]*ca,d*sb-p[1]*cb,d*cb+p[1]*sb];}
export function gapBetween(a,b,view){const p=projectPoint(a,view.yaw,view.pitch),q=projectPoint(b,view.yaw,view.pitch);return Math.hypot(p[0]-q[0],p[1]-q[1]);}
export function isOpticalJoin(level,seam,view){
 if(!view)return false;return gapBetween(level.nodes[seam.a],level.nodes[seam.b],view)<=.19;
}
export const joins=(level,view)=>level.seams?.filter(seam=>isOpticalJoin(level,seam,view))??[];
const chain=(...ids)=>ids.slice(1).map((id,i)=>[ids[i],id]);
function gate(nodes,id,a,b,yaw,pitch,d){nodes[b]=rayEnd(nodes[a],yaw,pitch,d);return {id,a,b,yaw,pitch};}
function sunHall(){
 const nodes={start:[-3.5,1,5.55],court:[-3.5,1,4.05],lotus:[-5.2,1,4.05],sunA:[-3.5,1,2.5]};
 const s1=gate(nodes,'sun','sunA','sunB',0,.57,3.5);
 const y=nodes.sunB[1];Object.assign(nodes,{upperCourt:[0,y,.2],starA:[2.4,y,.2]});
 const s2=gate(nodes,'star','starA','starB',Math.PI/2,.57,-3.2);
 const h=nodes.starB[1];Object.assign(nodes,{lotusGate:[4.05,h,-3],exit:[5.55,h,-3]});
 return {name:'Amaravati · Hall of the Sun',subtitle:'Two impossible crossings',sky:['#ffcd91','#fff1b0','#a5dfd4'],accent:'#bc7829',animal:'elephant',perspective:true,nodes,
 fixed:[...chain('start','court','sunA'),['court','lotus'],...chain('sunB','upperCourt','starA'),...chain('starB','lotusGate','exit')],bridges:[],seams:[s1,s2],gems:['lotus','upperCourt','lotusGate'],exit:'exit',
 ornaments:[{node:'start',x:1.35,z:.25,kind:'palace',color:'#e9897a'},{node:'lotus',x:-1.05,z:0,kind:'lotus'},{node:'upperCourt',x:.05,z:-1.15,kind:'palace',color:'#dca5ed'},{node:'lotusGate',x:0,z:-1.25,kind:'tree'},{node:'exit',x:.35,z:-.75,kind:'gate'}]};
}
function moonLabyrinth(){
 const nodes={start:[-7,1,2.6],moonPool:[-5.7,1,2.6],firstA:[-4.3,1,2.6]};
 const s1=gate(nodes,'moonrise','firstA','firstB',Math.PI/2,.57,2.6),y=nodes.firstB[1];
 Object.assign(nodes,{dock:[-2.15,y,5.2],span:[0,y,5.2],landing:[2.15,y,5.2],middle:[3.7,y,5.2],secondA:[3.7,y,3.1]});
 const s2=gate(nodes,'archive','secondA','secondB',0,.57,-3.1),h=nodes.secondB[1];Object.assign(nodes,{archive:[.6,h,.1],thirdA:[-.8,h,.1]});
 const s3=gate(nodes,'moonbeam','thirdA','thirdB',-Math.PI/4,.57,3.2),p=nodes.thirdB;
 Object.assign(nodes,{moonCourt:[3,p[1],p[2]],exit:[4.7,p[1],p[2]]});
 return {name:'Chandra’s Moon Labyrinth',subtitle:'Three crossings and a turning bridge',sky:['#948de5','#ded8ff','#8de2e4'],accent:'#6b56a7',animal:'fox',perspective:true,nodes,
 fixed:[...chain('start','moonPool','firstA'),['firstB','dock'],...chain('landing','middle','secondA'),...chain('secondB','archive','thirdA'),...chain('thirdB','moonCourt','exit')],
 bridges:[{id:'rose',at:'span',initial:1,aligned:0,ends:['dock','landing'],label:'Turn moon bridge'}],seams:[s1,s2,s3],gems:['moonPool','middle','archive','moonCourt'],exit:'exit',
 ornaments:[{node:'start',x:0,z:-1.4,kind:'palace',color:'#9384dc'},{node:'middle',x:1.4,z:0,kind:'palace',color:'#8eaddb'},{node:'archive',x:1.25,z:0,kind:'tree'},{node:'moonCourt',x:0,z:-1.25,kind:'lotus'},{node:'exit',x:.4,z:-.7,kind:'gate'}]};
}
function meru(){
 const nodes={start:[-7.2,2.5,3.7],fork:[-6.0,2.5,3.7],flower:[-6,2.5,5.3],firstA:[-4.7,2.5,3.7]};
 const s1=gate(nodes,'cloud','firstA','firstB',Math.PI/2,.57,-3),low=nodes.firstB[1];
 Object.assign(nodes,{dock:[-3,low,.7],lift:[-1.65,low,.7],upperDock:[-.3,2.85,.7],upperCourt:[-.3,2.85,2.7],secondA:[1.6,2.85,2.7]});
 const s2=gate(nodes,'sunrise','secondA','secondB',0,.40,3),h=nodes.secondB[1];Object.assign(nodes,{sunCourt:[4.6,h,.8],thirdA:[4.6,h,-1.2]});
 const s3=gate(nodes,'rain','thirdA','thirdB',Math.PI/2,.74,-2.7),y=nodes.thirdB[1];Object.assign(nodes,{garden:[2.8,y,-3.9],fourthA:[.7,y,-3.9]});
 const s4=gate(nodes,'home','fourthA','fourthB',Math.PI/4,.57,-2.4),g=nodes.fourthB;
 Object.assign(nodes,{finalCourt:[g[0],g[1],g[2]-1.65],exit:[g[0]-1.6,g[1],g[2]-1.65]});
 return {name:'Meru · Palace of Seven Terraces',subtitle:'Four optical joins, a lift, and hidden gardens',sky:['#ffcd8f','#ffe8e1','#96d9df'],accent:'#c77756',animal:'cow',perspective:true,nodes,
 fixed:[...chain('start','fork','firstA'),['fork','flower'],['firstB','dock'],...chain('upperDock','upperCourt','secondA'),...chain('secondB','sunCourt','thirdA'),...chain('thirdB','garden','fourthA'),...chain('fourthB','finalCourt','exit')],
 lowLinks:[['dock','lift']],highLinks:[['lift','upperDock']],lift:{node:'lift',low,high:2.85},bridges:[],seams:[s1,s2,s3,s4],gems:['flower','dock','upperCourt','sunCourt','garden','finalCourt'],exit:'exit',
 ornaments:[{node:'start',x:0,z:-1.3,kind:'palace',color:'#df9876'},{node:'flower',x:0,z:.9,kind:'lotus'},{node:'upperCourt',x:-1.2,z:.0,kind:'palace',color:'#a995e9'},{node:'sunCourt',x:1.28,z:0,kind:'palace',color:'#ed9a82'},{node:'garden',x:.1,z:-1.1,kind:'lotus'},{node:'finalCourt',x:1.2,z:.05,kind:'tree'},{node:'exit',x:-.3,z:-.85,kind:'gate'}]};
}
export const PERSPECTIVE_LEVELS=[sunHall(),moonLabyrinth(),meru()];
