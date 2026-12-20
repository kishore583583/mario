import {matchTracks,updateTrack,motionGesture,resetGestures} from './tracking.js';
const $=s=>document.querySelector(s);
const canvas=$('#world'),ctx=canvas.getContext('2d',{alpha:false});
const settings={level:'meadow',players:2,mode:'touch',speed:'slow',position:'standing',autoRun:'off',tvView:'on',avatars:[16,17,12,4]};
const palette=['#2588df','#8b5bd2','#38a751','#e35e93'];
let touchSelection=null,touchOrder=0;const touchInputs=new Map();
const names=['Blue explorer','Purple adventurer','Green adventurer','Pink adventurer','Nova — Star Princess','Rio — Adventure Hero','Bubbles — Jelly Buddy','Pip — Penguin','Buzz — Bee','Bolt — Beetle','Piper — Plumber','Brik — Block Plumber','Minty — Triceratops','Pebble — Stegosaurus','Milo — Plumber Hero','Sunny — Yellow Repair Hero','Milo — Straw Hat Plumber','Lina — Green Adventurer','Shell Scout — Turtle Ninja','Silk Spark — Web Hero','Amira — Royal Detective','Miko — Mongoose Buddy','Chiko — Mongoose Buddy','Bloo — Blue Puppy'];
const getAvatar=i=>settings.avatars[i]??i;
const ASSET={}; const sprites={};
const isWinter=()=>settings.level==='winter';
const isChristmas=()=>settings.level==='christmas';
const isSnow=()=>isWinter()||isChristmas();
const isWater=()=>settings.level==='water'&&!tunnelActive;const isFire=()=>settings.level==='fire'&&!tunnelActive;
const levelNames={meadow:'Birthday Meadow',winter:'Snow Wonderland',christmas:'Christmas Village',water:'Coral Coast',fire:'Lava Workshop'};
const levelLengths={meadow:22000,winter:14800,christmas:12800,water:12600,fire:13800};
const themes=Object.keys(levelNames);
const themedSprites=()=>tunnelActive?sprites.winter:isWater()?sprites.water:isFire()?sprites.fire:isChristmas()?sprites.christmas:isWinter()?sprites.winter:null;
const foodNames=['Apple','Cupcake','Gingerbread cookie','Banana'];
let W=1600,H=810,scale=1,dpr=1,viewScale=1;
let state='menu',paused=false,elapsed=0,cameraX=0,score=0,players=[],objects=[],confetti=[],snowballs=[],noticeTO,gameTime=0;
let ground=665,worldEnd=22000,checkpoint=0,levelPhase='meadow',tunnelActive=false,tunnelFlash=0,tunnelUntil=0,caveBlend=0,boostTimer=0;
let surfaceSnapshot=null,bursts=[];
let speed=190,muted=false,last=performance.now(),audio;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t;
// Match the actual visible iPhone/Safari viewport, including orientation and
// toolbar changes, without a fixed 16:9 letterbox or a stretched game image.
function resize(){
 const vv=window.visualViewport;
 const w0=vv?.width||innerWidth,h0=vv?.height||innerHeight;
 if(w0<1||h0<1)return;
 document.documentElement.style.setProperty('--game-width',w0+'px');
 document.documentElement.style.setProperty('--game-height',h0+'px');
 const rect=canvas.getBoundingClientRect(),w=rect.width||w0,h=rect.height||h0;
 dpr=Math.min(devicePixelRatio||1,1.5);
 const bw=Math.max(1,Math.round(w*dpr)),bh=Math.max(1,Math.round(h*dpr));
 if(canvas.width!==bw)canvas.width=bw;if(canvas.height!==bh)canvas.height=bh;
 scale=h/H;W=w/scale;viewScale=Math.min(1,Math.max(.72,W/1000));
}
addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
addEventListener('orientationchange',()=>{resize();requestAnimationFrame(resize)});
resize();
if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
function image(name){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>{ASSET[name]=i;resolve(i)};i.onerror=()=>reject(new Error('Cannot load '+name));i.src='assets/'+name+(name==='family-sprite'?'.webp':'.png')})}
function sliceAtlas(img,rows,cols,inset=0,clean=false,whiteBackdrop=false,keepCell=false){
  const out=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=Math.round(c*img.width/cols)+inset,y=Math.round(r*img.height/rows)+inset,ww=Math.round((c+1)*img.width/cols)-x-inset,hh=Math.round((r+1)*img.height/rows)-y-inset;
    const tmp=document.createElement('canvas');tmp.width=ww;tmp.height=hh;const a=tmp.getContext('2d',{willReadFrequently:true});a.drawImage(img,x,y,ww,hh,0,0,ww,hh);
    const p=a.getImageData(0,0,ww,hh);let l=ww,t=hh,rr=0,b=0;
    if(whiteBackdrop){
      // Remove only near-white pixels connected to the cell perimeter so
      // the original white uniform details remain part of the character.
      const n=ww*hh,seen=new Uint8Array(n),q=new Int32Array(n);let front=0,back=0;
      const enqueue=z=>{if(z<0||z>=n||seen[z])return;seen[z]=1;const k=z*4,lo=Math.min(p.data[k],p.data[k+1],p.data[k+2]),hi=Math.max(p.data[k],p.data[k+1],p.data[k+2]);if(lo>=223&&hi-lo<25){q[back++]=z;p.data[k+3]=0}};
      for(let col=0;col<ww;col++){enqueue(col);enqueue((hh-1)*ww+col)}
      for(let row=0;row<hh;row++){enqueue(row*ww);enqueue(row*ww+ww-1)}
      while(front<back){const z=q[front++],c=z%ww;if(c>0)enqueue(z-1);if(c<ww-1)enqueue(z+1);enqueue(z-ww);enqueue(z+ww)}
    }
    if(clean){
      // Keep the main silhouette in each frame. Discard stray neighboring
      // sprite fragments and soft backdrop residue from the generated atlas.
      const n=ww*hh,labels=new Int32Array(n),queue=new Int32Array(n);let tag=0,best=0,bestN=0;
      for(let k=0;k<n;k++){
        if(labels[k]||p.data[k*4+3]<205)continue;
        let a0=0,b0=1;queue[0]=k;labels[k]=++tag;
        while(a0<b0){
          const z=queue[a0++],col=z%ww;
          const visit=v=>{if(v>=0&&v<n&&!labels[v]&&p.data[v*4+3]>=205){labels[v]=tag;queue[b0++]=v}};
          if(col>0)visit(z-1);if(col<ww-1)visit(z+1);visit(z-ww);visit(z+ww);
        }
        if(b0>bestN){bestN=b0;best=tag}
      }
      if(bestN>n*.05)for(let k=0;k<n;k++)if(labels[k]!==best)p.data[k*4+3]=0;
    }
    for(let j=0;j<hh;j++)for(let k=0;k<ww;k++){let i=(j*ww+k)*4,al=p.data[i+3];if(al<172)p.data[i+3]=0;else if(al<210)p.data[i+3]=Math.round((al-172)*255/38);if(al>209){l=Math.min(l,k);t=Math.min(t,j);rr=Math.max(rr,k);b=Math.max(b,j)}}
    if(l>rr){out.push(tmp);continue}a.putImageData(p,0,0);if(keepCell){out.push(tmp);continue}l=Math.max(0,l-2);t=Math.max(0,t-2);rr=Math.min(ww-1,rr+2);b=Math.min(hh-1,b+2);
    const o=document.createElement('canvas');o.width=rr-l+1;o.height=b-t+1;o.getContext('2d').drawImage(tmp,l,t,o.width,o.height,0,0,o.width,o.height);out.push(o);
  }return out;
}
function partyPiece(img,from,to){
 const a=document.createElement('canvas');a.width=img.width;
 const y=Math.round(img.height*from),h=Math.round(img.height*to)-y;a.height=h;
 a.getContext('2d').drawImage(img,0,y,img.width,h,0,0,img.width,h);
 return sliceAtlas(a,1,1,0,false,false)[0];
}
const loaded=Promise.all(['terrain','creatures','powers','heroes','cake','plane','new-heroes','walk','blocks','plumber-dinos','milo-brik','sunny','family-sprite','family-duck','family-walk','winter-landscape','winter-props','winter-party','christmas-landscape','christmas-props','bird-food','hero-action','hero-palace','hero-buddies','bonus-cavern','giants','dynamic','water-landscape','fire-landscape','element-props'].map(image)).then(()=>{sprites.terrain=sliceAtlas(ASSET.terrain,4,4);sprites.creatures=sliceAtlas(ASSET.creatures,3,4);sprites.powers=sliceAtlas(ASSET.powers,4,4);sprites.heroes=sliceAtlas(ASSET.heroes,4,4);sprites.newHeroes=sliceAtlas(ASSET['new-heroes'],2,8);sprites.walk=sliceAtlas(ASSET.walk,4,4);sprites.blocks=sliceAtlas(ASSET.blocks,2,4,17);sprites.plumberDinos=sliceAtlas(ASSET['plumber-dinos'],4,6,0,true);sprites.miloBrik=sliceAtlas(ASSET['milo-brik'],2,8,0,true);sprites.sunny=sliceAtlas(ASSET.sunny,2,4,0,true);sprites.family=sliceAtlas(ASSET['family-sprite'],2,8,0,true,true);sprites.familyDuck=sliceAtlas(ASSET['family-duck'],2,2,0,true,true);sprites.familyWalk=sliceAtlas(ASSET['family-walk'],2,8,0,true,true);sprites.winter=sliceAtlas(ASSET['winter-props'],3,4,0,true,false);sprites.winterParty=[partyPiece(ASSET['winter-party'],0,.355),partyPiece(ASSET['winter-party'],.355,1)];sprites.christmas=sliceAtlas(ASSET['christmas-props'],3,4,0,true,false);sprites.bird=sliceAtlas(ASSET['bird-food'],2,6,0,true,false,true).slice(0,6);sprites.food=sliceAtlas(ASSET['bird-food'],2,6,0,true,false).slice(6);sprites.guestHeroes=['hero-action','hero-palace','hero-buddies'].flatMap(key=>sliceAtlas(ASSET[key],2,8,0,true,false));sprites.giants=sliceAtlas(ASSET.giants,2,4,0,true,false);sprites.dynamic=sliceAtlas(ASSET.dynamic,2,4,0,true,false);const elements=sliceAtlas(ASSET['element-props'],4,4,0,true,false);sprites.water=[...elements.slice(0,8),sprites.dynamic[3],sprites.dynamic[0],sprites.dynamic[1],sprites.winter[11]];sprites.fire=[...elements.slice(8,16),sprites.dynamic[1],sprites.dynamic[2],sprites.dynamic[0],sprites.christmas[11]];renderHeroChoices();$('#play').disabled=false;updateLobby()}).catch(e=>{$('#play').textContent='Artwork unavailable — reload';console.error(e)});
$('#play').disabled=true;$('#play').textContent='Loading…';loaded.then(()=>{if(sprites.heroes)updateLobby()});
function say(s,ms=2300){clearTimeout(noticeTO);$('#notice').textContent=s;$('#notice').classList.remove('hidden');noticeTO=setTimeout(()=>$('#notice').classList.add('hidden'),ms)}
function sound(freq=650,dur=.1,type='sine'){if(muted)return;try{audio ||=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*1.3,audio.currentTime+dur);g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}}
function sprite(im,x,y,w,h,alpha=1){if(!im)return;ctx.globalAlpha=alpha;ctx.drawImage(im,x,y,w,h);ctx.globalAlpha=1}
function sized(im,x,y,h,alpha=1){if(!im)return;const w=h*im.width/im.height;sprite(im,x-w/2,y-h,w,h,alpha)}
function rand(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
function avatarSprite(id,kind='idle',frame=0){if(id>=18){const off=(id-18)*8;return sprites.guestHeroes[off+(kind==='run'?1+frame%4:kind==='jump'||kind==='win'?5:kind==='fall'?5:kind==='kick'?7:0)]||sprites.guestHeroes[off]}if((id===16||id===17)&&kind==='run'&&sprites.familyWalk)return sprites.familyWalk[(id-16)*8+frame%8];if(id===16||id===17){const off=(id-16)*8;return sprites.family[off+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0)]}if(id===15)return sprites.sunny[kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0];if(id===14||id===11){const offset=id===14?0:8;return sprites.miloBrik[offset+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0)]}if(kind==='kick')kind='fall';if(id>=10){const offset=(id-10)*6;return sprites.plumberDinos[offset+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:0)]}if(id>=6){return sprites.creatures[id===6?(kind==='jump'||kind==='fall'?2:kind==='run'?frame%2:kind==='win'?3:0):id===7?9:id===8?8:4]}if(id>=4){const off=(id-4)*8;return sprites.newHeroes[off+(kind==='run'?1+frame%4:kind==='jump'?5:kind==='fall'?6:kind==='win'?7:0)]}return kind==='run'?sprites.walk[id*4+frame%4]:sprites.heroes[id*4+(kind==='jump'||kind==='fall'?2:kind==='win'?3:0)]}
// Crouch artwork is a different pose, never a vertically squeezed standing sprite.
function crouchSprite(id,deep){
 if(id>=18)return deep?sprites.guestHeroes[(id-18)*8+6]:avatarSprite(id);
 if(id===16||id===17)return sprites.familyDuck[(id-16)*2+(deep?0:1)];
 if(id===6)return sprites.creatures[1];
 return avatarSprite(id,deep?'fall':'run',0);
}
function crouchHeight(id,amount){
 if(id>=18)return amount>=.6?.73:1;
 if(id===16||id===17)return amount>=.6?.70:amount>=.18?.86:1;
 if(id===6)return amount>=.6?.72:1;
 if(id>=7&&id<=9)return 1;
 return amount>=.6?.77:amount>=.18?.90:1;
}
const gaitMeta=new Map();
function getGait(id){
 if(gaitMeta.has(id))return gaitMeta.get(id);
 const count=id===16||id===17?8:4,frames=Array.from({length:count},(_,i)=>avatarSprite(id,'run',i));
 const heights=frames.map(im=>im.height).sort((a,b)=>a-b),height=heights[Math.floor(heights.length/2)];
 const anchors=frames.map(im=>{
   const data=im.getContext('2d',{willReadFrequently:true}).getImageData(0,0,im.width,im.height).data;let sum=0,n=0;
   const y0=Math.round(im.height*.11),y1=Math.round(im.height*.40);
   for(let y=y0;y<y1;y++)for(let x=0;x<im.width;x++)if(data[(y*im.width+x)*4+3]>180){sum+=x;n++}
   return n?sum/n:im.width/2;
 });
 const gait={frames,anchors,height};gaitMeta.set(id,gait);return gait;
}
function drawGait(id,phase,hh){
 const gait=getGait(id),n=gait.frames.length,i=Math.floor((phase%1+1)%1*n),im=gait.frames[i],factor=hh/gait.height;
 sprite(im,-gait.anchors[i]*factor,-im.height*factor,im.width*factor,im.height*factor);
}
function heroPickMarkup(){return Array.from({length:settings.players},(_,i)=>'<label class="heroPick" style="--track-color:'+palette[i]+'"><img alt="" data-avatar-icon="'+i+'"><span>P'+(i+1)+'</span><select aria-label="Player '+(i+1)+' character" data-avatar="'+i+'">'+names.map((n,j)=>'<option value="'+j+'" '+(getAvatar(i)===j?'selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')}
function bindHeroChoices(el){if(!el)return;for(const select of el.querySelectorAll('[data-avatar]')){const i=Number(select.dataset.avatar);const icon=el.querySelector('[data-avatar-icon="'+i+'"]');const update=()=>{if(sprites.heroes)icon.src=avatarSprite(getAvatar(i)).toDataURL('image/png')};update();select.onchange=()=>{settings.avatars[i]=Number(select.value);if(players[i])players[i].avatar=settings.avatars[i];update()}}}
const thumbnailCache=new Map();
let editedHero=0,lobbyFocus=null;
function heroLabel(id){const parts=names[id].split(' — ');return {name:parts[0],role:parts[1]||''}}
function heroThumbnail(id){
 if(!sprites.heroes)return '';
 if(thumbnailCache.has(id))return thumbnailCache.get(id);
 const im=avatarSprite(id),a=document.createElement('canvas');a.height=132;a.width=Math.max(1,Math.round(132*im.width/im.height));a.getContext('2d').drawImage(im,0,0,a.width,a.height);
 const url=a.toDataURL('image/png');thumbnailCache.set(id,url);return url;
}
function renderHeroChoices(){
 const el=$('#heroPicks');if(!el)return;
 el.dataset.count=settings.players;
 el.innerHTML=Array.from({length:settings.players},(_,i)=>{
   const id=getAvatar(i),label=heroLabel(id),src=heroThumbnail(id);
   return '<button type="button" class="lobby-hero" data-edit-hero="'+i+'" style="--hero-color:'+palette[i]+'" aria-label="Change Player '+(i+1)+' character, '+names[id]+'"><span class="lobby-hero-tag">P'+(i+1)+'</span>'+(src?'<img src="'+src+'" alt="">':'<span style="height:75px"></span>')+'<span class="lobby-hero-name">'+label.name+'</span><span class="lobby-hero-change">Change</span></button>';
 }).join('');
}
function updateLobby(){
 const summary=$('#lobbySummary'),play=$('#play');
 syncTVView();
 if(summary)summary.textContent=(settings.speed[0].toUpperCase()+settings.speed.slice(1))+' speed · '+settings.players+(settings.players===1?' player':' players')+(settings.mode==='camera'?' · '+(settings.position==='standing'?'Standing':'Couch'):'')+(settings.autoRun==='on'?' · Auto-run':'')+(settings.mode==='camera'&&settings.tvView==='on'?' · TV view':'');
 if(play&&sprites.heroes&&!play.disabled)play.textContent='Play '+levelNames[settings.level];
}
function syncTVView(){
 document.body.classList.toggle('tvView',settings.tvView==='on');
 document.body.classList.toggle('cameraPlaying',state==='playing'&&settings.mode==='camera');
 for(const b of document.querySelectorAll('[data-group="tvView"] button')){
  b.classList.toggle('selected',b.dataset.value===settings.tvView);
  b.setAttribute('aria-pressed',String(b.dataset.value===settings.tvView));
 }
 if($('#pauseTV'))$('#pauseTV').textContent='TV view: '+(settings.tvView==='on'?'On':'Off');
}
let screenLock=null,screenLockPending=false;
async function keepAwake(){
 if(state!=='playing'||settings.tvView!=='on'||document.hidden||!navigator.wakeLock||screenLock||screenLockPending)return;
 screenLockPending=true;
 try{const lock=await navigator.wakeLock.request('screen');if(state!=='playing'||settings.tvView!=='on'||document.hidden){await lock.release();return}screenLock=lock;lock.addEventListener('release',()=>{if(screenLock===lock)screenLock=null})}catch{}finally{screenLockPending=false}
}
function releaseAwake(){if(screenLock){const lock=screenLock;screenLock=null;lock.release().catch(()=>{})}}
function fullscreenActive(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function syncFullscreen(){
 const active=fullscreenActive();$('#fullscreen').setAttribute('aria-label',active?'Exit full screen':'Enter full screen');$('#fullscreen').setAttribute('aria-pressed',String(active));
 $('#tvFullscreen').textContent=active?'Exit full screen':'Enter full screen';resize();
}
async function toggleFullscreen(){
 const active=fullscreenActive(),target=document.documentElement;
 const request=target.requestFullscreen||target.webkitRequestFullscreen;
 const exit=document.exitFullscreen||document.webkitExitFullscreen;
 try{
  if(active&&exit)await exit.call(document);
  else if(request)await request.call(target);
  else throw new Error('Fullscreen API unavailable');
  syncFullscreen();
 }catch{
  const message='For a larger iPhone view, open the game in Safari, rotate sideways, and use Screen Mirroring. The page already fills its available space.';
  if(state==='menu')$('#tvFullscreenStatus').textContent=message;else say(message,4500);
 }
}
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
function openLobbyModal(id){
 const m=$('#'+id);lobbyFocus=document.activeElement;m.classList.remove('hidden');m.querySelector('button')?.focus();
}
function closeLobbyModal(id,restore=true){
 const m=$('#'+id);if(m.classList.contains('hidden'))return;m.classList.add('hidden');
 if(restore&&lobbyFocus?.isConnected)lobbyFocus.focus();lobbyFocus=null;
}
function showRoster(i){
 if(!sprites.heroes)return;editedHero=i;$('#heroModalTitle').textContent='Choose Player '+(i+1);
 $('#heroRoster').innerHTML=names.map((name,id)=>{
   const v=heroLabel(id),selected=getAvatar(i)===id;
   return '<button type="button" class="roster-hero'+(selected?' selected':'')+'" data-choose-hero="'+id+'" aria-pressed="'+selected+'" aria-label="'+name+'"><img src="'+heroThumbnail(id)+'" alt=""><span class="roster-name">'+v.name+'</span><span class="roster-role">'+v.role+'</span></button>';
 }).join('');
 openLobbyModal('heroModal');$('#heroRoster .selected')?.scrollIntoView({block:'nearest'});
}
$('#heroPicks').addEventListener('click',e=>{const b=e.target.closest('[data-edit-hero]');if(b)showRoster(Number(b.dataset.editHero))});
$('#heroRoster').addEventListener('click',e=>{const b=e.target.closest('[data-choose-hero]');if(!b)return;settings.avatars[editedHero]=Number(b.dataset.chooseHero);renderHeroChoices();closeLobbyModal('heroModal',false);$('#heroPicks [data-edit-hero="'+editedHero+'"]')?.focus()});
$('#closeHeroModal').onclick=()=>closeLobbyModal('heroModal');
$('#lobbySettings').onclick=()=>openLobbyModal('settingsModal');
$('#closeSettingsModal').onclick=$('#doneSettings').onclick=()=>closeLobbyModal('settingsModal');
$('#lobbyTV').onclick=()=>{syncFullscreen();openLobbyModal('tvModal')};
$('#closeTVModal').onclick=()=>closeLobbyModal('tvModal');
$('#tvFullscreen').onclick=toggleFullscreen;
$('#tvCamera').onclick=()=>{
 settings.mode='camera';settings.tvView='on';
 for(const b of document.querySelectorAll('[data-group="mode"] button')){b.classList.toggle('selected',b.dataset.value==='camera');b.setAttribute('aria-pressed',String(b.dataset.value==='camera'))}
 updateLobby();closeLobbyModal('tvModal');
};syncTVView();

for(const id of ['heroModal','settingsModal','tvModal'])$('#'+id).addEventListener('click',e=>{if(e.target.id===id)closeLobbyModal(id)});
addEventListener('keydown',e=>{if(state!=='menu')return;const modal=[...document.querySelectorAll('.lobby-modal')].find(m=>!m.classList.contains('hidden'));if(!modal)return;
 if(e.key==='Escape'){e.preventDefault();closeLobbyModal(modal.id)}
 if(e.key==='Tab'){const buttons=[...modal.querySelectorAll('button:not([disabled])')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
});

function world(){
  if(isWater()||isFire())return elementWorld();
  if(isChristmas())return christmasWorld();
  if(isWinter())return winterWorld();
  // Staggered, readable playgrounds: ground trail, cloud steps, high star paths.
  const o=[];
  const coin=(x,y)=>o.push({type:'coin',x,y});
  const star=(x,y)=>o.push({type:'star',x,y});
  const platform=(type,x,y,w)=>o.push({type,x,y,w});
  const reward=(x,y,kind='coins')=>o.push({type:'block',x,y,w:68,h:68,reward:true,rewardKind:kind,spent:false,bump:0});
  const brick=(x,y)=>o.push({type:'block',x,y,w:68,h:68,reward:false,spent:false,bump:0});
  for(let x=Math.max(660,W*.38+135),i=0;x<worldEnd-1300;x+=1260,i++){
    const style=i%4;
    // Each child can pick up their own copy of the snack.
    o.push({type:'food',x:x-40,y:ground-58,index:i%4,claimed:[]});
    if(i%4===0)o.push({type:'snowpower',x:x+870,y:ground-66,claimed:[]});
    // Wide overlapping stair-steps let several players climb independently.
    platform('platform',x+40,ground-108,250);
    platform('cloud',x+230,ground-222,260);
    platform('platform',x+435,ground-334,265);
    platform('cloud',x+660,ground-443,280);
    platform('cloud',x+905,ground-334,255);
    platform('platform',x+1100,ground-190,220);
    // Five ground coins, two small elevated trails and a high-value sky star.
    for(let j=0;j<4;j++)coin(x+375+j*75,ground-70);
    for(let j=0;j<3;j++)coin(x+150+j*70,ground-278);
    for(let j=0;j<3;j++)coin(x+370+j*70,ground-390);
    star(x+610,ground-500);star(x+730,ground-500);
    star(x+930,ground-390);
    coin(x+1120,ground-248);
    // Three kickable ground bricks form a chain, followed by a spring and a tiny patrol.
    for(let j=0;j<3;j++)o.push({type:'kickbrick',x:x+40+j*66,y:ground-60,w:62,h:60,reward:false,spent:false,bump:0});
    o.push({type:'spring',x:x+275,y:ground-42,w:82,h:42,claimed:[]});
    o.push({type:'enemy',x:x+745,base:x+745,y:ground,index:[0,4,5,7][i%4],hit:false,dodged:[],bumped:[]});
    o.push({type:'enemy',x:x+1050,base:x+1050,y:ground-100,flying:true,index:8,hit:false,dodged:[],bumped:[]});
    o.push({type:'power',x:x+570,y:ground-65,index:3,claimed:[]});
    // A compact reward bank accessible from the ground.
    const bx=x+440,by=ground-240;
    brick(bx,by);reward(bx+72,by,'coins');brick(bx+144,by);reward(bx+216,by,i%3===0?'grow':'coins');brick(bx+288,by);
    // A second block bank above the low step, reachable by jumping up from it.
    if(i%3!==1){reward(x+60,ground-347,'coins');brick(x+132,ground-347)}
    // Everyone gets their own grow power benefit, without racing for the pickup.
    if(i%3===0)o.push({type:'power',x:x+390,y:ground-58,index:7,claimed:[]});
    else o.push({type:'power',x:x+80,y:ground-165,index:style===1?4:style===2?5:2});
    if(i%4===1)o.push({type:'power',x:x+820,y:ground-60,index:6});
    
    if(i%5===3)o.push({type:'portal',x:x+1000,index:8+(i%2),done:false});
    if(i%5===1)o.push({type:'tree',x:x+1030});
    if(i%3===2)o.push({type:'gift',x:x+1180,index:9});
  }
  o.sort((a,b)=>a.x-b.x);return o;
}
// Independent winter course: gentle two-way paths and several jump heights,
// without slippery physics or gaps that could strand young motion players.
function winterWorld(){
 const o=[];
 const platform=(type,x,y,w)=>o.push({type,x,y,w});
 const coin=(x,y)=>o.push({type:'coin',x,y});
 const star=(x,y)=>o.push({type:'star',x,y});
 const block=(x,y,reward=false,rewardKind='coins',type='block')=>o.push({type,x,y,w:68,h:68,reward,rewardKind,spent:false,bump:0});
 const spring=x=>o.push({type:'spring',x,y:ground-42,w:82,h:42,claimed:[]});
 const power=(x,y,index)=>o.push({type:'power',x,y,index,claimed:[]});
 const foe=(x,flying=false,index=0)=>o.push({type:'enemy',x,base:x,y:ground-(flying?100:0),index,flying,hit:false,dodged:[],bumped:[]});
 const tree=x=>o.push({type:'tree',x});
 const portal=x=>o.push({type:'portal',x,index:8,done:false});
 const gift=x=>o.push({type:'gift',x,y:ground-40,index:9});
 const first=Math.max(640,W*.38+125);
 for(let i=0,x=first;x<worldEnd-1650;i++,x+=1170){
   const style=i%4;
   o.push({type:'food',x:x-35,y:ground-58,index:i%4,claimed:[]});
   if(i%3===0)o.push({type:'snowpower',x:x+345,y:ground-142,claimed:[]});
   tree(x+75);tree(x+1065);
   // Low platforms plus a separate high route. Different playgrounds alternate
   // stairs, snowy arches, and a spring-powered star bridge.
   const layouts=[
     [[100,110,270,'platform'],[315,220,250,'cloud'],[530,330,285,'platform'],[775,438,300,'cloud'],[1010,300,250,'platform']],
     [[95,115,245,'cloud'],[320,224,280,'platform'],[570,331,285,'cloud'],[805,223,280,'platform'],[1030,115,245,'cloud']],
     [[115,112,290,'platform'],[400,220,285,'cloud'],[655,336,315,'platform'],[855,447,260,'cloud'],[1040,328,240,'platform']],
     [[90,110,280,'cloud'],[320,220,280,'platform'],[555,330,300,'cloud'],[795,220,270,'platform'],[1015,110,260,'cloud']]
   ][style];
   for(const [idx,[dx,z,w,type]] of layouts.entries()){
    platform(type,x+dx,ground-z,w);
    for(let j=-1;j<=1;j++)if(j!==0||idx<2||idx>3)coin(x+dx+j*65,ground-z-52);
   }
   for(let j=0;j<4;j++)coin(x+240+j*85,ground-64);
   star(x+layouts[3][0],ground-layouts[3][1]-69);
   star(x+layouts[2][0],ground-layouts[2][1]-72);
   // Ice blocks are destructible with the same jump/kick rules as the meadow.
   for(let j=0;j<3;j++)block(x+60+j*69,ground-68,false,'coins','kickbrick');
   spring(x+295);
   const by=ground-240;
   for(let j=0;j<4;j++)block(x+435+j*71,by,j===1||j===3,j===3&&i%3===0?'grow':'coins');
   if(i%2===0){block(x+110,ground-344,true,'coins');block(x+182,ground-344)}
   power(x+580,ground-65,i%3===0?7:3);
   power(x+920,ground-67,i%2===0?2:5);
   foe(x+760,false,i%2);foe(x+1000,true,2);
   if(i%4===2)portal(x+1100);else if(i%3===1)gift(x+1110);
 }
 // A calm final approach with a birthday star trail and snowy trees.
 tree(worldEnd-760);tree(worldEnd-270);
 for(let j=0;j<7;j++)coin(worldEnd-840+j*92,ground-63);
 platform('platform',worldEnd-540,ground-115,320);
 platform('cloud',worldEnd-300,ground-225,270);
 star(worldEnd-300,ground-290);gift(worldEnd-165);
 return o.sort((a,b)=>a.x-b.x);
}
function christmasWorld(){
 const o=[],first=Math.max(620,W*.38+125);
 const platform=(type,x,z,w)=>o.push({type,x,y:ground-z,w});
 const coin=(x,z=65)=>o.push({type:'coin',x,y:ground-z});
 const food=(x,z,index)=>o.push({type:'food',x,y:ground-z,index,claimed:[]});
 const snow=x=>o.push({type:'snowpower',x,y:ground-64,claimed:[]});
 const star=(x,z)=>o.push({type:'star',x,y:ground-z});
 const brick=(x,z,reward=false,kind='coins',type='block')=>o.push({type,x,y:ground-z,w:68,h:68,reward,rewardKind:kind,spent:false,bump:0});
 const enemy=(x,index,flying=false)=>o.push({type:'enemy',x,base:x,y:ground-(flying?100:0),index,flying,snowman:!flying&&index===0,hit:false,dodged:[],bumped:[],nextThrow:0});
 const tree=x=>o.push({type:'tree',x});
 const gift=x=>o.push({type:'gift',x,y:ground-40,index:9});
 // First rewards are reachable without making a jump.
 food(first-25,56,0);snow(first+72);
 for(let i=0,x=first;x<worldEnd-1400;i++,x+=1510){
  const style=i%3;
  tree(x+120);tree(x+1090);
  if(i>0){food(x-45,58,i%4);snow(x+95)}
  const routes=[
   [[190,108,300,'platform'],[415,216,265,'cloud'],[630,327,290,'platform'],[870,439,300,'cloud'],[1080,328,250,'platform']],
   [[170,113,260,'cloud'],[380,220,280,'platform'],[605,329,280,'cloud'],[820,218,275,'platform'],[1050,112,270,'cloud']],
   [[150,114,265,'platform'],[365,225,285,'cloud'],[595,338,290,'platform'],[815,445,285,'cloud'],[1050,333,250,'platform']]
  ][style];
  for(const [j,[dx,h,w,type]] of routes.entries()){
   platform(type,x+dx,h,w);
   if(j===2||j===3){coin(x+dx-75,h+55);star(x+dx,h+69);coin(x+dx+75,h+55)}
   else for(let k=-1;k<=1;k++)coin(x+dx+k*68,h+55);
  }
  // Break gingerbread bricks, land on present platforms, discover snacks.
  for(let k=0;k<3;k++)brick(x+210+k*70,68,false,'coins','kickbrick');
  o.push({type:'spring',x:x+445,y:ground-42,w:82,h:42,claimed:[]});
  for(let k=0;k<4;k++)brick(x+535+k*72,245,k%2===1,k===3?'food':'coins');
  for(let k=0;k<3;k++)coin(x+500+k*83);
  food(x+920,routes[3][1]+62,(i+1)%4);
  o.push({type:'power',x:x+920,y:ground-60,index:i%2===0?2:5,claimed:[]});
  enemy(x+820,0);if(i%2===0)enemy(x+1070,2,true);else enemy(x+1090,i%3===0?2:1);
  if(i%3===1)o.push({type:'portal',x:x+1100,index:8,done:false});else gift(x+1180);
 }
 tree(worldEnd-730);tree(worldEnd-260);for(let k=0;k<8;k++)coin(worldEnd-850+k*85);
 platform('platform',worldEnd-500,115,330);platform('cloud',worldEnd-270,225,270);star(worldEnd-270,296);gift(worldEnd-160);
 return o.sort((a,b)=>a.x-b.x);
}
function elementWorld(){
 const o=[],first=Math.max(620,W*.38+120);
 for(let i=0,x=first;x<worldEnd-1400;x+=1190,i++){
  const steps=i%3===0?[[100,115],[345,225],[590,330],[855,435],[1090,305]]:i%3===1?[[100,120],[330,235],[560,345],[790,240],[1030,130]]:[[110,135],[365,255],[620,360],[885,450],[1090,330]];
  for(const [j,[dx,z]] of steps.entries()){o.push({type:j%2?'cloud':'platform',x:x+dx,y:ground-z,w:255});for(let k=-1;k<=1;k++)o.push({type:'coin',x:x+dx+k*63,y:ground-z-53})}
  for(let k=0;k<4;k++)o.push({type:'coin',x:x+260+k*80,y:ground-65});
  for(let k=0;k<3;k++)o.push({type:'kickbrick',x:x+60+68*k,y:ground-68,w:64,h:68,reward:false});
  o.push({type:'food',x:x-50,y:ground-55,index:i%4,claimed:[]},{type:'spring',x:x+270,y:ground-42,w:82,h:42,claimed:[]},{type:'star',x:x+steps[3][0],y:ground-steps[3][1]-65},{type:'tree',x:x+1060},{type:'enemy',x:x+720,base:x+720,y:ground,index:i%2,hit:false,dodged:[],bumped:[]},{type:'enemy',x:x+950,base:x+950,y:ground-120,flying:true,index:2,hit:false,dodged:[],bumped:[]});
  for(let k=0;k<4;k++)o.push({type:'block',x:x+430+k*70,y:ground-240,w:68,h:68,reward:k%2===1,rewardKind:k===3?'grow':'coins',spent:false});
  o.push({type:'power',x:x+560,y:ground-65,index:i%2?2:7,claimed:[]},{type:'magic',x:x+900,y:ground-62,index:i%3,claimed:[]});
 }
 return o.sort((a,b)=>a.x-b.x);
}
function addAdventureFeatures(o){
 if(isChristmas()){
  let coin=0,tree=0,food=0,enemy=0,star=0;
  o=o.filter(v=>v.type==='coin'?++coin%3===0:v.type==='tree'?++tree%5===0:v.type==='food'?++food%2===1:v.type==='enemy'&&!v.snowman?++enemy%2===1:v.type==='star'?++star%2===1:v.type==='gift'?false:true);
  // Spacious sightlines between reward clusters and a slower first encounter.
  o=o.filter(v=>!(v.type==='power'&&v.index!==7&&v.x<worldEnd*.27));
 }
 const first=Math.max(680,W*.38+125);
 // Fewer entrances, but each takes the entire team to a separate treasure cavern.
 o=o.filter(v=>v.type!=='portal');
 const put=(v,clearEnemy=false)=>{if(clearEnemy)o=o.filter(a=>!(a.type==='enemy'&&Math.abs(a.x-v.x)<180));o.push(v)};
 put({type:'magic',x:first+355,y:ground-65,index:2,claimed:[]});
 for(let i=0,x=first+510;x<worldEnd-1000;x+=(isChristmas()?2550:1700),i++){
  put({type:'animal',x,base:x,y:ground,index:i%4,claimed:[]});
  put({type:'magic',x:x+310,y:ground-66,index:i%3,claimed:[]});
 }
 for(const [i,x] of [first+1240,Math.round(worldEnd*.52)].entries())if(x<worldEnd-800)put({type:'portal',x,index:8,done:false});
 for(const [i,x] of [first+2450,Math.round(worldEnd*.48),Math.round(worldEnd*.78)].entries()){
  if(x>worldEnd-800)continue;
  put({type:'magic',x:x-330,y:ground-65,index:2,claimed:[]});
  put({type:'enemy',x,base:x,y:ground,guardian:isSnow()?(i%2?'robot':'snow'):(i%2?'snow':'robot'),hp:3+i,maxHp:3+i,index:0,dodged:[],bumped:[],hit:false},true);
 }
 if(isChristmas()){const highlights=o.filter(v=>['magic','animal','food','snowpower','portal'].includes(v.type));o=o.filter(v=>!(v.type==='coin'&&highlights.some(q=>Math.abs(q.x-v.x)<62&&Math.abs((q.y||ground)-v.y)<65)));}
 return o.sort((a,b)=>a.x-b.x);
}
function caveWorld(){
 const o=[],start=Math.max(300,W*.36);
 for(let x=start+190,i=0;x<worldEnd-280;x+=440,i++){
  o.push({type:'platform',x,y:ground-115-(i%2)*105,w:265},{type:'cloud',x:x+185,y:ground-325,w:240},{type:'star',x:x+185,y:ground-382},{type:'magic',x:x+105,y:ground-65,index:i%3,claimed:[]});
  for(let j=0;j<5;j++)o.push({type:'coin',x:x-110+j*54,y:ground-61});
 }
 o.push({type:'exitPortal',x:worldEnd-150,index:8});
 return o.sort((a,b)=>a.x-b.x);
}
function enterTunnel(portal){
 if(tunnelActive)return;portal.done=true;
 surfaceSnapshot={objects,worldEnd,cameraX,positions:players.map(p=>({x:p.x,y:p.y}))};
 tunnelActive=true;levelPhase='tunnel';tunnelUntil=gameTime+28;tunnelFlash=1;worldEnd=Math.max(2500,W*1.65);cameraX=0;objects=caveWorld();snowballs=[];bursts=[];
 players.forEach((p,i)=>{p.x=Math.max(100,W*.36-i*110);p.y=ground;p.vy=p.vx=0;p.landed=true;p.springLock=null});
 if(settings.mode==='touch'){for(const k of touchRoot.querySelectorAll('[data-action=jump] .keyCaption'))k.textContent='JUMP'}say('Crystal treasure tunnel! Explore together!',2400);
}
function exitTunnel(){
 if(!surfaceSnapshot)return;
 const saved=surfaceSnapshot;objects=saved.objects;worldEnd=saved.worldEnd;cameraX=saved.cameraX;players.forEach((p,i)=>{p.x=saved.positions[i].x;p.y=saved.positions[i].y;p.vx=p.vy=0;p.springLock=null;p.landed=false});
 surfaceSnapshot=null;tunnelActive=false;levelPhase='meadow';tunnelFlash=1;snowballs=[];bursts=[];if(settings.mode==='touch'){for(const k of touchRoot.querySelectorAll('[data-action=jump] .keyCaption'))k.textContent=isWater()?'SWIM':'JUMP'}say('Back to the adventure!',1800);
}
function applyTheme(){document.body.classList.toggle('winterTheme',isWinter());document.body.classList.toggle('christmasTheme',isChristmas())}
function reset(){
  worldEnd=levelLengths[settings.level]||levelLengths.meadow;
  applyTheme();
  touchSelection=null;clearTouchInputs();gameTime=elapsed=score=0;checkpoint=0;cameraX=0;levelPhase='meadow';tunnelActive=false;tunnelFlash=0;tunnelUntil=0;caveBlend=0;boostTimer=0;confetti=[];snowballs=[];bursts=[];surfaceSnapshot=null;objects=addAdventureFeatures(world());for(const o of objects)if(['platform','cloud'].includes(o.type)&&o.y<205)o.y=205;speed={slow:190,normal:275,fast:360}[settings.speed]||190;
  const sep=Math.min(140,Math.max(75,W*.25/Math.max(1,settings.players-1)));
  players=Array.from({length:settings.players},(_,i)=>({id:i,avatar:getAvatar(i),x:Math.max(110,W*.40-i*sep),offset:i*sep,y:ground,vy:0,vx:0,walkPhase:.25,walkMoving:false,face:1,inputDir:null,cameraDir:0,cameraSpeed:0,motionAt:-Infinity,cameraDuck:false,duckInput:false,duckUntil:-Infinity,duck:false,duckAmount:0,duckScale:1,starPower:0,freeze:0,haste:0,heroCharge:0,heroAt:-10,autoDir:1,snowAmmo:0,snowThrowAt:-10,trackingMissing:false,jumpAt:-10,shield:0,magnet:0,wings:0,grow:0,bodyScale:1,stun:0,landed:true,stars:0,jumpBuffer:0,coyote:0,kickTimer:0,kickAt:-10,springLock:null}));$('#score').textContent='0';$('#playerCount').textContent=settings.players+'P';$('#progress span').style.width='0%';$('#touch').innerHTML='';renderTouch();
}
// Pointer ownership is independent per finger. That lets one thumb hold a
// direction while the other jumps/kicks, and two players touch simultaneously.
const touchRoot=$('#touch');
const isDirection=a=>a==='left'||a==='right';
const directionValue=a=>a==='left'?-1:a==='right'?1:null;
function clearTouchInputs(){
 touchInputs.clear();for(const b of touchRoot.querySelectorAll('.is-held'))b.classList.remove('is-held');
 for(const p of players){p.inputDir=null;p.duckInput=false;p.duckUntil=-Infinity;p.vx=0;}
}
function applyTouchState(i){
 const p=players[i];if(!p)return;
 const held=[...touchInputs.values()].filter(v=>v.player===i);
 const dirs=held.filter(v=>isDirection(v.action)).sort((a,b)=>b.order-a.order);
 p.inputDir=dirs.length?directionValue(dirs[0].action):null;if(p.inputDir)p.autoDir=p.inputDir;
 p.duckInput=held.some(v=>v.action==='duck');
 for(const b of touchRoot.querySelectorAll('.gameKey[data-player="'+i+'"]'))b.classList.toggle('is-held',held.some(v=>v.action===b.dataset.action));
}
function pressTouch(id,b){
 if(state!=='playing'||paused||settings.mode!=='touch'||!b||touchInputs.has(id))return false;
 const i=Number(b.dataset.player),a=b.dataset.action,p=players[i];if(!p)return false;
 touchInputs.set(id,{player:i,action:a,kind:a,order:++touchOrder,button:b});
 if(a==='jump')jump(i);else if(a==='kick')kick(i);else if(a==='duck')p.duckUntil=gameTime+.22;
 applyTouchState(i);return true;
}
function releaseTouch(id){
 const v=touchInputs.get(id);if(!v)return;touchInputs.delete(id);applyTouchState(v.player);
}
function slideTouch(id,x,y){
 const v=touchInputs.get(id);if(!v||!isDirection(v.kind))return;
 const pad=v.button.closest('.directionPad');if(!pad)return;
 const r=pad.getBoundingClientRect(),inside=x>=r.left-12&&x<=r.right+12&&y>=r.top-15&&y<=r.bottom+15;
 const next=inside?(x<(r.left+r.right)/2?'left':'right'):null;
 if(next!==v.action){v.action=next;v.order=++touchOrder;applyTouchState(v.player);}
}
const findGameKey=t=>t?.closest?.('.gameKey[data-player]');
touchRoot.addEventListener('pointerdown',e=>{
 const b=findGameKey(e.target);if(!b)return;e.preventDefault();e.stopPropagation();
 if(pressTouch('p'+e.pointerId,b)){try{b.setPointerCapture?.(e.pointerId)}catch{}}
},{passive:false});
document.addEventListener('pointermove',e=>{const id='p'+e.pointerId;if(touchInputs.has(id)){if(e.cancelable)e.preventDefault();slideTouch(id,e.clientX,e.clientY);}}, {passive:false});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>releaseTouch('p'+e.pointerId),true);
// Older touch-only browsers do not implement Pointer Events. Only activate the
// legacy path there, so a modern browser never delivers a duplicated action.
if(!('PointerEvent' in window)){
 touchRoot.addEventListener('touchstart',e=>{let accepted=false;for(const t of e.changedTouches)accepted=pressTouch('t'+t.identifier,findGameKey(t.target))||accepted;if(accepted&&e.cancelable)e.preventDefault();},{passive:false});
 document.addEventListener('touchmove',e=>{let accepted=false;for(const t of e.changedTouches)if(touchInputs.has('t'+t.identifier)){accepted=true;slideTouch('t'+t.identifier,t.clientX,t.clientY)}if(accepted&&e.cancelable)e.preventDefault();},{passive:false});
 for(const type of ['touchend','touchcancel'])document.addEventListener(type,e=>{for(const t of e.changedTouches)releaseTouch('t'+t.identifier);},true);
}
function renderTouch(){
 clearTouchInputs();touchRoot.innerHTML='';touchRoot.dataset.count=settings.players;
 document.body.classList.toggle('touchPlaying',settings.mode==='touch'&&state!=='menu');
 if(settings.mode!=='touch')return;
 if(touchSelection===null)touchSelection=settings.players===1?0:Math.min(innerWidth,innerHeight)<600?0:'all';
 if(touchSelection!=='all'&&touchSelection>=settings.players)touchSelection=0;
 if(settings.players===1)touchSelection=0;
 touchRoot.dataset.layout=touchSelection==='all'?'shared':'thumb';
 if(settings.players>1){
   const toolbar=document.createElement('div');toolbar.className='touchToolbar';
   const opts=[...Array.from({length:settings.players},(_,i)=>({v:i,label:'P'+(i+1)})),{v:'all',label:'All players'}];
   for(const {v,label} of opts){const b=document.createElement('button');b.type='button';b.className='playerSwitch'+(v===touchSelection?' selected':'');b.textContent=label;b.setAttribute('aria-label',v==='all'?'Show all player controls':'Control Player '+(v+1));b.setAttribute('aria-pressed',String(v===touchSelection));b.style.setProperty('--switch-color',v==='all'?'#217bb2':palette[v]);b.onclick=()=>{touchSelection=v;renderTouch()};toolbar.append(b)}
   touchRoot.append(toolbar);
 }
 const deck=document.createElement('div');deck.className='touchDeck';
 const visible=touchSelection==='all'?Array.from({length:settings.players},(_,i)=>i):[touchSelection];
 for(const i of visible){
   const group=document.createElement('div');group.className='touchGroup';group.style.setProperty('--player-color',palette[i]);
   const move=document.createElement('div');move.className='directionPad';
   const action=document.createElement('div');action.className='actionPad';
   const badge=document.createElement('span');badge.className='playerBadge';badge.textContent='P'+(i+1);
   const make=(parent,act,glyph,caption,label)=>{const b=document.createElement('button');b.type='button';b.className='gameKey';b.dataset.player=i;b.dataset.action=act;b.setAttribute('aria-label','Player '+(i+1)+' '+label);b.innerHTML=(glyph?'<span class="keyGlyph">'+glyph+'</span>':'')+(caption?'<span class="keyCaption">'+caption+'</span>':'');parent.append(b)};
   make(move,'left','◀','','move left');make(move,'right','▶','','move right');
   make(action,'duck','','DUCK','duck');make(action,'kick','',players[i]?.heroCharge>0?'POWER':players[i]?.snowAmmo>0?'SNOW':'KICK',players[i]?.snowAmmo>0?'kick and throw snowball':'kick');make(action,'jump','↑',isWater()?'SWIM':'JUMP',isWater()?'swim upward':'jump');
   group.append(move,badge,action);deck.append(group);if(players[i])refreshPowerControls(players[i]);
 }
 touchRoot.append(deck);for(const p of players)refreshPowerControls(p);
}
function launch(p,assist=false){if(isWater()){p.vy=-475;p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;sound(560,.12,'sine');return}p.vy=-(p.wings>0?910:p.grow>0?835:assist?650:790);p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;if(!assist)sound(435+.05*p.id,0.14,'triangle')}
function jump(i,assist=false){
 if(state!=='playing'||paused||autoHold)return;
 const p=players[i];if(!p||p.duck||p.duckInput||gameTime<p.duckUntil||p.kickTimer>0)return;
 if(isWater()&&gameTime-p.jumpAt>=.24){launch(p,assist);return}
 if((p.landed||p.coyote>0)&&gameTime-p.jumpAt>=.23)launch(p,assist);
 else if(!assist)p.jumpBuffer=.19;
}
function springBounce(p,o){
 if(p.springLock===o&&p.vy>=0)return false;
 p.springLock=o;p.vy=-1060;p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;o.bump=.35;
 if(!o.claimed.includes(p.id)){o.claimed.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score}
 sound(550,.17,'triangle');say('Boing! Spring jump!',950);return true;
}
function impact(x,y,color='#ffe15a',strength=1){
 bursts.push({x,y,color,life:.55,max:.55,r:100*strength});
 for(let i=0;i<Math.round(11*strength);i++){const a=i*Math.PI*2/Math.round(11*strength)+Math.random()*.35,v=130+Math.random()*250*strength;confetti.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.45+Math.random()*.35,color,size:5+Math.random()*7,dust:true})}
 if(bursts.length>24)bursts.shift();
}
function enemyHeight(o){return o.guardian?180:o.snowman?105:o.flying?65:63}
function freezeEnemy(o){if(o.frozenUntil>gameTime)return;o.frozenUntil=gameTime+5;o.throwWindup=0;impact(o.x,o.y-enemyHeight(o)*.5,'#95eaff',1.05)}
function defeatEnemy(o,p,reason='Bonk!',amount=2){if(o.hit||o.taken||o.hurtUntil>gameTime)return false;
 if(o.guardian){o.hp--;o.hurtUntil=gameTime+.45;impact(o.x,o.y-85,o.frozenUntil>gameTime?'#b6eaff':'#ffcf63',1.5);if(o.hp>0){say('Guardian power! '+o.hp+' more hits',1100);sound(280,.12,'triangle');return true}amount=15;reason='Guardian defeated!'}
 o.hit=true;o.hitAt=gameTime;score+=amount;p.stars+=amount;$('#score').textContent=score;sound(680,.1,'triangle');say(reason+' +'+amount,900);for(let k=0;k<5;k++)confetti.push({x:o.x,y:o.y-24,vx:(Math.random()-.5)*190,vy:-130-Math.random()*90,life:.65,color:'#ffe24c',size:7});return true}
function refreshPowerControls(p){
 for(const b of touchRoot.querySelectorAll('.gameKey[data-action="kick"][data-player="'+p.id+'"]')){
  const label=b.querySelector('.keyCaption');const snow=p.snowAmmo>0,hero=p.heroCharge>0;
  if(label)label.textContent=hero?'POWER':snow?'SNOW':'KICK';b.classList.toggle('powerKey',hero);
  b.classList.toggle('snowKey',snow&&!hero);b.setAttribute('aria-label','Player '+(p.id+1)+(hero?' use character power':snow?' kick and throw snowball':' kick'));
 }
}
function snowPuff(x,y,n=7){
 for(let i=0;i<n;i++)confetti.push({x,y,vx:(Math.random()-.5)*140,vy:-30-Math.random()*100,life:.43+Math.random()*.16,color:'#eafaff',size:4+Math.random()*6,dust:true});
}
function throwSnowball(p){
 if(!(p.snowAmmo>0)||gameTime-p.snowThrowAt<.48)return false;
 p.snowAmmo--;p.snowThrowAt=gameTime;const face=p.face||1;
 snowballs.push({x:p.x+face*39*p.bodyScale,y:p.y-78*p.bodyScale,vx:face*465,vy:-54,gravity:155,r:15,life:1.5,owner:p.id,enemy:false});
 refreshPowerControls(p);sound(440,.10,'triangle');return true;
}
function heroAbility(id){
 if([12,13,18].includes(id))return {name:'Shell Shockwave',color:'#70f5b2',area:true};
 if(id===19)return {name:'Silk Freeze',color:'#bca7ff',freeze:true};
 if([4,20].includes(id))return {name:'Royal Starburst',color:'#ffe36e'};
 if([6,7,23].includes(id))return {name:'Bubble Blast',color:'#7fe9ff',freeze:true};
 if([21,22].includes(id))return {name:'Buddy Dash',color:'#ffca85',area:true};
 return {name:'Tool Spark',color:'#ff923c'};
}
function fireHeroPower(p){
 if(!p.heroCharge||gameTime-p.heroAt<.48)return false;
 const a=heroAbility(p.avatar),face=p.face||1;p.heroCharge--;p.heroAt=gameTime;
 impact(p.x+face*45,p.y-75,a.color,.9);
 if(a.area){for(const o of objects){if(Math.abs(o.x-p.x)>215||o.taken)continue;if(o.type==='enemy'&&!o.hit&&Math.abs(o.y-p.y)<140){defeatEnemy(o,p,a.name,4);impact(o.x,o.y-enemyHeight(o)*.5,a.color,1.25)}else if(['block','kickbrick'].includes(o.type)&&Math.abs(o.y-p.y)<160)hitBlock(o,p)}p.haste=Math.max(2,p.haste)}
 else snowballs.push({x:p.x+face*48,y:p.y-77,vx:face*620,vy:isWater()?-14:-20,gravity:25,r:24,life:1.55,owner:p.id,enemy:false,magic:true,color:a.color,freeze:a.freeze});
 say(a.name+'! '+p.heroCharge+' left',1000);refreshPowerControls(p);sound(570,.15,'triangle');return true;
}
function kick(i){
 if(state!=='playing'||paused||autoHold)return;
 const p=players[i];if(!p||p.duck||p.duckInput||gameTime<p.duckUntil)return;
 if(!p.landed){if(!fireHeroPower(p))throwSnowball(p);return;}
 if(p.kickTimer>0||gameTime-p.kickAt<.48)return;
 const threw=fireHeroPower(p)||throwSnowball(p);
 p.kickAt=gameTime;p.kickTimer=.40;p.jumpBuffer=0;p.vx=0;
 const face=p.face||1,reach=158*p.bodyScale;
 let hits=0;
 // A single playful kick knocks out a chain of up to three nearby bricks.
 const candidates=objects.filter(o=>!o.taken&&!o.spent&&['kickbrick','block'].includes(o.type)&&Math.abs((o.y+o.h*.5)-(p.y-30*p.bodyScale))<75&&((o.x-p.x)*face)>=-17).sort((a,b)=>(a.x-b.x)*face);
 let far=reach;
 for(const o of candidates){const d=(o.x-p.x)*face;if(d>far||hits>=3)break;hitBlock(o,p);hits++;far=Math.max(far,d+76)}
 for(const o of objects){
   const d=(o.x-p.x)*face;if(d< -12||d>reach||o.taken)continue;
   if(o.type==='spring'&&Math.abs(p.y-ground)<100){springBounce(p,o);hits++}
   if(o.type==='enemy'&&!o.hit&&Math.abs((p.y-36)-o.y)<(o.guardian?145:88)&&defeatEnemy(o,p,'Kick!'))hits++
 }
 if(hits){say(hits>1?'Combo! '+hits+' targets!':'Great kick!',1000);sound(490,.12,'triangle')}else if(!threw)sound(285,.06,'sine');
 for(let k=0;k<4;k++)confetti.push({x:p.x+face*(55+k*8),y:p.y-26,vx:face*(90+k*23),vy:-35-k*8,life:.24,color:'#fff0ae',size:5,dust:true});
}
function growUp(p,duration=18,message=' grew bigger! Bigger jumps!'){p.grow=Math.max(p.grow,duration);p.shield=Math.max(p.shield,5);say('P'+(p.id+1)+message,1600);sound(530,.2,'triangle')}
function eatFood(p,index){
 const i=index%4;
 growUp(p,24,' ate '+foodNames[i].toLowerCase()+'! Grow power!');
 if(i===1)p.wings=Math.max(p.wings,15);
 if(i===2)p.magnet=Math.max(p.magnet,15);
 if(i===3)p.shield=Math.max(p.shield,15);
}
function refillSnow(p){p.snowAmmo=8;refreshPowerControls(p);say('P'+(p.id+1)+' has 8 snowballs! Kick to throw.',2100);sound(780,.14,'triangle')}
function collect(o,p){
 if(o.type==='magic'||o.type==='animal'){
   o.claimed ||= [];if(o.claimed.includes(p.id))return;o.claimed.push(p.id);o.taken=o.claimed.length>=players.length;
   let message,clr='#ffe26a';
   if(o.type==='animal'){message='Hello, '+(isWater()?(o.index%2?'penguin':'jelly buddy'):['bunny','fox','reindeer','penguin'][o.index])+'!';o.taken=false}
   else if(o.index===0){p.freeze=16;message='Ice aura! Freeze enemies!';clr='#9be8ff'}
   else if(o.index===1){p.haste=10;message='Speed spark!';clr='#ff8d56'}
   else{p.heroCharge=5;message=heroAbility(p.avatar).name+' — kick to use!';clr=heroAbility(p.avatar).color;refreshPowerControls(p)}
   score+=3;p.stars+=3;$('#score').textContent=score;impact(o.x,o.y-25,clr,.8);say(message+' +3',1500);sound(740,.12,'triangle');return;
 }

 if(o.type==='food'||o.type==='snowpower'||(o.type==='power'&&(o.index===7||o.index===3))){
  o.claimed ||= [];if(o.claimed.includes(p.id))return;
  o.claimed.push(p.id);o.taken=o.claimed.length>=players.length;if(o.type==='food')eatFood(p,o.index);else if(o.type==='snowpower')refillSnow(p);else if(o.index===7)growUp(p);else{p.starPower=12;say('Lightning power! Bonk critters!',1500)}
 }else o.taken=true;
 let a=o.type==='star'?5:1;
 if(o.type==='power'){
  switch(o.index){case 2:p.shield=12;break;case 5:p.magnet=12;break;case 4:p.wings=12;break;case 3:p.starPower=12;a=3;break;case 1:p.shield=6;break;case 6:if(p.landed)launch(p,true);p.wings=6;break;case 7:a=3;break;default:a=8;}
  if(o.index!==7&&o.index!==3)say(o.index===2?'Bubble shield!':o.index===5?'Star magnet!':o.index===4?'Super jump!':o.index===6?'Bounce!':'Birthday surprise!',1400);
 }else if(o.type==='food')a=3;else if(o.type==='snowpower')a=2;else if(o.type==='gift')a=5;
 else if(o.type==='star')say('Sky star! +5',950);
 score+=a;p.stars+=a;$('#score').textContent=score;sound(o.type==='coin'?710:540,.08);
 for(let k=0;k<(o.type==='star'?8:4);k++)confetti.push({x:o.x,y:o.y||ground-45,vx:(Math.random()-.5)*140,vy:-100-Math.random()*80,life:.55,color:'#ffcf38',size:5});
}
function hitBlock(o,p){
 if(o.spent||o.taken)return;
 o.bump=.23;
 if(o.reward){o.spent=true;score+=3;p.stars+=3;sound(940,.15);if(o.rewardKind==='grow')growUp(p);else if(o.rewardKind==='food'){eatFood(p,2);snowPuff(o.x,o.y-5,5)}else say('Bonus stars!',900);for(let i=0;i<5;i++)confetti.push({x:o.x,y:o.y-8,vx:(Math.random()-.5)*190,vy:-220-Math.random()*120,life:1,color:'#ffcf30',size:12,coin:true})}
 else{o.taken=true;score++;sound(200,.11,'triangle');for(let i=0;i<7;i++)confetti.push({x:o.x,y:o.y+25,vx:(Math.random()-.5)*220,vy:-200-Math.random()*130,life:1,color:isSnow()?'#c4e4f0':'#ce7b44',size:14,brick:true})}
 $('#score').textContent=score;
}
// Enemies glide on smooth paths, with facing updated only outside the slow turn.
function updateEnemies(dt){
 for(const o of objects){
  if(o.bump)o.bump=Math.max(0,o.bump-dt);
  if(o.type==='animal'){o.x=o.base+Math.sin(gameTime*.9+o.base*.01)*100;o.face=Math.cos(gameTime*.9+o.base*.01)<0?-1:1;continue}
  if(o.type!=='enemy')continue;
  if(o.hit){if(gameTime-(o.hitAt||0)>.7)o.taken=true;continue;}
  o.baseY??=o.y;
  if(o.frozenUntil>gameTime)continue;
  o.patrolPhase=(o.patrolPhase??o.base*.005)+dt*(o.flying?.67:o.guardian?.65:1.25);const t=o.patrolPhase;
  const radius=o.flying?112:o.guardian?40:o.snowman?32:55;
  const vx=Math.cos(t)*radius;
  o.x=o.base+Math.sin(t)*radius;
  if(Math.abs(vx)>13)o.face=vx<0?-1:1;
  o.y=o.baseY+(o.flying?Math.sin(t*2+.6)*5:0);
  if(!o.snowman&&!o.guardian)continue;
  // Slow, telegraphed snow toss. No health or score loss on a hit.
  const nearest=players.reduce((best,p)=>!best||Math.abs(p.x-o.x)<Math.abs(best.x-o.x)?p:best,null);
  if(o.throwWindup>0){
   o.throwWindup=Math.max(0,o.throwWindup-dt);o.face=o.throwFace||o.face;
   if(o.throwWindup===0&&!o.taken){
    const face=o.throwFace||1;snowballs.push({x:o.x+face*42,y:o.y-(o.guardian?140:107),vx:face*155,vy:0,gravity:4,r:14,life:3.3,enemy:true,dodged:[]});
    o.nextThrow=gameTime+6.5;
   }
  }else if(nearest&&Math.abs(nearest.x-o.x)>115&&Math.abs(nearest.x-o.x)<420&&Math.abs(nearest.y-ground)<120&&gameTime>=(o.nextThrow||0)){
   o.throwWindup=1.05;o.throwFace=nearest.x<o.x?-1:1;o.face=o.throwFace;
  }
 }
}
function updateSnowballs(dt){
 for(const b of snowballs){
  if(b.life<=0)continue;
  const oldX=b.x,oldY=b.y;b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.gravity*dt;
  if(b.y>ground-8||b.life<=0){if(b.magic)impact(b.x,Math.min(b.y,ground-5),b.color,.75);else snowPuff(b.x,Math.min(b.y,ground-5),3);b.life=0;continue;}
  if(b.enemy){
   for(const p of players){if(Math.abs(b.x-p.x)>b.r+37*p.bodyScale)continue;
    const top=p.y-137*viewScale*p.bodyScale*p.duckScale;
    if(b.y+b.r>=top&&b.y-b.r<=p.y){
      if(!p.shield&&!p.starPower){p.stun=Math.max(p.stun,.18);say('Snow puff! Try ducking or jumping.',900)}
      else say('Shield blocked the snowball!',900);
      snowPuff(b.x,b.y);b.life=0;break;
    }else if(!b.dodged.includes(p.id)){b.dodged.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score;say('Snowball dodge! +2',900)}
   }
   continue;
  }
  const p=players[b.owner];if(!p){b.life=0;continue;}
  const targets=objects.filter(o=>!o.taken&&!o.spent&&!o.hit&&Math.abs(o.x-b.x)<110&&['enemy','block','kickbrick'].includes(o.type)).sort((a,c)=>Math.abs(a.x-oldX)-Math.abs(c.x-oldX));
  for(const o of targets){
   const horizontal=o.type==='enemy'?(o.guardian?65:39):o.w/2,top=o.type==='enemy'?o.y-enemyHeight(o):o.y,bottom=o.type==='enemy'?o.y+4:o.y+o.h;
   if(Math.max(oldX,b.x)+b.r<o.x-horizontal||Math.min(oldX,b.x)-b.r>o.x+horizontal||Math.max(oldY,b.y)+b.r<top||Math.min(oldY,b.y)-b.r>bottom)continue;
   if(o.type==='enemy'){if(b.freeze)freezeEnemy(o);defeatEnemy(o,p,b.magic?heroAbility(p.avatar).name:'Snowball!',b.magic?4:3)}else hitBlock(o,p);
   if(b.magic)impact(b.x,b.y,b.color,1.45);else snowPuff(b.x,b.y,9);b.life=0;break;
  }
 }
 snowballs=snowballs.filter(b=>b.life>0&&Math.abs(b.x-cameraX)<W+1000);
}
function update(dt){
 if(state!=='playing'||paused||autoHold)return;
 elapsed+=dt;gameTime+=dt;updateEnemies(dt);boostTimer=Math.max(0,boostTimer-dt);
 if(tunnelActive&&gameTime>=tunnelUntil){exitTunnel();return}let pendingPortal=null;bursts=bursts.filter(b=>(b.life-=dt)>0);
 caveBlend=lerp(caveBlend,levelPhase==='tunnel'?1:0,Math.min(1,dt*2.7));
 const minX=Math.min(...players.map(p=>p.x)),maxX=Math.max(...players.map(p=>p.x)),spreadLimit=Math.max(W*.65,220);
 for(const p of players){
  const standCam=settings.mode==='camera'&&settings.position==='standing';
  const freshMotion=settings.mode==='camera'&&motionMode==='pose'&&!p.trackingMissing&&performance.now()-p.motionAt<=300;
  // All modes are input-driven. Never substitute a default movement direction.
  let dir=p.inputDir??(freshMotion?p.cameraDir:0);if(dir)p.autoDir=Math.sign(dir);else if(settings.autoRun==='on'&&(settings.mode!=='camera'||(freshMotion&&!p.trackingMissing)))dir=p.autoDir||1;
  p.kickTimer=Math.max(0,p.kickTimer-dt);
  p.duck=!!((p.duckInput||gameTime<p.duckUntil||(freshMotion&&p.cameraDuck))&&p.landed&&p.kickTimer===0);
  p.duckAmount=clamp((p.duckAmount||0)+(p.duck?1:-1)*dt*9,0,1);
  p.duckScale=crouchHeight(p.avatar??getAvatar(p.id),p.duckAmount);
  if(p.duck||p.kickTimer>0){dir=0;p.jumpBuffer=0;}
  if(dir>0&&p.x-minX>spreadLimit)dir=0;
  if(dir<0&&maxX-p.x>spreadLimit)dir=0;
  const motionFactor=standCam&&motionMode==='pose'&&p.inputDir===null?Math.max(settings.autoRun==='on'?.8:0,p.cameraSpeed):1;const target=(p.stun>0?0:dir)*speed*motionFactor*(boostTimer>0?1.19:1)*(p.haste>0?1.25:1)*(isWater()?.85:1);p.vx=target===0?0:lerp(Math.sign(p.vx)===Math.sign(target)?p.vx:0,target,1-Math.exp(-dt*14));
  if(Math.abs(p.vx)>10)p.face=p.vx<0?-1:1;
  if(Math.abs(p.vx)<1&&dir===0)p.vx=0;
  const oldX=p.x;let nextX=clamp(p.x+p.vx*dt,70,worldEnd-95-p.id*35);
  for(const o of objects){if(o.type!=='kickbrick'||o.taken||p.y<=o.y+8||p.y-112*p.bodyScale>=o.y+o.h)continue;const left=o.x-o.w/2-22,right=o.x+o.w/2+22;if(oldX<=left&&nextX>left){nextX=left;p.vx=0}else if(oldX>=right&&nextX<right){nextX=right;p.vx=0}}
  p.x=nextX;
  // Walk phase is driven by actual distance travelled, not wall-clock time.
  // When blocked or released, the limbs stop instead of cycling in place.
  const distance=Math.abs(p.x-oldX);
  const moving=distance>.025&&p.landed&&!p.duck&&p.kickTimer===0;
  if(moving){if(!p.walkMoving)p.walkPhase=.25;p.walkPhase=((p.walkPhase??.25)+distance/Math.max(80,150*viewScale*p.bodyScale))%1;}
  p.walkMoving=moving;
  if(p.springLock&&Math.abs(p.x-p.springLock.x)>p.springLock.w/2+55)p.springLock=null;
  const prevY=p.y,wasLanded=p.landed;p.coyote=wasLanded?.12:Math.max(0,p.coyote-dt);p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);p.grow=Math.max(0,p.grow-dt);p.bodyScale=lerp(p.bodyScale,p.grow>0?1.30:1,Math.min(1,dt*8));const head=137*viewScale*p.bodyScale*p.duckScale;
  p.vy+= (isWater()?420:1540)*dt;if(isWater())p.vy=Math.min(p.vy,130);p.y+=p.vy*dt;p.landed=false;const ceiling=head+49;if(p.y<ceiling){p.y=ceiling;p.vy=Math.max(0,p.vy)}
  let surface=ground,landingSpring=null;
  for(const o of objects){if(o.taken||!['platform','cloud','block','kickbrick','spring'].includes(o.type)||Math.abs(p.x-o.x)>o.w/2+20)continue;
   if((o.type==='block'||o.type==='kickbrick')&&p.vy<0&&prevY-head>=o.y+o.h-7&&p.y-head<=o.y+o.h){p.y=o.y+o.h+head;p.vy=65;hitBlock(o,p)}
   if(!o.taken&&p.vy>=0&&prevY<=o.y+12&&p.y>=o.y&&o.y<surface){surface=o.y;landingSpring=o.type==='spring'?o:null}
  }
  if(p.y>=surface){p.y=surface;p.vy=0;p.landed=true;if(landingSpring&&p.springLock!==landingSpring)springBounce(p,landingSpring);else if(!p.duck&&p.kickTimer===0&&p.jumpBuffer>0&&gameTime-p.jumpAt>=.23)launch(p)}
  p.freeze=Math.max(0,p.freeze-dt);p.haste=Math.max(0,p.haste-dt);p.starPower=Math.max(0,p.starPower-dt);p.shield=Math.max(0,p.shield-dt);p.magnet=Math.max(0,p.magnet-dt);p.wings=Math.max(0,p.wings-dt);p.stun=Math.max(0,p.stun-dt);
  if(p.landed&&Math.abs(p.vx)>70&&Math.random()<dt*5)confetti.push({x:p.x-p.face*35,y:p.y-6,vx:-p.face*45,vy:-30,life:.35,color:isSnow()?'#f5fdff':'#f6efcf',size:6,dust:true});
  for(const o of objects){if(o.taken||Math.abs(o.x-p.x)>200)continue;
   if(['coin','star','power','gift','food','snowpower','animal','magic'].includes(o.type)){const dy=(p.y-65*p.bodyScale)-(o.y||ground-45),dx=p.x-o.x;if(Math.abs(dx)<(p.magnet?150:57*p.bodyScale)&&Math.abs(dy)<(p.magnet?200:77*p.bodyScale))collect(o,p)}
   if(o.type==='spring'&&p.springLock!==o&&Math.abs(o.x-p.x)<o.w/2&&p.y>ground-72&&p.vy>=0)springBounce(p,o);
   if(o.type==='enemy'&&!o.hit&&p.freeze>0&&Math.abs(o.x-p.x)<165&&Math.abs(o.y-p.y)<180)freezeEnemy(o);
   if(o.type==='enemy'&&!o.hit&&Math.abs(o.x-p.x)<(p.starPower?100:o.guardian?77:50)){
      const top=o.y-enemyHeight(o)*.88,low=o.y;const bodyTop=p.y-137*viewScale*p.bodyScale*p.duckScale;
      if(p.starPower>0&&p.y>top-45&&bodyTop<low+48)defeatEnemy(o,p,'Lightning!',3);
      else if(p.vy>0&&prevY<=top+12&&p.y>=top-3&&Math.abs(o.x-p.x)<48){if(defeatEnemy(o,p,'Jump bonk!',3)){p.vy=-490;p.landed=false;p.coyote=0}}
      else if(((p.y<top-7)||(o.flying&&p.duck&&bodyTop>low-10))&&!o.dodged.includes(p.id)){o.dodged.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score;say(o.flying&&p.duck?'Great duck! +2':'Nice dodge! +2',850);sound(720,.09)}
      else if(!(o.frozenUntil>gameTime)&&p.y>top+6&&bodyTop<low-4&&!o.bumped.includes(p.id)){o.bumped.push(p.id);if(p.shield>0){say('Shield protected you!',850);sound(620,.09)}else{p.stun=.25;p.vx=0;say(o.flying?'Duck under the flying critter!':'Jump or kick the little critter!',1000);sound(180,.08)}}
   }
   if(o.type==='portal'&&!o.done&&Math.abs(p.x-o.x)<38&&Math.abs(p.y-ground)<80&&players.every(q=>Math.abs(q.x-o.x)<W*.7))pendingPortal=o;
  }
 }
 if(pendingPortal){enterTunnel(pendingPortal);return}
 updateSnowballs(dt);
 const left=Math.min(...players.map(p=>p.x)),right=Math.max(...players.map(p=>p.x)),mid=(left+right)/2;
 const camTarget=Math.max(0,Math.min(left-W*.13,Math.max(right-W*.88,mid-W*.43)));
 cameraX=lerp(cameraX,camTarget,1-Math.exp(-dt*6));
 if(tunnelActive&&players.some(p=>p.x>=worldEnd-185)){exitTunnel();return}
 if(players.every(p=>p.x>=worldEnd-100-p.id*35)){finish();return}
 $('#progress span').style.width=clamp(right/worldEnd*100,0,100)+'%';
 tunnelFlash=Math.max(0,tunnelFlash-dt*1.8);
 confetti=confetti.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.dust?20:200)*dt;p.life-=dt;return p.life>0});
}
function hillLayer(rate,y,h,alpha){const im=sprites.terrain?.[14];if(!im)return;const wi=h*im.width/im.height;const offset=-(cameraX*rate%wi);for(let x=offset-wi;x<W+wi;x+=wi*.85)sprite(im,x,y-h,wi,h,alpha)}
function winterBackground(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#9ed7ed');g.addColorStop(.62,'#e5f4fa');g.addColorStop(1,'#d0e9f3');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const bg=ASSET[isChristmas()?'christmas-landscape':'winter-landscape'];
 if(bg){
   // Alternating mirrored copies avoid a hard seam on long horizontal runs.
   // The background is independent of physical blocks/platform collisions.
   const hh=ground+28,ww=Math.max(1320,hh*bg.width/bg.height);
   const pos=cameraX*.115,idx=Math.floor(pos/ww),shift=-(pos%ww);
   for(let j=-1;shift+j*ww<W+ww;j++){
    ctx.save();ctx.translate(shift+j*ww,0);if((idx+j)%2!==0){ctx.translate(ww,0);ctx.scale(-1,1)}ctx.drawImage(bg,0,0,ww+1,hh);ctx.restore();
   }
 }
 if(isChristmas()){ctx.fillStyle='#eef7ff55';ctx.fillRect(0,0,W,ground)}
 if(caveBlend>.01){ctx.fillStyle='rgba(62,77,134,'+(caveBlend*.52)+')';ctx.fillRect(0,0,W,ground); }
 // Stable snow ground surface with an icy, subtly layered foundation.
 const floor=ctx.createLinearGradient(0,ground,0,H);floor.addColorStop(0,'#f9fcff');floor.addColorStop(.15,'#e9f7fd');floor.addColorStop(.46,'#c7e4f2');floor.addColorStop(1,'#91bed8');ctx.fillStyle=floor;ctx.fillRect(0,ground,W,H-ground);
 const ice=themedSprites()?.[0];if(ice){
   const tw=325,start=Math.floor(cameraX/tw)*tw;
   for(let x=start;x<cameraX+W+tw;x+=tw)sprite(ice,x-cameraX-9,ground-8,tw+18,104);
 }
 const edge=ctx.createLinearGradient(0,ground+92,0,H);edge.addColorStop(0,'#d4edf600');edge.addColorStop(1,'#d4edf688');ctx.fillStyle=edge;ctx.fillRect(0,ground+85,W,H-ground-85);
 // Light champagne and silver-toned drifting flakes, very sparse and subtle.
 const rng=rand(1926),count=isChristmas()?Math.min(12,Math.ceil(W/150)):Math.min(24,Math.max(10,Math.ceil(W/72)));
 for(let i=0;i<count;i++){const sx=(rng()*W+elapsed*(1.2+rng()*2.5))%W,sy=(rng()*ground+elapsed*(3+rng()*5))%ground,r=1.3+rng()*2.3;
   ctx.globalAlpha=.30+rng()*.33;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx,sy,r,0,Math.PI*2);ctx.fill();
 }ctx.globalAlpha=1;
 const plane=sprites.winterParty?.[0];if(plane&&caveBlend<.95){const t=(elapsed+4)%27;if(t<15){const w=Math.min(W*.31,385),px=-w+(W+w*2)*t/15;sprite(plane,px,75,w,w*plane.height/plane.width,.96*(1-caveBlend))}}
}
function elementBackground(){
 const bg=ASSET[tunnelActive?'bonus-cavern':isWater()?'water-landscape':'fire-landscape'];
 ctx.fillStyle=tunnelActive?'#222448':isWater()?'#126c9c':'#57304a';ctx.fillRect(0,0,W,H);
 if(bg){const hh=ground+15,ww=Math.max(W*.85,hh*bg.width/bg.height),pos=cameraX*.13,idx=Math.floor(pos/ww),offset=-(pos%ww);for(let j=-1;offset+j*ww<W+ww;j++){ctx.save();ctx.translate(offset+j*ww,0);if((idx+j)%2!==0){ctx.translate(ww,0);ctx.scale(-1,1)}ctx.drawImage(bg,0,0,ww+1,hh);ctx.restore()}}
 const g=ctx.createLinearGradient(0,ground,0,H);g.addColorStop(0,isFire()?'#6a3a37':'#376f98');g.addColorStop(1,isFire()?'#311c36':'#183b60');ctx.fillStyle=g;ctx.fillRect(0,ground,W,H-ground);
 const tile=themedSprites()?.[0];if(tile){const tw=290;for(let x=Math.floor(cameraX/tw)*tw;x<cameraX+W+tw;x+=tw)sprite(tile,x-cameraX-1,ground-10,tw+3,Math.min(100,H-ground))}
 if(isWater()){const rng=rand(735);ctx.strokeStyle='#c7f5ff70';ctx.lineWidth=2;for(let i=0;i<18;i++){const x=rng()*W,y=ground-(rng()*ground+elapsed*(8+rng()*9))%ground,r=3+rng()*8;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()}}
}
function background(){
  if(tunnelActive||isWater()||isFire()){elementBackground();return}
  if(isSnow()){winterBackground();return}
  const cave=caveBlend>.5;const color=(a,b)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],caveBlend))).join(',')+')';const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,color([8,174,240],[33,78,113]));g.addColorStop(1,color([182,239,236],[102,166,177]));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(!sprites.terrain)return;
  hillLayer(.10,765,390,.4*(1-.7*caveBlend));hillLayer(.22,805,295,.58*(1-.6*caveBlend));for(let i=-1;i<7;i++){const x=i*390-((cameraX*.08)%390);sized(sprites.terrain[12+(i&1)],x+60,150+((i+4)*89%160),70+(i%2)*12,.95*(1-caveBlend));if(caveBlend>.01)sized(sprites.powers[14],x,140+((i+4)*67%220),48,.45*caveBlend)}
  // side-view artwork, with a continuous warm soil foundation under repeating ground tiles.
  ctx.save();ctx.beginPath();let edge=0;const gaps=objects.filter(o=>o.type==='bridge'&&o.x-cameraX>-150&&o.x-cameraX<W+150);for(const o of gaps){const left=clamp(o.x-cameraX-92,0,W),right=clamp(o.x-cameraX+92,0,W);if(left>edge)ctx.rect(edge,ground-55,left-edge,H-ground+60);edge=Math.max(edge,right)}if(edge<W)ctx.rect(edge,ground-55,W-edge,H-ground+60);ctx.clip();ctx.fillStyle=color([230,155,48],[185,122,56]);ctx.fillRect(0,ground+12,W,H-ground-12);const ter=sprites.terrain[0],tw=300;let start=Math.floor(cameraX/tw)*tw;for(let x=start;x<cameraX+W+tw;x+=tw){sprite(ter,x-cameraX-1,ground-36,tw+3,H-ground+70)}ctx.restore()
  // A small looping banner plane in the open sky.
  if(caveBlend<.95){const t=(elapsed+4)%27;if(t<15){const a=ASSET.plane;const w=Math.min(W*.42,475);const px=-w+(W+2*w)*t/15;sprite(a,px,67,w,w*a.height/a.width,.94*(1-caveBlend))}}
}
function winterGrowth(x,y,diam){
 const r=diam/2;ctx.save();ctx.translate(x,y-r);
 const g=ctx.createRadialGradient(-r*.3,-r*.45,r*.12,0,0,r);g.addColorStop(0,'#fff');g.addColorStop(.6,'#b9ecff');g.addColorStop(1,'#86a3db');
 ctx.fillStyle=g;ctx.strokeStyle='#c6a15d';ctx.lineWidth=r*.15;ctx.beginPath();ctx.arc(0,0,r*.89,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#fff';ctx.lineWidth=r*.11;ctx.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r*.60,Math.sin(a)*r*.60);ctx.stroke();}
 ctx.restore();
}
function drawFlying(o,x){
 const frames=sprites.bird;
 if(!frames?.length)return;
 // Preserve the original cell boundaries so changing wing extents do not
 // shrink, stretch or flick the owl's body between frames.
 const frame=frames[Math.floor((elapsed*6.5+o.base*.009)%frames.length)];
 const w=94,h=w*frame.height/frame.width;
 ctx.save();ctx.translate(x,o.y-26);ctx.scale(o.face||1,1);sprite(frame,-w*.58,-h*.64,w,h);ctx.restore();
}
function drawObj(o){
  if(o.taken||o.x<cameraX-440||o.x>cameraX+W+440)return;const x=o.x-cameraX;const P=sprites.powers,T=sprites.terrain,E=sprites.creatures,I=themedSprites();
  if(o.type==='star'){const yy=o.y+Math.sin(elapsed*2.8+o.x*.01)*5;sized(P[14],x,yy+26,66);return}
  if(o.type==='coin'){let y=o.y+Math.sin(elapsed*3+o.x*.02)*4;const im=P[0];const w=38+5*Math.sin(elapsed*4+o.x*.01);sprite(im,x-w/2,y-24,w,47);return}
  if(o.type==='platform'||o.type==='cloud'){sprite(I?I[o.type==='cloud'?1:0]:(o.type==='cloud'?sprites.blocks[5]:T[3]),x-o.w/2,o.y-7,o.w,65);return}
  if(o.type==='spring'){const squash=o.bump?Math.sin(o.bump/.35*Math.PI)*.32:0;sprite(I?I[6]:P[6],x-o.w/2,o.y+o.h*squash,o.w,o.h*(1-squash));return}
  if(o.type==='block'||o.type==='kickbrick'){const block=I?I[o.spent?4:o.reward?3:2]:sprites.blocks[o.spent?3:o.reward?1:0];const bump=o.bump?Math.sin(o.bump/.23*Math.PI)*14:0;sprite(block,x-o.w/2,o.y-bump,o.w,o.h);if(!o.spent&&o.rewardKind==='grow'){if(I)winterGrowth(x,o.y+52-bump,44);else sized(P[7],x,o.y+52-bump,44)}else if(!o.spent&&o.rewardKind==='food')sized(sprites.food[2],x,o.y+53-bump,40);return}
  if(o.type==='enemy'){
   if(o.hit){sized(P[14],x,o.y,36,.8);return}
   if(o.guardian){const off=o.guardian==='snow'?0:4,frame=o.frozenUntil>gameTime?0:o.throwWindup>0?2:o.hurtUntil>gameTime?3:Math.floor(gameTime*2)%2;const im=sprites.giants[off+frame];ctx.save();ctx.translate(x,o.y+1);ctx.scale(o.face||1,1);if(o.frozenUntil>gameTime)ctx.filter='sepia(.3) saturate(1.8) hue-rotate(145deg)';sized(im,0,0,190);ctx.restore();for(let j=0;j<o.maxHp;j++){ctx.fillStyle=j<o.hp?'#ffda68':'#43546b';ctx.beginPath();ctx.arc(x+(j-(o.maxHp-1)/2)*16,o.y-201,5.5,0,Math.PI*2);ctx.fill()}return}
   if(o.flying&&isSnow()){ctx.save();if(o.frozenUntil>gameTime)ctx.filter='sepia(.5) saturate(1.8) hue-rotate(145deg)';drawFlying(o,x);ctx.restore();return}
   const im=I?I[8+(o.index%(isChristmas()?3:2))]:E[o.index===0?(Math.floor(elapsed*3)%2):o.index];
   const h=o.snowman?105:o.flying?53:60;
   ctx.save();ctx.translate(x,o.y+2);ctx.scale(o.face||1,1);if(o.frozenUntil>gameTime)ctx.filter='sepia(.5) saturate(2) hue-rotate(145deg)';sized(im,0,0,h);ctx.restore();
   if(o.throwWindup>0){const a=.8+.2*Math.sin(elapsed*7);sized(sprites.food[5],x+(o.throwFace||1)*43,o.y-90,30,a);}
   return
  }
  if(o.type==='animal'){ctx.save();ctx.translate(x,o.y-Math.abs(Math.sin(gameTime*3+o.base))*7);ctx.scale(o.face||1,1);sized(isWater()?(o.index%2?sprites.dynamic[3]:avatarSprite(6)):sprites.dynamic[o.index],0,0,83);ctx.restore();return}
  if(o.type==='magic'){const y=o.y+29+Math.sin(gameTime*3+o.x*.01)*5;const c=['#a3eaff','#ff9d49','#d7a5ff'][o.index];ctx.save();ctx.shadowColor=c;ctx.shadowBlur=10;sized(sprites.dynamic[4+o.index],x,y,66);ctx.restore();return}
  if(o.type==='food'||o.type==='snowpower'){const im=sprites.food?.[o.type==='snowpower'?4:o.index];sized(im,x,o.y+29+Math.sin(elapsed*2.2+o.x*.01)*3,o.type==='snowpower'?65:56);return}
  if(o.type==='power'){const y=o.y+28+Math.sin(elapsed*3)*7;if(I&&o.index===7)winterGrowth(x,y,70);else sized(P[o.index],x,y,o.index===7?74:62);return}
  if(o.type==='gift'){sized(I?I[11]:P[o.index],x,ground+4,66);return}
  if(o.type==='flag'){sized(P[15],x,ground+3,114);return}
  if(o.type==='portal'||o.type==='exitPortal'){sized(I?I[5]:T[o.index],x,ground+3,160);return}
  if(o.type==='tree'){sized(I?I[7]:T[15],x,ground+5,I?245:210,I ? .87 : .85);return}
  if(o.type==='bridge'){sprite(T[6],x-106,ground-50,212,104,.98)}
}
function drawHero(p){
 const neighbors=players.filter(q=>Math.abs(q.x-p.x)<110&&Math.abs(q.y-p.y)<100).sort((a,b)=>a.x-b.x||a.id-b.id);
 const rank=neighbors.indexOf(p),overlap=neighbors.length>1?Math.max(0,1-(Math.max(...neighbors.map(q=>q.x))-Math.min(...neighbors.map(q=>q.x)))/110):0;
 const targetOffset=(rank-(neighbors.length-1)/2)*115*overlap;p.displayOffset=lerp(p.displayOffset||0,targetOffset,.18);
 const xx=clamp(p.x-cameraX+p.displayOffset,48,W-48),air=!p.landed,av=p.avatar??getAvatar(p.id);
 const kicking=p.kickTimer>0,activeKick=p.kickTimer>.065&&p.kickTimer<.34;
 const crouching=!air&&!kicking&&p.duckAmount>=.18;
 const hh=153*viewScale*p.bodyScale*(crouching?crouchHeight(av,p.duckAmount):1);
 const walking=!air&&!crouching&&!kicking&&!paused&&!autoHold&&p.walkMoving&&Math.abs(p.vx)>3;
 const phase=p.walkPhase??.25;
 const pose=state==='finished'?'win':kicking?(activeKick?'kick':'idle'):air?(p.vy<0?'jump':'fall'):walking?'run':'idle';
 const im=crouching?crouchSprite(av,p.duckAmount>=.6):avatarSprite(av,pose,Math.floor(phase*(av>=16?8:4)));
 const buddy=av>=6&&av<10;const bob=!walking||!buddy?0:-Math.abs(Math.sin(phase*Math.PI*2))*3;
 ctx.globalAlpha=.22;ctx.fillStyle=isSnow()?'#537b99':'#28562b';ctx.beginPath();ctx.ellipse(xx,p.landed?p.y+3:Math.min(ground,p.y+30),hh*.28*(air?.65:1),8,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 ctx.save();ctx.translate(xx,p.y+bob);ctx.scale(p.face||1,1);if(isWater()&&air&&!kicking){ctx.translate(0,-hh*.46);ctx.rotate(.63+Math.sin(gameTime*5+p.id)*.12);ctx.translate(0,hh*.46)}if(buddy&&walking&&!air){const stride=Math.sin(phase*Math.PI*2);ctx.rotate(stride*.06)}if(walking&&!buddy)drawGait(av,phase,hh);else sized(im,0,0,hh);if(activeKick){ctx.strokeStyle='rgba(255,243,175,.85)';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(hh*.28,-hh*.3);ctx.quadraticCurveTo(hh*.65,-hh*.32,hh*.82,-hh*.12);ctx.stroke()}ctx.restore();
 if(p.starPower>0){sized(sprites.powers[3],xx-hh*.47,p.y-hh*.63,36,.9)}if(p.grow>0){ctx.globalAlpha=.72;sized(sprites.powers[14],xx+hh*.4,p.y-hh*.62,27);ctx.globalAlpha=1}if(p.shield>0){ctx.strokeStyle='#a5f4ff';ctx.lineWidth=4;ctx.fillStyle='#6ae6ff28';ctx.beginPath();ctx.ellipse(xx,p.y-hh*.47,hh*.47,hh*.59,0,0,Math.PI*2);ctx.fill();ctx.stroke()}
 if(isWater()&&air){ctx.strokeStyle='#d3faffb0';ctx.lineWidth=2;for(let i=0;i<4;i++){const t=(gameTime*.7+i*.25)%1;ctx.globalAlpha=1-t;ctx.beginPath();ctx.arc(xx-p.face*(26+t*65),p.y-hh*.4-t*60,4+t*5,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1}
 if(p.freeze>0||p.heroCharge>0||p.haste>0){const color=p.freeze>0?'#9be8ff':p.heroCharge>0?heroAbility(av).color:'#ffac60';ctx.strokeStyle=color;ctx.globalAlpha=.65;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(xx,p.y-hh*.48,hh*.53,hh*.59,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
 if(p.heroCharge>0){ctx.fillStyle=heroAbility(av).color;ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillText('✦'+p.heroCharge,xx+hh*.46,p.y-hh*.72)}
 if(p.snowAmmo>0){
  const yy=p.y-hh*.92,xx2=xx+hh*.48;ctx.fillStyle='#234e78e8';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(xx2-3,yy-13,48,25,12);else ctx.rect(xx2-3,yy-13,48,25);ctx.fill();
  sized(sprites.food[5],xx2+9,yy+10,19);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(p.snowAmmo,xx2+30,yy+6);
 }
 if(players.length>1){ctx.fillStyle=palette[p.id];ctx.beginPath();ctx.arc(xx,p.y-hh-15,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText(p.id+1,xx,p.y-hh-9)}
}
function render(){ctx.setTransform(scale*dpr,0,0,scale*dpr,0,0);background();if(!sprites.heroes)return;
  for(const o of objects)if(['tree','portal','exitPortal'].includes(o.type))drawObj(o);
  for(const o of objects)if(['platform','cloud','spring','block','kickbrick','bridge','flag'].includes(o.type))drawObj(o);
  for(const o of objects)if(['coin','star','power','gift','food','snowpower','enemy','animal','magic'].includes(o.type))drawObj(o);
  if(!tunnelActive&&worldEnd-cameraX<W+300){sized(isSnow()?sprites.winterParty[1]:ASSET.cake,worldEnd-cameraX,ground+6,240);sized(isSnow()?themedSprites()[7]:sprites.powers[10],worldEnd-cameraX+210,ground+4,160)}
  if(state==='menu'){sized(avatarSprite(getAvatar(0)),W*.105,ground,145);if(settings.players>1)sized(avatarSprite(getAvatar(1)),W*.24,ground,145);sized(isSnow()?sprites.winterParty[1]:ASSET.cake,W*.87,ground,165)}else for(const p of [...players].reverse())drawHero(p);
  for(const b of snowballs){const x=b.x-cameraX;if(x>-80&&x<W+80){if(b.magic){ctx.save();ctx.shadowColor=b.color;ctx.shadowBlur=20;ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,b.y,b.r*.48,0,Math.PI*2);ctx.fill();ctx.restore()}else sized(sprites.food[5],x,b.y+b.r,b.r*2)}}
  for(const c of confetti){ctx.globalAlpha=clamp(c.life,0,1);if(c.coin)sprite(sprites.powers[0],c.x-cameraX,c.y,c.size*2,c.size*2,clamp(c.life,0,1));else if(c.brick)sprite(isSnow()?themedSprites()[2]:sprites.blocks[4],c.x-cameraX,c.y,c.size*2,c.size*2,clamp(c.life,0,1));else if(c.dust){ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(c.x-cameraX,c.y,c.size*(1.3-c.life),0,Math.PI*2);ctx.fill()}else{ctx.fillStyle=c.color;ctx.fillRect(c.x-cameraX,c.y,c.size,c.size)}ctx.globalAlpha=1}
  for(const b of bursts){const t=1-b.life/b.max;ctx.globalAlpha=(1-t)*.85;ctx.strokeStyle=b.color;ctx.lineWidth=8*(1-t)+2;ctx.beginPath();ctx.arc(b.x-cameraX,b.y,b.r*(.18+t),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
  if(tunnelFlash>0){ctx.fillStyle='rgba(80,170,225,'+tunnelFlash*.32+')';ctx.fillRect(0,0,W,H)}
}
function loop(now){const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;update(dt);render();motionTick(now);requestAnimationFrame(loop)}requestAnimationFrame(loop);
function dialog(html){$('#overlay').innerHTML='<div class="dialog">'+html+'</div>';$('#overlay').classList.remove('hidden')}
function closeDialog(){$('#overlay').classList.add('hidden');$('#overlay').innerHTML=''}
function startGame(){closeLobbyModal('heroModal',false);closeLobbyModal('settingsModal',false);closeLobbyModal('tvModal',false);reset();state='playing';paused=false;syncTVView();keepAwake();document.body.classList.toggle('touchPlaying',settings.mode==='touch');for(const slot of slots)if(slot.landmarks){resetGestures(slot,{y:slot.y,size:slot.size,l:slot.landmarks},performance.now());slot.controlReady=true;slot.resumeFrames=2;}$('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#touch').classList.toggle('hidden',settings.mode!=='touch');$('#trackingToggle').classList.toggle('hidden',settings.mode!=='camera'||motionMode!=='pose');closeDialog();say(settings.mode==='camera'?(isWater()?'Jump gesture to swim up • knee lift to use power':settings.position==='standing'?'Walk in place • jump • lift a knee to kick • duck':'Lean to move • raise a hand to jump • dip to duck'):settings.mode==='keyboard'?'Arrow keys + Space • A/D/W, J/L/U, N/M/P':isWater()?'Swim up with JUMP / SWIM · kick for powers':settings.autoRun==='on'?'Auto-run on · steer left or right · time your jumps':'Move, jump or kick the bricks!');sound(510,.17)}
function returnMenu(){closeLobbyModal('heroModal',false);closeLobbyModal('settingsModal',false);closeLobbyModal('tvModal',false);clearTouchInputs();document.body.classList.remove('touchPlaying');state='menu';releaseAwake();syncTVView();paused=false;objects=[];players=[];snowballs=[];bursts=[];surfaceSnapshot=null;tunnelActive=false;levelPhase='meadow';worldEnd=levelLengths[settings.level];cameraX=0;elapsed=0;stopCamera();renderHeroChoices();closeDialog();$('#hud').classList.add('hidden');$('#trackingToggle').classList.add('hidden');$('#touch').classList.add('hidden');$('#menu').classList.remove('hidden');$('#notice').classList.add('hidden')}
function clearManualInput(){clearTouchInputs();for(const p of players){p.inputDir=null;p.duckInput=false;p.duckUntil=-Infinity;p.duck=false;p.duckAmount=0;p.duckScale=1;p.kickTimer=0;p.jumpBuffer=0;p.vx=0;p.cameraDir=0;p.cameraSpeed=0;p.cameraDuck=false;p.motionAt=-Infinity}}
function pauseGame(){if(state!=='playing')return;clearManualInput();paused=true;dialog('<h2>Taking a break?</h2><p>Your stars are safe.</p><div id="pauseHeroPicks" class="heroChoices">'+heroPickMarkup()+'</div><button id="pauseAuto" class="secondary">Auto-run: '+(settings.autoRun==='on'?'On':'Off')+'</button><button id="pauseTV" class="secondary">TV view: '+(settings.tvView==='on'?'On':'Off')+'</button><button id="pauseSound" class="secondary">Sound: '+(muted?'Off':'On')+'</button><button id="resume" class="primary">Keep playing</button><button id="restart" class="secondary">Restart</button><button id="home" class="secondary">Menu</button>');bindHeroChoices($('#pauseHeroPicks'));$('#resume').onclick=()=>{paused=false;closeDialog()};$('#pauseAuto').onclick=()=>{settings.autoRun=settings.autoRun==='on'?'off':'on';$('#pauseAuto').textContent='Auto-run: '+(settings.autoRun==='on'?'On':'Off');syncAutoRun()};$('#pauseSound').onclick=toggleSound;$('#pauseTV').onclick=()=>{settings.tvView=settings.tvView==='on'?'off':'on';syncTVView();if(settings.tvView==='on')keepAwake();else releaseAwake()};$('#restart').onclick=startGame;$('#home').onclick=returnMenu}
function finish(){clearTouchInputs();document.body.classList.remove('touchPlaying');state='finished';paused=true;releaseAwake();syncTVView();stopCamera();$('#touch').classList.add('hidden');sound(700,.4,'triangle');setTimeout(()=>sound(920,.4,'triangle'),150);dialog('<img class="cake-preview" alt="Aarav birthday cake" src="'+(isSnow()?sprites.winterParty[1].toDataURL('image/png'):'assets/cake.png')+'"><h2>Happy Birthday Aarav!</h2><p>Great teamwork! You collected <b>'+score+' stars</b>.</p><button id="again" class="primary">Play another level</button><button id="finishHome" class="secondary">Main menu</button>');$('#again').onclick=()=>{selectLevel(themes[(themes.indexOf(settings.level)+1)%themes.length]);returnMenu()};$('#finishHome').onclick=returnMenu}
function syncAutoRun(){document.querySelectorAll('[data-group="autoRun"] button').forEach(b=>{b.classList.toggle('selected',b.dataset.value===settings.autoRun);b.setAttribute('aria-pressed',String(b.dataset.value===settings.autoRun))});updateLobby()}
function selectLevel(level){
 if(!(level in levelNames))return;settings.level=level;worldEnd=levelLengths[level];applyTheme();
 for(const b of document.querySelectorAll('[data-group="level"] button')){b.classList.toggle('selected',b.dataset.value===level);b.setAttribute('aria-pressed',String(b.dataset.value===level))}updateLobby()
}
for(const panel of document.querySelectorAll('[data-group]'))panel.addEventListener('click',e=>{const b=e.target.closest('button[data-value]');if(!b)return;panel.querySelectorAll('button').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))});const k=panel.dataset.group;settings[k]=k==='players'?Number(b.dataset.value):b.dataset.value;if(k==='players')renderHeroChoices();if(k==='level')selectLevel(b.dataset.value);if(k==='autoRun')syncAutoRun();updateLobby();});
$('#play').onclick=async()=>{if(!sprites.heroes)return;sound(500,.12);if(settings.mode==='camera')await setupCamera();else startGame()};
function toggleSound(){muted=!muted;$('#mute').textContent=muted?'×♪':'♪';$('#mute').setAttribute('aria-pressed',String(muted));if($('#pauseSound'))$('#pauseSound').textContent='Sound: '+(muted?'Off':'On')}
$('#pause').onclick=pauseGame;$('#mute').onclick=toggleSound;$('#fullscreen').onclick=toggleFullscreen;
const keyDirections={arrowleft:[0,-1],arrowright:[0,1],a:[1,-1],d:[1,1],j:[2,-1],l:[2,1],n:[3,-1],m:[3,1]};
const jumpKeys={' ':0,arrowup:0,w:1,u:2,p:3};const kickKeys={arrowdown:0,s:1,k:2,o:3};const duckKeys={shift:0,q:1,i:2,b:3};
addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(state!=='playing'||e.target?.tagName==='SELECT')return;if(key in keyDirections||key in jumpKeys||key in kickKeys||key in duckKeys||key==='escape')e.preventDefault();if(key in keyDirections&&!paused){const [i,dir]=keyDirections[key];if(players[i]){players[i].inputDir=dir;players[i].autoDir=dir}}if(!paused&&key in duckKeys&&players[duckKeys[key]])players[duckKeys[key]].duckInput=true;if(e.repeat)return;if(key==='escape'){if(paused){paused=false;closeDialog()}else pauseGame()}else if(key in jumpKeys)jump(jumpKeys[key]);else if(key in kickKeys)kick(kickKeys[key])});
addEventListener('keyup',e=>{const key=e.key.toLowerCase();if(key in duckKeys&&players[duckKeys[key]])players[duckKeys[key]].duckInput=false;if(key in keyDirections){const [i,dir]=keyDirections[key];if(players[i]?.inputDir===dir)players[i].inputDir=null}});
for(const type of ['contextmenu','selectstart','dragstart','gesturestart'])document.addEventListener(type,e=>{if(settings.mode==='touch'&&state==='playing'&&!paused&&e.cancelable)e.preventDefault();},{passive:false});
addEventListener('blur',clearManualInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAwake();if(state==='playing'){clearManualInput();if(!paused)pauseGame()}}else{lastFrameAt=performance.now();keepAwake()}});

