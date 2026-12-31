import {World,Body,Sphere,Vec3,Plane,Box,Material,ContactMaterial} from './cannon-es.js';
export {World,Body,Sphere,Vec3,Plane,Box,Material,ContactMaterial};
export const COLORS=['#2588df','#d05dca','#27b67a','#ff8c45'];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));export const lerp=(a,b,t)=>a+(b-a)*t;
export function world(gravity=0){const w=new World({gravity:new Vec3(0,gravity,0)});w.solver.iterations=7;w.allowSleep=true;return w;}
export function ball(w,r,x,y,z,mass=1){const b=new Body({mass,shape:new Sphere(r),position:new Vec3(x,y,z),linearDamping:.02,angularDamping:.2});w.addBody(b);return b;}
export function stepPhysics(w,dt){w.step(1/60,Math.min(dt,.10),6);}
export function rr(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else ctx.rect(x,y,w,h);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
export function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
export function poly(ctx,points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
export function text(ctx,value,x,y,size=22,color='#fff',align='center',weight=800){ctx.font=weight+' '+Math.round(size)+'px system-ui';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y)}
export function gradient(ctx,x,y,x2,y2,a,b){const g=ctx.createLinearGradient(x,y,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
export function shadow(ctx,x,y,w,h){ellipse(ctx,x,y,w,h,'#10284045')}
export function hero(ctx,art,avatar,x,y,h,pose='idle',frame=0,face=1){const im=art?.avatar?.(avatar,pose,frame);if(!im?.height)return;const w=h*im.width/im.height;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();}
export function badge(ctx,label,x,y,color,size=22){ctx.font='900 '+size+'px system-ui';const w=ctx.measureText(label).width+20;rr(ctx,x-w/2,y-size*.85,w,size*1.7,size*.7,color,'#ffffffa0');text(ctx,label,x,y,size*.78);}
export const nameFor=(p,i)=>'P'+(i+1);
export function soccerBall(ctx,x,y,r,rotation=0){ellipse(ctx,x+r*.10,y+r*.05,r,r,'#11273b55');const g=ctx.createRadialGradient(x-r*.4,y-r*.5,r*.08,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.75,'#f8fafc');g.addColorStop(1,'#a2b6c5');ellipse(ctx,x,y,r,r,g);ctx.save();ctx.translate(x,y);ctx.rotate(rotation);for(let i=0;i<6;i++){const a=i*Math.PI*2/5,px=i===5?0:Math.cos(a)*r*.68,py=i===5?0:Math.sin(a)*r*.68,rad=r*(i===5?.25:.19);poly(ctx,Array.from({length:5},(_,j)=>[px+Math.cos(j*2*Math.PI/5)*rad,py+Math.sin(j*2*Math.PI/5)*rad]),'#162d43');}ctx.restore();}
export function shinyBall(ctx,x,y,r,color){const g=ctx.createRadialGradient(x-r*.35,y-r*.45,r*.05,x,y,r);g.addColorStop(0,'#d7fbff');g.addColorStop(.28,color);g.addColorStop(1,'#102d53');ellipse(ctx,x,y,r,r,g);for(let i=0;i<3;i++){const a=-1.1+i*.48;ellipse(ctx,x+Math.cos(a)*r*.4,y+Math.sin(a)*r*.5,r*.10,r*.08,'#0b1e3d');}}
export function star(ctx,x,y,r){poly(ctx,Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,s=i%2?r*.45:r;return [x+Math.cos(a)*s,y+Math.sin(a)*s]}),'#ffdc52');ellipse(ctx,x-r*.12,y-r*.12,r*.12,r*.12,'#fff5c4');}

export function imageAsset(url){const im=new Image();im.src=url;return im;}
export function validImage(im){return !!(im?.complete&&im.naturalWidth);}
