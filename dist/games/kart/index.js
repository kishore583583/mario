import {world,ball,stepPhysics,COLORS,clamp,lerp,rr,ellipse,poly,text,gradient,shadow,hero,badge,star,imageAsset,validImage} from '../common/arcade.js';
export function loadArt(){return {scenery:imageAsset(new URL('./scenery.webp',import.meta.url)),karts:Array.from({length:4},(_,i)=>imageAsset(new URL('./kart-'+i+'.webp',import.meta.url)))};}
export const TRACK_LENGTH=430;
const lanes=[-3,-1,1,3];
export function createGame(roster,fx={}){
 const physics=world(),actors=roster.map((p,i)=>({id:i,avatar:p.avatar,body:ball(physics,.33,lanes[i]??0,0,0),boost:0,boostAt:-5,slow:0,stars:0,done:false,speed:0}));
 const hazards=Array.from({length:31},(_,i)=>({z:15+i*13.1,x:lanes[(i*7+Math.floor(i/4))%4],kind:i%4===2?'cone':'star',claimed:new Set()}));
 const rivals=Array.from({length:roster.length===1?3:Math.max(0,4-roster.length)},(_,i)=>({x:lanes[(i+roster.length)%4],z:-4-i*6,speed:8.2+i*.33,phase:i+1,id:i,done:false}));
 let seconds=0,done=false,feedback='';
 const ranking=()=>[...actors.map(a=>({...a,z:a.body.position.z})),...rivals.map(a=>({...a,cpu:true}))].sort((a,b)=>(b.done-a.done)||((a.finishTime??Infinity)-(b.finishTime??Infinity))||b.z-a.z);
 function action(id,type){const a=actors[id];if(!a||a.done||seconds-a.boostAt<1.0||type==='brake')return false;
 a.boostAt=seconds;a.boost=type==='special'?2.7:1.7;fx.sound?.(620,.13);return true;}
 function step(dt,inputs){
  if(done)return;seconds+=dt;for(const a of actors){const i=inputs[a.id]||{},b=a.body;
   a.boost=Math.max(0,a.boost-dt);a.slow=Math.max(0,a.slow-dt);
   if(i.active===false||a.done){a.speed=0;b.velocity.setZero();continue;}
   const v=i.brake?3.5:(a.slow>0?5.5:a.boost>0?15:9.4);
   a.speed=lerp(a.speed,v,Math.min(1,dt*5));b.velocity.x=lerp(b.velocity.x,(i.active===false||a.done?0:i.direction||0)*6,dt*8);b.velocity.z=a.speed;b.velocity.y=0;
  }
  stepPhysics(physics,dt);
  for(const a of actors){const b=a.body;b.position.x=clamp(b.position.x,-3.72,3.72);
   for(const h of hazards){if(h.claimed.has(a.id)||Math.abs(h.z-b.position.z)>1.1||Math.abs(h.x-b.position.x)>.78||a.done)continue;h.claimed.add(a.id);if(h.kind==='star'){a.stars++;fx.sound?.(780,.075);}else{a.slow=.65;fx.sound?.(180,.10);}}
   if(b.position.z>=TRACK_LENGTH&&!a.done){a.done=true;a.finishTime=seconds;fx.sound?.(920,.24);feedback='P'+(a.id+1)+' crossed the finish!';}
  }
  for(const r of rivals){if(!r.done){r.z+=dt*r.speed;if(r.z>=TRACK_LENGTH){r.done=true;r.finishTime=seconds;r.z=TRACK_LENGTH;}r.x=clamp(r.x+Math.sin(seconds*.35+r.phase)*dt*.32,-3.5,3.5);}}
  if(actors.some(a=>a.done)&&actors.every((a,k)=>a.done||inputs[k]?.active===false)||seconds>=80){done=true;feedback='Race complete!';}
 }
 function draw(ctx,w,h,art){
  const leader=Math.max(...actors.map(a=>Math.min(TRACK_LENGTH,a.body.position.z))),anchor=Math.max(0,leader-9),horizon=h*.29,bottom=h*.92,middle=w*.5;
  ctx.fillStyle=gradient(ctx,0,0,0,horizon,'#4a9fda','#d7f0ff');ctx.fillRect(0,0,w,h);
  if(validImage(art?.scenery)){ctx.drawImage(art.scenery,0,0,w,horizon+12);}
  else {poly(ctx,[[0,horizon],[w*.18,horizon*.36],[w*.34,horizon*.87],[w*.57,horizon*.18],[w*.78,horizon*.82],[w,horizon*.42],[w,horizon]],'#83b8c3');poly(ctx,[[0,horizon],[w*.24,horizon*.76],[w*.46,horizon*.92],[w*.75,horizon*.65],[w,horizon*.88],[w,horizon]],'#5caa83');}
  ctx.fillStyle=gradient(ctx,0,horizon,0,h,'#a7cb79','#527d4d');ctx.fillRect(0,horizon,w,h-horizon);
  const project=(x,z)=>{const d=clamp((z-anchor)/55,0,1),t=1-d,scale=.12+.88*t*t,spread=w*.41*scale,c=middle+Math.sin((anchor+z)*.012)*w*.07*d;return {x:c+x/4.8*spread,y:horizon+(bottom-horizon)*t*t,scale}};
  const edges=(z)=>[project(-4.8,z),project(4.8,z)];
  // Trapezoid ribbons maintain the curving, forward-view road without a heavy 3D renderer.
  for(let k=54;k>=0;k--){const z=anchor+k,z1=z+1,[l,r]=edges(z),[l1,r1]=edges(z1);poly(ctx,[[l.x,l.y],[r.x,r.y],[r1.x,r1.y],[l1.x,l1.y]],Math.floor(z/3)%2?'#49536a':'#465168');
   for(const side of [-1,1]){const a=project(side*4.8,z),b=project(side*5.15,z),c=project(side*5.15,z1),d=project(side*4.8,z1);poly(ctx,[[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],Math.floor(z/2)%2?'#f8f6df':'#ed6655');}
   if(Math.floor(z/2)%2===0)for(const x of [-2.4,0,2.4]){const a=project(x-.045,z),b=project(x+.045,z),c=project(x+.045,z1),d=project(x-.045,z1);poly(ctx,[[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],'#f8e9b8');}
  }
  if(leader>TRACK_LENGTH-55){const p=project(0,TRACK_LENGTH);for(let i=0;i<12;i++)for(let j=0;j<2;j++)rr(ctx,p.x-w*.41*p.scale+i*w*.82*p.scale/12,p.y+j*7*p.scale,w*.82*p.scale/12+1,7*p.scale,0,(i+j)%2?'#111e2d':'#fff');}
  const entries=[...hazards.filter(a=>a.z>=anchor&&a.z<=anchor+55&&!actors.every(p=>a.claimed.has(p.id))).map(h=>({...h,draw:'hazard'})),...rivals.filter(r=>r.z>=anchor-5&&r.z<=anchor+55).map(r=>({...r,draw:'rival'})),...actors.map(a=>({x:a.body.position.x,z:clamp(a.body.position.z,anchor+1,anchor+49),draw:'car',a}))].sort((a,b)=>b.z-a.z);
  for(const e of entries){const p=project(e.x,e.z),s=p.scale;
   if(e.draw==='hazard'){if(e.kind==='star'){shadow(ctx,p.x,p.y,15*s,4*s);star(ctx,p.x,p.y-22*s,20*s);}else{shadow(ctx,p.x,p.y,19*s,6*s);poly(ctx,[[p.x-17*s,p.y],[p.x+17*s,p.y],[p.x,p.y-35*s]],'#ff8e43');rr(ctx,p.x-11*s,p.y-16*s,22*s,5*s,1,'#fff2c9');}continue;}
   const own=e.draw==='car',a=e.a,col=own?COLORS[a.id]:'#a8bacc',size=clamp(w*.083,68,134)*Math.max(own?.48:.26,s);kart(ctx,p.x,p.y,size,col,art,a?.avatar,a?.boost>0,own?a.id:(e.id+actors.length)%4);if(own){badge(ctx,'P'+(a.id+1),p.x,p.y-size*.96,col,Math.max(13,size*.16));}else badge(ctx,'CPU '+(e.id+1),p.x,p.y-size*.93,'#34596c',Math.max(10,size*.15));
  }
  text(ctx,'TURBO SPEEDWAY',w/2,horizon*.69,Math.min(30,w*.029),'#245777');
  if(feedback)badge(ctx,feedback,w/2,h*.17,'#1a395de0',22);
 }
 function status(){return {title:'Turbo Kart Racing',progress:Math.min(1,Math.max(...actors.map(a=>a.body.position.z))/TRACK_LENGTH),score:actors.reduce((s,a)=>s+a.stars,0),done,caption:'Finish line · '+Math.ceil(Math.max(0,TRACK_LENGTH-Math.max(...actors.map(a=>a.body.position.z))))+' m',players:actors.map(a=>({id:a.id,stat:(a.done?'FINISHED':Math.round(a.speed*9)+' km/h')+' · ★ '+a.stars+(a.boost>0?' · TURBO':'')})),results:ranking().map((a,i)=>'#'+(i+1)+' '+(a.cpu?'CPU '+(a.id+1):'P'+(a.id+1)+' · '+a.stars+' stars')+(a.done?' · '+a.finishTime.toFixed(1)+'s':''))};}
 return {step,action,draw,status,physics,actors};
}
function kart(ctx,x,y,s,color,art,avatar,boost,id){
 shadow(ctx,x,y+s*.08,s*.56,s*.18);
 if(boost){for(let i=0;i<3;i++)poly(ctx,[[x+s*(i-1)*.21-s*.12,y-s*.02],[x+s*(i-1)*.21+s*.12,y-s*.02],[x+s*(i-1)*.21,y+s*(.6+Math.random()*.12)]],i===1?'#fff4a2':'#ff8d38');}
 const im=art?.karts?.[id];if(validImage(im)){if(avatar!=null)hero(ctx,art,avatar,x,y-s*.33,s*.67);const ih=s*.75,iw=ih*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,x-iw*.5,y-ih,iw,ih);return;}
 for(const dx of [-.44,.29]){rr(ctx,x+dx*s,y-s*.55,s*.17,s*.58,s*.07,'#102131');rr(ctx,x+dx*s+s*.025,y-s*.50,s*.12,s*.35,s*.05,'#343f4d');}
 rr(ctx,x-s*.38,y-s*.69,s*.76,s*.60,s*.20,gradient(ctx,x,y-s*.69,x,y,color,'#173a56'),'#e3f3ff80');
 rr(ctx,x-s*.25,y-s*.81,s*.5,s*.32,s*.11,'#172e46');
 if(art&&avatar!=null)hero(ctx,art,avatar,x,y-s*.32,s*.56);
 rr(ctx,x-s*.36,y-s*.31,s*.72,s*.26,s*.08,color,'#f4ffffa0');rr(ctx,x-s*.39,y-s*.14,s*.78,s*.14,s*.06,'#d9e2e6');
 for(const dx of [-.26,.26])rr(ctx,x+dx*s-s*.08,y-s*.25,s*.16,s*.07,s*.035,'#ff676a');
}
