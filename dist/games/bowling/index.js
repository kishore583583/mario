import {world,ball,stepPhysics,COLORS,clamp,lerp,rr,ellipse,poly,text,gradient,shadow,hero,badge,shinyBall,Vec3,imageAsset,validImage} from '../common/arcade.js';
export function loadArt(){return {scenery:imageAsset(new URL('./scenery.webp',import.meta.url))};}
const PIN_Z=10,FRAME_COUNT=3;
export function createGame(roster,fx={}){
 const physics=world(),players=roster.map((p,i)=>({id:i,avatar:p.avatar,total:0,frames:[],rolls:[]}));let active=0,frame=0,roll=0,phase='aim',time=0,aim=0,clock=0,done=false,feedback='Lean to aim • Roll when ready',fallen=new Set(),pins=[];
 const b=ball(physics,.26,0,0,.3,1.7);b.linearDamping=.006;
 function resetPins(){for(const p of pins)physics.removeBody(p.b);pins=[];fallen=new Set();let id=0;for(let row=0;row<4;row++)for(let j=0;j<=row;j++){const x=(j-row/2)*.39,z=PIN_Z+row*.39,body=ball(physics,.16,x,0,z,.15);body.linearDamping=.30;pins.push({id:id++,b:body,x,z});}}
 function resetBall(){b.position.set(aim,0,.3);b.velocity.setZero();b.angularVelocity.setZero();b.wakeUp();}
 resetPins();resetBall();
 function action(id,type){if(done||id!==active||phase!=='aim')return false;if(type==='brake'){aim=0;resetBall();return true;}phase='rolling';time=0;feedback='';b.position.x=aim;b.velocity.set(-aim*.16,0,type==='special'?12.0:8.7);b.wakeUp();fx.sound?.(240,.15);return true;}
 function resolve(){let hits=0;for(const p of pins){if(fallen.has(p.id))continue;if(Math.hypot(p.b.position.x-p.x,p.b.position.z-p.z)>.17||p.b.velocity.length()>.26){fallen.add(p.id);hits++;}}
  const pl=players[active];pl.total+=hits;pl.rolls.push(hits);roll++;feedback=fallen.size===10&&roll===1?'STRIKE!':fallen.size===10?'SPARE!':hits+' pins!';fx.sound?.(hits>0?600:300,.14);phase='result';time=0;b.velocity.setZero();
 }
 function next(){const pl=players[active];if(roll>=2||fallen.size===10){pl.frames.push(pl.rolls.slice());pl.rolls=[];roll=0;active++;if(active>=players.length){active=0;frame++;}if(frame>=FRAME_COUNT){done=true;phase='done';feedback='Great bowling!';return;}resetPins();}else{for(const p of pins)if(fallen.has(p.id)){physics.removeBody(p.b);p.b.velocity.setZero();}else{p.b.position.set(p.x,0,p.z);p.b.velocity.setZero();p.b.angularVelocity.setZero();}}
 aim=0;resetBall();phase='aim';time=0;feedback='P'+(active+1)+' • aim and roll';}
 let away=0;
 function step(dt,inputs){
  if(!done&&phase==='aim'&&inputs[active]?.active===false&&inputs.some(i=>i.active)){
   away+=dt;
   if(away>1.5){away=0;roll=2;next();return}
  }else away=0;
 if(done)return;clock+=dt;time+=dt;if(phase==='aim'){const inp=inputs[active]||{};if(inp.active!==false){aim=clamp(aim+(inp.direction||0)*dt*1.9,-1.45,1.45);if(inp.brake)aim=lerp(aim,0,dt*5);resetBall();}return;}
 if(phase==='rolling'){stepPhysics(physics,dt);if(b.position.z>12.9||time>2.8||Math.abs(b.position.x)>2.0){if(time<.3)return;b.velocity.setZero();phase='settle';time=0;}}
 else if(phase==='settle'){stepPhysics(physics,dt);if(time>.7)resolve();}
 else if(phase==='result'&&time>1.35)next();
 }
 function draw(ctx,w,h,art){
  const mid=w/2,top=h*.25,bottom=h*.83,front=w*.38,back=w*.17;
  ctx.fillStyle=gradient(ctx,0,0,0,h,'#172b50','#1e4867');ctx.fillRect(0,0,w,h);
  if(validImage(art?.scenery)){ctx.globalAlpha=.70;ctx.drawImage(art.scenery,0,0,w,h*.285);ctx.globalAlpha=1;ctx.fillStyle=gradient(ctx,0,h*.19,0,h*.29,'#172b5000','#172b50');ctx.fillRect(0,h*.19,w,h*.1);}
  // Quiet architectural backdrop and clean deck.
  rr(ctx,mid-back*1.2,h*.13,back*2.4,h*.14,18,'#203d61','#6d94b4');rr(ctx,mid-back*.94,h*.17,back*1.88,h*.065,9,'#0c203b');text(ctx,'FAMILY BOWLING',mid,h*.202,Math.min(25,w*.028),'#d9f7ff');
  const project=(x,z)=>{const t=clamp(z/12.8,0,1),width=lerp(front,back,t),y=lerp(bottom,top,t);return {x:mid+x/2.05*width,y,s:lerp(1,.38,t)};};
  poly(ctx,[[mid-front*1.11,bottom],[mid+front*1.11,bottom],[mid+back*1.13,top],[mid-back*1.13,top]],'#0b1d32');
  poly(ctx,[[mid-front,bottom],[mid+front,bottom],[mid+back,top],[mid-back,top]],gradient(ctx,0,top,0,bottom,'#d7a76b','#f4d2a0'));
  for(let i=0;i<14;i++){const x=-2.05+i*(4.1/14),a=project(x,0),c=project(x,12.8);ctx.strokeStyle=i%2?'#c3976c77':'#fff6dc66';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(c.x,c.y);ctx.stroke();}
  const f=project(0,1.1);ctx.strokeStyle='#a66e48';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(project(-2,1.1).x,f.y);ctx.lineTo(project(2,1.1).x,f.y);ctx.stroke();
  if(phase==='aim'){for(let z=1;z<9.7;z+=.75){const p=project(aim*(1-z*.018),z);ellipse(ctx,p.x,p.y,Math.max(1,5*p.s),Math.max(1,3*p.s),'#614d39a0');}const a=project(aim,9.6);ellipse(ctx,a.x,a.y,10,4,'#f7e048');}
  for(const p of pins.slice().sort((x,y)=>y.b.position.z-x.b.position.z)){if(fallen.has(p.id)&&phase==='aim')continue;const a=project(p.b.position.x,p.b.position.z),down=fallen.has(p.id)||Math.hypot(p.b.position.x-p.x,p.b.position.z-p.z)>.19;pin(ctx,a.x,a.y,Math.min(52,w*.054)*a.s/.55,down);}
  if(phase!=='result'&&phase!=='done'){const a=project(b.position.x,b.position.z),r=Math.min(39,w*.043)*a.s;shadow(ctx,a.x,a.y+4,r*.85,r*.22);shinyBall(ctx,a.x,a.y-r*.55,r,COLORS[active]);}
  const p=players[active]||players[0],x=mid-front*.92;shadow(ctx,x,bottom+5,42,11);hero(ctx,art,p.avatar,x,bottom,Math.min(h*.20,w*.16),phase==='rolling'?'kick':'idle',0,1);badge(ctx,'P'+(p.id+1),x,bottom-h*.22,COLORS[p.id],19);
  badge(ctx,feedback||'Ball rolling…',mid,h*.115,'#173656e8',Math.min(25,w*.030));
 }
 function status(){return {title:'Family Bowling',progress:Math.min(1,(frame*players.length+active+roll*.5)/(FRAME_COUNT*players.length)),score:players.reduce((s,p)=>s+p.total,0),done,caption:'Frame '+Math.min(FRAME_COUNT,frame+1)+' / '+FRAME_COUNT+' · P'+(active+1)+' · '+(phase==='aim'?'Aim & roll':phase==='done'?'Complete':phase==='result'?feedback:'Rolling'),players:players.map(p=>({id:p.id,stat:p.total+' pins'+(p.id===active&&!done?' · YOUR TURN':'')})),results:players.slice().sort((a,b)=>b.total-a.total).map(p=>'P'+(p.id+1)+' · '+p.total+' pins')};}
 return {step,action,draw,status,players,pins:()=>pins,ball:b,physics};
}
function pin(ctx,x,y,h,down){shadow(ctx,x,y,h*.22,h*.08);ctx.save();ctx.translate(x,y);if(down)ctx.rotate(Math.PI*.45);const g=gradient(ctx,-h*.2,0,h*.3,0,'#f8ffff','#a7c0d4');ctx.beginPath();ctx.moveTo(-h*.17,0);ctx.bezierCurveTo(-h*.32,-h*.2,-h*.19,-h*.48,-h*.10,-h*.58);ctx.bezierCurveTo(-h*.07,-h*.71,-h*.18,-h*.86,0,-h*.93);ctx.bezierCurveTo(h*.18,-h*.86,h*.07,-h*.71,h*.10,-h*.58);ctx.bezierCurveTo(h*.19,-h*.48,h*.32,-h*.2,h*.17,0);ctx.closePath();ctx.fillStyle=g;ctx.fill();rr(ctx,-h*.115,-h*.70,h*.23,h*.055,1,'#e35656');rr(ctx,-h*.124,-h*.60,h*.248,h*.049,1,'#e35656');ctx.restore();}
