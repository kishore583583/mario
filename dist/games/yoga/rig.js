import {createHumans} from './humans.js?v=39';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),norm=a=>mul(a,1/(Math.hypot(...a)||1)),dot=(a,b)=>a.reduce((v,a,i)=>v+a*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function mm(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let i=0;i<4;i++)o[c*4+r]+=a[i*4+r]*b[c*4+i];return o}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
function lookAt(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function sphereMesh(rows=16,cols=24){const data=[],indices=[];for(let i=0;i<=rows;i++){const a=Math.PI*i/rows;for(let j=0;j<=cols;j++){const b=2*Math.PI*j/cols,n=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];data.push(...n,...n)}}for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=i*(cols+1)+j;indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)}return {data,indices}}
function cubeMesh(){const data=[],indices=[];for(const [n,u,v] of [[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]]){const k=data.length/6;for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])data.push(...add(n,add(mul(u,a),mul(v,b))),...n);indices.push(k,k+1,k+2,k,k+2,k+3)}return {data,indices}}
const colors=new Map();
function color(hex){if(!colors.has(hex)){const h=hex.replace('#','');colors.set(hex,[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255))}return colors.get(hex)}
export function createStudio(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');
 const shader=(s,type)=>{const sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 const inst=gl.getExtension('ANGLE_instanced_arrays');
 const vs=shader(inst?'attribute vec3 aP,aN,aX,aY,aZ,aT,aC;attribute float aHot;uniform mat4 uVP;varying vec3 vN,vP,vC;varying float vHot;void main(){vec4 p=vec4(aX*aP.x+aY*aP.y+aZ*aP.z+aT,1.);vP=p.xyz;vN=normalize(aX*aN.x/dot(aX,aX)+aY*aN.y/dot(aY,aY)+aZ*aN.z/dot(aZ,aZ));vC=aC;vHot=aHot;gl_Position=uVP*p;}':'attribute vec3 aP,aN;uniform mat4 uM,uVP;uniform mat3 uN;uniform vec3 uC;uniform float uHot;varying vec3 vN,vP,vC;varying float vHot;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=normalize(uN*aN);vC=uC;vHot=uHot;gl_Position=uVP*p;}',gl.VERTEX_SHADER);
 const fs=shader('precision mediump float;varying vec3 vN,vP,vC;varying float vHot;uniform vec3 uEye;void main(){vec3 n=normalize(vN);vec3 l=normalize(vec3(-.45,.9,.65));vec3 view=normalize(uEye-vP);float d=max(0.,dot(n,l));float rim=pow(1.-max(0.,dot(view,n)),2.);float spec=pow(max(0.,dot(n,normalize(l+view))),22.);vec3 c=vC*(.57+.43*d)+vec3(.12,.15,.13)*rim+vec3(.25,.24,.21)*spec;c=mix(c,c+vec3(.24,.10,.0),vHot*.48);gl_FragColor=vec4(c,1.);}',gl.FRAGMENT_SHADER);
 const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const A={p:gl.getAttribLocation(prog,'aP'),n:gl.getAttribLocation(prog,'aN')},U=Object.fromEntries(['uM','uN','uVP','uC','uEye','uHot'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 function upload(mesh){const v=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(mesh.indices),gl.STATIC_DRAW);return {v,i,n:mesh.indices.length}}
 const sphere=upload(sphereMesh()),box=upload(cubeMesh());let active=null;
 const batches=new Map([[sphere,[]],[box,[]]]),instanceBuffer=inst?gl.createBuffer():null;
 const instAttrs=inst?[['aX',3,0],['aY',3,3],['aZ',3,6],['aT',3,9],['aC',3,12],['aHot',1,15]].map(([name,size,offset])=>({loc:gl.getAttribLocation(prog,name),size,offset})):[];gl.enable(gl.DEPTH_TEST);gl.clearColor(.62,.75,.66,1);
 function bindMesh(mesh){active=mesh;gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.i);gl.enableVertexAttribArray(A.p);gl.enableVertexAttribArray(A.n);gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(A.n,3,gl.FLOAT,false,24,12)}
 function flush(){if(!inst)return;for(const [mesh,values] of batches){if(!values.length)continue;bindMesh(mesh);gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);for(const a of instAttrs){gl.enableVertexAttribArray(a.loc);gl.vertexAttribPointer(a.loc,a.size,gl.FLOAT,false,64,a.offset*4);inst.vertexAttribDivisorANGLE(a.loc,1);}inst.drawElementsInstancedANGLE(gl.TRIANGLES,mesh.n,gl.UNSIGNED_SHORT,0,values.length/16);values.length=0;}}
 function draw(mesh,p,s,c,axis=[0,1,0],hot=0){
  const y=norm(axis),x=norm(cross(y,Math.abs(y[2])>.97?[1,0,0]:[0,0,1])),z=cross(x,y),axes=[x,y,z];
  if(inst){batches.get(mesh).push(...mul(x,s[0]),...mul(y,s[1]),...mul(z,s[2]),...p,...color(c),hot);return;}
  if(active!==mesh)bindMesh(mesh);
  const m=new Float32Array([...mul(x,s[0]),0,...mul(y,s[1]),0,...mul(z,s[2]),0,...p,1]);
  const n=new Float32Array(axes.flatMap((a,i)=>mul(a,1/(s[i]||.001))));gl.uniformMatrix4fv(U.uM,false,m);gl.uniformMatrix3fv(U.uN,false,n);gl.uniform3fv(U.uC,color(c));gl.uniform1f(U.uHot,hot);gl.drawElements(gl.TRIANGLES,mesh.n,gl.UNSIGNED_SHORT,0);
 }
 const humans=createHumans(gl,inst);const ell=(p,s,c,axis,hot)=>draw(sphere,p,s,c,axis,hot);
 const cube=(p,s,c)=>draw(box,p,s,c);
 function render(family,pose,hot,time){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(1.35,window.devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const aspect=w/h,n=family.length;const distance=Math.max(n===4?7.2:5.7,(n===4?7.1:4.1)/(2*Math.tan(.59/2)*aspect));const eye=[0,3.05+(distance-6)*.10,distance],target=[0,1.36,0];gl.useProgram(prog);active=null;gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const vp=mm(perspective(.70,aspect,.1,60),lookAt(eye,target));gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uEye,eye);
  cube([0,-.075,-1.8],[13,.075,15],'#93b7a0');
  cube([0,2.65,-3.7],[13,2.65,.15],'#b7d4c0');
  // Broad studio windows, subdued outdoor tones, wood window supports.
  cube([0,2.58,-3.49],[6.0,1.87,.055],'#d3e8db');
  cube([0,1.18,-3.39],[6.0,.42,.045],'#a5cdb5');
  for(const x of [-6,-3,0,3,6])cube([x,2.58,-3.33],[.055,1.96,.07],'#d5bf9c');
  cube([0,.64,-3.32],[6,.06,.09],'#d5bf9c');cube([0,4.5,-3.32],[6,.055,.09],'#d5bf9c');
  // Low window garden silhouettes, gentle studio lighting.
  for(const [x,z,s] of [[-5,-2.35,.76],[5,-2.5,.9]]){
   cube([x,.19,z],[.25,.19,.25],'#9f8464');
   for(let i=0;i<5;i++){const a=i*2.4;ell([x+Math.cos(a)*.19,.46+Math.abs(Math.sin(a))*.25,z+Math.sin(a)*.15],[.095,.31*s,.09],'#427e65',[Math.cos(a)*.6,1,Math.sin(a)*.4])}
  }
  const spacing=n===4?1.94:2.15;family.forEach((f,i)=>{
   const x=(i-(n-1)*.5)*spacing;cube([x,.015,.02],[.76,.015,.55],f.shirt);cube([x,.038,-.43],[.72,.015,.018],'#e4f1db');
   ell([x,.044,.01],[.39*f.height,.008,.21*f.height],'#5c7464');
  });flush();humans.render(family,pose,hot,time,vp,eye,spacing);
 }
 return {render,load:humans.load,get status(){return humans.status}};
}