// Camera input is opt-in. Video is processed on device, not recorded.
const video=$('#camera');let stream=null,poseModel=null,motionMode='off',lastDetect=0,lastVideo=-1,motionReady=false,slots=[],missSince=0,autoHold=false,registered=false,cameraAttempt=0,lastFrameAt=0,detectedCount=0,detectedStable=0;
const scratch=document.createElement('canvas');scratch.width=160;scratch.height=100;const sample=scratch.getContext('2d',{willReadFrequently:true});let enrollmentFrames=0;
function stopCamera(){cameraAttempt++;const old=stream;stream=null;if(old)old.getTracks().forEach(t=>t.stop());video.pause();video.srcObject=null;motionReady=false;motionMode='off';autoHold=false;registered=false;enrollmentFrames=0;detectedCount=0;detectedStable=0;lastVideo=-1;lastDetect=0;lastFrameAt=0;const box=$('#cameraBox');box.classList.add('hidden');if(box.parentElement!==document.body)document.body.insertBefore(box,$('#overlay'));const labels=$('#cameraLabels');labels?.getContext('2d').clearRect(0,0,labels.width,labels.height);if(poseModel){try{poseModel.close()}catch{}poseModel=null}}

function setMotionSlots(){slots=Array.from({length:settings.players},(_,i)=>({x:0,y:0,size:.18,armed:true,present:false,registered:false,lastSeen:0,lastTrigger:0,direction:0}));enrollmentFrames=0;detectedCount=0;detectedStable=0;missSince=0;autoHold=false;registered=false}
function setupScreen(){
 dialog('<h2>Camera play</h2><p id="setupText">Stand anywhere in view. Make sure the camera can see each player from head to feet, or upper body in couch mode.</p><div id="cameraPreview"></div><div id="statusDots">'+Array.from({length:settings.players},()=>'<i></i>').join('')+'</div><div id="cameraHeroPicks" class="heroChoices">'+heroPickMarkup()+'</div><p class="camera-guide" id="setupGuide" role="status" aria-live="polite">Requesting camera access…</p><button id="useDetectedPlayers" class="secondary hidden"></button><button id="testTracking" class="secondary hidden">Check tracking engine</button><button id="beginMotion" class="primary" disabled>Start game</button><button id="retryTracking" class="secondary hidden">Retry camera</button><button id="resetTracking" class="secondary hidden">Reassign players</button><button id="fallbackToTouch" class="secondary">Use touch instead</button><button id="cancelMotion" class="secondary">Cancel</button>');
 bindHeroChoices($('#cameraHeroPicks'));
 const box=$('#cameraBox');$('#cameraPreview').appendChild(box);
 $('#useDetectedPlayers').onclick=()=>{if(!motionReady||registered||detectedCount<1||detectedCount>=settings.players)return;settings.players=detectedCount;document.querySelectorAll('[data-group="players"] button').forEach(b=>{const selected=Number(b.dataset.value)===settings.players;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});renderHeroChoices();updateLobby();setMotionSlots();$('#statusDots').innerHTML=Array.from({length:settings.players},()=>'<i></i>').join('');$('#cameraHeroPicks').innerHTML=heroPickMarkup();bindHeroChoices($('#cameraHeroPicks'));$('#useDetectedPlayers').classList.add('hidden');$('#setupGuide').textContent='Calibrating players…';};
 $('#testTracking').onclick=async()=>{const b=$('#testTracking'),guide=$('#setupGuide'),id=cameraAttempt;b.disabled=true;guide.textContent='Checking the tracking engine; this may take up to 60 seconds…';try{const m=await loadTrackingModel(id);if(m)m.close();if(id===cameraAttempt&&state==='setup')guide.textContent='Tracking engine loaded successfully. The remaining issue is camera access; allow the camera in your browser and retry.';}catch(e){if(id===cameraAttempt&&state==='setup')guide.textContent='Tracking engine could not load: '+errorDetail(e)+'. Check your network or try Safari.';}finally{if(id===cameraAttempt&&b.isConnected)b.disabled=false}};
 $('#fallbackToTouch').onclick=()=>{stopCamera();settings.mode='touch';document.querySelectorAll('[data-group="mode"] button').forEach(b=>{b.classList.toggle('selected',b.dataset.value==='touch');b.setAttribute('aria-pressed',String(b.dataset.value==='touch'))});updateLobby();startGame()};
 $('#cancelMotion').onclick=returnMenu;
 $('#retryTracking').onclick=setupCamera;
 $('#resetTracking').onclick=()=>{setMotionSlots();$('#useDetectedPlayers').classList.add('hidden');$('#beginMotion').disabled=true;$('#resetTracking').classList.add('hidden');$('#setupGuide').textContent='Stand comfortably anywhere in view. Finding each player…';document.querySelectorAll('#statusDots i').forEach(d=>d.classList.remove('on'));};
 $('#beginMotion').onclick=()=>{if(!motionReady||motionMode!=='pose'||!registered||slots.some(s=>!s.controlReady))return;const box=$('#cameraBox');document.body.insertBefore(box,$('#overlay'));startGame();box.classList.add('hidden');say(settings.position==='standing'?'Walk in place • jump • knee lift to kick • duck':'Lean to move • hand up to jump • dip to duck',3000)};
}
function errorDetail(e){return String(e?.name||'Error')+(e?.message?': '+String(e.message).slice(0,145):'')}
function cameraErrorMessage(e,phase){
 const name=e?.name;
 if(phase==='play')return 'The camera opened, but the video could not start. Retry camera, or open this game directly in Safari. ('+errorDetail(e)+')';
 if(name==='NotAllowedError'||name==='PermissionDeniedError'||name==='SecurityError')return 'Camera permission is blocked. On iPhone, open the game directly in Safari, tap the page menu and allow Camera in Website Settings, then retry.';
 if(name==='NotFoundError'||name==='DevicesNotFoundError')return 'No camera was found in this browser. Use a camera-equipped device and open the game directly in Safari or Chrome.';
 if(name==='NotReadableError'||name==='TrackStartError'||name==='AbortError')return 'The camera is busy or could not start. Close other camera apps or tabs, then retry.';
 if(name==='OverconstrainedError')return 'This camera cannot meet the requested video settings. Retry or use another camera.';
 return 'Camera could not start: '+errorDetail(e)+'. Open the game directly in Safari or Chrome, then retry.';
}
async function loadTrackingModel(attempt){
 const url='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
 let expired=false,timer;
 const task=(async()=>{const mod=await import(url+'/vision_bundle.mjs');const resolver=await mod.FilesetResolver.forVisionTasks(url+'/wasm');const m=await mod.PoseLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:Math.min(4,settings.players+1),minPoseDetectionConfidence:.4,minPosePresenceConfidence:.4,minTrackingConfidence:.4});if(expired||attempt!==cameraAttempt||state!=='setup'){m.close();return null}return m;})();
 try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('Tracking model timed out after 60 seconds'))},60000)})])}finally{clearTimeout(timer)}
}
async function setupCamera(){
 stopCamera();state='setup';setupScreen();setMotionSlots();
 const attempt=cameraAttempt,active=()=>attempt===cameraAttempt&&state==='setup',guide=()=>$('#setupGuide');
 const fail=(message)=>{if(!active())return;guide().textContent=message;$('#beginMotion').disabled=true;$('#retryTracking').classList.remove('hidden');$('#testTracking').classList.remove('hidden')};
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){fail('Camera is not supported in this browser or embedded preview. Open the game directly in Safari or Chrome, then grant camera permission.');return}
 let phase='permission';
 try{
  let capture;try{capture=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}})}
  catch(e){if(e?.name!=='OverconstrainedError')throw e;capture=await navigator.mediaDevices.getUserMedia({audio:false,video:true})}
  if(!active()){capture.getTracks().forEach(t=>t.stop());return}
  stream=capture;phase='play';const box=$('#cameraBox');box.classList.remove('hidden');$('#cameraLabel').textContent='Camera starting…';video.muted=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.srcObject=capture;
  let playTimer;
  try{await Promise.race([video.play(),new Promise((_,reject)=>{playTimer=setTimeout(()=>reject(new Error('Video start timed out')),12000)})])}finally{clearTimeout(playTimer)}
  if(!active())return;
  lastFrameAt=performance.now();$('#cameraLabel').textContent='Camera connected';guide().textContent='Camera connected. Loading full-body tracking…';
  for(const track of capture.getVideoTracks())track.addEventListener('ended',()=>{if(stream===capture&&['setup','playing'].includes(state))trackingFailed(new Error('Camera disconnected or permission removed'))},{once:true});
 }catch(e){if(!active())return;console.warn('Camera startup failed: '+errorDetail(e));const old=stream;stream=null;if(old)old.getTracks().forEach(t=>t.stop());video.srcObject=null;$('#cameraBox').classList.add('hidden');fail(cameraErrorMessage(e,phase));return}
 try{
  const model=await loadTrackingModel(attempt);if(!active()){model?.close();return}if(!model)throw new Error('Model unavailable');
  poseModel=model;motionMode='pose';motionReady=true;lastFrameAt=performance.now();guide().textContent='Tracking ready. Finding players…';$('#cameraLabel').textContent='Player tracking • local';
 }catch(e){if(!active())return;console.warn('Full-body model unavailable: '+errorDetail(e));motionMode='off';motionReady=false;$('#cameraLabel').textContent='Camera connected • tracker unavailable';fail('Camera works, but the tracking engine failed to load. '+errorDetail(e)+'. Check network connection and retry.')}
}
function triggerSlot(idx,now){if(now-slots[idx].lastTrigger<600)return;slots[idx].lastTrigger=now;if(state==='playing')jump(idx);if(state==='setup'){const dot=document.querySelectorAll('#statusDots i')[idx];if(dot){dot.classList.add('on');setTimeout(()=>dot.classList.remove('on'),550)}sound(630,.08)}}
function confidence(l){return l&&(l.visibility===undefined||l.visibility>.35)}

