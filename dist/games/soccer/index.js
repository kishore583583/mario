import {world,ball,stepPhysics,COLORS,clamp,lerp,rr,ellipse,poly,text,gradient,shadow,hero,badge,soccerBall,imageAsset,validImage} from '../common/arcade.js';
export function loadArt(){return {scenery:imageAsset(new URL('./scenery.webp',import.meta.url))};}
const GOAL=13,ROUND=60;export function createGame(roster,fx={}){
 const physics=world(),players=roster.map((p,i)=>({id:i,avatar:p.avatar,x:((i+1)/(roster.length+1)-.5)*6,aim:0,phase:'ready',cool:0,shotAt:-5,goals:0,attempts:0,power:false}));for(const p of players){p.b=ball(physics,.15,p.x,0,.7);p.b.collisionFilterGroup=2;p.b.collisionFilterMask=0;}
 let time=0,done=false,keeperX=0,feedback='',feedbackUntil=0,lastGoal=-1;
 function action(id,type){const p=players[id];if(!p||done||p.phase!=='ready'||time-p.shotAt<.62)return false;
 if(type==='brake'){p.aim=0;return true;}
 p.phase='flight';p.attempts++;p.shotAt=time;p.power=type==='special';p.b.position.set(p.x,0,.7);const target=p.aim*3.9;const vz=p.power?15:10.7;p.b.velocity.set((target-p.x)/(GOAL-.7)*vz,0,vz);fx.sound?.(390,.13);return true;
 }
 function step(dt,inputs){if(done)return;time+=dt;keeperX=Math.sin(time*.93)*2.1+Math.sin(time*.38)*.33;for(const p of players){const i=inputs[p.id]||{};if(p.phase==='ready'){if(i.active!==false){p.aim=clamp(p.aim+(i.direction||0)*dt*1.05,-1,1);if(i.brake)p.aim=lerp(p.aim,0,dt*5);}p.b.position.set(p.x,0,.7);p.b.velocity.setZero();}else if(p.phase==='cool'){p.cool-=dt;if(p.cool<=0){p.phase='ready';p.b.position.set(p.x,0,.7);p.b.velocity.setZero();}}}
 stepPhysics(physics,dt);
 for(const p of players){if(p.phase!=='flight')continue;const b=p.b;if(b.position.z>=GOAL){const goal=Math.abs(b.position.x)<=3.7&&Math.abs(b.position.x-keeperX)>(p.power?.42:.91);if(goal){p.goals++;feedback='GOAL! P'+(p.id+1);lastGoal=p.id;fx.sound?.(850,.16);}else{feedback=Math.abs(b.position.x)>3.7?'Just wide!':'Great save! Try the corners.';fx.sound?.(220,.12);}feedbackUntil=time+1.4;p.phase='cool';p.cool=.8;b.velocity.setZero();}}
 if(time>=ROUND)done=true;
 }
 function draw(ctx,w,h,art){
  const mid=w*.5,top=h*.32,bottom=h*.86,back=w*.27,front=w*.46;ctx.fillStyle=gradient(ctx,0,0,0,top,'#63a9d9','#d3f3fd');ctx.fillRect(0,0,w,h);
  rr(ctx,0,h*.11,w,h*.22,0,'#a8c9d1');for(let j=0;j<3;j++){ctx.fillStyle=['#7296ac','#91b3c1','#6e93a8'][j];ctx.fillRect(0,h*(.14+j*.06),w,h*.027);}
  if(validImage(art?.scenery)){ctx.globalAlpha=.68;ctx.drawImage(art.scenery,0,0,w,top);ctx.globalAlpha=1;}
  rr(ctx,w*.03,h*.24,w*.19,h*.045,7,'#234b68');text(ctx,'MOTION SOCCER',w*.125,h*.262,Math.min(16,w*.017),'#eafaff');
  const project=(x,z)=>{const t=clamp(z/GOAL,0,1),width=lerp(front,back,t);return {x:mid+x/5.4*width,y:lerp(bottom,top,t),s:lerp(1,.40,t)}};
  ctx.fillStyle='#407b4c';ctx.fillRect(0,top,w,h-top);
  for(let z=12;z>=0;z--){const a=project(-5.4,z),b=project(5.4,z),c=project(5.4,z+1),d=project(-5.4,z+1);poly(ctx,[[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],z%2?'#5ca65d':'#56a057');}
  const edge=(points,stroke='#eaf7de',line=2.8)=>{ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.beginPath();points.forEach(([x,z],i)=>{const p=project(x,z);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke();};
  edge([[-5.4,0],[-5.4,13],[5.4,13],[5.4,0],[-5.4,0]]);edge([[-3.9,13],[-3.9,10],[3.9,10],[3.9,13]]);
  const l=project(-3.7,13),r=project(3.7,13),goalH=h*.19;
  rr(ctx,l.x,top-goalH,r.x-l.x,goalH,8,'#23495855','#ffffff');ctx.strokeStyle='#d7f4f69a';ctx.lineWidth=1.5;for(let j=1;j<12;j++){const x=l.x+(r.x-l.x)*j/12;ctx.beginPath();ctx.moveTo(x,top-goalH);ctx.lineTo(x,top);ctx.stroke();}for(let j=1;j<5;j++){const y=top-goalH*j/5;ctx.beginPath();ctx.moveTo(l.x,y);ctx.lineTo(r.x,y);ctx.stroke();}
  ctx.lineWidth=7;ctx.strokeStyle='#fff';ctx.strokeRect(l.x,top-goalH,r.x-l.x,goalH);const k=project(keeperX,12.7);shadow(ctx,k.x,k.y,29,7);hero(ctx,art,1,k.x,k.y,Math.min(h*.14,w*.11),'run',Math.floor(time*6),keeperX>0?1:-1);badge(ctx,'KEEPER',k.x,k.y-Math.min(h*.15,w*.12),'#29495d',15);
  for(const p of players){const from=project(p.x,.7),target=project(p.aim*3.9,13);
   if(p.phase==='ready'){ctx.strokeStyle=COLORS[p.id]+'a0';ctx.lineWidth=3;ctx.setLineDash([10,12]);ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(target.x,target.y-goalH*.23);ctx.stroke();ctx.setLineDash([]);ellipse(ctx,target.x,target.y-goalH*.23,11,8,COLORS[p.id]);}
   const a=project(p.b.position.x,p.b.position.z);if(p.phase!=='cool'||time-p.shotAt<2){const radius=Math.min(22,w*.027)*a.s;shadow(ctx,a.x,a.y+3,radius*.9,radius*.25);soccerBall(ctx,a.x,a.y-radius*.48,radius,time*6+p.id);}
   const player=project(p.x,0);shadow(ctx,player.x,player.y,Math.min(35,w*.036),8);hero(ctx,art,p.avatar,player.x,player.y,Math.min(h*.18,w*.14),p.phase==='flight'?'kick':'idle',Math.floor(time*6));badge(ctx,'P'+(p.id+1),player.x,player.y-Math.min(h*.19,w*.15),COLORS[p.id],18);
  }
  if(time<feedbackUntil)badge(ctx,feedback,mid,h*.145,lastGoal>=0?COLORS[lastGoal]:'#224966',25);
 }
 function status(){return {title:'Motion Soccer',progress:clamp(time/ROUND,0,1),score:players.reduce((s,p)=>s+p.goals,0),done,caption:Math.ceil(Math.max(0,ROUND-time))+'s · Aim for the corners!',players:players.map(p=>({id:p.id,stat:p.goals+' goals · '+(p.phase==='ready'?'READY':'SHOOTING')})),results:players.slice().sort((a,b)=>b.goals-a.goals).map(p=>'P'+(p.id+1)+' · '+p.goals+' / '+p.attempts+' goals')};}
 return {step,action,draw,status,physics,players};
}
