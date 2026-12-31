import {LEVELS,newPuzzle,position,route,neighbors,turnBridge,moveLift,arrive,guidance,alignView,alignmentScore,setView,opticalFocus,opticalSeam,perspectiveCloseness} from './puzzle.mjs?v=45';
import {makeScene,getFit,screenPoint,createRenderer,DEFAULT_CAMERA} from './scene.mjs?v=45';
import {zoomAt,pinchMetrics,applyZoom,ZOOM_MIN,ZOOM_MAX} from './zoom.mjs?v=45';
const $=id=>document.getElementById(id);
let canvas=$('world'),renderer;
try{renderer=createRenderer(canvas)}catch(e){const clean=canvas.cloneNode();canvas.replaceWith(clean);canvas=clean;renderer=createRenderer(canvas);}
const stage=$('stage'),markers=$('markers'),game=$('game'),mechanisms=$('mechanisms'),handles=$('handles');
let state=newPuzzle(0),fit=null,fitMesh=null,angleView={},liftView=1,foxP=position(state,'start'),facing=0,targetFacing=0,transition=null,walk=null,queue=[],sound=true,context=null,last=0,markerNodes={},handleNodes={},camera={...DEFAULT_CAMERA},drag=null,animal='fox',manualAnimal=false,fitDirty=true,viewZoom={zoom:1,panX:0,panY:0},pinch=null,touches=new Map(),ignoreTapUntil=0,focusJoin=null,joinSignature='';
const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function chime(type='step'){
 if(!sound)return;try{context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume();let tones=type==='complete'?[523.25,659.25,783.99,1046.5]:type==='gem'?[659.25,880]:type==='mechanism'?[349.23,440]:type==='align'?[392,523.25,659.25,783.99]:[392];for(let i=0;i<tones.length;i++){const o=context.createOscillator(),g=context.createGain(),s=context.currentTime+i*.11;o.type='sine';o.frequency.value=tones[i];g.gain.setValueAtTime(.001,s);g.gain.exponentialRampToValueAtTime(type==='step'?.018:.047,s+.035);g.gain.exponentialRampToValueAtTime(.001,s+.22);o.connect(g);g.connect(context.destination);o.start(s);o.stop(s+.24);}}catch{}
}
function makeFitMesh(){
 const ref=newPuzzle(state.index),alt={...ref,angles:Object.fromEntries(Object.entries(ref.angles).map(([key,val])=>[key,1-val])),lift:1,aligned:true};
 const a=makeScene(ref,{animal}),b=makeScene(alt,{animal});
 // Deduplicate positions for fast orbit fitting; includes both lift positions, all bridge
 // orientations and the unrevealed route, so the camera never zooms when puzzles unlock.
 const unique=new Map();for(const tr of [...a.triangles,...b.triangles])for(const p of tr.p)unique.set(p.map(v=>v.toFixed(3)).join(','),p);
 const pts=[...unique.values()];const triangles=[];for(let i=0;i<pts.length;i+=3)triangles.push({p:[pts[i],pts[i+1]??pts[i],pts[i+2]??pts[i]]});fitMesh={triangles};
}
function calculateFit(resize=false){
 const bounds=stage.getBoundingClientRect();if(bounds.width<5||bounds.height<5||!fitMesh)return;
 if(resize){const dpr=Math.min(devicePixelRatio||1,1.8),w=Math.round(bounds.width*dpr),h=Math.round(bounds.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
 fit=applyZoom(getFit(fitMesh,bounds.width,bounds.height,bounds.width<600?.87:.90,camera),viewZoom);fitDirty=false;
}
const ro=new ResizeObserver(()=>calculateFit(true));ro.observe(stage);
function status(text,detail){$('hintTitle').textContent=text;$('hint').textContent=detail||'';}
function isBusy(){return !!(walk||transition||queue.length||state.complete);}
function updateUI(){
 const level=LEVELS[state.index];$('chapter').textContent=level.name+' · '+level.subtitle;
 $('gems').textContent=state.gems.length+' / '+level.gems.length;
 document.querySelectorAll('[data-level]').forEach(b=>{b.classList.toggle('active',Number(b.dataset.level)===state.index);b.setAttribute('aria-pressed',String(Number(b.dataset.level)===state.index));});
 const busy=isBusy();
 for(const b of [...mechanisms.querySelectorAll('button'),...handles.querySelectorAll('button')]){
  b.disabled=busy||!!(b.dataset.bridge&&level.bridges.find(x=>x.id===b.dataset.bridge)?.at===state.node);
  if(b.dataset.lift&&b.querySelector('strong'))b.querySelector('strong').textContent=state.lift?'Lower lift':'Raise lift';
 }
 for(const [id,b] of Object.entries(markerNodes)){const connected=!!route(state,id);b.className='marker '+(id===state.node?'current':connected?'reachable':'unreachable')+(id===level.exit?' exit':'');b.disabled=busy||id===state.node;
  b.setAttribute('aria-label',(id===level.exit?'Walk to exit':id==='lift'?'Walk to lift':id==='garden'?'Walk to garden':'Walk to '+id)+(connected?'':' (path disconnected)'));
 }
 $('alignStatus').hidden=!level.alignment||state.aligned;$('halos').hidden=!level.alignment||state.aligned;
 focusJoin=opticalFocus(state);$('perspectiveStatus').hidden=!focusJoin;$('seamEnds').hidden=!focusJoin;
 $('crossJoin').hidden=!focusJoin?.open;$('crossJoin').disabled=busy||!focusJoin?.open;
 if(focusJoin){$('perspectiveLabel').textContent=focusJoin.open?'The balconies meet!':'Make gold and blue balcony ends touch';$('perspectiveStatus').classList.toggle('matched',focusJoin.open);}

}
function makeHandle(id,kind,label){
 const b=document.createElement('button');b.type='button';b.className='handle '+kind;b.setAttribute('aria-label',label);b.textContent=kind==='lift'?'↕':'⟳';b.dataset[kind==='lift'?'lift':'bridge']=id;
 b.addEventListener('pointerdown',e=>startDrag(e,kind,id,true));b.addEventListener('click',e=>{if(e.detail===0){kind==='lift'?elevate():rotate(id);}});handles.append(b);handleNodes[id]=b;
}
function createControls(){
 const L=LEVELS[state.index];mechanisms.replaceChildren();markers.replaceChildren();handles.replaceChildren();markerNodes={};handleNodes={};
 for(const n of Object.keys(L.nodes)){const b=document.createElement('button');b.type='button';b.dataset.node=n;b.addEventListener('click',()=>walkTo(n));markers.append(b);markerNodes[n]=b;}
 for(const bridge of L.bridges){const b=document.createElement('button');b.type='button';b.dataset.bridge=bridge.id;
 const ico=document.createElement('span');ico.textContent='⟳';ico.setAttribute('aria-hidden','true');const label=document.createElement('strong');label.textContent=bridge.label;b.append(ico,label);b.addEventListener('click',()=>rotate(bridge.id));mechanisms.append(b);makeHandle(bridge.id,'bridge','Drag '+bridge.label.toLowerCase().replace('turn ',''));
 }
 if(L.lift){const b=document.createElement('button');b.type='button';b.dataset.lift='1';b.innerHTML='<span aria-hidden="true">↕</span><strong>Raise lift</strong>';b.addEventListener('click',()=>elevate());mechanisms.append(b);makeHandle('lift','lift','Drag lift up or down');}
}
function begin(i){
 state=newPuzzle(i);walk=null;queue=[];transition=null;drag=null;angleView={...state.angles};liftView=LEVELS[i].lift?.low??1;foxP=position(state,'start');facing=targetFacing=0;camera={...DEFAULT_CAMERA};viewZoom={zoom:1,panX:0,panY:0};touches.clear();pinch=null;stage.classList.remove('dragging','pinching');joinSignature='';setView(state,camera.yaw,camera.pitch);
 $('complete').hidden=true;const L=LEVELS[i];if(!manualAnimal)animal=L.animal??'fox';$('animal').value=animal;
 game.style.background='radial-gradient(ellipse at 50% 18%, #ffffff88, transparent 48%),linear-gradient(145deg,'+L.sky[0]+','+L.sky[1]+' 56%,'+L.sky[2]+')';
 createControls();makeFitMesh();calculateFit(true);status('Find the golden gate',L.perspective?'Rotate and tilt until balcony ends overlap. Pinch to zoom in.':L.alignment?'Swipe to align the golden halos. Pinch to zoom.':'Tap a stone to walk. Drag bridges, swipe the world, or pinch to zoom.');updateUI();checkAlignment();
}
function walkTo(id){
 if(isBusy()||drag||pinch||performance.now()<ignoreTapUntil||id===state.node)return;
 const path=route(state,id);if(!path){status('A path is missing',guidance(state));chime('step');return;}
 queue=path.slice(1);startStep();updateUI();
}
function startStep(){
 if(!queue.length)return;
 const next=queue.shift(),from=position(state,state.node),to=position(state,next),dist=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
 const seam=opticalSeam(state,state.node,next);if(!seam)targetFacing=Math.atan2(to[2]-from[2],to[0]-from[0]);else{chime('align');status('Crossing the optical join','Hold this view until you have crossed.');}walk={next,from,to,seam,start:performance.now(),duration:reduce?220:seam?560:Math.max(340,dist*365)};
}
function rotate(id,from=angleView[id],target=null){
 if(!Number.isFinite(from))from=angleView[id];
 if(isBusy())return;const b=LEVELS[state.index].bridges.find(x=>x.id===id);if(!b)return;
 if(!turnBridge(state,id)){angleView[id]=state.angles[id];status('Step off the bridge first','Your animal needs a solid place to stand.');return;}
 const to=target??state.angles[id];transition={key:id,from,to,start:performance.now(),duration:reduce?180:Math.max(220,620*Math.abs(to-from)),canonical:state.angles[id]};
 chime('mechanism');status('The bridge is turning','Connect the stepping stones.');updateUI();
}
function elevate(from=liftView){
 if(!Number.isFinite(from))from=liftView;
 if(isBusy()||!LEVELS[state.index].lift)return;if(!moveLift(state))return;
 transition={key:'lift',from,to:position(state,'lift')[1],start:performance.now(),duration:reduce?240:Math.max(220,550*Math.abs(position(state,'lift')[1]-from))};
 chime('mechanism');status(state.lift?'Rising to the upper garden':'Returning to the lower terrace','The lift carries your animal safely between floors.');updateUI();
}
function complete(){
 chime('complete');queue=[];walk=null;try{localStorage.setItem('fox.garden.completed.'+state.index,'true')}catch{}
 const final=state.index===LEVELS.length-1;$('finishSub').textContent=final?'Adventure complete':'Garden '+(state.index+1)+' complete';
 $('finishTitle').textContent=final?'The gardens are in harmony!':state.index===0?'A little closer to home':state.index===1?'You found the way home!':'The celestial gates are open!';
 $('finishText').textContent=final?'Seven gardens, golden seeds, and a peaceful journey filled with light.':state.index===1?'Beyond the moon gate, new celestial worlds await.':'The golden gate opens into another garden high above the clouds.';
 $('next').textContent=final?'Play from the beginning':'Next garden';$('complete').hidden=false;$('next').focus();
}
function finishStep(){
 const before=state.gems.length,next=walk.next;foxP=walk.to;walk=null;if(!arrive(state,next)){queue=[];return;}
 if(state.gems.length>before)chime('gem');else chime('step');
 if(state.complete){complete();updateUI();return;}
 if(queue.length)startStep();else status('Find the golden gate',guidance(state));updateUI();
}
function checkAlignment(){
 if(!LEVELS[state.index].alignment||state.aligned)return;
 $('alignStatus').querySelector('progress').value=alignmentScore(state,camera.yaw,camera.pitch);
 if(alignView(state,camera.yaw,camera.pitch)){chime('align');status('The rainbow path has appeared!','Follow the golden stepping stones.');updateUI();}
}
function rotateView(yaw,pitch=camera.pitch){
 // Real optical joins are valid only while viewed from the joining angle.
 // Keep the angle stable during an auto-walk that may cross a joined seam.
 if(LEVELS[state.index].perspective&&(walk||queue.length))return;
 camera={yaw:((yaw% (2*Math.PI))+2*Math.PI)%(2*Math.PI),pitch:clamp(pitch,.23,1.05)};
 fitDirty=true;const active=setView(state,camera.yaw,camera.pitch),signature=active.map(x=>x.id).join('|');if(signature!==joinSignature){joinSignature=signature;updateUI();if(active.length&&focusJoin?.open){status('The balconies touch!','Tap Cross aligned path or a reachable stone.');chime('align');}}
 checkAlignment();
}
function renderMarkers(){
 const L=LEVELS[state.index];
 for(const [id,b] of Object.entries(markerNodes)){const p=position(state,id);if(id===L.lift?.node)p[1]=liftView;const [x,y]=screenPoint([p[0],p[1]+.055,p[2]],fit);b.style.left=x+'px';b.style.top=y+'px';}
 for(const b of L.bridges){const p=position(state,b.at),ang=angleView[b.id]*Math.PI/2;const q=[p[0]+.57*Math.cos(ang),p[1]+.29,p[2]+.57*Math.sin(ang)];const [x,y]=screenPoint(q,fit),el=handleNodes[b.id];el.style.left=x+'px';el.style.top=y+'px';}
 if(L.lift){const p=position(state,L.lift.node);p[1]=liftView+.5;p[0]+=.45;const [x,y]=screenPoint(p,fit);handleNodes.lift.style.left=x+'px';handleNodes.lift.style.top=y+'px';}
 if(L.alignment&&!state.aligned){[...$('halos').children].forEach((b,i)=>{const [x,y]=screenPoint(L.alignment.points[i],fit);b.style.left=x+'px';b.style.top=y+'px';});}
 if(focusJoin){const seam=focusJoin.seam;$('perspectiveStatus').querySelector('progress').value=perspectiveCloseness(state,seam);[...$('seamEnds').children].forEach((b,i)=>{const p=[...L.nodes[i?seam.b:seam.a]];p[1]+=.022;const [x,y]=screenPoint(p,fit);b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('matched',focusJoin.open);});}
 $('zoomOut').disabled=viewZoom.zoom<=ZOOM_MIN+.001;$('zoomIn').disabled=viewZoom.zoom>=ZOOM_MAX-.001;
}
function frame(now){
 requestAnimationFrame(frame);if(!fit||document.hidden||now-last<1000/(renderer.kind==='Canvas'?20:36))return;const dt=Math.min(.07,(now-last)/1000||.033);last=now;
 if(fitDirty)calculateFit(false);
 const diff=Math.atan2(Math.sin(targetFacing-facing),Math.cos(targetFacing-facing));facing+=diff*Math.min(1,dt*14);
 if(walk){const t=Math.min(1,(now-walk.start)/walk.duration),u=t<.13?ease(t/.13)*.13:t>.87?.87+ease((t-.87)/.13)*.13:t;foxP=walk.from.map((a,i)=>lerp(a,walk.to[i],u));if(t>=1)finishStep();}
 if(transition){const t=Math.min(1,(now-transition.start)/transition.duration),v=lerp(transition.from,transition.to,ease(t));if(transition.key==='lift'){liftView=v;if(state.node==='lift'){foxP=[...position(state,'lift')];foxP[1]=liftView;}}else angleView[transition.key]=v;
 if(t>=1){if(transition.key!=='lift'&&transition.canonical!==undefined)angleView[transition.key]=transition.canonical;transition=null;status('Find the golden gate',guidance(state));updateUI();}}
 const m=makeScene(state,{angles:angleView,liftY:liftView,fox:foxP,facing,walking:!!walk,animal},reduce?0:now/1000);renderer.draw(m,fit);renderMarkers();
}
function steer(dx,dy){
 if(!fit||isBusy()||drag)return;const a=screenPoint(position(state,state.node),fit);let best=null,score=.15;
 for(const n of neighbors(state)){const b=screenPoint(position(state,n),fit),vx=b[0]-a[0],vy=b[1]-a[1],s=(vx*dx+vy*dy)/(Math.hypot(vx,vy)||1);if(s>score){score=s;best=n;}}
 if(best)walkTo(best);else status('That direction is blocked',guidance(state));
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||state.complete||['SELECT','INPUT'].includes(e.target?.tagName))return;
 const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
 if(dirs[e.key]){e.preventDefault();if(!e.repeat)steer(...dirs[e.key]);}else if(e.key.toLowerCase()==='r')rotate('rose');else if(e.key.toLowerCase()==='m')rotate('moon');else if(e.key.toLowerCase()==='l')elevate();else if(e.key==='q')rotateView(camera.yaw-Math.PI/4);else if(e.key==='e')rotateView(camera.yaw+Math.PI/4);
});
function xy(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);}
function objectAt(p){
 if(isBusy()||!fit)return null;const L=LEVELS[state.index];
 if(L.lift){const q=position(state,'lift');q[1]=liftView+.13;const a=screenPoint(q,fit);if(Math.hypot(p[0]-a[0],p[1]-a[1])<Math.max(19,fit.k*.55))return {kind:'lift',id:'lift'};}
 for(const b of L.bridges){if(state.node===b.at)continue;const q=position(state,b.at),a=angleView[b.id]*Math.PI/2,dx=1.78*Math.cos(a),dz=1.78*Math.sin(a),p1=screenPoint([q[0]-dx,q[1],q[2]-dz],fit),p2=screenPoint([q[0]+dx,q[1],q[2]+dz],fit);if(segmentDistance(p,p1,p2)<Math.max(13,fit.k*.26))return {kind:'bridge',id:b.id};}
 return null;
}
function startDrag(e,kind=null,id=null,handle=false){
 if(pinch||drag||!fit||state.complete)return;if(kind&&isBusy())return;if(kind==='bridge'&&LEVELS[state.index].bridges.find(b=>b.id===id)?.at===state.node)return;
 e.preventDefault();e.stopPropagation();const p=xy(e),pick=kind?{kind,id}:objectAt(p);drag={pointer:e.pointerId,kind:pick?.kind??'orbit',id:pick?.id,handle,x:p[0],y:p[1],yaw:camera.yaw,pitch:camera.pitch,from:pick?.kind==='lift'?liftView:angleView[pick?.id],moved:false,delta:0};
 e.target.setPointerCapture?.(e.pointerId);stage.classList.add('dragging');
}
function updateDrag(e){
 if(pinch||!drag||e.pointerId!==drag.pointer)return;const p=xy(e),dx=p[0]-drag.x,dy=p[1]-drag.y,dist=Math.hypot(dx,dy);if(dist>7)drag.moved=true;if(!drag.moved)return;e.preventDefault();
 if(drag.kind==='orbit'){rotateView(drag.yaw-dx*.009,drag.pitch+dy*.0045);return;}
 if(drag.kind==='bridge'){const sign=(Math.abs(dx)>Math.abs(dy)?dx:-dy)>=0?1:-1;drag.delta=sign*clamp(dist/85,0,1);angleView[drag.id]=drag.from+drag.delta;}
 else if(drag.kind==='lift'){const L=LEVELS[state.index].lift;drag.delta=clamp(-dy/(fit.k||70),L.low-drag.from,L.high-drag.from);liftView=drag.from+drag.delta;if(state.node==='lift'){foxP=[...position(state,'lift')];foxP[1]=liftView;}}
}
function endDrag(e,cancel=false){
 if(!drag||e.pointerId!==drag.pointer)return;const d=drag;drag=null;stage.classList.remove('dragging');const p=xy(e);e.preventDefault();
 if(d.kind==='bridge'){const selected=d.moved&&Math.abs(d.delta)>.23;if(!cancel&&(selected||d.handle&&!d.moved)){const from=angleView[d.id],to=selected?d.from+Math.sign(d.delta):state.angles[d.id]?0:1;rotate(d.id,from,to);}else angleView[d.id]=d.from;return;}
 if(d.kind==='lift'){const selected=d.moved&&Math.abs(d.delta)>.24;if(!cancel&&(selected||d.handle&&!d.moved))elevate(liftView);else{liftView=d.from;if(state.node==='lift')foxP[1]=liftView;}return;}
 if(!d.moved&&!cancel&&!isBusy()){let choice=null,dist=37;for(const n of Object.keys(LEVELS[state.index].nodes)){if(n===state.node)continue;const q=screenPoint(position(state,n),fit),nd=Math.hypot(q[0]-p[0],q[1]-p[1]);if(nd<dist){dist=nd;choice=n;}}if(choice)walkTo(choice);}
}
function cancelManipulation(){if(!drag)return;const d=drag;if(d.kind==='bridge')angleView[d.id]=d.from;else if(d.kind==='lift'){liftView=d.from;if(state.node==='lift')foxP[1]=liftView;}drag=null;stage.classList.remove('dragging');}
function zoomChange(ratio,from,to=from){if(!fit)return;viewZoom=zoomAt(viewZoom,ratio,from,to,fit.w,fit.h);fitDirty=true;}
function pointerTouches(e){return e.pointerType==='touch'&&!e.target.closest('.levels,.orbit-controls,.align-status');}
stage.addEventListener('pointerdown',e=>{
 if(!pointerTouches(e))return;touches.set(e.pointerId,xy(e));
 if(touches.size===2){e.preventDefault();e.stopPropagation();cancelManipulation();const pair=[...touches.entries()];pinch={ids:pair.map(p=>p[0]),start:pinchMetrics(pair[0][1],pair[1][1]),base:{...viewZoom}};stage.classList.add('pinching');try{stage.setPointerCapture(e.pointerId);}catch{}}
 else if(touches.size>2){e.preventDefault();e.stopPropagation();}
},true);
stage.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return;touches.set(e.pointerId,xy(e));if(!pinch)return;
 e.preventDefault();e.stopPropagation();const a=touches.get(pinch.ids[0]),b=touches.get(pinch.ids[1]);if(!a||!b||!fit)return;
 const p=pinchMetrics(a,b);viewZoom=zoomAt(pinch.base,p.distance/pinch.start.distance,pinch.start.mid,p.mid,fit.w,fit.h);fitDirty=true;
},true);
function stopTouch(e){if(!touches.has(e.pointerId))return;touches.delete(e.pointerId);if(!pinch)return;e.preventDefault();e.stopPropagation();ignoreTapUntil=performance.now()+330;if(!touches.size){pinch=null;stage.classList.remove('pinching');}}
stage.addEventListener('pointerup',stopTouch,true);stage.addEventListener('pointercancel',stopTouch,true);
stage.addEventListener('click',e=>{if(pinch||performance.now()<ignoreTapUntil){e.preventDefault();e.stopPropagation();}},true);
stage.addEventListener('wheel',e=>{if(e.target.closest('.levels,.orbit-controls'))return;e.preventDefault();zoomChange(Math.exp(-e.deltaY*.0015),xy(e));},{passive:false});
canvas.addEventListener('pointerdown',e=>startDrag(e));
stage.addEventListener('pointermove',updateDrag);stage.addEventListener('pointerup',e=>endDrag(e));stage.addEventListener('pointercancel',e=>endDrag(e,true));
$('orbitLeft').onclick=()=>rotateView(camera.yaw-Math.PI/4);$('orbitRight').onclick=()=>rotateView(camera.yaw+Math.PI/4);
 $('tiltDown').onclick=()=>rotateView(camera.yaw,camera.pitch-.17);$('tiltUp').onclick=()=>rotateView(camera.yaw,camera.pitch+.17);
 $('orbitReset').onclick=()=>{viewZoom={zoom:1,panX:0,panY:0};fitDirty=true;rotateView(DEFAULT_CAMERA.yaw,DEFAULT_CAMERA.pitch);};
 $('zoomIn').onclick=()=>zoomChange(1.25,[fit.w/2,fit.h/2]);$('zoomOut').onclick=()=>zoomChange(.8,[fit.w/2,fit.h/2]);
 $('crossJoin').onclick=()=>{if(focusJoin?.open)walkTo(focusJoin.to);};
