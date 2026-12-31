import {LEVELS,position} from './puzzle.mjs?v=45';
export const DEFAULT_CAMERA={yaw:Math.PI/4,pitch:.57};
const cameraCache=new WeakMap();
export function projection(p,camera=DEFAULT_CAMERA){let c=cameraCache.get(camera);if(!c||c.yaw!==camera.yaw||c.pitch!==camera.pitch){const a=camera.yaw,b=camera.pitch;c={yaw:a,pitch:b,sa:Math.sin(a),ca:Math.cos(a),sb:Math.sin(b),cb:Math.cos(b)};cameraCache.set(camera,c);}const d=p[0]*c.ca+p[2]*c.sa;return [p[0]*c.sa-p[2]*c.ca,d*c.sb-p[1]*c.cb,d*c.cb+p[1]*c.sb];}
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin;
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>typeof h==='string'?[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]:h;
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function sub(a,b){return a.map((x,i)=>x-b[i]);}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
export class Mesh{
 constructor(){this.triangles=[]}
 face(verts,color,center=null,brightness=1){
  if(verts.length<3)return;let n=unit(cross(sub(verts[1],verts[0]),sub(verts[2],verts[0])));
  if(center&&dot(n,sub(verts[0],center))<0)n=n.map(x=>-x);
  const sunlight=Math.max(0,dot(n,unit([-0.65,1,.15]))),light=(.59+.41*sunlight)*brightness;
  const c=rgb(color).map((x,i)=>Math.min(1,x*light+(.025*(1-light))+(i===2?.035*(1-light):0)));
  for(let i=1;i<verts.length-1;i++)this.triangles.push({p:[verts[0],verts[i],verts[i+1]],c});
 }
 box(x,y,z,w,h,d,c,rot=0){
  const a=w/2,b=h/2,e=d/2;const vv=[[-a,-b,-e],[a,-b,-e],[a,-b,e],[-a,-b,e],[-a,b,-e],[a,b,-e],[a,b,e],[-a,b,e]].map(([u,v,q])=>[x+u*cos(rot)-q*sin(rot),y+v,z+u*sin(rot)+q*cos(rot)]);
  for(const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])this.face(f.map(i=>vv[i]),c,[x,y,z]);
 }
 frustum(x,y,z,w,d,h,w2,d2,c){
  const verts=[[-w/2,-h/2,-d/2],[w/2,-h/2,-d/2],[w/2,-h/2,d/2],[-w/2,-h/2,d/2],[-w2/2,h/2,-d2/2],[w2/2,h/2,-d2/2],[w2/2,h/2,d2/2],[-w2/2,h/2,d2/2]].map(v=>[v[0]+x,v[1]+y,v[2]+z]);
  for(const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])this.face(f.map(i=>verts[i]),c,[x,y,z]);
 }
 ellipsoid(x,y,z,rx,ry,rz,c,rot=0,segments=10,rings=5){
  const p=(j,i)=>{const phi=Math.PI*j/rings,th=TAU*i/segments,xx=rx*sin(phi)*cos(th),zz=rz*sin(phi)*sin(th);return [x+xx*cos(rot)-zz*sin(rot),y+ry*cos(phi),z+xx*sin(rot)+zz*cos(rot)]};
  for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const a=p(j,i),b=p(j+1,i),d=p(j,i+1),e=p(j+1,i+1);if(j===0)this.face([a,b,e],c,[x,y,z]);else if(j===rings-1)this.face([a,b,d],c,[x,y,z]);else this.face([a,b,e,d],c,[x,y,z]);}
 }
 tube(a,b,r1,r2,c,segments=9){const d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=unit(cross(d,u)),ring=(p,r,i)=>p.map((x,j)=>x+r*(u[j]*cos(i*TAU/segments)+v[j]*sin(i*TAU/segments))),center=a.map((x,i)=>(x+b[i])/2);for(let i=0;i<segments;i++){let j=i+1;this.face([ring(a,r1,i),ring(a,r1,j),ring(b,r2,j),ring(b,r2,i)],c,center);}this.face(Array.from({length:segments},(_,i)=>ring(b,r2,i)),c,center);}
 prism(verts,depth,z,c){const front=verts.map(([x,y])=>[x,y,z+depth/2]),back=verts.map(([x,y])=>[x,y,z-depth/2]),center=front.reduce((s,p)=>s.map((v,i)=>v+p[i]/front.length),[0,0,-depth/2]);
  this.face(front,c,center);this.face([...back].reverse(),c,center);for(let i=0;i<front.length;i++){const j=(i+1)%front.length;this.face([front[i],back[i],back[j],front[j]],c,center)}
 }
}
const PAL={cream:'#fff0c3',rose:'#ec8e82',pink:'#ffc4ac',mint:'#74d7bb',jade:'#209e87',purple:'#8f82cb',lavender:'#c6a2ef',gold:'#ffc451',stone:'#d9a579',dark:'#5c528e',blue:'#6dd1df'};
function platform(m,x,y,z,w,d,c=PAL.cream,depth=.55,base=true){
 m.box(x,y-.13,z,w,.26,d,c);
 m.box(x,y-.32,z,w*.96,.12,d*.96,PAL.stone);
 if(base){m.frustum(x,y-depth/2-.32,z,w*.61,d*.61,depth,w*.94,d*.94,c);m.box(x,y-depth-.33,z,w*.54,.13,d*.54,PAL.stone);}
}
function slab(m,x,y,z,w,d,c=PAL.cream){m.box(x,y-.08,z,w,.16,d,c);}
function tree(m,x,y,z,scale=1,c=PAL.jade){
 m.box(x,y+.18*scale,z,.11*scale,.36*scale,.11*scale,'#9b796e');
 m.ellipsoid(x,y+.6*scale,z,.29*scale,.47*scale,.28*scale,c,0,7,4);
 m.ellipsoid(x-.10*scale,y+.42*scale,z+.07*scale,.21*scale,.23*scale,.20*scale,c,0,6,3);
}
function pot(m,x,y,z,c=PAL.rose){m.frustum(x,y+.13,z,.24,.24,.26,.34,.34,c);m.ellipsoid(x,y+.35,z,.19,.21,.18,PAL.jade,0,7,4);m.ellipsoid(x+.15,y+.28,z,.12,.14,.12,PAL.mint,0,6,3);}
function tower(m,x,y,z,w,h,d,c,roof=true){
 m.box(x,y+h/2,z,w,h,d,c);m.box(x,y+.12,z,w*1.08,.23,d*1.08,PAL.cream);m.box(x,y+h-.08,z,w*1.12,.17,d*1.12,PAL.cream);
 for(let i=0;i<2;i++){const yy=y+h*(.38+i*.33);if(yy<y+h-.28){m.box(x,yy,z+d/2+.006,w*.23,.25,.014,PAL.dark);m.box(x+w/2+.006,yy,z,.014,.25,d*.23,PAL.dark);}}
 if(roof){m.frustum(x,y+h+.23,z,w*1.21,d*1.21,.48,.34*w,.34*d,PAL.rose);m.ellipsoid(x,y+h+.55,z,.075,.10,.075,PAL.gold,0,7,4);}
}
function arch(m,x,y,z,w,h,d,c=PAL.pink){
 const r=w*.5,inner=r*.66,cy=y+h-r,leg=(w-inner*2)/2;
 for(const s of [-1,1]){m.box(x+s*(inner+leg/2),y+(h-r)/2,z,leg,h-r,d,c);m.box(x+s*(inner+leg/2),y+.08,z,leg+.12,.16,d+.14,PAL.cream)}
 for(let i=0;i<11;i++){const a=i*Math.PI/11,b=(i+1)*Math.PI/11; m.prism([[x+inner*cos(a),cy+inner*sin(a)],[x+r*cos(a),cy+r*sin(a)],[x+r*cos(b),cy+r*sin(b)],[x+inner*cos(b),cy+inner*sin(b)]],d,z,i%3===0?PAL.cream:c)}
 // Dark recessed luminous doorway, half-round top.
 const door=[[x-inner,y],[x+inner,y],[x+inner,cy]];for(let i=1;i<=12;i++){let a=i*Math.PI/12;door.push([x+inner*cos(a),cy+inner*sin(a)])}door.push([x-inner,y]);m.prism(door,.04,z-d/2-.026,'#a799b6');
 m.ellipsoid(x,y+.73,z-d/2+.005,.11,.15,.025,PAL.gold,0,8,4);
 m.box(x,y-.055,z,w*1.16,.11,d+.42,PAL.cream);m.ellipsoid(x,y+h+.08,z,.11,.095,.10,PAL.gold,0,8,4);
}
function rail(m,x,y,z,n,rot=0){for(let i=0;i<n;i++){const s=(i-(n-1)/2)*.46;const a=x+s*cos(rot),b=z+s*sin(rot);m.box(a,y+.16,b,.12,.32,.12,PAL.cream);m.box(a,y+.32,b,.19,.10,.19,PAL.rose)}m.box(x,y+.33,z,n*.46,.09,.105,PAL.cream,rot)}
function bridge(m,at,angle,kind){
 const [x,y,z]=at,r=angle*Math.PI/2,len=3.62,c=kind==='moon'?PAL.lavender:PAL.cream;
 m.box(x,y-.18,z,len,.26,.82,c,r);m.box(x,y-.021,z,len,.07,.82,kind==='moon'?'#e4d8ec':'#f8e9c9',r);
 for(let i=-3;i<=3;i++){const offset=i*.49;m.box(x+offset*cos(r),y+.015,z+offset*sin(r),.028,.009,.72,kind==='moon'?'#b7a7ce':'#dfbb91',r)}
 m.ellipsoid(x,y-.42,z,.43,.27,.43,kind==='moon'?PAL.purple:PAL.rose,0,10,4);
 m.box(x,y-.73,z,.38,.48,.38,c);m.ellipsoid(x,y+.024,z,.24,.019,.24,PAL.gold,0,12,3);
}
function stairs(m,x,z0,z1,y0,y1,w){const n=8;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,z=mix(z0,z1,(a+b)/2),y=mix(y0,y1,b)-.013;m.box(x,y-(y-y0+.4)/2,z,w,y-y0+.4,Math.abs(z1-z0)/n+.015,i%2?PAL.cream:PAL.pink);}}
function jewel(m,x,y,z,t){
 const h=.22+sin(t*2)*.04,cy=y+h+.12,rx=.13,verts=Array.from({length:4},(_,i)=>[x+rx*cos(t+i*Math.PI/2),cy,z+rx*sin(t+i*Math.PI/2)]);
 for(let i=0;i<4;i++){const j=(i+1)%4;m.face([[x,cy+.19,z],verts[i],verts[j]],i%2?'#ffc877':'#fff0a7',[x,cy,z]);m.face([[x,cy-.18,z],verts[j],verts[i]],'#d9a45c',[x,cy,z]);}
}
function fox(m,p,angle,t,walking){
 const [x,y,z]=p,rot=angle,xf=(a,b)=>[x+a*cos(rot)-b*sin(rot),z+a*sin(rot)+b*cos(rot)];
 const bob=walking?Math.abs(sin(t*11))*.018:sin(t*2.4)*.008;
 function ell(a,b,h,rx,ry,rz,c,extra=0,seg=10,rings=5){const q=xf(a,b);m.ellipsoid(q[0],y+h+bob,q[1],rx,ry,rz,c,rot+extra,seg,rings)}
 const orange='#ef7726',light='#ffad41',cream='#fff3d5',dark='#4f363b';
 // Soft contact footprint, then four gait-animated legs.
 m.ellipsoid(x,y+.013,z,.38,.012,.22,'#bca79b',rot,13,3);
 for(const a of [-.20,.20])for(const b of [-.13,.13]){const phase=t*12+(a*b>0?0:Math.PI),gait=walking?sin(phase)*.115:0,raise=walking?Math.max(0,cos(phase))*.075:0;const q=xf(a,b),f=xf(a+gait,b);m.tube([q[0],y+.29+bob,q[1]],[f[0],y+.095+raise,f[1]],.060,.043,orange,7);ell(a+gait,b,.055+raise,.080,.048,.065,dark,0,8,4)}
 ell(-.04,0,.36,.32,.22,.20,orange);ell(.13,0,.36,.18,.18,.18,cream);
 ell(.295,0,.52,.23,.23,.20,light);ell(.43,0,.43,.22,.125,.15,cream);ell(.57,0,.46,.06,.057,.075,dark,0,8,4);
 // upright ears, paired triangular prisms in world coordinates.
 for(const side of [-1,1]){const local=[[.12,.60,side*.10],[.37,.61,side*.12],[.20,.89,side*.14],[.21,.60,side*.19],[.33,.61,side*.19]];const v=local.map(([a,h,b])=>{const q=xf(a,b);return [q[0],y+h+bob,q[1]]});const center=v.reduce((s,p)=>s.map((q,i)=>q+p[i]/v.length),[0,0,0]);for(const f of [[0,1,2],[0,2,3],[1,4,2],[3,2,4],[0,3,4,1]])m.face(f.map(i=>v[i]),orange,center);const a=v[0],b=v[1],c=v[2];m.face([a.map((q,i)=>mix(q,c[i],.15)+((i===1)?0:.006)),b.map((q,i)=>mix(q,c[i],.15)+((i===1)?0:.006)),c.map((q,i)=>mix(q,(a[i]+b[i])/2,.18))],'#f7c0a0',null);}
 for(const side of [-1,1]){ell(.39,side*.165,.54,.045,.052,.024,dark,0,8,4);ell(.405,side*.181,.552,.014,.018,.01,'#fff8e4',0,6,3);}
 // Full fluffy tail, animated gentle swish.
 const sw=sin(t*(walking?5:2))*.065;
 ell(-.38,sw,.36,.23,.15,.15,orange,.2);ell(-.57,sw*1.9,.45,.22,.15,.15,light,.2);ell(-.73,sw*2.5,.50,.17,.12,.12,cream,.2);
}
// Hand-built animals with independent leg and head/trunk motion, never copied models.
function animal(m,kind,p,angle,t,walking){
 if(kind==='fox'){fox(m,p,angle,t,walking);return;}
 const [x,y,z]=p,bob=walking?Math.abs(sin(t*9))*.017:sin(t*2)*.008,ele=kind==='elephant';
 const local=(a,h,b)=>[x+a*cos(angle)-b*sin(angle),y+h,z+a*sin(angle)+b*cos(angle)];
 const coat=ele?'#dfd7ed':'#fff4df',shade=ele?'#aea8cc':'#e6c6ad',gold='#efad35',dark='#473c59';
 const ell=(a,h,b,rx,ry,rz,c=coat,seg=10,rings=5)=>{const q=local(a,h+bob,b);m.ellipsoid(...q,rx,ry,rz,c,angle,seg,rings)};
 const tube=(a,b,r1,r2,c)=>m.tube(local(...a),local(...b),r1,r2,c,9);
 m.ellipsoid(x,y+.012,z,.47,.012,.24,'#b7a490',angle,12,3);
 const bodyH=ele?.53:.59;
 for(const a of [-.27,.27])for(const b of [-.16,.16]){const ph=t*(ele?8:10)+(a*b>0?0:Math.PI),s=walking?sin(ph)*.105:0,up=walking?Math.max(0,cos(ph))*.085:0;
  const hip=[a,bodyH-.12+bob,b],knee=[a+s*.45,.23+up*.55,b],paw=[a+s,.073+up,b];
  tube(hip,knee,ele?.079:.057,ele?.073:.044,coat);tube(knee,paw,ele?.073:.044,ele?.07:.042,shade);
  ell(a+s,.06+up,b,ele?.087:.063,.048,ele?.072:.055,ele?shade:'#675450',8,4);
 }
 ell(-.025,bodyH,0,ele?.44:.41,ele?.31:.265,.25,coat,12,6);
 if(ele){
  ell(.32,.71,0,.255,.28,.23,coat,12,6);
  for(const side of [-1,1]){
   const sw=sin(t*(walking?4:2))*.024;
   ell(.21,.72,side*(.24+sw),.19,.26,.055,'#c69dce',10,5);ell(.23,.73,side*(.26+sw),.13,.18,.038,'#e9b8d0',9,5);
   ell(.47,.79,side*.155,.032,.041,.023,dark,8,4);
   tube([.48,.64,side*.11],[.62,.54,side*.14],.043,.023,'#fff2cd');tube([.62,.54,side*.14],[.68,.59,side*.15],.023,.004,'#fff2cd');
  }
  const sway=sin(t*(walking?7:2.7))*.065;
  const trunk=[[.52,.67+bob,0],[.64,.51+bob,sway*.35],[.69,.30+bob,sway],[.79,.27+bob,sway],[.84,.38+bob,sway*.8]];
  for(let j=0;j<trunk.length-1;j++){tube(trunk[j],trunk[j+1],.086-j*.012,.074-j*.012,shade);const q=local(...trunk[j+1]);m.ellipsoid(...q,.07-j*.009,.065-j*.009,.065-j*.009,shade,angle,8,4);}
  // Gold forehead ornament and decorative teal cloth with a golden border.
  ell(.43,.90,0,.072,.04,.08,gold,10,4);
  ell(-.06,.79,0,.30,.075,.24,'#167d9f',12,4);
  for(const b of [-.248,.248]){ell(-.06,.62,b,.27,.20,.035,'#1386a0',10,5);ell(-.06,.46,b,.245,.035,.042,gold,10,4);}
 }else{
  // Rounded zebu-inspired white cow, gentle eyes, hump, horns, bell and tail.
  ell(.12,.79,0,.16,.16,.18,coat);ell(.34,.73,0,.19,.25,.165,coat);
  ell(.49,.79,0,.205,.185,.158,coat,12,5);ell(.61,.70,0,.145,.10,.142,'#d5a18d',12,5);
  for(const side of [-1,1]){
   ell(.39,.83,side*.19,.135,.058,.104,shade,10,4);ell(.50,.82,side*.13,.032,.043,.022,dark,8,4);
   ell(.71,.72,side*.07,.022,.026,.018,'#824f55',8,4);
   tube([.37,.91,side*.10],[.36,1.045,side*.155],.055,.034,'#d8bd8a');tube([.36,1.045,side*.155],[.405,1.13,side*.17],.034,.003,'#d8bd8a');
   ell(-.18,.58,side*.247,.15,.10,.025,'#c7a68e',9,4);
  }
  ell(-.20,.34,0,.11,.055,.09,'#d6ac9f',8,4);ell(.30,.58,0,.08,.034,.17,'#c94a4b',10,4);ell(.40,.47,0,.065,.069,.062,gold,10,5);
  ell(.48,.96,0,.033,.06,.027,'#c65b4e',8,4);
 }
 const tail=sin(t*(walking?6:2))*.09;
 tube([-.38,bodyH+.08,0],[-.53,bodyH-.13,tail],.03,.022,shade);
 tube([-.53,bodyH-.13,tail],[-.52,.30,tail*1.5],.022,.016,shade);
 ell(-.52,.29,tail*1.5,.045,.065,.037,ele?shade:'#997e67',8,4);
}
function lotus(m,x,y,z,c='#f45b9b',scale=1){
 const r=.29*scale;for(let i=0;i<8;i++){const a=i*TAU/8; m.ellipsoid(x+cos(a)*r*.75,y+.105*scale,z+sin(a)*r*.75,.15*scale,.10*scale,.07*scale,c,a,8,4);}
 for(let i=0;i<5;i++){const a=i*TAU/5;m.ellipsoid(x+cos(a)*r*.36,y+.17*scale,z+sin(a)*r*.36,.105*scale,.10*scale,.06*scale,'#ffc5d5',a,8,4);}
 m.ellipsoid(x,y+.22*scale,z,.085*scale,.07*scale,.085*scale,PAL.gold,0,9,4);
}
function palace(m,x,y,z,w,h,color,roofColor){
 m.box(x,y+.10,z,w*1.3,.20,w*.80,PAL.gold);m.box(x,y+.28,z,w*1.16,.15,w*.70,PAL.cream);
 for(const a of [-1,1])for(const b of [-1,1]){const xx=x+a*w*.46,zz=z+b*w*.27;
  m.box(xx,y+h*.42,zz,w*.13,h*.76,w*.13,color);m.box(xx,y+h*.13,zz,w*.20,.15,w*.20,PAL.gold);m.box(xx,y+h*.79,zz,w*.20,.12,w*.20,PAL.gold);}
 m.box(x,y+h*.84,z,w*1.18,.16,w*.78,PAL.gold);m.box(x,y+h*.91,z,w*1.07,.12,w*.69,color);
 for(let i=0;i<4;i++){const k=1-i*.18;m.frustum(x,y+h+(.145+i*.18),z,w*k,w*.7*k,.19,w*k*.82,w*.7*k*.82,i%2?roofColor:PAL.gold);}
 m.ellipsoid(x,y+h+.96,z,.15,.20,.15,PAL.gold,0,10,5);m.ellipsoid(x,y+h+1.17,z,.055,.10,.055,'#fbf0b5',0,8,4);
}
function mandala(m,x,y,z,size,c=PAL.gold){
 m.ellipsoid(x,y+.018,z,size,.018,size,'#e8bc68',0,24,3);
 m.ellipsoid(x,y+.038,z,size*.79,.015,size*.79,'#f9f0d0',0,24,3);
 for(let i=0;i<12;i++){const a=TAU*i/12;m.ellipsoid(x+cos(a)*size*.64,y+.054,z+sin(a)*size*.64,.095,.015,.055,c,a,7,3);}
 m.ellipsoid(x,y+.071,z,size*.20,.017,size*.20,c,0,12,3);
}
function halo(m,p,c){
 // 3D ring, face normal points toward the intended camera; world-space endpoints align exactly.
 const x=p[0],y=p[1],z=p[2],r=.34;
 m.ellipsoid(x,y-.58,z,.17,.22,.17,PAL.gold,0,8,4);
 // an orb makes the alignment visible from every camera angle
 m.ellipsoid(x,y,z,.20,.20,.20,c,0,12,7);
 for(let i=0;i<12;i++){const a=i*TAU/12,b=(i+1)*TAU/12;m.tube([x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],.030,.030,PAL.gold,5);}
}
function rainbow(m,p,q,active){
 // Rainbow bridge is actual 3D geometry; no walkable geometry before the halos align.
 if(!active)return;const dx=q[0]-p[0],dz=q[2]-p[2],a=Math.atan2(dz,dx),len=Math.hypot(dx,dz),x=(p[0]+q[0])/2,z=(p[2]+q[2])/2,y=(p[1]+q[1])/2;
 m.box(x,y-.13,z,len,.22,.94,PAL.gold,a);
 const colors=['#f68c87','#ffcd5e','#84e3cd','#b4a5ff'];for(let i=0;i<4;i++){const off=(i-1.5)*.212;m.box(x-off*sin(a),y-.013,z+off*cos(a),len,.045,.208,colors[i],a);}
 for(let i=1;i<8;i++){const u=i/8;m.box(p[0]+dx*u,y+.015,p[2]+dz*u,.027,.012,.83,PAL.cream,a);}
}
const celestialCache=new Map();
function celestialWorld(m,s,visual,t,angles,liftY){
 const L=LEVELS[s.index],isLotus=s.index===3,Z=isLotus?1.9:2.3,key=s.index+':'+s.aligned;
 if(celestialCache.has(key)){m.triangles=celestialCache.get(key).slice();}else{
 platform(m,-3.4,1,Z,3.9,2.35,isLotus?'#68cdb4':'#f9b36f',1.28);
 platform(m,-4.27,1,Z-1.25,1.75,1.55,isLotus?'#b68fe0':'#e8a1a8',.8);
 palace(m,-4.3,1,Z-1.2,1.35,1.42,isLotus?'#a489de':'#ef8a6e',isLotus?'#63c5b9':'#ffa849');
 tree(m,-5.02,1,Z+.75,.8,'#218b81');lotus(m,-3.1,1,Z+.82,'#ee689e',1.05);
 rail(m,-3.8,1,Z+1.03,4);mandala(m,-4.28,1,Z,.45,'#d4964a');
 if(isLotus){
  platform(m,2.25,.68,Z,1.7,1.72,'#8d9acb',.95);
  for(const x of [1.58,2.92])m.box(x,1.85,Z+.71,.18,2.65,.18,'#c69a51');
  m.box(2.25,3.16,Z+.71,1.55,.17,.19,PAL.gold);
  platform(m,3.45,2.85,-2.45,4.3,2.35,'#6cd4b7',1.9);
  platform(m,4.38,2.82,-3.43,1.9,1.35,'#9ac8e2',1.1);
  palace(m,4.5,2.85,-3.35,1.7,1.58,'#8b80cf','#e99fbb');
  arch(m,4.5,2.85,-2.82,1.48,1.51,.33,'#d6a0e2');
  lotus(m,2.08,2.85,-3.05,'#ff72ae',1.2);lotus(m,3.5,2.85,-1.54,'#ff8ea8',.9);mandala(m,3.25,2.85,-2.45,.49,'#d67b9b');
  rainbow(m,[2.25,2.85,Z],[2.25,2.85,-2.45],s.aligned);
  for(const [x,z] of [[-.7,-1.9],[-1.95,-2.5],[.15,-2.7]]){platform(m,x,-.52,z,.76,.76,'#5cbac8',.40);lotus(m,x,-.52,z,'#ef7fbd',1);}
 }else{
  platform(m,2.25,1,Z,1.87,2.05,'#7cd4bc',1.2);
  mandala(m,2.25,1,Z,.48,'#ec9f43');lotus(m,2.8,1,Z+.65,'#e85d92',.9);
  platform(m,3.4,1,-2.05,4.32,2.24,'#dca1e7',1.32);
  platform(m,4.4,1,-3.21,1.95,1.47,'#ffc67d',1.06);
  palace(m,4.35,1,-3.2,1.77,1.65,'#eb9b76','#d98fc4');
  arch(m,4.35,1,-2.4,1.5,1.57,.35,'#ef9c73');
  mandala(m,3.25,1,-2.05,.50,'#d18f56');
  tree(m,1.7,1,-2.82,.82,'#219c86');lotus(m,2.5,1,-2.83,'#f15b93',.9);
  rail(m,3.1,1,-1.03,3);rainbow(m,[-2.15,1,Z],[2.25,1,Z],s.aligned);
  platform(m,-.65,-.35,-1.0,.98,.93,'#a88ed6',.6);palace(m,-.65,-.35,-1.0,.64,.75,'#fdc079','#c69ce1');
 }
 // Mythic sky pillars positioned only to support the camera-alignment puzzle.
 L.alignment.points.forEach((p,i)=>{const [x,y,z]=p;platform(m,x,y-.68,z,.71,.70,i?'#b991d9':'#68c6c1',.68);halo(m,p,s.aligned?'#fff5a4':i?'#ffe58b':'#fff1b5')});
 celestialCache.set(key,m.triangles.slice());}m.staticData=celestialCache.get(key);
 for(const b of L.bridges)bridge(m,position(s,b.at),angles[b.id],b.id);
 if(isLotus){slab(m,2.25,liftY,Z,1.57,1.54,'#fff0c2');m.box(2.25,liftY-.125,Z,1.62,.12,1.59,'#c6943d');mandala(m,2.25,liftY,Z,.43,'#ed78ae');}
 for(const n of L.gems)if(!s.gems.includes(n)){const p=position(s,n);if(n===L.lift?.node)p[1]=liftY;jewel(m,...p,t);}
 animal(m,visual.animal??L.animal,visual.fox??position(s,s.node),visual.facing??0,t,visual.walking??false);
}

