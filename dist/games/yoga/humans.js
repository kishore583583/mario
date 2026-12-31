// CC0 MakeHuman anatomical models, bundled with fitted clothing.
// Original, lightweight 15-bone skinning shader (no third-party JS runtime).
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),len=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.max(1e-8,len(a)));
const identity=()=>[1,0,0,0,1,0,0,0,1];
const rotate=(r,p)=>[r[0]*p[0]+r[3]*p[1]+r[6]*p[2],r[1]*p[0]+r[4]*p[1]+r[7]*p[2],r[2]*p[0]+r[5]*p[1]+r[8]*p[2]];
function turn(from,to){
 const a=norm(from),b=norm(to),c=Math.max(-1,Math.min(1,dot(a,b)));let v=cross(a,b),s=len(v);
 if(s<1e-6){if(c>0)return identity();v=norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));s=0;}
 else v=mul(v,1/s);
 const [x,y,z]=v,t=1-c;return [t*x*x+c,t*x*y+s*z,t*x*z-s*y,t*x*y-s*z,t*y*y+c,t*y*z+s*x,t*x*z+s*y,t*y*z-s*x,t*z*z+c];
}
function map(rest,dest,r=identity()){const t=sub(dest,rotate(r,rest));return [r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,...t,1]}
const transform=(r,origin,p,shift)=>add(add(origin,rotate(r,sub(p,origin))),shift);
function dir(side,degrees,depth){const a=degrees*Math.PI/180;return norm([side*Math.sin(a),-Math.cos(a),depth]);}
// Each segment is solved using the real skeleton joint length. A child's
// model has age-morphed topology and its own joint centers, not a shrunken adult.
export function humanBones(j,pose,time=0){
 const out=new Array(15),lean=-pose.lean*.65,r=[Math.cos(lean),Math.sin(lean),0,-Math.sin(lean),Math.cos(lean),0,0,0,1];
 const lift=j.sides.map((s,i)=>{const side=i===0?-1:1,total=len(sub(s.knee,s.hip))+len(sub(s.ankle,s.knee)),dx=(pose.stance*.76),dy=Math.sqrt(Math.max(.01,total*total-dx*dx))*.996;return s.ankle[1]+dy-s.hip[1]});
 const shift=[0,(lift[0]+lift[1])*.5,0],bodyShift=add(shift,[0,Math.sin(time*1.35)*.003,0]);
 out[0]=map(j.pelvis,add(j.pelvis,shift));out[1]=map(j.pelvis,add(j.pelvis,bodyShift),r);out[2]=out[1];
 for(let i=0;i<2;i++){
  const s=j.sides[i],sign=i===0?-1:1,k=3+i*6;
  const shoulder=transform(r,j.pelvis,s.shoulder,bodyShift),upperRest=sub(s.elbow,s.shoulder),lowerRest=sub(s.wrist,s.elbow);
  let upper=rotate(r,dir(sign,pose.angles[i*2],.025)),lower=rotate(r,dir(sign,pose.angles[i*2+1],.055));
  // Anatomical two-bone inverse kinematics brings the hands in front of
  // the chest, rather than letting bent forearms cut through the torso.
  const prayer=pose.prayer||0;
  if(prayer>0){
   const chestCenter=transform(r,j.pelvis,[0,s.shoulder[1]-.20,s.shoulder[2]+.33],bodyShift),target=add(chestCenter,[sign*.115,0,0]);
   const delta=sub(target,shoulder),a=len(upperRest),b=len(lowerRest),d=Math.max(.05,Math.min(a+b-.005,len(delta))),axis=norm(delta);
   const preferred=[sign*.85,-1,.20],bend=norm(sub(preferred,mul(axis,dot(preferred,axis))));
   const along=(a*a-b*b+d*d)/(2*d),off=Math.sqrt(Math.max(0,a*a-along*along));
   const e=add(shoulder,add(mul(axis,along),mul(bend,off))),w=add(shoulder,mul(axis,d));
   upper=norm(add(mul(upper,1-prayer),mul(norm(sub(e,shoulder)),prayer)));
   lower=norm(add(mul(lower,1-prayer),mul(norm(sub(w,e)),prayer)));
  }
  const elbow=add(shoulder,mul(upper,len(upperRest))),wrist=add(elbow,mul(lower,len(lowerRest)));
  const ru=turn(upperRest,upper),rl=turn(lowerRest,lower);
  out[k]=map(s.shoulder,shoulder,ru);out[k+1]=map(s.elbow,elbow,rl);out[k+2]=map(s.wrist,wrist,rl);
  const h=add(s.hip,shift),ankle=[s.hip[0]+sign*pose.stance*.76,s.ankle[1],s.ankle[2]];
  const u=sub(s.knee,s.hip),l=sub(s.ankle,s.knee),uLen=len(u),lLen=len(l),line=sub(ankle,h),d=Math.min(len(line),uLen+lLen-.0005),axis=norm(line),along=(uLen*uLen-lLen*lLen+d*d)/(2*Math.max(.001,d)),offset=Math.sqrt(Math.max(0,uLen*uLen-along*along)),bend=norm(sub([0,0,1],mul(axis,dot(axis,[0,0,1]))));
  const knee=add(add(h,mul(axis,along)),mul(bend,offset));out[k+3]=map(s.hip,h,turn(u,sub(knee,h)));out[k+4]=map(s.knee,knee,turn(l,sub(ankle,knee)));out[k+5]=map(s.ankle,ankle);
 }
 return new Float32Array(out.flat());
}
function decode(s,Type){const raw=atob(s),b=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)b[i]=raw.charCodeAt(i);return new Type(b.buffer)}
export function createHumans(gl,inst){
 const sh=(src,type)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const vs=sh(`attribute vec3 aP,aN,aColor;
 attribute vec4 aJ,aW;
 attribute float aRegion;
 uniform mat4 uVP,uBones[15];
 uniform vec3 uPlace;
 uniform float uScale,uMask[6];
 varying vec3 vN,vP,vC;
 varying float vGlow;
 void main(){
  mat4 bone=uBones[int(aJ.x)]*aW.x+uBones[int(aJ.y)]*aW.y+uBones[int(aJ.z)]*aW.z+uBones[int(aJ.w)]*aW.w;
  vec3 p=(bone*vec4(aP,1.)).xyz*uScale+uPlace;
  vP=p;vN=normalize(mat3(bone)*aN);vGlow=uMask[int(aRegion+.5)];
  vC=mix(aColor,vec3(.94,.63,.22),vGlow*.70);
  gl_Position=uVP*vec4(p,1.);
 }`,gl.VERTEX_SHADER);
 const fs=sh(`precision mediump float;
 varying vec3 vN,vP,vC;
 varying float vGlow;
 uniform vec3 uEye;
 void main(){vec3 n=normalize(vN);vec3 L=normalize(vec3(-.5,.85,.70));vec3 V=normalize(uEye-vP);
 float diffuse=max(0.,dot(n,L));float bounce=max(0.,dot(n,normalize(vec3(.65,.25,-.3))));
 float spec=pow(max(0.,dot(n,normalize(L+V))),26.);
 vec3 c=vC*(.60+.46*diffuse+.11*bounce)+vec3(.08,.075,.067)*spec+vec3(.10,.046,.005)*vGlow;
 gl_FragColor=vec4(c,1.);}`,gl.FRAGMENT_SHADER);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const attrs=[['aP',3,0],['aN',3,3],['aColor',3,6],['aJ',4,9],['aW',4,13],['aRegion',1,17]].map(([key,size,offset])=>({loc:gl.getAttribLocation(program,key),size,offset}));
 const U=Object.fromEntries(['uVP','uBones[0]','uPlace','uScale','uMask[0]','uEye'].map(k=>[k,gl.getUniformLocation(program,k)])),models=new Map();
 let status='loading';const load=Promise.all(['dad','mom','girl','boy'].map(async name=>{
  const response=await fetch(new URL('./models/'+name+'.json?v=39',import.meta.url));if(!response.ok)throw Error('Human model missing: '+name);
  const m=await response.json(),vertices=decode(m.vertices,Float32Array),indices=decode(m.indices,Uint16Array);
  if(vertices.length!==m.vertexCount*18||indices.length!==m.indexCount)throw Error('Invalid mesh');
  const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  models.set(name,{vb,ib,count:indices.length,joints:m.joints});
 })).then(()=>{status='ready';document.documentElement.dataset.rig='human';}).catch(e=>{status='error';console.error('Human models failed:',e);});
 function render(family,pose,hot,time,vp,eye,spacing){
  if(status!=='ready')return;
  gl.useProgram(program);if(inst)for(let i=0;i<gl.getParameter(gl.MAX_VERTEX_ATTRIBS);i++)inst.vertexAttribDivisorANGLE(i,0);
  gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);gl.uniform1fv(U['uMask[0]'],new Float32Array([0,+(hot.some(z=>['core','side','chest','back'].includes(z))),+hot.includes('arms'),+(hot.includes('shoulders')||hot.includes('back')),0,+hot.includes('legs')]));
  family.forEach((f,i)=>{
   const m=models.get(f.style);if(!m)return;const x=(i-(family.length-1)*.5)*spacing;
   gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);for(const a of attrs){gl.enableVertexAttribArray(a.loc);gl.vertexAttribPointer(a.loc,a.size,gl.FLOAT,false,72,a.offset*4)}
   gl.uniformMatrix4fv(U['uBones[0]'],false,humanBones(m.joints,pose,time));gl.uniform3fv(U.uPlace,[x,.045,0]);gl.uniform1f(U.uScale,f.height);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
  });
 }
 return {render,load,get status(){return status}};
}