$('animal').onchange=()=>{animal=$('animal').value;manualAnimal=true;makeFitMesh();fitDirty=true;};
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>begin(Number(b.dataset.level)));
$('help').onclick=()=>status('A little clue',guidance(state));$('restart').onclick=()=>begin(state.index);$('again').onclick=()=>begin(state.index);$('next').onclick=()=>begin((state.index+1)%LEVELS.length);
$('sound').onclick=()=>{sound=!sound;$('sound').setAttribute('aria-pressed',String(sound));$('sound').textContent=sound?'♪':'♫';if(sound)chime('gem');};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{status('TV view','Rotate your phone or mirror your screen to the TV.');}};
let padPressed=new Set();
function pollPad(){const gp=navigator.getGamepads?.()?.find(Boolean);if(gp){const dir=gp.axes||[],keys=new Set();if(dir[0]<-.55||gp.buttons[14]?.pressed)keys.add('left');if(dir[0]>.55||gp.buttons[15]?.pressed)keys.add('right');if(dir[1]<-.55||gp.buttons[12]?.pressed)keys.add('up');if(dir[1]>.55||gp.buttons[13]?.pressed)keys.add('down');if(gp.buttons[0]?.pressed)keys.add('sun');if(gp.buttons[1]?.pressed)keys.add('moon');if(gp.buttons[2]?.pressed)keys.add('lift');if(gp.buttons[4]?.pressed)keys.add('orbitL');if(gp.buttons[5]?.pressed)keys.add('orbitR');for(const key of keys)if(!padPressed.has(key)){if(key==='sun')rotate('rose');else if(key==='moon')rotate('moon');else if(key==='lift')elevate();else if(key==='orbitL')rotateView(camera.yaw-Math.PI/4);else if(key==='orbitR')rotateView(camera.yaw+Math.PI/4);else steer(...{left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[key]);}padPressed=keys;}else padPressed.clear();setTimeout(pollPad,100)}
begin(0);requestAnimationFrame(frame);pollPad();