// A multi-island architectural labyrinth. The optical connections do not add
// any bridge geometry: two actual, separate terrace tips occupy the same pixels.
const labyrinthCache=new Map();
function stoneWalk(m,a,b,c,width=1.08){
 const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),x=(a[0]+b[0])/2,z=(a[2]+b[2])/2,y=(a[1]+b[1])/2,r=Math.atan2(dz,dx);
 if(length<.01)return;
 m.box(x,y-.205,z,length+.18,.36,width,c,r);m.box(x,y-.028,z,length+.18,.056,width+.07,PAL.cream,r);
 // vivid inlaid edging, flat across the entire walkway
 for(const side of [-1,1]){const off=side*(width*.43);m.box(x-off*Math.sin(r),y+.007,z+off*Math.cos(r),length+.14,.014,.055,PAL.gold,r);}
}
function balcony(m,p,c,seam=false,wide=false){
 const [x,y,z]=p,w=wide?1.48:1.08;
 platform(m,x,y,z,w,w,c,wide?.85:.64);
 m.box(x,y+.009,z,w*.91,.018,w*.91,seam?'#ffe2a1':c);
 if(seam){m.ellipsoid(x,y+.027,z,.34,.018,.34,PAL.gold,0,16,3);m.ellipsoid(x,y+.049,z,.24,.014,.24,c,0,16,3);}
}
function labyrinthWorld(m,s,visual,t,angles,liftY){
 const L=LEVELS[s.index],c=[['#f4ad79','#71c9b6','#b18cd9'],['#a99ae4','#73b4db','#91dfcb'],['#f5ba74','#56bfae','#da91c3']][s.index-4];
 let base=labyrinthCache.get(s.index);
 if(!base){
 const staticM=new Mesh(),pairs=L.fixed;
 // Color each connected walk component consistently; keep optical joins distinct.
 const component={};let componentId=0;
 for(const key of Object.keys(L.nodes)){if(component[key]!==undefined||key===L.lift?.node||L.bridges.some(b=>b.at===key))continue;const q=[key];component[key]=componentId;while(q.length){const n=q.shift();for(const e of pairs){const b=e[0]===n?e[1]:e[1]===n?e[0]:null;if(b&&component[b]===undefined){component[b]=componentId;q.push(b);}}}componentId++;}
 for(const [a,b] of pairs)stoneWalk(staticM,L.nodes[a],L.nodes[b],c[(component[a]??0)%3]);
 // Low/high lift dock extensions stop at the moving platform rather than bridging a gap.
 for(const [a,b] of [...(L.lowLinks??[]),...(L.highLinks??[])]){const n=a===L.lift?.node?b:a,p=L.nodes[n],q=[...L.nodes[L.lift.node]];q[1]=p[1];const d=Math.hypot(q[0]-p[0],q[2]-p[2]);const u=Math.max(0,(d-.62)/d);stoneWalk(staticM,p,p.map((v,i)=>v+(q[i]-v)*u),c[(component[n]??0)%3],.97);}
 for(const [id,p] of Object.entries(L.nodes)){if(id===L.lift?.node||L.bridges.some(b=>b.at===id))continue;const seam=L.seams.some(o=>o.a===id||o.b===id);const kind=L.seams.find(o=>o.a===id||o.b===id);const col=kind?(kind.a===id?'#f2ad51':'#57bac4'):c[(component[id]??0)%3];balcony(staticM,p,col,seam,L.gems.includes(id)||id==='start'||id===L.exit);if(L.gems.includes(id))mandala(staticM,...p,.35,'#dc8a64');}
 for(const o of L.ornaments){const p=L.nodes[o.node],x=p[0]+o.x,z=p[2]+o.z,y=p[1],col=o.color??c[(component[o.node]??0)%3];
  if(o.kind==='gate'){arch(staticM,x,y,z,1.32,1.53,.38,col);continue;}
  const size=o.kind==='palace'?1.46:1.05;platform(staticM,x,y,z,size,size,col,.7);
  if(o.kind==='palace'){palace(staticM,x,y,z,1.13,1.05,col,PAL.gold);pot(staticM,x-.52,y,z+.52,PAL.rose);}
  else if(o.kind==='lotus'){lotus(staticM,x,y,z,'#f36eaa',1.2);staticM.ellipsoid(x,y-.1,z,.44,.15,.44,'#d685b2',0,9,4);}
  else tree(staticM,x,y,z,.84,'#279c89');
 }
 if(L.lift){const [x,low,z]=L.nodes[L.lift.node];platform(staticM,x,low-.3,z,1.48,1.48,'#9287ce',.9);const high=L.lift.high,hh=high-low+.25;for(const side of [-1,1])staticM.box(x+side*.66,low+hh/2,z+.66,.15,hh,.15,PAL.gold);staticM.box(x,high+.25,z+.66,1.45,.13,.16,PAL.gold);}
 base=staticM.triangles;labyrinthCache.set(s.index,base);
 }
 m.staticData=base;m.triangles=base.slice();
 for(const b of L.bridges)bridge(m,position(s,b.at),angles[b.id],b.id);
 if(L.lift){const [x,,z]=L.nodes[L.lift.node];slab(m,x,liftY,z,1.28,1.28,PAL.cream);m.box(x,liftY-.16,z,1.34,.16,1.34,PAL.gold);mandala(m,x,liftY,z,.35,'#d787ad');}
 for(const n of L.gems)if(!s.gems.includes(n)){const p=position(s,n);if(n===L.lift?.node)p[1]=liftY;jewel(m,...p,t);}
 animal(m,visual.animal??L.animal,visual.fox??position(s,s.node),visual.facing??0,t,visual.walking??false);
}