function sampleColors(points,data){
 const hist=new Float32Array(16);
 for(const [px,py] of points){
  const x=clamp(Math.round(px*159),0,159),y=clamp(Math.round(py*99),0,99),i=(y*160+x)*4,r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),v=max,d=max-min,sat=max?d/max:0;
  if(sat<.22){hist[12+Math.min(3,Math.floor(v*4))]++}else{let hue=d?(max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d):0;hue=(hue+6)%6;hist[Math.min(11,Math.floor(hue*2))]++}
 }
 const sum=hist.reduce((a,b)=>a+b,0)||1;return Array.from(hist,v=>v/sum);
}
function clothingFeature(l,data){
 const hi=confidence(l[23])&&confidence(l[24]),sx=(l[11].x+l[12].x)/2,sy=(l[11].y+l[12].y)/2;
 const hx=hi?(l[23].x+l[24].x)/2:sx,hy=hi?(l[23].y+l[24].y)/2:sy+Math.abs(l[11].x-l[12].x)*1.35;
 // Inside the torso only; no face images or face recognition.
 const points=[],sw=Math.max(.016,Math.abs(l[11].x-l[12].x)*.35);
 for(let row=1;row<=5;row++){const t=.13+row*.095,cy=lerp(sy,hy,t),cx=lerp(sx,hx,t);for(let k=-4;k<=4;k++)points.push([cx+sw*k/4,cy]);}
 return sampleColors(points,data);
}
function lowerClothing(l,data){
 if(![23,24,25,26].every(i=>confidence(l[i])))return null;
 const points=[],w=Math.max(.008,Math.abs(l[23].x-l[24].x)*.18);
 for(const [hip,knee] of [[23,25],[24,26]])for(let row=1;row<=4;row++){const t=row*.115;for(let k=-2;k<=2;k++)points.push([lerp(l[hip].x,l[knee].x,t)+w*k/2,lerp(l[hip].y,l[knee].y,t)])}
 return sampleColors(points,data);
}
function poseDescriptor(l,data){
 const sy=(l[11].y+l[12].y)/2,sx=(l[11].x+l[12].x)/2,hi=confidence(l[23])&&confidence(l[24]);
 const hy=hi?(l[23].y+l[24].y)/2:sy+Math.abs(l[11].x-l[12].x)*1.2,hx=hi?(l[23].x+l[24].x)/2:sx;
 const size=Math.max(.065,Math.hypot(hy-sy,hx-sx)),aspect=(video.videoWidth||640)/(video.videoHeight||480);
 const len=(a,b)=>confidence(l[a])&&confidence(l[b])?Math.hypot((l[a].x-l[b].x)*aspect,l[a].y-l[b].y)/size:null;
 const shape=[len(11,12),len(23,24),len(11,13),len(12,14),len(23,25),len(24,26)];
 const appearanceQuality=Math.min(l[11].visibility??1,l[12].visibility??1,hi?Math.min(l[23].visibility??1,l[24].visibility??1):.55);
 return {x:1-sx,y:hi?(sy+hy)/2:sy,shoulderY:sy,size,aspect,appearance:clothingFeature(l,data),lowerAppearance:lowerClothing(l,data),shape,appearanceQuality,l};
}
function cameraLabels(){
 const c=$('#cameraLabels');if(!c)return;
 const count=slots.filter(z=>z.present&&z.controlReady).length;
 $('#trackingToggle').textContent=count+'/'+settings.players;
 $('#trackingToggle').setAttribute('aria-label','Body tracking: '+count+' of '+settings.players+' players. Show or hide tracked bodies');
 $('#cameraLabel').textContent=count+' / '+settings.players+' bodies tracked • no zones';
 if($('#cameraBox').classList.contains('hidden'))return;
 const w=320,h=Math.round(w*(video.videoHeight||480)/(video.videoWidth||640));if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 c.style.height=(video.clientHeight||c.clientWidth*h/w)+'px';
 const a=c.getContext('2d');a.clearRect(0,0,c.width,c.height);
 if(motionMode!=='pose')return;
 const bones=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
 for(let i=0;i<slots.length;i++){
  const z=slots[i],l=z.landmarks;if(!z.present||!l)continue;
  a.strokeStyle=palette[i];a.lineWidth=3;a.globalAlpha=z.controlReady?.92:.45;a.lineCap='round';
  for(const [j,k] of bones)if(confidence(l[j])&&confidence(l[k])){a.beginPath();a.moveTo((1-l[j].x)*w,l[j].y*h);a.lineTo((1-l[k].x)*w,l[k].y*h);a.stroke()}
  a.globalAlpha=1;const x=z.x*w,y=Math.max(14,(z.shoulderY??z.y)*h-15);a.fillStyle=palette[i];a.beginPath();if(a.roundRect)a.roundRect(x-14,y-11,28,22,7);else a.rect(x-14,y-11,28,22);a.fill();a.fillStyle='white';a.font='bold 12px sans-serif';a.textAlign='center';a.fillText('P'+(i+1),x,y+4);
 }
}
function stopPlayerTracking(p,s){
 s.present=false;s.controlReady=false;s.resumeFrames=0;s.handArmed=false;s.handHigh=0;s.handLow=0;s.kickArmed=false;s.kickHigh=0;s.kickLow=0;s.duck=false;s.duckFrames=0;s.duckReleaseFrames=0;s.walkUntil=0;s.bodyArmed=false;s.landFrames=0;
 if(p){p.trackingMissing=true;p.cameraSpeed=0;p.cameraDir=0;p.cameraDuck=false;p.motionAt=-Infinity;}
}
function trackingFailed(e){
 console.warn('Full-body tracking stopped',e);for(let i=0;i<slots.length;i++)stopPlayerTracking(players[i],slots[i]);stopCamera();
 if(state==='setup'){const guide=$('#setupGuide');if(guide)guide.textContent='Tracking stopped: '+errorDetail(e)+'. Retry camera or use touch.';$('#beginMotion').disabled=true;$('#retryTracking').classList.remove('hidden');$('#testTracking').classList.remove('hidden');return;}
 if(state==='playing'){paused=true;clearManualInput();dialog('<h2>Camera tracking stopped</h2><p>Your stars are safe. Keep playing with touch or return to the menu to retry full-body tracking.</p><button id="resumeTouch" class="primary">Continue with touch</button><button id="trackingHome" class="secondary">Menu</button>');$('#resumeTouch').onclick=()=>{settings.mode='touch';document.querySelectorAll('[data-group="mode"] button').forEach(b=>{b.classList.toggle('selected',b.dataset.value==='touch');b.setAttribute('aria-pressed',String(b.dataset.value==='touch'))});updateLobby();$('#trackingToggle').classList.add('hidden');renderTouch();$('#touch').classList.remove('hidden');paused=false;closeDialog()};$('#trackingHome').onclick=returnMenu;}
}
function detectPose(now){
 let result;try{result=poseModel.detectForVideo(video,now)}catch(e){trackingFailed(e);return}
 sample.drawImage(video,0,0,160,100);
 const pix=sample.getImageData(0,0,160,100).data;
 const detected=(result.landmarks||[]).filter(l=>confidence(l[11])&&confidence(l[12])).map(l=>poseDescriptor(l,pix));
 if(!registered){
   detectedStable=detected.length===detectedCount?detectedStable+1:1;detectedCount=detected.length;
   const useDetected=$('#useDetectedPlayers');if(useDetected){const canUse=detectedStable>=3&&detectedCount>0&&detectedCount<slots.length;useDetected.classList.toggle('hidden',!canUse);if(canUse)useDetected.textContent='Play with '+detectedCount+(detectedCount===1?' detected player':' detected players');}
   const enough=detected.length===slots.length;
   enrollmentFrames=enough?enrollmentFrames+1:0;
   if(!enough||enrollmentFrames<3){
     if(state==='setup'&&$('#setupGuide'))$('#setupGuide').textContent=detected.length>slots.length?'Only the '+slots.length+' players should be in view during registration. Others can step in after that.':'Recognising '+Math.min(detected.length,slots.length)+' of '+slots.length+' bodies. Stand comfortably anywhere.';
     document.querySelectorAll('#statusDots i').forEach((dot,i)=>dot.classList.toggle('on',enough&&i<detected.length));return;
   }
   // Initial labels are assigned once. Every subsequent match is independent
   // of left/right order. The full body signature is retained for this session.
   const initial=detected.slice().sort((a,b)=>a.x-b.x);
   for(let i=0;i<slots.length;i++){updateTrack(slots[i],initial[i],now);slots[i].shoulderY=initial[i].shoulderY;slots[i].controlReady=true;slots[i].resumeFrames=2;}
   registered=true;$('#useDetectedPlayers')?.classList.add('hidden');
   if(state==='setup'&&$('#setupGuide')){$('#setupGuide').textContent='Bodies recognised! Check the colored P1–P4 labels, choose heroes, then move anywhere.';$('#beginMotion').disabled=false;$('#resetTracking').classList.remove('hidden');}
 }else{
   const {pairs,margins}=matchTracks(slots,detected,now);
   for(let i=0;i<slots.length;i++){
     const s=slots[i],j=pairs[i],p=players[i];
     if(j<0){stopPlayerTracking(p,s);continue;}
     const d=detected[j];
     // Reacquire confidently for two consecutive observations before sending
     // gestures. Uncertain or missing bodies never control another avatar.
     if(!s.controlReady){
       updateTrack(s,d,now,false);s.shoulderY=d.shoulderY;s.resumeFrames=(s.resumeFrames||0)+1;
       if(s.resumeFrames<2){if(p)p.trackingMissing=true;continue;}
       resetGestures(s,d,now);s.controlReady=true;
     }else{updateTrack(s,d,now,margins[i]>.20);s.shoulderY=d.shoulderY;}
     const gesture=motionGesture(s,d,now,settings.position==='standing');
     if(p){p.trackingMissing=false;p.cameraDir=gesture.direction;p.cameraSpeed=gesture.walkStrength;p.cameraDuck=gesture.duck;p.motionAt=performance.now()}
     if(gesture.jump&&!gesture.duck&&!paused)triggerSlot(i,now);
     if(gesture.kick&&state==='playing'&&!gesture.jump&&!gesture.duck&&!paused)kick(i);
   }
 }
 cameraLabels();
 const count=slots.filter(s=>s.present&&s.controlReady).length;
 if(state==='setup'){
   document.querySelectorAll('#statusDots i').forEach((d,i)=>d.classList.toggle('on',slots[i]?.present&&slots[i]?.controlReady));$('#beginMotion').disabled=count!==slots.length;
   if(registered)$('#setupGuide').textContent=count===slots.length?'All player IDs locked. Pick a hero using the colored labels.':'Waiting for '+(slots.length-count)+' registered body/bodies. Keep players visible — their IDs are retained.';
 }
 if(state==='playing'){
   if(count===0){if(!missSince)missSince=now;if(now-missSince>1400&&!paused&&!autoHold){autoHold=true;say('Waiting for registered bodies — move into view',10000)}}
   else{if(autoHold)say('Players found — same heroes!',1200);autoHold=false;missSince=0;}
 }
}
function motionTick(now){
 if(!stream||!motionReady||motionMode!=='pose'||!poseModel||!['setup','playing'].includes(state)||document.hidden||now-lastDetect<100)return;
 if(video.readyState<2||video.currentTime===lastVideo){if(lastFrameAt&&now-lastFrameAt>9000)trackingFailed(new Error('Camera frame stream stalled'));return;}
 lastFrameAt=now;lastDetect=now;lastVideo=video.currentTime;try{detectPose(now)}catch(e){trackingFailed(e)}
}
$('#trackingToggle').onclick=()=>{const box=$('#cameraBox');box.classList.toggle('hidden');cameraLabels();};
