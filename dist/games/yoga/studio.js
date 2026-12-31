import {POSES,roster,blendPose} from './poses.js?v=39';
import {createStudio} from './rig.js?v=39';
const $=id=>document.getElementById(id),canvas=$('studio'),steps=$('steps'),duration=$('duration');
let team=4,index=0,playing=true,showMuscles=false,view='studio',stream=null,mirrorAttempt=0,hold=30,remaining=30,previous=performance.now(),transition=previous,from=POSES[0],current=POSES[0],rig=null,lastRender=0;
try{rig=createStudio(canvas);rig.load?.then(()=>{if(rig?.status==='error'){$('rigLoading').hidden=true;$('error').textContent='Human meshes could not load. Reload to try again.';$('error').hidden=false;}else $('rigLoading').hidden=true;});}catch(e){console.warn('3D preview fallback',e);$('rigLoading').hidden=true;$('fallback').hidden=false;canvas.hidden=true;$('error').hidden=false;}
const glyphs=['│','✳','⇧','凵','♥','↗','↖','✦'];
for(let i=0;i<POSES.length;i++){const b=document.createElement('button');b.innerHTML='<span class="glyph">'+glyphs[i]+'</span>'+POSES[i].name;b.onclick=()=>selectPose(i);steps.appendChild(b);}
function labelTeam(){const f=roster(team);$('players').style.setProperty('--team',team);$('players').innerHTML=f.map(a=>'<div class="player" style="--c:'+a.shirt+'"><i></i>'+a.label+' <small>· Coach</small></div>').join('');document.querySelectorAll('[data-team]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.team===team));}
function updatePoseUI(){const p=POSES[index];$('poseTitle').textContent=p.name;$('cue').textContent=p.cue;$('sequence').textContent='Pose '+(index+1)+' / '+POSES.length;$('zones').replaceChildren(...p.zones.map(z=>{const s=document.createElement('span');s.textContent=z;return s}));[...steps.children].forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-pressed',i===index)});}
function selectPose(i){from=current;current=from;index=(i+POSES.length)%POSES.length;transition=performance.now();remaining=hold;updatePoseUI()}
document.querySelectorAll('[data-team]').forEach(b=>b.onclick=()=>{team=+b.dataset.team;labelTeam()});
$('muscles').onclick=()=>{showMuscles=!showMuscles;$('muscles').setAttribute('aria-pressed',showMuscles);$('anatomy').hidden=!showMuscles};
$('next').onclick=()=>selectPose(index+1);
$('pause').onclick=()=>{playing=!playing;$('pause').textContent=playing?'Ⅱ Pause':'▶ Resume';$('pause').setAttribute('aria-label',playing?'Pause demo':'Resume demo')};
duration.onchange=()=>{hold=+duration.value;remaining=hold};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{ $('full').title='Use landscape or screen mirroring for TV view'; }};
const mirror=$('mirror'),video=$('camera'),stage=document.querySelector('.stage');
function stopMirror(){mirrorAttempt++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;view='studio';stage.classList.remove('mirror');mirror.setAttribute('aria-pressed','false');mirror.textContent='Mirror';$('mirrorNote').hidden=true;}
mirror.onclick=async()=>{
 if(view==='mirror'||view==='loading'){stopMirror();return;}
 if(!navigator.mediaDevices?.getUserMedia){$('mirrorNote').textContent='Camera unavailable. Open in Safari or Chrome over HTTPS.';$('mirrorNote').hidden=false;return;}
 const attempt=++mirrorAttempt;view='loading';mirror.textContent='Connecting…';
 try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:540},frameRate:{ideal:24,max:30}},audio:false});if(attempt!==mirrorAttempt){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;video.hidden=false;await video.play();if(attempt!==mirrorAttempt)return;view='mirror';stage.classList.add('mirror');mirror.textContent='Studio';mirror.setAttribute('aria-pressed','true');$('mirrorNote').textContent='Live mirror · 3D coach preview, body-aligned tracking not connected yet';$('mirrorNote').hidden=false;}catch(e){if(attempt!==mirrorAttempt)return;stopMirror();$('mirrorNote').textContent='Camera could not start. Allow camera access in Safari / Chrome, then try Mirror again.';$('mirrorNote').hidden=false;}
};
window.addEventListener('pagehide',stopMirror);window.addEventListener('beforeunload',stopMirror);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();rig=null;canvas.hidden=true;$('fallback').hidden=false;$('error').hidden=false;});
canvas.addEventListener('webglcontextrestored',()=>{try{rig=createStudio(canvas);rig.load?.then(()=>{$('rigLoading').hidden=true});canvas.hidden=false;$('fallback').hidden=true;$('error').hidden=true}catch{}});
labelTeam();updatePoseUI();
function tick(now){const dt=Math.min(2,(now-previous)/1000);previous=now;if(playing&&document.visibilityState!=='hidden'){remaining-=dt;if(remaining<=0)selectPose(index+1)}current=blendPose(from,POSES[index],(now-transition)/1700);const n=Math.max(0,Math.ceil(remaining));if($('seconds').textContent!==String(n))$('seconds').textContent=n;$('timer').style.borderColor=remaining<5?'#ffda8d':'#b4f3cd';if(document.visibilityState!=='hidden'&&rig&&now-lastRender>1000/30){lastRender=now;rig.render(roster(team),current,showMuscles?POSES[index].hot:[],now/1000)}requestAnimationFrame(tick)}
requestAnimationFrame(tick);