export function makeScene(state,visual={},t=0){
 const m=new Mesh(),L=LEVELS[state.index],ang=visual.angles??state.angles,liftY=visual.liftY??position(state,'lift' in L.nodes?'lift':'start')[1];
 if(L.perspective){labyrinthWorld(m,state,visual,t,ang,liftY);return m;}
 if(state.index>=2){celestialWorld(m,state,visual,t,ang,liftY);return m;}
 // Both gardens float above an endless pastel sky. The architectural ornament is
 // deliberately outside the collision graph and never obscures a walkable tile.
 platform(m,-3.38,1,2,3.65,1.82,state.index?PAL.mint:PAL.pink,1.11);
 platform(m,-4.28,.88,.93,1.65,1.25,state.index?PAL.lavender:PAL.cream,.7);
 tower(m,-4.5,.88,.78,1.05,1.48,.87,state.index?PAL.lavender:PAL.rose);
 tree(m,-4.98,1,2.68,.75,state.index?PAL.jade:PAL.mint);pot(m,-1.97,1,2.68);pot(m,-3.5,1,1.25,PAL.gold);
 rail(m,-3.55,1,2.85,4);
 for(const b of L.bridges)bridge(m,position(state,b.at),ang[b.id],b.id);
 if(state.index===0){
  platform(m,3.04,1,2,3.00,1.73,PAL.mint,.9);
  platform(m,3.65,2.2,-1.30,1.93,2.7,PAL.lavender,1.8);
  stairs(m,3.65,1.54,-.49,1,2.2,1.12);
  arch(m,3.65,2.2,-2.28,1.45,1.65,.47,PAL.rose);
  pot(m,2.87,2.2,-2.21,PAL.rose);
  pot(m,2.9,2.2,-.65,PAL.gold);tree(m,4.36,2.2,-.65,.67,PAL.jade);
  // An offset ornamental spire and courtyard under the upper garden.
  platform(m,4.88,.48,2,1.0,1.22,PAL.pink,.7);tower(m,4.9,.48,1.94,.68,.85,.7,PAL.rose);
  rail(m,3.0,1,2.80,3);m.box(1.78,.947,2,.16,.14,.97,PAL.cream);
 }else{
  // Lift guide: vertical mast behind the platform, animated deck with brass edges.
  platform(m,2.25,.70,2,1.65,1.65,PAL.purple,1.0);
  for(const x of [1.6,2.9])m.box(x,1.75,2.72,.14,2.46,.14,PAL.purple);
  m.box(2.25,2.98,2.72,1.5,.15,.15,PAL.cream);
  slab(m,2.25,liftY,2,1.52,1.51,PAL.cream);
  m.box(2.25,liftY-.12,2,1.56,.12,1.56,PAL.gold);
  for(const x of [1.61,2.89])m.box(x,liftY+.15,2.65,.13,.3,.13,PAL.cream);
  platform(m,3.28,2.7,-2.25,3.92,1.81,PAL.mint,2.03);
  platform(m,4.5,2.55,-3.32,1.49,1.1,PAL.lavender,1.18);
  arch(m,4.25,2.7,-2.62,1.54,1.72,.54,PAL.lavender);
  tower(m,4.77,2.55,-3.23,.76,1.5,.73,PAL.cream);
  pot(m,2.3,2.7,-2.96,PAL.gold);tree(m,3.35,2.7,-2.96,.70,PAL.jade);
  rail(m,3.38,2.7,-1.45,2);pot(m,4.85,2.7,-1.52,PAL.rose);
  // A distant floating garden below the lift, not a playable route.
  platform(m,.38,-.15,-1.63,1.14,1.2,PAL.lavender,.65);
  tree(m,.38,-.15,-1.63,.75,PAL.jade);
 }
 for(const n of L.gems)if(!state.gems.includes(n)){const p=position(state,n);if(n===L.lift?.node)p[1]=liftY;jewel(m,...p,t);}
 const foxP=visual.fox??position(state,state.node);animal(m,visual.animal??'fox',foxP,visual.facing??0,t,visual.walking??false);
 return m;
}
export function getFit(mesh,width,height,margin=.91,camera=DEFAULT_CAMERA){
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const tr of mesh.triangles)for(const p of tr.p){const [u,v]=projection(p,camera);minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v);}
 return {u:(minX+maxX)/2,v:(minY+maxY)/2,k:Math.min(width/(maxX-minX),height/(maxY-minY))*margin,w:width,h:height,camera:{...camera}};
}
export function screenPoint(p,fit){const [x,y,z]=projection(p,fit.camera);return [(x-fit.u)*fit.k+fit.w/2,(y-fit.v)*fit.k+fit.h/2,z];}
export function createRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
 if(gl){
  const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();
  gl.attachShader(program,make(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;varying vec3 color;uniform vec4 cam;uniform vec4 fit;void main(){float d=p.x*cam.y+p.z*cam.x;float u=p.x*cam.x-p.z*cam.y;float v=d*cam.z-p.y*cam.w;float z=d*cam.w+p.y*cam.z;gl_Position=vec4((u-fit.x)*fit.z,(fit.y-v)*fit.w,-z/40.0,1.0);color=c;}'));
  gl.attachShader(program,make(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.0);}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const staticBuffer=gl.createBuffer(),dynamicBuffer=gl.createBuffer(),pa=gl.getAttribLocation(program,'p'),ca=gl.getAttribLocation(program,'c'),camLoc=gl.getUniformLocation(program,'cam'),fitLoc=gl.getUniformLocation(program,'fit');let staticRef=null,staticVertices=0;
  gl.enableVertexAttribArray(pa);gl.enableVertexAttribArray(ca);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  function pack(tris){const arr=new Float32Array(tris.length*18);let i=0;for(const tr of tris)for(const p of tr.p){arr[i++]=p[0];arr[i++]=p[1];arr[i++]=p[2];arr[i++]=tr.c[0];arr[i++]=tr.c[1];arr[i++]=tr.c[2];}return arr;}
  function bind(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ca,3,gl.FLOAT,false,24,12);}
  return {kind:'WebGL',draw(mesh,fit){const {yaw,pitch}=fit.camera??DEFAULT_CAMERA;gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(camLoc,Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch));gl.uniform4f(fitLoc,fit.u,fit.v,fit.k*2/fit.w,fit.k*2/fit.h);
   const st=mesh.staticData;if(st){bind(staticBuffer);if(staticRef!==st){const data=pack(st);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);staticVertices=data.length/6;staticRef=st;}gl.drawArrays(gl.TRIANGLES,0,staticVertices);}
   const dynamic=pack(st?mesh.triangles.slice(st.length):mesh.triangles);bind(dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,dynamic,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,dynamic.length/6);
  }};
 }
 const ctx=canvas.getContext('2d');
 return {kind:'Canvas',draw(mesh,fit){const sx=canvas.width/fit.w,sy=canvas.height/fit.h;ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,fit.w,fit.h);const sorted=mesh.triangles.map(t=>({p:t.p.map(p=>screenPoint(p,fit)),c:t.c})).sort((a,b)=>a.p.reduce((s,v)=>s+v[2],0)-b.p.reduce((s,v)=>s+v[2],0));for(const tr of sorted){ctx.beginPath();ctx.moveTo(...tr.p[0].slice(0,2));for(let i=1;i<3;i++)ctx.lineTo(...tr.p[i].slice(0,2));ctx.closePath();ctx.fillStyle='rgb('+tr.c.map(x=>Math.round(x*255)).join(',')+')';ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.22;ctx.stroke();}}};
}
