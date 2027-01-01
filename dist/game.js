import {teamPairs} from './family-motion.js?v=69'
import {cameraAssist} from './camera-assist.js?v=41';
import {faceSignal,faceControl,resetFaceActions} from './face-controls.js?v=42';
import {SPORTS,sportLevelForGame,sportNames,loadSport,sportTutorial} from './games/hub.js?v=69';
import {calmScenery} from './scenery.js?v=35';
import {coopZoomForPlayers,blasterCameraZoom,coopView,singleCameraStep,coopCameraStep,coopSpreadFactor} from './co-op-camera.js?v=41';
import {heroBaseScale,heroGeometryScale} from './hero-scale.js?v=32';
import {ACTION_HERO_IDS,actionPoseSlot,actionEnemySlot,blasterVisualPose,actionExtraSlot,actionRobotArt} from './action-art.js?v=34';
import {universalBodyGesture,resetUniversal} from './universal-gestures.js?v=69';
import {BLASTER_LEVELS,BLASTER_LENGTHS,BLASTER_NAMES,BLASTER_THEME,blasterDifficulty,WEAPONS,bossPhase,buildBlasterWorld,damageRobot,canFinishBlaster,robotGeometry,robotCenter,chooseBlasterAngle,blasterVelocity,blasterEnemyMotion,claimBlasterCapsule} from './blaster.js?v=41';
import {matchTracks,updateTrack,motionGesture,resetGestures,inferenceDelay,cameraCaptureConstraints,physicsSteps,handSignal,handControl} from './tracking.js?v=40';
const $=s=>document.querySelector(s);
const canvas=$('#world'),ctx=canvas.getContext('2d',{alpha:false});
const settings={level:'meadow',players:1,mode:'touch',cameraType:'pose',faceBlink:'off',difficulty:'family',speed:'slow',position:'standing',tvSteering:'easy',autoRun:'on',autoFire:'on',game:'platform',tvView:'on',avatars:[16,17,12,4]};
const palette=['#2588df','#8b5bd2','#38a751','#e35e93'];
let touchSelection=null,touchOrder=0;const touchInputs=new Map();
const names=['Blue explorer','Purple adventurer','Green adventurer','Pink adventurer','Nova — Star Princess','Rio — Adventure Hero','Bubbles — Jelly Buddy','Pip — Penguin','Buzz — Bee','Bolt — Beetle','Piper — Plumber','Brik — Block Plumber','Minty — Triceratops','Pebble — Stegosaurus','Milo — Plumber Hero','Sunny — Yellow Repair Hero','Milo — Straw Hat Plumber','Lina — Green Adventurer','Shell Scout — Turtle Ninja','Silk Spark — Web Hero','Amira — Royal Detective','Miko — Mongoose Buddy','Chiko — Mongoose Buddy','Bloo — Blue Puppy','Luma Beat — K-pop dancer','Sora Tempo — K-pop dancer','Kai Pulse — K-pop dancer','Atlas Spark — Armored hero','Granite Grove — Mighty guardian','Zephyr Star — Cosmic hero','Nari Nova — K-pop dancer','Frosty Puff — Snowman','Bolt Buddy — Helper robot','Night Glider — Sky detective','Beacon Shield — Sun defender','Fern Snail — Meadow buddy','Snow Puff — Ice buddy','Drummer — Holiday toy','Coral Snap — Coral crab','Ember Pebble — Lava buddy','Royal Guard — Palace knight','Tropic Stripe — Jungle chameleon','Gummy Swirl — Candy buddy','Sun Scarab — Desert beetle','Savanna Scout — Safari pup','Rover Dot — Space robot','Mooncap — Magic mushroom','Crystal Wing — Crystal bat','Tiki Toucan — Jungle bird','Candy Float — Balloon buddy','Orbit Drone — Space drone','Snow Guardian — Giant snowman','Robot Guardian — Giant robot','Bunny Buddy — Rabbit','Fox Buddy — Fox','Reindeer Buddy — Reindeer','Penguin Buddy — Penguin','Eira Frost — Ice mage','Mira Tide — Island explorer','Soleil Glow — Sun mage','Rowan Archer — Forest archer','Coral Belle — Ocean adventurer','Rosalie — Rose knight','Luna Bloom — Garden mage','Crystal Dawn — Crystal princess','Zayn Sky — Sky explorer','Leo Golden — Lion guardian','Titan Vale — Mountain hero','Robo Max — Rocket robot','Orion Solar — Sun defender','Dash Volt — Lightning racer','Corin Tideguard — Ocean protector','Jade Prism — Prism hero','Amber Sunweave — Hair magic heroine','Thread Hopper — Web hero','Rexy Thunder — T-rex buddy','Pippa Skywing — Flying dinosaur','Rook Ember — Pulse Ranger','Vela Storm — Arc Sentinel','Jett Verdant — Jungle Vanguard','Kira Nova — Solar Striker'];
const getAvatar=i=>settings.avatars[i]??i;
const campaignAvatars={platform:[16,17,12,4],blaster:ACTION_HERO_IDS.slice(),kart:[16,17,12,4],bowling:[16,17,12,4],soccer:[16,17,12,4]};
const ASSET={}; const sprites={};
const isWinter=()=>settings.level==='winter';
const isChristmas=()=>settings.level==='christmas';
const isSnow=()=>isWinter()||isChristmas();
const isWater=()=>settings.level==='water'&&!tunnelActive;const isFire=()=>settings.level==='fire'&&!tunnelActive;
const levelNames={meadow:'Birthday Meadow',winter:'Snow Wonderland',christmas:'Christmas Village',water:'Coral Coast',fire:'Lava Workshop',palace:'Enchanted Palace',jungle:'Jungle Treehouses',candy:'Candy Carnival',race:'Toy Car Speedway',desert:'Golden Lantern Desert',safari:'Sunset Safari',space:'Starship Station',magic:'Moonlight Magic Grove',dino:'Dino Valley'};
const isFantasy=()=>!tunnelActive&&['palace','jungle','candy','race','desert','safari','space','magic','dino'].includes(settings.level);
const isRace=()=>isFantasy()&&settings.level==='race';
const isSpace=()=>isFantasy()&&settings.level==='space';
const levelLengths={meadow:17600,winter:11840,christmas:10240,water:10080,fire:11040,palace:9000,jungle:8800,candy:9200,race:9800,desert:8700,safari:8600,space:8800,magic:8900,dino:8600};
const themes=Object.keys(levelNames);
Object.assign(levelNames,BLASTER_NAMES,sportNames);Object.assign(levelLengths,BLASTER_LENGTHS,Object.fromEntries(Object.keys(SPORTS).map(k=>[k,1000])));
const isSport=()=>!!SPORTS[settings.level];
let sportModule=null,sportSession=null,sportStatusKey='',sportAsset=null,sportHudAt=-1;
const isBlaster=()=>BLASTER_LEVELS.includes(settings.level);
let tutorialRemaining=0,tutorialLabel='',tutorialWallAt=0,tutorialWasReady=false,nextLevelTimer=null,arcadeShots=[],enemyShots=[],blasterHudAt=-1;
const themedSprites=()=>tunnelActive?sprites.winter:isWater()?sprites.water:isFire()?sprites.fire:isChristmas()?sprites.christmas:isWinter()?sprites.winter:null;
const foodNames=['Apple','Cupcake','Gingerbread cookie','Banana'];
let W=1600,H=810,scale=1,dpr=1,viewScale=1;
let cameraZoom=1,drawW=W,drawH=H,drawGround=665;
const visibleWorldWidth=()=>W/cameraZoom;
let state='menu',paused=false,elapsed=0,cameraX=0,score=0,players=[],objects=[],confetti=[],snowballs=[],noticeTO,gameTime=0;
let ground=665,worldEnd=17600,checkpoint=0,levelPhase='meadow',tunnelActive=false,tunnelFlash=0,tunnelUntil=0,caveBlend=0,boostTimer=0;
let surfaceSnapshot=null,bursts=[];
let speed=190,muted=false,last=performance.now(),audio;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),lerp=(a,b,t)=>a+(b-a)*t;
// Match the actual visible iPhone/Safari viewport, including orientation and
// toolbar changes, without a fixed 16:9 letterbox or a stretched game image.
const isMobileSafari=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
let cameraUiReady=false;
function resize(){
 const vv=window.visualViewport;
 const w0=vv?.width||innerWidth,h0=vv?.height||innerHeight;
 if(w0<1||h0<1)return;
 document.documentElement.style.setProperty('--game-width',w0+'px');
 document.documentElement.style.setProperty('--game-height',h0+'px');
 const rect=canvas.getBoundingClientRect(),w=rect.width||w0,h=rect.height||h0;
 dpr=Math.min(devicePixelRatio||1,isMobileSafari?(settings.mode==='camera'?1.25:1.5):2);
 const bw=Math.max(1,Math.round(w*dpr)),bh=Math.max(1,Math.round(h*dpr));
 if(canvas.width!==bw)canvas.width=bw;if(canvas.height!==bh)canvas.height=bh;
 // Fill the available height in both orientations. The horizontal camera
 // field of view adapts to the viewport; the ground never leaves a blank band.
 scale=h/H;
 W=w/scale;
 if(cameraUiReady&&state!=='menu'&&isBlaster())cameraZoom=blasterCameraZoom(settings.players,W);
 viewScale=Math.min(1,Math.max(.72,W/1000));
 // The initial resize runs before camera state is initialized.
 if(cameraUiReady&&state!=='menu')cameraLabels();
}
let resizeTimer=null;
function scheduleResize(){resize();clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,160);requestAnimationFrame(resize);}
addEventListener('resize',scheduleResize);window.visualViewport?.addEventListener('resize',scheduleResize);
addEventListener('orientationchange',scheduleResize);
resize();
if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
function image(name){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>{ASSET[name]=i;resolve(i)};i.onerror=()=>reject(new Error('Cannot load '+name));i.src='assets/'+name+((name==='family-sprite'||['palace-landscape','jungle-landscape','candy-landscape','race-landscape','toy-cars','pop-duo','pop-tech','cosmic-giant','nari-nova','desert-landscape','safari-landscape','space-landscape','magic-landscape','world-creatures','snow-robo','night-shield','atlas-warm','world-surfaces-a','world-surfaces-b','fantasy-girls-a','fantasy-girls-b','adventure-boys-a','adventure-boys-b','extra-heroes','dino-landscape','toy-rides','blaster-squad-a','blaster-squad-b','blaster-robot-art','blaster-world-art','blaster-props-art','blaster-worlds-2','blaster-reinforcements','blaster-action-poses','blaster-machines'].includes(name))?'.webp':'.png')})}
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
// The atlases have deliberately spaced rows; cut between silhouettes before trimming.
function surfaceAtlas(im,cuts){
 return cuts.slice(0,-1).map((a,i)=>{const row=document.createElement('canvas');row.width=im.width;
 const y=Math.round(a*im.height);row.height=Math.round(cuts[i+1]*im.height)-y;
 row.getContext('2d').drawImage(im,0,y,im.width,row.height,0,0,row.width,row.height);
 return sliceAtlas(row,1,3,0,false,false);});
}
function initWorldSurfaces(){
 const rows=[...surfaceAtlas(ASSET['world-surfaces-a'],[0,.31,.53,.76,1]),...surfaceAtlas(ASSET['world-surfaces-b'],[0,.27,.53,.76,1])];
 sprites.worldSurfaces=Object.fromEntries(['palace','jungle','candy','race','desert','safari','space','magic'].map((key,i)=>[key,rows[i]]));sprites.worldSurfaces.dino=[sprites.worldSurfaces.safari[0],sprites.worldSurfaces.jungle[1],sprites.worldSurfaces.jungle[2]];
}
function fantasySurface(level,kind){return sprites.worldSurfaces?.[level]?.[kind==='ground'?2:kind==='cloud'?1:0]}
function drawFantasyPlatform(o,x){
 const key=settings.level;
 let kind=o.type;
 if(key==='space')kind=ground-o.y>250?'cloud':'platform';
 if(key==='race'||key==='safari')kind=ground-o.y>180?'cloud':'platform';
 const im=fantasySurface(key,kind);if(!im)return false;
 const h=clamp(o.w*im.height/im.width,43,83);
 const top=({palace:[.20,.01],jungle:[.18,.17],candy:[.04,.04],race:[.11,.09],desert:[.36,.02],safari:[.13,.03],space:[.09,.12],magic:[.15,.11],dino:[.13,.17]})[key][kind==='cloud'?1:0];
 // Trimmed silhouettes have different ornaments above their walkable edge.
 // Line up the actual flat top with the unchanged collision coordinate.
 sprite(im,x-o.w/2,o.y-h*top,o.w,h);return true;
}
function mirrorCreature(im){const a=document.createElement('canvas');a.width=im.width;a.height=im.height;const c=a.getContext('2d');c.translate(a.width,0);c.scale(-1,1);c.drawImage(im,0,0);return a;}
function partyPiece(img,from,to){
 const a=document.createElement('canvas');a.width=img.width;
 const y=Math.round(img.height*from),h=Math.round(img.height*to)-y;a.height=h;
 a.getContext('2d').drawImage(img,0,y,img.width,h,0,0,img.width,h);
 return sliceAtlas(a,1,1,0,false,false)[0];
}
function cropActionCell(im,row,col,rows,cols,inset=2){
 const x0=Math.round(col*im.width/cols)+inset,y0=Math.round(row*im.height/rows)+inset,x1=Math.round((col+1)*im.width/cols)-inset,y1=Math.round((row+1)*im.height/rows)-inset;
 const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;c.getContext('2d').drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);return c;
}
function initActionArt(){
 sprites.actionHeroes=['blaster-squad-a','blaster-squad-b'].flatMap(key=>sliceAtlas(ASSET[key],4,4,1,true,false));
 sprites.actionEnemies=sliceAtlas(ASSET['blaster-robot-art'],3,3,1,true,false);
 sprites.actionProps=sliceAtlas(ASSET['blaster-props-art'],3,4,1,true,false);
 const im=ASSET['blaster-world-art'];
 sprites.actionLandscapes=[cropActionCell(im,0,0,2,2),cropActionCell(im,0,1,2,2)];
 sprites.actionStations=[0,1].map(col=>sliceAtlas(cropActionCell(im,1,col,2,2,3),1,1,0,true,true)[0]);
 const extra=ASSET['blaster-worlds-2'];
 sprites.actionLandscapes.push(cropActionCell(extra,0,0,2,2),cropActionCell(extra,0,1,2,2));
 sprites.actionStations.push(...[0,1].map(col=>sliceAtlas(cropActionCell(extra,1,col,2,2,3),1,1,0,true,true)[0]));
 sprites.reinforcements=sliceAtlas(ASSET['blaster-reinforcements'],3,3,1,true,false);
 sprites.actionExtras=sliceAtlas(ASSET['blaster-action-poses'],4,2,1,true,false);
 sprites.actionMachines=sliceAtlas(ASSET['blaster-machines'],2,2,4,true,true);
 // Recolor the walkable metal modules once to match the orbital violet palette.
 sprites.orbitalProps=[8,10].map(i=>{const im=sprites.actionProps[i],c=document.createElement('canvas');c.width=im.width;c.height=im.height;const c2=c.getContext('2d');c2.filter='hue-rotate(220deg) saturate(1.12)';c2.drawImage(im,0,0);return c;});
 // Remove large, enclosed white background openings in the station cutouts.
 for(const c of sprites.actionStations){const a=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height,im=a.getImageData(0,0,w,h),data=im.data,n=w*h,seen=new Uint8Array(n),q=new Int32Array(n);
  for(let k=0;k<n;k++){if(seen[k])continue;let head=0,tail=0;const visit=v=>{if(v<0||v>=n||seen[v])return;seen[v]=1;const z=v*4,lo=Math.min(data[z],data[z+1],data[z+2]),hi=Math.max(data[z],data[z+1],data[z+2]);if(data[z+3]>180&&lo>225&&hi-lo<25)q[tail++]=v;};visit(k);while(head<tail){const z=q[head++],x=z%w;if(x>0)visit(z-1);if(x<w-1)visit(z+1);visit(z-w);visit(z+w);}if(tail>n*.003)for(let i=0;i<tail;i++)data[q[i]*4+3]=0;}a.putImageData(im,0,0);
 }

}
const actionAnchorCache=new Map();
function actionAnchors(im,aim=false){
 if(actionAnchorCache.has(im))return actionAnchorCache.get(im);
 const {width:w,height:h}=im,data=im.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
 let n=0,sum=0;for(let y=Math.floor(h*.66);y<h*.93;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>200){sum+=x;n++;}
 const anchor=n?sum/n:w*.5;let muzzleX=w*.75,muzzleY=h*.40,best=-Infinity;
 for(let y=Math.floor(h*(aim?.01:.22));y<h*(aim?.47:.63);y++)for(let x=Math.floor(anchor);x<w;x++)if(data[(y*w+x)*4+3]>200){const score=x-Math.abs(y-h*(aim?.18:.42))*.24;if(score>best){best=score;muzzleX=x;muzzleY=y;}}
 const a={anchor,muzzleX,muzzleY};actionAnchorCache.set(im,a);return a;
}
function drawActionHero(p,av,pose,phase,hh){
 const im=avatarSprite(av,pose,Math.floor(phase*2)),a=actionAnchors(im,pose==='aim'),factor=hh/im.height;
 // The lower body defines the anchor, avoiding a horizontal jump when the
 // rifle extends out of the sprite during shooting.
 const bob=pose==='run'||pose==='crouchRun'?-.024*hh*Math.abs(Math.sin(phase*Math.PI*2)):0;
 sprite(im,-a.anchor*factor,-hh+bob,im.width*factor,hh);
 p.weaponGrip={face:p.face||1,x:(a.muzzleX-a.anchor)*factor,y:-hh+a.muzzleY*factor+bob};
}
const loaded=Promise.all(['terrain','creatures','powers','heroes','cake','plane','new-heroes','walk','blocks','plumber-dinos','milo-brik','sunny','family-sprite','family-duck','family-walk','winter-landscape','winter-props','winter-party','christmas-landscape','christmas-props','bird-food','hero-action','hero-palace','hero-buddies','bonus-cavern','giants','dynamic','water-landscape','fire-landscape','element-props','palace-landscape','jungle-landscape','candy-landscape','race-landscape','toy-cars','pop-duo','pop-tech','cosmic-giant','nari-nova','desert-landscape','safari-landscape','space-landscape','magic-landscape','world-creatures','snow-robo','night-shield','atlas-warm','world-surfaces-a','world-surfaces-b','fantasy-girls-a','fantasy-girls-b','adventure-boys-a','adventure-boys-b','extra-heroes','dino-landscape','toy-rides','blaster-squad-a','blaster-squad-b','blaster-robot-art','blaster-world-art','blaster-props-art','blaster-worlds-2','blaster-reinforcements','blaster-action-poses','blaster-machines'].map(image)).then(()=>{sprites.cars=sliceAtlas(ASSET['toy-cars'],2,2,0,true);sprites.terrain=sliceAtlas(ASSET.terrain,4,4);sprites.creatures=sliceAtlas(ASSET.creatures,3,4);sprites.powers=sliceAtlas(ASSET.powers,4,4);sprites.heroes=sliceAtlas(ASSET.heroes,4,4);sprites.newHeroes=sliceAtlas(ASSET['new-heroes'],2,8);sprites.walk=sliceAtlas(ASSET.walk,4,4);sprites.blocks=sliceAtlas(ASSET.blocks,2,4,17);sprites.plumberDinos=sliceAtlas(ASSET['plumber-dinos'],4,6,0,true);sprites.miloBrik=sliceAtlas(ASSET['milo-brik'],2,8,0,true);sprites.sunny=sliceAtlas(ASSET.sunny,2,4,0,true);sprites.family=sliceAtlas(ASSET['family-sprite'],2,8,0,true,true);sprites.familyDuck=sliceAtlas(ASSET['family-duck'],2,2,0,true,true);sprites.familyWalk=sliceAtlas(ASSET['family-walk'],2,8,0,true,true);sprites.winter=sliceAtlas(ASSET['winter-props'],3,4,0,true,false);sprites.winterParty=[partyPiece(ASSET['winter-party'],0,.355),partyPiece(ASSET['winter-party'],.355,1)];sprites.christmas=sliceAtlas(ASSET['christmas-props'],3,4,0,true,false);sprites.bird=sliceAtlas(ASSET['bird-food'],2,6,0,true,false,true).slice(0,6);sprites.food=sliceAtlas(ASSET['bird-food'],2,6,0,true,false).slice(6);sprites.guestHeroes=['hero-action','hero-palace','hero-buddies'].flatMap(key=>sliceAtlas(ASSET[key],2,8,0,true,false));sprites.guestHeroes.push(...['pop-duo','pop-tech','cosmic-giant'].flatMap(key=>sliceAtlas(ASSET[key],4,4,0,true,false)));sprites.guestHeroes.push(...sliceAtlas(ASSET['nari-nova'],2,4,0,true,false));sprites.guestHeroes.push(...['snow-robo','night-shield'].flatMap(key=>sliceAtlas(ASSET[key],4,4,0,true,false)));sprites.guestHeroes.splice((27-18)*8,8,...sliceAtlas(ASSET['atlas-warm'],2,4,0,true,false));sprites.worldCreatures=sliceAtlas(ASSET['world-creatures'],4,4,0,true,false).map(mirrorCreature);sprites.giants=sliceAtlas(ASSET.giants,2,4,0,true,false);sprites.dynamic=sliceAtlas(ASSET.dynamic,2,4,0,true,false);const elements=sliceAtlas(ASSET['element-props'],4,4,0,true,false);sprites.water=[...elements.slice(0,8),sprites.dynamic[3],sprites.dynamic[0],sprites.dynamic[1],sprites.winter[11]];sprites.fire=[...elements.slice(8,16),sprites.dynamic[1],sprites.dynamic[2],sprites.dynamic[0],sprites.christmas[11]];initWorldSurfaces();showMedals();sprites.storyHeroes=['fantasy-girls-a','fantasy-girls-b','adventure-boys-a','adventure-boys-b','extra-heroes'].flatMap(key=>sliceAtlas(ASSET[key],4,4,0,true,false));sprites.rides=sliceAtlas(ASSET['toy-rides'],2,3,0,true,false);initActionArt();renderHeroChoices();$('#play').disabled=false;updateLobby()}).catch(e=>{$('#play').textContent='Artwork unavailable — reload';console.error(e)});
$('#play').disabled=true;$('#play').textContent='Loading…';loaded.then(()=>{if(sprites.heroes)updateLobby()});
function say(s,ms=2300){clearTimeout(noticeTO);$('#notice').textContent=s;$('#notice').classList.remove('hidden');noticeTO=setTimeout(()=>$('#notice').classList.add('hidden'),ms)}
function sound(freq=650,dur=.1,type='sine'){if(muted)return;try{audio ||=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*1.3,audio.currentTime+dur);g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}catch{}}
function sprite(im,x,y,w,h,alpha=1){if(!im)return;ctx.globalAlpha=alpha;ctx.drawImage(im,x,y,w,h);ctx.globalAlpha=1}
function sized(im,x,y,h,alpha=1){if(!im)return;const w=h*im.width/im.height;sprite(im,x-w/2,y-h,w,h,alpha)}
function rand(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
function avatarSprite(id,kind='idle',frame=0){if(id>=77){if(kind==='aim'||kind==='crouchRun')return sprites.actionExtras[actionExtraSlot(id,kind)]||sprites.actionHeroes[(id-77)*8];return sprites.actionHeroes[actionPoseSlot(id,kind,frame)]||sprites.actionHeroes[(id-77)*8]}if(id>=57){const off=(id-57)*4;return sprites.storyHeroes[off+(kind==='run'?1+frame%2:kind==='idle'?0:3)]||sprites.storyHeroes[off]}if(id>=53)return sprites.dynamic[id-53];if(id>=51)return sprites.giants[(id-51)*4+(kind==='kick'?2:kind==='run'?frame%2:0)];if(id>=35)return sprites.worldCreatures[id-35];if(id>=18){const off=(id-18)*8;return sprites.guestHeroes[off+(kind==='run'?1+frame%4:kind==='jump'||kind==='win'?5:kind==='fall'?5:kind==='kick'?7:0)]||sprites.guestHeroes[off]}if((id===16||id===17)&&kind==='run'&&sprites.familyWalk)return sprites.familyWalk[(id-16)*8+frame%8];if(id===16||id===17){const off=(id-16)*8;return sprites.family[off+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0)]}if(id===15)return sprites.sunny[kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0];if(id===14||id===11){const offset=id===14?0:8;return sprites.miloBrik[offset+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:kind==='kick'?6:kind==='win'?7:0)]}if(kind==='kick')kind='fall';if(id>=10){const offset=(id-10)*6;return sprites.plumberDinos[offset+(kind==='run'?[1,2,3,2][frame%4]:kind==='jump'?4:kind==='fall'?5:0)]}if(id>=6){return sprites.creatures[id===6?(kind==='jump'||kind==='fall'?2:kind==='run'?frame%2:kind==='win'?3:0):id===7?9:id===8?8:4]}if(id>=4){const off=(id-4)*8;return sprites.newHeroes[off+(kind==='run'?1+frame%4:kind==='jump'?5:kind==='fall'?6:kind==='win'?7:0)]}return kind==='run'?sprites.walk[id*4+frame%4]:sprites.heroes[id*4+(kind==='jump'||kind==='fall'?2:kind==='win'?3:0)]}
// Crouch artwork is a different pose, never a vertically squeezed standing sprite.
function crouchSprite(id,deep){
 if(id>=77)return avatarSprite(id,'crouch');
 if(id>=35)return avatarSprite(id);
 if(id>=18)return deep?sprites.guestHeroes[(id-18)*8+6]:avatarSprite(id);
 if(id===16||id===17)return sprites.familyDuck[(id-16)*2+(deep?0:1)];
 if(id===6)return sprites.creatures[1];
 return avatarSprite(id,deep?'fall':'run',0);
}
function crouchHeight(id,amount){
 if(id>=77)return .72;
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
 const quick=$('#actionGirlPicks');if(quick){quick.classList.toggle('hidden',!isBlaster());if(isBlaster())quick.innerHTML=[78,80].map(id=>'<button type="button" data-quick-girl="'+id+'" aria-pressed="'+(getAvatar(0)===id)+'" title="Choose '+heroLabel(id).name+' for Player 1"><img src="'+heroThumbnail(id)+'" alt="">'+heroLabel(id).name+'</button>').join('');}
 el.innerHTML=Array.from({length:settings.players},(_,i)=>{
   const id=getAvatar(i),label=heroLabel(id),src=heroThumbnail(id);
   return '<button type="button" class="lobby-hero" data-edit-hero="'+i+'" style="--hero-color:'+palette[i]+'" aria-label="Change Player '+(i+1)+' character, '+names[id]+'"><span class="lobby-hero-tag">P'+(i+1)+'</span>'+(src?'<img src="'+src+'" alt="">':'<span style="height:75px"></span>')+'<span class="lobby-hero-name">'+label.name+'</span><span class="lobby-hero-change">Change</span></button>';
 }).join('');
}
const handsMode=()=>settings.mode==='camera'&&settings.cameraType==='hands';
const faceMode=()=>settings.mode==='camera'&&settings.cameraType==='face';
const closeupMode=()=>handsMode()||faceMode();
const tvEasyMode=()=>settings.mode==='camera'&&!closeupMode()&&settings.position==='standing'&&settings.tvSteering==='easy';
const cameraInstructions=()=>faceMode()?'Tilt head left/right · Tap screen: '+(isSport()?SPORTS[settings.level].action:'jump')+' · Raise eyebrows: power'+(settings.faceBlink==='on'?' · Double blink: power':'')+(isBlaster()?' · Auto-fire':'')+(settings.autoRun==='on'&&!isSport()?' · Auto-walk':''):isSport()?(handsMode()?'Back of hand / palm: aim · Flick / 3 fingers: '+SPORTS[settings.level].action:'Lean to steer or aim · Hands up / reach: '+SPORTS[settings.level].action+' · Arms wide: power · Cross arms: pause'):handsMode()?'Back of hand: forward · Palm: back · Flick: jump · V: leap · 3 fingers: shoot · ✊ Duck':(settings.position==='standing'?'Hop or raise both hands':'Raise both hands')+' to jump · Lean to steer · Reach: attack · Arms wide: special · Bend: duck · Cross arms: pause';
function setControlMode(choice){
 settings.mode=['hands','face','camera'].includes(choice)?'camera':choice;
 settings.cameraType=choice==='hands'?'hands':choice==='face'?'face':'pose';
 settings.tvView=choice==='camera'?'on':'off';
 if(choice==='hands'||choice==='face'){settings.players=1;}
 syncModeChoices();renderHeroChoices();updateLobby();
 if(settings.mode==='camera')warmTrackingRuntime();
}
function syncModeChoices(){
 const choice=faceMode()?'face':handsMode()?'hands':settings.mode;
 for(const b of document.querySelectorAll('[data-group="mode"] button')){const on=b.dataset.value===choice;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))}
 for(const b of document.querySelectorAll('[data-group="players"] button')){const on=Number(b.dataset.value)===settings.players;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));b.disabled=closeupMode()&&b.dataset.value!=='1'}
}
function updateLobby(){
 const summary=$('#lobbySummary'),play=$('#play');
 syncTVView();syncModeChoices();
 for(const row of document.querySelectorAll('.auto-row:not(#autoFireRow)'))row.classList.toggle('hidden',row.id==='faceBlinkRow'?!faceMode():row.id==='difficultyRow'?!isBlaster():handsMode()||isSport());
 if(summary)summary.textContent=settings.players+(settings.players===1?' player':' players')+' · '+(faceMode()?'Face controls · Beta':handsMode()?'Phone hands':settings.mode==='camera'?(settings.position==='standing'?(settings.autoRun==='on'?'TV auto-walk':'TV manual lean'):'TV couch'):'Touch')+(settings.autoRun==='on'&&!tvEasyMode()&&!handsMode()&&!isSport()?' · Auto-run':'');
 if($('#autoFireRow'))$('#autoFireRow').classList.toggle('hidden',!isBlaster()||faceMode());
 if($('#modeHelp'))$('#modeHelp').textContent=faceMode()?'Solo close-up · '+cameraInstructions()+'. Single blinks are ignored. Double-blink power is optional.':isSport()?SPORTS[settings.level].goal+' · '+(settings.mode==='camera'?cameraInstructions():'Use arrows and '+SPORTS[settings.level].action+' button.'):handsMode()?'Right hand: back of hand forward · palm backward · flick jump · V leap · 3 fingers shoot · fist duck · sideways stop':settings.mode==='camera'?(settings.position==='standing'?'Hop or raise both hands':'Raise both hands')+' to jump · Lean to steer · Reach: attack · Arms wide: power · Bend: duck · Cross arms: pause':'Use on-screen buttons.';
 if(play&&sprites.heroes&&!play.disabled)play.textContent='Play '+levelNames[settings.level];
}
function syncTVView(){
 document.body.classList.toggle('tvView',settings.tvView==='on');
 document.body.classList.toggle('cameraPlaying',['setup','playing'].includes(state)&&settings.mode==='camera');
 document.body.classList.toggle('cameraSetup',state==='setup');
 document.body.classList.toggle('handPlaying',state==='playing'&&handsMode());
 document.body.classList.toggle('facePlaying',state==='playing'&&faceMode());
 const faceJumpButton=$('#faceJump');if(faceJumpButton)faceJumpButton.textContent=isSport()?SPORTS[settings.level].action:'Jump';
 document.body.classList.toggle('tvEasyPlaying',state==='playing'&&tvEasyMode());
 for(const b of document.querySelectorAll('[data-group="tvView"] button')){
  b.classList.toggle('selected',b.dataset.value===settings.tvView);
  b.setAttribute('aria-pressed',String(b.dataset.value===settings.tvView));
 }
 if($('#pauseTV'))$('#pauseTV').textContent='TV view: '+(settings.tvView==='on'?'On':'Off');
}
let screenLock=null,screenLockPending=false;
async function keepAwake(){
 if(state!=='playing'||(settings.tvView!=='on'&&settings.mode!=='camera')||document.hidden||!navigator.wakeLock||screenLock||screenLockPending)return;
 screenLockPending=true;
 try{const lock=await navigator.wakeLock.request('screen');if(state!=='playing'||(settings.tvView!=='on'&&settings.mode!=='camera')||document.hidden){await lock.release();return}screenLock=lock;lock.addEventListener('release',()=>{if(screenLock===lock)screenLock=null})}catch{}finally{screenLockPending=false}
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
const rosterGroups=[
 ['Action squad',[78,80,77,79]],
 ['Fantasy girls',[57,58,59,60,61,62,63,64,73]],
 ['Adventure boys',[65,66,67,68]],
 ['Superheroes',[69,70,71,72,74,27,28,29,33,34,18,19]],
 ['Dinosaurs',[75,76,12,13]],
 ['K-pop stars',[24,25,30,26]],
 ['Snowman & robot',[31,32,51,52]],
 ['World creatures',Array.from({length:16},(_,id)=>35+id).concat([53,54,55,56])],
 ['Classic adventurers',Array.from({length:24},(_,id)=>id).filter(id=>![12,13,18,19].includes(id))]
];
const rosterTabs=['Action squad','Action girls','New heroes','Fantasy girls','Adventure boys','Superheroes','Dinosaurs','K-pop stars','Snowman & robot','World creatures','Classic adventurers','All'];
let rosterFilter='New heroes';
function renderRoster(){
 const i=editedHero;
 const card=id=>{
  const name=names[id],v=heroLabel(id),selected=getAvatar(i)===id,a=heroAbility(id);
  return '<button type="button" class="roster-hero'+(selected?' selected':'')+'" data-choose-hero="'+id+'" aria-pressed="'+selected+'" aria-label="'+name+', '+a.name+'"><img loading="lazy" src="'+heroThumbnail(id)+'" alt=""><span class="roster-name">'+v.name+'</span><span class="roster-role" style="color:'+a.color+'">'+a.name+'</span></button>';
 };
 const groups=rosterFilter==='Action girls'?[['Action girls',[78,80]]]:rosterFilter==='All'?rosterGroups:rosterFilter==='New heroes'?rosterGroups.map(([label,ids])=>[label,ids.filter(id=>id>=57)]).filter(([,ids])=>ids.length):rosterGroups.filter(([label])=>label===rosterFilter);
 $('#rosterTabs').innerHTML=rosterTabs.map(label=>'<button type="button" class="roster-tab'+(label===rosterFilter?' selected':'')+'" aria-pressed="'+(label===rosterFilter)+'" data-roster-filter="'+label+'">'+label+'</button>').join('');
 $('#heroRoster').innerHTML=groups.map(([label,ids])=>'<h3 class="roster-group">'+label+'</h3>'+ids.map(card).join('')).join('');
 $('#heroRoster').scrollTop=0;
}
function showRoster(i){
 if(!sprites.heroes)return;editedHero=i;$('#heroModalTitle').textContent='Choose Player '+(i+1);rosterFilter=isBlaster()?'Action squad':'New heroes';renderRoster();openLobbyModal('heroModal');
}
$('#rosterTabs').addEventListener('click',e=>{const b=e.target.closest('[data-roster-filter]');if(b){rosterFilter=b.dataset.rosterFilter;renderRoster();$('#rosterTabs [aria-pressed="true"]')?.focus({preventScroll:true});}});
$('#actionGirlPicks').addEventListener('click',e=>{const b=e.target.closest('[data-quick-girl]');if(!b)return;settings.avatars[0]=Number(b.dataset.quickGirl);renderHeroChoices();});
$('#heroPicks').addEventListener('click',e=>{const b=e.target.closest('[data-edit-hero]');if(b)showRoster(Number(b.dataset.editHero))});
$('#heroRoster').addEventListener('click',e=>{const b=e.target.closest('[data-choose-hero]');if(!b)return;settings.avatars[editedHero]=Number(b.dataset.chooseHero);renderHeroChoices();closeLobbyModal('heroModal',false);$('#heroPicks [data-edit-hero="'+editedHero+'"]')?.focus()});
$('#closeHeroModal').onclick=()=>closeLobbyModal('heroModal');
$('#lobbySettings').onclick=()=>openLobbyModal('settingsModal');
$('#closeSettingsModal').onclick=$('#doneSettings').onclick=()=>closeLobbyModal('settingsModal');
$('#lobbyTV').onclick=()=>{syncFullscreen();openLobbyModal('tvModal')};
$('#closeTVModal').onclick=()=>closeLobbyModal('tvModal');
$('#tvFullscreen').onclick=toggleFullscreen;
$('#tvCamera').onclick=()=>{setControlMode('camera');closeLobbyModal('tvModal');};syncTVView();

for(const id of ['heroModal','settingsModal','tvModal'])$('#'+id).addEventListener('click',e=>{if(e.target.id===id)closeLobbyModal(id)});
addEventListener('keydown',e=>{if(state!=='menu')return;const modal=[...document.querySelectorAll('.lobby-modal')].find(m=>!m.classList.contains('hidden'));if(!modal)return;
 if(e.key==='Escape'){e.preventDefault();closeLobbyModal(modal.id)}
 if(e.key==='Tab'){const buttons=[...modal.querySelectorAll('button:not([disabled])')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
});

function world(){
  if(isFantasy())return fantasyWorld();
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
// Four distinct, friendly mini-adventures. The existing jumps, controls and
// collectible mechanics are shared. No gap can strand a young player.
function fantasyWorld(){
 const o=[],level=settings.level,first=Math.max(620,W*.38+120),race=level==='race';
 const coin=(x,z=65)=>o.push({type:'coin',x,y:ground-z});
 const star=(x,z)=>o.push({type:'star',x,y:ground-z});
 const platform=(x,z,w,type='platform')=>o.push({type,x,y:ground-z,w});
 const food=(x,z,index)=>o.push({type:'food',x,y:ground-z,index,claimed:[]});
 const power=(x,index)=>o.push({type:'power',x,y:ground-64,index,claimed:[]});
 const magic=(x,index)=>o.push({type:'magic',x,y:ground-65,index,claimed:[]});
 const spring=x=>o.push({type:'spring',x,y:ground-42,w:82,h:42,claimed:[]});
 const block=(x,z,reward=true,kind='coins',type='block')=>o.push({type,x,y:ground-z,w:68,h:68,reward,rewardKind:kind,spent:false,bump:0});
 const foe=(x,index,flying=false)=>o.push({type:'enemy',x,base:x,y:ground-(flying?112:0),index,flying,racer:race,hit:false,dodged:[],bumped:[]});
 for(let i=0,x=first;x<worldEnd-1450;i++,x+=race?1450:1280){
  food(x,58,i%4);magic(x+130,i%3);power(x+420,[7,3,2,5][i%4]);
  // An accessible ground trail plus optional higher rewards.
  for(let j=0;j<4;j++)coin(x+240+j*85);
  if(level==='palace'){
   for(const [dx,z,w] of [[220,112,270],[460,224,265],[700,336,270],[950,438,290]]){platform(x+dx,z,w,z>300?'cloud':'platform');coin(x+dx-60,z+50);coin(x+dx+60,z+50)}
   star(x+950,506);block(x+480,240,true,'grow');block(x+552,240);spring(x+190);foe(x+810,4);foe(x+1060,8,true);
  }else if(level==='jungle'){
   for(const [dx,z,w] of [[110,118,245],[350,220,270],[635,330,300],[950,240,290]]){platform(x+dx,z,w,z>200?'cloud':'platform');coin(x+dx,z+52)}
   spring(x+305);star(x+635,398);food(x+950,298,3);
   o.push({type:'animal',x:x+650,base:x+650,y:ground,index:i%4,claimed:[]});foe(x+1010,4);foe(x+1120,8,true);
  }else if(level==='candy'){
   const heights=[114,228,340,228,114];heights.forEach((z,j)=>{platform(x+150+j*210,z,240,j%2?'cloud':'platform');coin(x+150+j*210,z+52)});
   spring(x+180);star(x+570,410);for(let k=0;k<3;k++)block(x+450+k*74,245,true,k===1?'food':'coins');food(x+950,174,1);foe(x+920,5);power(x+1120,6);
  }else if(level==='race'){
   // Small ramps and a low bridge give the toy car jumps a purpose.
   magic(x+235,1);spring(x+530);platform(x+760,112,300);platform(x+1010,225,260);star(x+1010,294);
   for(let j=0;j<4;j++)coin(x+625+j*95,165);foe(x+1190,(i+1)%4);if(i%2===0)foe(x+850,(i+2)%4);block(x+365,61,false,'coins','kickbrick');
  }else if(level==='desert'){
   for(const [dx,z,w] of [[185,112,250],[400,218,260],[625,325,275],[875,218,280],[1090,112,230]]){platform(x+dx,z,w,z>230?'cloud':'platform');coin(x+dx,z+52)}
   spring(x+190);star(x+625,391);for(let k=0;k<3;k++)block(x+435+k*74,234,true,k===1?'grow':'coins');magic(x+920,2);foe(x+770,0);foe(x+1080,1,true);
  }else if(level==='safari'){
   for(const [dx,z,w] of [[120,100,295],[400,205,315],[705,310,310],[1000,200,270]]){platform(x+dx,z,w);coin(x+dx,z+55)}
   spring(x+305);star(x+705,380);o.push({type:'animal',x:x+640,base:x+640,y:ground,index:i%4,claimed:[]});food(x+1000,255,3);foe(x+860,0);foe(x+1140,1,true);
  }else if(level==='space'){
   for(const [dx,z,w] of [[115,135,245],[360,270,240],[610,405,250],[865,315,245],[1095,160,240]]){platform(x+dx,z,w,'cloud');coin(x+dx,z+58)}
   spring(x+200);star(x+610,468);power(x+960,2);magic(x+1020,2);foe(x+760,0);foe(x+1080,1,true);
  }else if(level==='dino'){
   for(const [dx,z,w] of [[105,105,285],[360,212,260],[615,310,300],[900,212,270],[1120,112,260]]){platform(x+dx,z,w,z>205?'cloud':'platform');coin(x+dx,z+52)}
   star(x+615,380);spring(x+280);food(x+900,263,3);magic(x+950,2);foe(x+755,0);foe(x+1080,1,true);
  }else if(level==='magic'){
   for(const [dx,z,w] of [[95,104,225],[315,208,225],[535,315,240],[765,412,240],[1010,250,260]]){platform(x+dx,z,w,z>230?'cloud':'platform');coin(x+dx,z+52)}
   spring(x+260);spring(x+730);star(x+765,480);block(x+535,228,true,'food');magic(x+960,0);foe(x+660,0);foe(x+1090,1,true);
  }
 }
 // Two short, jumpable break-away barriers give signature powers a
 // purpose in every fantasy world, without making ordinary kicks obsolete.
 if(!race)for(const portion of [.32,.65]){
  const center=Math.round(worldEnd*portion);
  for(let shift=0;shift<=840;shift+=60){
   const x=center+shift;if(x+128>worldEnd-1100)break;
   const clear=o.every(v=>Math.abs(v.x-(x+64))>145||v.y<ground-95||!['spring','portal','kickbrick','block','platform','cloud'].includes(v.type));
   if(!clear)continue;
   for(const v of o)if(['coin','star','food','magic','power'].includes(v.type)&&Math.abs(v.x-(x+64))<108&&v.y>ground-110)v.y-=68;
   for(let j=0;j<3;j++)block(x+j*64,64,false,'coins','kickbrick');
   break;
  }
 }
 for(let j=0;j<8;j++)coin(worldEnd-920+j*94);
 star(worldEnd-275,95);o.push({type:'gift',x:worldEnd-160,y:ground-42,index:9});
 return o.filter(v=>v.x<worldEnd-95).sort((a,b)=>a.x-b.x);
}
const worldEnemyTypes={meadow:[0,12],winter:[1,12],christmas:[2,14],water:[3,3],fire:[4,12],palace:[5,12],jungle:[6,13],candy:[7,14],desert:[8,12],safari:[9,13],space:[10,15],magic:[11,12],dino:[16,17]};
function themeEnemies(o,level,end,width,floor){
 if(level==='race'||!worldEnemyTypes[level])return o;
 const [groundType,airType]=worldEnemyTypes[level];
 for(const v of o)if(v.type==='enemy'&&!v.guardian&&!v.snowman&&!(v.flying&&level==='winter'))v.themeEnemy=v.flying?airType:groundType;
 // Add one well-spaced themed patrol per long stretch, without covering rewards,
 // portals, platforms or another enemy. Keep the screen readable for toddlers.
 for(let x=Math.max(1200,width*.6+240);x<end-950;x+=2500){
   // Search a small local window for a clear ground patrol instead of stacking
   // a new enemy on a spring or existing encounter.
   const safe=trial=>trial>Math.max(850,width*.48+180)&&trial<end-650&&!o.some(v=>{
     const dist=Math.abs(v.x-trial);
     return v.type==='enemy'?dist<195:['spring','portal','animal'].includes(v.type)?dist<115:['magic','power','food','block','kickbrick'].includes(v.type)&&Math.abs((v.y??floor)-floor)<145?dist<78:false;
   });
   const base=[0,100,-100,200,-200,300,-300,400,-400].map(d=>x+d).find(safe);
   if(base===undefined)continue;
   o.push({type:'enemy',x:base,base,y:floor,index:0,themeEnemy:groundType,hit:false,dodged:[],bumped:[]});
 }
 return o.sort((a,b)=>a.x-b.x);
}
function addAdventureFeatures(o){
 if(isFantasy())return o;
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
const adventureWorlds={
 meadow:{ride:3,rideName:'Dino buggy',pet:53,boss:'Meadow Snail King',color:'#8ae879'},
 winter:{ride:4,rideName:'Snow sled',pet:56,boss:'Snowflake Guardian',color:'#a3e8ff'},
 christmas:{ride:4,rideName:'Holiday sled',pet:55,boss:'Toy Drummer King',color:'#ffc66e'},
 water:{ride:0,rideName:'Coral submarine',pet:38,boss:'Coral Reef Guardian',color:'#6ae8ff'},
 fire:{ride:2,rideName:'Forge hover pod',pet:39,boss:'Ember Forge Guardian',color:'#ffa163'},
 palace:{ride:1,rideName:'Royal flying carpet',pet:40,boss:'Palace Royal Guard',color:'#ffe09a'},
 jungle:{ride:3,rideName:'Jungle dino buggy',pet:41,boss:'Jungle Chameleon King',color:'#81f0a0'},
 candy:{ride:5,rideName:'Candy cruiser',pet:42,boss:'Gummy Giant',color:'#ff9ad9'},
 race:{ride:6,rideName:'Turbo booster',pet:53,boss:'Speedway Champion',color:'#ffe26d'},
 desert:{ride:1,rideName:'Golden sky carpet',pet:43,boss:'Golden Scarab King',color:'#ffe275'},
 safari:{ride:3,rideName:'Safari buggy',pet:44,boss:'Savanna Guardian',color:'#ffbb78'},
 space:{ride:2,rideName:'Starship pod',pet:45,boss:'Giant Station Robot',color:'#9ee6ff'},
 magic:{ride:1,rideName:'Mystic carpet',pet:46,boss:'Moonlight Guardian',color:'#c9a7ff'},
 dino:{ride:3,rideName:'Dino rover',pet:75,boss:'Giant Rex Guardian',color:'#ffd17e'}
};
function stageChallenges(o,level,end,floor,width){
 const c=adventureWorlds[level];if(!c)return o;
 const first=Math.max(900,width*.50+220);
 const free=(center,avoid=95)=>{
  for(const d of [0,110,-110,220,-220,330,-330,450,-450,560,-560]){
   const x=Math.round(center+d);if(x<first||x>end-300)continue;
   if(!o.some(v=>Math.abs(v.x-x)<avoid&&((v.y??floor)>floor-150)&&['enemy','spring','kickbrick','block','portal','ride','pet','magic','power','food'].includes(v.type)))return x;
  }return Math.max(first,Math.min(end-350,Math.round(center)));
 };
 const rideX=free(end*.22),petX=free(end*.45);
 o.push({type:'ride',x:rideX,y:floor-52,ride:c.ride,name:c.rideName,color:c.color,claimed:[]});
 o.push({type:'pet',x:petX,y:floor-50,avatar:c.pet,name:'Rescue a buddy',color:c.color,claimed:[]});
 // Existing lower steps become gently moving, optional lifts, never a forced gap.
 for(const [i,fraction] of [.31,.63].entries()){
  const choices=o.filter(v=>['platform','cloud'].includes(v.type)&&v.w>=225&&v.y>=floor-245&&v.y<floor-96&&!v.motion).sort((a,b)=>Math.abs(a.x-end*fraction)-Math.abs(b.x-end*fraction));
  const step=choices.find(v=>!o.some(a=>a!==v&&['block','kickbrick','spring'].includes(a.type)&&Math.abs(a.x-v.x)<v.w/2+60&&Math.abs(a.y-v.y)<55));
  if(step)step.motion={x:step.x,y:step.y,ax:level==='race'||level==='jungle'||level==='safari'||level==='dino'?38:18,ay:level==='space'||level==='magic'||level==='palace'?35:20,rate:.68+i*.13,phase:i*Math.PI};
 }
 // A visible bonus gate on a raised landing means kids choose to jump in,
 // rather than getting pulled away from the main auto-run path.
 if(!['meadow','winter','christmas','water','fire','race'].includes(level)){
  const top=o.filter(v=>['platform','cloud'].includes(v.type)&&!v.motion&&v.y<floor-125&&v.y>floor-350).sort((a,b)=>Math.abs(a.x-end*.53)-Math.abs(b.x-end*.53))[0];
  if(top)o.push({type:'portal',x:top.x,y:top.y,index:8,elevated:true,done:false,color:c.color});
 }
 // Make the finale distinctive and keep it optional. Three playful hits,
 // no lives lost. Refill nearby so any selected character can beat it.
 const bossX=end-640;
 o=o.filter(v=>!(v.type==='enemy'&&Math.abs(v.x-bossX)<225));
 if(!['winter','christmas'].includes(level))for(const v of o)if(v.guardian){v.guardian='world';v.themeEnemy=worldEnemyTypes[level]?.[0];v.name=c.boss;v.color=c.color}
 const boss={type:'enemy',x:bossX,base:bossX,y:floor,guardian:'world',themeEnemy:worldEnemyTypes[level]?.[0],carBoss:level==='race',name:c.boss,color:c.color,hp:3,maxHp:3,index:0,dodged:[],bumped:[],hit:false};
 o.push(boss,{type:'magic',x:free(bossX-420),y:floor-65,index:2,claimed:[]});
 return o.sort((a,b)=>a.x-b.x);
}
function updatePlatforms(){
 for(const o of objects)if(o.motion){const m=o.motion,oldX=o.x,oldY=o.y;const t=gameTime*m.rate+m.phase;o.x=m.x+Math.sin(t)*m.ax;o.y=m.y+Math.sin(t*.78)*m.ay;o.moveX=o.x-oldX;o.moveY=o.y-oldY}
}
function terrainGuardianSprite(o){
 return o.carBoss?sprites.cars[2]:o.themeEnemy>=16?avatarSprite(o.themeEnemy===16?75:76):sprites.worldCreatures[o.themeEnemy]||sprites.giants[4];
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
 players.forEach((p,i)=>{p.x=Math.max(100,W*.36-i*110);p.y=ground;p.vy=p.vx=0;p.landed=true;p.springLock=null;p.ridePlatform=null});
 if(settings.mode==='touch'){for(const k of touchRoot.querySelectorAll('[data-action=jump] .keyCaption'))k.textContent='JUMP'}say('Crystal treasure tunnel! Explore together!',2400);
}
function exitTunnel(){
 if(!surfaceSnapshot)return;
 const saved=surfaceSnapshot;objects=saved.objects;worldEnd=saved.worldEnd;cameraX=saved.cameraX;players.forEach((p,i)=>{p.x=saved.positions[i].x;p.y=saved.positions[i].y;p.vx=p.vy=0;p.springLock=null;p.ridePlatform=null;p.landed=false});
 surfaceSnapshot=null;tunnelActive=false;levelPhase='meadow';tunnelFlash=1;snowballs=[];bursts=[];if(settings.mode==='touch'){for(const k of touchRoot.querySelectorAll('[data-action=jump] .keyCaption'))k.textContent=isWater()?'SWIM':'JUMP'}say('Back to the adventure!',1800);
}
function applyTheme(){document.body.classList.toggle('winterTheme',isWinter());document.body.classList.toggle('christmasTheme',isChristmas())}
function reset(){
  worldEnd=levelLengths[settings.level]||levelLengths.meadow;
  cameraZoom=isBlaster()?blasterCameraZoom(settings.players,W):coopZoomForPlayers(settings.players);
  applyTheme();
  touchSelection=null;clearTouchInputs();gameTime=elapsed=score=0;checkpoint=0;cameraX=0;levelPhase='meadow';tunnelActive=false;tunnelFlash=0;tunnelUntil=0;caveBlend=0;boostTimer=0;confetti=[];snowballs=[];bursts=[];surfaceSnapshot=null;objects=isSport()?[]:isBlaster()?buildBlasterWorld(settings.level,ground,settings.players,visibleWorldWidth(),W,settings.difficulty):stageChallenges(themeEnemies(addAdventureFeatures(world()),settings.level,worldEnd,W,ground),settings.level,worldEnd,ground,W).filter(o=>o.x<=worldEnd-95);arcadeShots=[];enemyShots=[];blasterHudAt=-1;for(const o of objects)if(['platform','cloud'].includes(o.type)&&o.y<205)o.y=205;speed=(isBlaster()?{slow:130,normal:165,fast:210}:{slow:190,normal:275,fast:360})[settings.speed]||190;
  const sep=Math.min(140,Math.max(75,W*.25/Math.max(1,settings.players-1)));
  players=Array.from({length:settings.players},(_,i)=>({id:i,avatar:getAvatar(i),x:Math.max(110,W*.40-i*sep),offset:i*sep,y:ground,vy:0,vx:0,walkPhase:.25,walkMoving:false,face:1,inputDir:null,cameraDir:0,cameraSpeed:0,motionAt:-Infinity,cameraDuck:false,duckInput:false,duckUntil:-Infinity,duck:false,duckAmount:0,duckScale:1,starPower:0,freeze:0,haste:0,heroCharge:3,heroAt:-10,rideTime:0,rideKind:null,companion:null,ridePlatform:null,wallHelp:0,autoDir:1,snowAmmo:0,snowThrowAt:-10,trackingMissing:false,jumpAt:-10,shield:0,magnet:0,wings:0,grow:0,bodyScale:1,stun:0,landed:true,stars:0,jumpBuffer:0,coyote:0,kickTimer:0,kickAt:-10,springLock:null,health:5,lives:3,weapon:0,shotAt:-10,hitAt:-10,fireUntil:0}));sportSession=isSport()&&sportModule?sportModule.createGame(players,{sound}):null;sportStatusKey='';sportHudAt=-1;$('#sportHud').classList.toggle('hidden',!sportSession);$('#score').textContent='0';$('#playerCount').textContent=settings.players+'P';$('#progress span').style.width='0%';$('#touch').innerHTML='';renderTouch();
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
 if(isSport()&&a==='power')sportAction(i,'special');else if(a==='aim'&&isBlaster())shootArcade(i,0,true);else if(a==='jump')jump(i);else if(a==='power'&&isBlaster())arcadeSpecial(p);else if(a==='kick')kick(i);else if(a==='duck')p.duckUntil=gameTime+.22;
 applyTouchState(i);return true;
}
function faceTapJump(){
 if(!faceMode()||state!=='playing'||paused||autoHold||tutorialRemaining>0)return false;
 jump(0,false,'normal');return true;
}
if('PointerEvent' in window){
 canvas.addEventListener('pointerdown',e=>{if(e.isPrimary!==false&&e.button===0&&faceTapJump()&&e.cancelable)e.preventDefault();},{passive:false});
}else{
 canvas.addEventListener('touchstart',e=>{if(faceTapJump()&&e.cancelable)e.preventDefault();},{passive:false});
}
$('#faceJump').addEventListener('click',faceTapJump);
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
   if(isSport()){const sp=SPORTS[settings.level];make(action,'duck','',sp.brake.toUpperCase(),sp.brake);make(action,'jump','↑',sp.action.toUpperCase(),sp.action);make(action,'power','✦','POWER',sp.special);}else{make(action,'duck','','DUCK','duck');make(action,'kick','',players[i]?.heroCharge>0?'POWER':players[i]?.snowAmmo>0?'SNOW':'KICK',players[i]?.snowAmmo>0?'kick and throw snowball':'kick');make(action,'jump','↑',isWater()?'SWIM':'JUMP',isWater()?'swim upward':'jump');}if(isBlaster()){if(touchSelection!=='all'&&innerWidth>=480)make(action,'aim','↗','AIM','fire diagonally');make(action,'power','✦','POWER','special power');}
   group.append(move,badge,action);deck.append(group);if(players[i])refreshPowerControls(players[i]);
 }
 touchRoot.append(deck);for(const p of players)refreshPowerControls(p);
}
function launch(p,assist=false,kind='normal'){if(isWater()){p.vy=kind==='leap'?-560:kind==='small'?-410:-475;p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;sound(560,.12,'sine');return}p.vy=-(kind==='leap'?Math.max(960,p.wings>0?1010:0):kind==='small'?650:p.wings>0?910:p.grow>0?835:assist?650:790);p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;if(!assist)sound(435+.05*p.id,0.14,'triangle')}
function jump(i,assist=false,kind='normal'){
 if(isSport()){sportAction(i,'primary');return;}
 if(state!=='playing'||paused||autoHold||tutorialRemaining>0)return;
 const p=players[i];if(!p||p.duck||p.duckInput||gameTime<p.duckUntil||p.kickTimer>0)return;
 if(isWater()&&gameTime-p.jumpAt>=.24){launch(p,assist,kind);return}
 if((p.landed||p.coyote>0)&&gameTime-p.jumpAt>=.23)launch(p,assist,kind);
 else if(!assist){p.jumpBuffer=.19;p.bufferedJumpKind=kind;}
}
function springBounce(p,o){
 if(p.springLock===o&&p.vy>=0)return false;
 p.springLock=o;p.vy=-1060;p.landed=false;p.coyote=0;p.jumpAt=gameTime;p.jumpBuffer=0;o.bump=.35;
 if(!o.claimed.includes(p.id)){o.claimed.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score}
 sound(550,.17,'triangle');say('Boing! Spring jump!',950);return true;
}
function impact(x,y,color='#ffe15a',strength=1,style='ring',face=1){
 bursts.push({x,y,color,style,face,life:.55,max:.55,r:100*strength});
 for(let i=0;i<Math.round(11*strength);i++){const a=i*Math.PI*2/Math.round(11*strength)+Math.random()*.35,v=130+Math.random()*250*strength;confetti.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.45+Math.random()*.35,color,size:5+Math.random()*7,dust:true})}
 if(bursts.length>24)bursts.shift();if(confetti.length>240)confetti.splice(0,confetti.length-240);
}
function enemyHeight(o){return o.guardian?(o.carBoss?120:180):o.snowman?105:o.flying?65:o.themeEnemy!==undefined?73:63}
function freezeEnemy(o){if(o.frozenUntil>gameTime)return;o.frozenUntil=gameTime+5;o.throwWindup=0;impact(o.x,o.y-enemyHeight(o)*.5,'#95eaff',1.05)}
function defeatEnemy(o,p,reason='Bonk!',amount=2){if(o.robotKind)return hitRobot(o,p,Math.max(1,amount),reason);if(o.hit||o.taken||o.hurtUntil>gameTime)return false;
 if(o.guardian){o.hp--;o.hurtUntil=gameTime+.45;impact(o.x,o.y-85,o.frozenUntil>gameTime?'#b6eaff':'#ffcf63',1.5);if(o.hp>0){say((o.name||'Guardian')+'! '+o.hp+' more hits',1100);sound(280,.12,'triangle');return true}amount=15;reason=(o.name||'Guardian')+' defeated!'}
 o.hit=true;o.hitAt=gameTime;score+=amount;p.stars+=amount;$('#score').textContent=score;sound(680,.1,'triangle');say(reason+' +'+amount,900);for(let k=0;k<5;k++)confetti.push({x:o.x,y:o.y-24,vx:(Math.random()-.5)*190,vy:-130-Math.random()*90,life:.65,color:'#ffe24c',size:7});return true}
function refreshPowerControls(p){
 if(isSport())return;
 if(isBlaster()){for(const b of touchRoot.querySelectorAll('.gameKey[data-action="kick"]')){b.querySelector('.keyCaption').textContent='FIRE';b.setAttribute('aria-label','Fire blaster');}return;}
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
 // Skill families use distinct mechanics, colors, trajectories and silhouettes.
 // Each character has a named, tuned skill even when it shares a skill family.
 const bank=heroAbility.bank ||= [
  ['Explorer Sky Bolt','#64c6ff','bolt',{speed:710}],
  ['Violet Vortex','#b39bff','spin',{radius:235,magnet:6}],
  ['Emerald Leaf Sweep','#8ee884','leaf',{volley:3}],
  ['Petal Heart Pop','#ff9ac0','heart',{shield:5}],
  ['Nova Royal Starburst','#ffe387','star',{volley:3,magnet:8}],
  ['Rio Jet Rush','#ff9d5f','dash',{haste:6,range:380}],
  ['Bubbles Bubble Barrage','#90ebff','bubble',{volley:3}],
  ['Pip Penguin Frost','#abefff','frost',{freeze:true,volley:2}],
  ['Buzz Honey Stingers','#ffe062','bolt',{volley:3,speed:760}],
  ['Bolt Beetle Shell Roll','#85cc9a','dash',{shield:4,range:300}],
  ['Piper Pipe Cannon','#6ce3ff','beam',{range:490}],
  ['Brik Brick Breaker','#ffad6e','stomp',{radius:275}],
  ['Minty Dino Tail Sweep','#7af1a8','spin',{radius:265}],
  ['Pebble Boulder Slam','#ddb5ff','stomp',{radius:310}],
  ['Milo Wrench Whirl','#ffc069','spin',{radius:205,magnet:6}],
  ['Sunny Solar Flare','#ffdc67','beam',{range:500}],
  ['Milo Turbo Fireball','#ff9758','flame',{pierce:4}],
  ['Lina Emerald Gust','#8af0a9','leaf',{volley:3,wings:5}],
  ['Shell Scout Shell Cyclone','#7de6a0','spin',{radius:280}],
  ['Silk Spark Web Snare','#d6b6ff','web',{freeze:true}],
  ['Amira Lantern Ray','#ffd677','beam',{range:540,magnet:5}],
  ['Miko Mighty Dash','#ffc184','dash',{range:345,haste:5}],
  ['Chiko Comet Bounce','#f6a86c','star',{volley:2,wings:6}],
  ['Bloo Bubble Shield','#87deff','shield',{radius:235,shield:10}],
  ['Luma Melody Burst','#f98bdf','note',{volley:3}],
  ['Sora Tempo Wave','#62f1e6','beat',{radius:270}],
  ['Kai Rhythm Rush','#c0f56e','dash',{range:385,haste:7}],
  ['Atlas Photon Beam','#ffbe63','beam',{range:660}],
  ['Granite Super Stomp','#80e6b0','stomp',{radius:335}],
  ['Zephyr Comet Beam','#c9a0ff','beam',{range:565,freeze:true}],
  ['Nari Nova Note','#ffe36e','note',{volley:2,shield:6}],
  ['Frosty Snow Burst','#a8edff','frost',{freeze:true,volley:3}],
  ['Bolt Circuit Zap','#ffb05c','electric',{range:540}],
  ['Glider Night Pulse','#acacf9','spin',{radius:275,wings:5}],
  ['Beacon Sun Shield','#f9d66e','shield',{radius:280,shield:12}],
  ['Fern Snail Spin','#b4ee79','spin',{radius:220,shield:4}],
  ['Snow Puff Blizzard','#a4e9ff','frost',{freeze:true,volley:2,shotSize:35}],
  ['Drum Boom','#ffb675','beat',{radius:305}],
  ['Coral Bubble Burst','#ff9fac','bubble',{volley:3,freeze:true}],
  ['Ember Flame Comet','#ff9559','flame',{pierce:4,shotSize:30}],
  ['Royal Knight Charge','#ffda86','dash',{range:400,shield:7}],
  ['Tropic Vine Swish','#8ef2aa','leaf',{volley:2,magnet:7}],
  ['Gummy Candy Pop','#f4a1ef','heart',{volley:3}],
  ['Scarab Golden Ray','#ffe183','beam',{range:590}],
  ['Safari Sand Dash','#ffb86d','dash',{range:340,haste:5}],
  ['Rover Plasma Pulse','#a4cfff','electric',{range:500}],
  ['Mooncap Mystic Mist','#bfa1ff','frost',{freeze:true,shotSize:37}],
  ['Crystal Wing Echo','#83dcff','beat',{radius:265,freeze:true,wings:6}],
  ['Toucan Wind Gust','#ffda80','leaf',{volley:3,wings:8}],
  ['Candy Float Bubble Pop','#ff9fcf','bubble',{volley:3,wings:5}],
  ['Orbit Drone Ion Beam','#b1bbff','electric',{range:620}],
  ['Snow Guardian Glacier Blast','#b3ebff','frost',{freeze:true,volley:3,pierce:4}],
  ['Robot Guardian Shockwave','#ffb96d','stomp',{radius:340}],
  ['Bunny Super Bounce','#ffd0e5','spin',{radius:225,wings:9}],
  ['Fox Ember Dash','#ffbb88','dash',{range:390,haste:7}],
  ['Reindeer Starlight Shield','#f9e097','shield',{radius:255,shield:10,magnet:8}],
  ['Penguin Ice Pop','#9ee7ff','frost',{freeze:true,volley:2}],
  ['Eira Ice Crystal Storm','#9eeaff','frost',{freeze:true,volley:3,pierce:4,shotSize:32}],
  ['Mira Ocean Tidal Wave','#40d5ee','wave',{range:540,haste:7}],
  ['Soleil Sunshine Ray','#ffdb68','solar',{range:570,shield:8,magnet:5}],
  ['Rowan Triple Magic Arrows','#91f0a5','arrow',{volley:3,pierce:3,speed:780}],
  ['Coral Ocean Bubble Barrage','#9cecff','bubble',{volley:3,haste:9,pierce:3}],
  ['Rosalie Enchanted Rose Shield','#f891bf','rose',{radius:270,shield:12}],
  ['Luna Growing Vine Garden','#99ea75','vine',{radius:310,magnet:9}],
  ['Crystal Dawn Star Storm','#cdcaff','crystal',{volley:3,pierce:4}],
  ['Zayn Sky Wind Gust','#c1f3ff','wind',{range:510,wings:9}],
  ['Leo Thunder Roar','#ffd477','roar',{radius:340}],
  ['Titan Mountain Earthquake','#ffae71','stomp',{radius:355,shield:4}],
  ['Robo Max Rocket Fists','#ffb15f','rocket',{volley:2,pierce:4}],
  ['Orion Solar Super Beam','#ffda79','solar',{range:680,wings:8}],
  ['Dash Volt Lightning Rush','#d1ff70','electric',{range:560,haste:10}],
  ['Corin Ocean Shockwave','#60e3d7','wave',{area:true,beam:false,radius:330,shield:7}],
  ['Jade Prism Cube Blast','#75ffad','prism',{pierce:4,shield:10}],
  ['Amber Sunweave Hair Lash','#ffba62','hair',{range:500,magnet:7,shield:5}],
  ['Thread Hopper Web Sling','#c5f4ff','web',{freeze:true,volley:3,pierce:4,wings:7}],
  ['Rexy Dino Thunder Chomp','#ffbd77','roar',{radius:350,shield:5}],
  ['Pippa Skywing Wing Gust','#90e8ec','wind',{range:470,wings:12}],
  ['Rook Ember Plasma Surge','#ffac61','beam',{range:710,shield:4}],
  ['Vela Storm Arc Cyclone','#ad9bff','electric',{range:630,freeze:true,haste:5}],
  ['Jett Verdant Wild Pulse','#b8ff72','stomp',{radius:375,shield:8}],
  ['Kira Nova Solar Flare','#ff805e','solar',{range:720,haste:7}]
 ].map(([name,color,style,extra])=>{
  const type={
   bolt:{speed:755,shotSize:22,pierce:3},leaf:{speed:600,shotSize:25,pierce:2},heart:{speed:615,shotSize:26,pierce:3},
   star:{speed:690,shotSize:26,pierce:3},bubble:{speed:535,shotSize:31,pierce:2},frost:{speed:590,shotSize:28,pierce:3},
   flame:{speed:725,shotSize:31,pierce:4},web:{speed:660,shotSize:32,pierce:3},note:{speed:625,shotSize:26,pierce:3},
   beam:{beam:true,range:560},electric:{beam:true,range:530},dash:{beam:true,range:345,haste:4},
   spin:{area:true,radius:245},stomp:{area:true,radius:315},beat:{area:true,radius:270},shield:{area:true,radius:225,shield:8},
   wave:{beam:true,range:500},solar:{beam:true,range:600},arrow:{speed:760,shotSize:24,pierce:3},rose:{area:true,radius:260},vine:{area:true,radius:300},crystal:{speed:680,shotSize:29,pierce:4},
   wind:{beam:true,range:475,wings:7},roar:{area:true,radius:330},rocket:{speed:780,shotSize:32,pierce:4},prism:{speed:700,shotSize:35,pierce:4},hair:{beam:true,range:500}
  }[style];return {name,color,style,...type,...extra};
 });
 return bank[id]||bank[0];
}
function powerHit(o,p,a,x,y){
 if(o.taken||o.spent||o.hit)return false;
 if(o.type==='enemy'){
  if(a.freeze){freezeEnemy(o);if(a.style==='web')o.webbed=true;}
  if(!defeatEnemy(o,p,a.name,4))return false;
 }else if(o.type==='block'||o.type==='kickbrick')hitBlock(o,p);
 else return false;
 impact(x,y,a.color,1.35,a.style);return true;
}
function fireHeroPower(p){
 if(!p.heroCharge||gameTime-p.heroAt<.48)return false;
 const a=heroAbility(p.avatar),face=p.face||1,px=p.x+face*48*p.bodyScale,py=p.y-62*p.bodyScale;
 p.heroCharge--;p.heroAt=gameTime;p.castUntil=gameTime+.34;
 for(const k of ['shield','haste','wings','magnet'])if(a[k])p[k]=Math.max(a[k],p[k]||0);
 if(a.area){
  impact(p.x,p.y-44,a.color,a.radius/100,a.style,face);
  let hits=0;
  for(const o of objects){if(hits>=12)break;if(Math.abs(o.x-p.x)>a.radius||Math.abs(o.y-p.y)>165)continue;if(powerHit(o,p,a,o.x,o.type==='enemy'?o.y-enemyHeight(o)*.5:o.y+(o.h||0)/2))hits++;}
 }else if(a.beam){
  // Directional laser, chain lightning or rushing energy. No teleporting;
  // the attack clears a corridor, including a row of solid kick bricks.
  bursts.push({x:px,y:py,color:a.color,style:a.style,face,range:a.range,life:.42,max:.42,r:75});
  const targets=objects.filter(o=>['enemy','block','kickbrick'].includes(o.type)&&(o.x-p.x)*face>=-18&&(o.x-p.x)*face<=a.range&&Math.abs(o.y-p.y)<=155).sort((a,b)=>(a.x-b.x)*face);
  let hits=0;for(const o of targets){if(hits>=8)break;if(powerHit(o,p,a,o.x,o.type==='enemy'?o.y-enemyHeight(o)*.5:o.y+(o.h||0)/2))hits++}
  impact(px,py,a.color,.8,a.style,face);
 }else{
  impact(px,py,a.color,.85,a.style,face);
  for(let j=0;j<(a.volley||1);j++){
   const deviation=(j-((a.volley||1)-1)/2)*110;
   snowballs.push({x:px,y:py,vx:face*a.speed,vy:(isWater()?-10:-12)+deviation,gravity:a.style==='flame'?55:14,r:a.shotSize,life:1.6,owner:p.id,enemy:false,magic:true,color:a.color,style:a.style,freeze:a.freeze,pierce:a.pierce,ability:a,hitTargets:new Set()});
  }
 }
 if(bursts.length>24)bursts.splice(0,bursts.length-24);
 if(snowballs.length>60)snowballs.splice(0,snowballs.length-60);
 const ally=players.find(q=>q!==p&&gameTime-q.heroAt<=.85&&q.comboAt!==q.heroAt&&Math.abs(q.x-p.x)<310&&Math.abs(q.y-p.y)<175);
 if(ally&&p.comboAt!==p.heroAt){
  p.comboAt=p.heroAt;ally.comboAt=ally.heroAt;const xx=(p.x+ally.x)/2,yy=(p.y+ally.y)/2;
  const combo={name:'Team Power Combo',color:'#fff2a5',style:'star'};
  impact(xx,yy-50,combo.color,3.2,'beat');for(const o of objects)if(Math.abs(o.x-xx)<310&&Math.abs(o.y-yy)<180)powerHit(o,p,combo,o.x,o.y-20);
  say('TEAM POWER! Double hero combo',1500);
 }else say(a.name+'! '+p.heroCharge+' left',1250);refreshPowerControls(p);
 const pitch=a.style==='stomp'?170:a.beam?770:a.style==='beat'||a.style==='note'?660:a.freeze?920:480;
 sound(pitch,.18,a.style==='stomp'?'triangle':'sine');return true;
}
// A held shooting sign uses collected ammo without doing a physical kick.
function shootHandPower(i,direction){
 if(isSport())return sportAction(i,'secondary');
 if(state!=='playing'||paused||autoHold||tutorialRemaining>0)return false;
 if(isBlaster())return shootArcade(i,direction);
 const p=players[i];if(!p||p.duckInput||gameTime<p.duckUntil||p.cameraDuck)return false;
 if(direction)p.face=direction;
 p.duck=false;return fireHeroPower(p)||throwSnowball(p);
}
function kick(i){
 if(isSport()){sportAction(i,'secondary');return;}
 if(state!=='playing'||paused||autoHold||tutorialRemaining>0)return;
 if(isBlaster()){shootArcade(i);return;}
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
 if(hits&&!threw){say(hits>1?'Combo! '+hits+' targets!':'Great kick!',1000);sound(490,.12,'triangle')}else if(!hits&&!threw)sound(285,.06,'sine');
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
 if(o.type==='ride'||o.type==='pet'){
  o.claimed ||= [];if(o.claimed.includes(p.id))return;o.claimed.push(p.id);o.taken=o.claimed.length>=players.length;
  if(o.type==='ride'){p.rideKind=o.ride;p.rideTime=10;p.haste=Math.max(p.haste,8);p.shield=Math.max(p.shield,7);if(o.ride===1||o.ride===2)p.wings=Math.max(p.wings,10);say(o.name+'! Ride for 10 seconds',1800)}
  else{p.companion=o.avatar;p.magnet=Math.max(p.magnet,12);say('Buddy rescued! Your new friend follows you',1800)}
  score+=5;p.stars+=5;$('#score').textContent=score;impact(o.x,o.y,o.color,.9,'star');sound(790,.19,'triangle');return;
 }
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
 else if(o.type==='star'){if(p.heroCharge<5){p.heroCharge++;refreshPowerControls(p);say('Sky star! +1 power charge',950)}else say('Sky star! +5',950);}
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
// Different themed critters have different readable patrol rhythms. No health loss.
const creatureMotion=[[.64,35,1],[.95,48,5],[1.12,60,2],[1.3,48,1],[1.12,56,9],[.85,40,1],[1.4,65,2],[1.1,45,8],[1.55,68,2],[1.3,85,3],[.82,62,0],[.92,42,7],[.85,125,8],[1.05,138,6],[.62,95,10],[.79,105,4]];
function updateEnemies(dt){
 for(const o of objects){
  if(o.bump)o.bump=Math.max(0,o.bump-dt);
  if(o.type==='animal'){o.x=o.base+Math.sin(gameTime*.9+o.base*.01)*100;o.face=Math.cos(gameTime*.9+o.base*.01)<0?-1:1;continue}
  if(o.type!=='enemy')continue;
  if(o.robotKind)continue;
  if(o.hit){if(gameTime-(o.hitAt||0)>.7)o.taken=true;continue;}
  o.baseY??=o.y;
  if(o.frozenUntil>gameTime)continue;
  const trait=o.themeEnemy!==undefined?creatureMotion[o.themeEnemy]:null;
  o.patrolPhase=(o.patrolPhase??o.base*.005)+dt*(trait?trait[0]:o.flying?.67:o.guardian?.65:1.25);const t=o.patrolPhase;
  const radius=trait?trait[1]:o.flying?112:o.guardian?40:o.snowman?32:55;
  const vx=Math.cos(t)*radius;
  o.x=o.base+Math.sin(t)*radius;
  if(Math.abs(vx)>13)o.face=vx<0?-1:1;
  o.y=o.baseY+(o.flying?Math.sin(t*2+.6)*(trait?trait[2]:5):trait?-Math.abs(Math.sin(t*3))*trait[2]:0);
  if(!o.snowman&&!o.guardian)continue;
  // Slow, telegraphed snow toss. No health or score loss on a hit.
  const nearest=players.reduce((best,p)=>!best||Math.abs(p.x-o.x)<Math.abs(best.x-o.x)?p:best,null);
  if(o.throwWindup>0){
   o.throwWindup=Math.max(0,o.throwWindup-dt);o.face=o.throwFace||o.face;
   if(o.throwWindup===0&&!o.taken){
    const face=o.throwFace||1;snowballs.push({x:o.x+face*42,y:o.y-(o.guardian?140:107),vx:face*155,vy:0,gravity:4,r:14,life:3.3,enemy:true,dodged:[],worldOrb:o.guardian==='world',color:o.color,style:o.guardian==='world'?'bolt':undefined});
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
  if(b.y>ground-8||b.life<=0){if(b.magic)impact(b.x,Math.min(b.y,ground-5),b.color,.75,b.style);else snowPuff(b.x,Math.min(b.y,ground-5),3);b.life=0;continue;}
  if(b.enemy){
   for(const p of players){if(Math.abs(b.x-p.x)>b.r+37*heroGeometryScale(p))continue;
    const top=p.y-137*viewScale*heroGeometryScale(p)*p.duckScale;
    if(b.y+b.r>=top&&b.y-b.r<=p.y){
      if(!p.shield&&!p.starPower){p.stun=Math.max(p.stun,.18);say('Snow puff! Try ducking or jumping.',900)}
      else say('Shield blocked the snowball!',900);
      snowPuff(b.x,b.y);b.life=0;break;
    }else if(!b.dodged.includes(p.id)){b.dodged.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score;say('Snowball dodge! +2',900)}
   }
   continue;
  }
  const p=players[b.owner];if(!p){b.life=0;continue;}
  const targets=objects.filter(o=>!o.taken&&!o.spent&&!o.hit&&!b.hitTargets?.has(o)&&Math.abs(o.x-b.x)<110&&['enemy','block','kickbrick'].includes(o.type)).sort((a,c)=>Math.abs(a.x-oldX)-Math.abs(c.x-oldX));
  for(const o of targets){
   const horizontal=o.type==='enemy'?(o.guardian?65:39):o.w/2,top=o.type==='enemy'?o.y-enemyHeight(o):o.y,bottom=o.type==='enemy'?o.y+4:o.y+o.h;
   if(Math.max(oldX,b.x)+b.r<o.x-horizontal||Math.min(oldX,b.x)-b.r>o.x+horizontal||Math.max(oldY,b.y)+b.r<top||Math.min(oldY,b.y)-b.r>bottom)continue;
   if(b.magic){
    b.hitTargets ||= new Set();b.hitTargets.add(o);
    powerHit(o,p,b.ability||heroAbility(p.avatar),b.x,b.y);
    // Piercing powers break a sequence of nearby walls rather than vanishing
    // at the first brick. Each projectile can hit any given object only once.
    b.pierce=(b.pierce||1)-1;if(b.pierce>0)continue;
   }else{if(o.type==='enemy')defeatEnemy(o,p,'Snowball!',3);else hitBlock(o,p);snowPuff(b.x,b.y,9)}
   b.life=0;break;
  }
 }
 snowballs=snowballs.filter(b=>b.life>0&&Math.abs(b.x-cameraX)<visibleWorldWidth()+1000);
}
function update(dt){
 if(state!=='playing'||paused||autoHold){tutorialWallAt=performance.now();tutorialWasReady=false;for(const p of players)p.blockReason=paused?'paused':autoHold?'autoHold':'';return;}
 if(tutorialRemaining>0){tickTutorial(dt);return;}
 if(isSport()&&sportSession){updateSport(dt);return;}
 elapsed+=dt;gameTime+=dt;updatePlatforms();updateEnemies(dt);boostTimer=Math.max(0,boostTimer-dt);
 if(tunnelActive&&gameTime>=tunnelUntil){exitTunnel();return}let pendingPortal=null;bursts=bursts.filter(b=>(b.life-=dt)>0);
 caveBlend=lerp(caveBlend,levelPhase==='tunnel'?1:0,Math.min(1,dt*2.7));
 const activeCamPlayers=settings.mode==='camera'&&motionMode!=='off'?players.filter(q=>!q.trackingMissing):players;
 // Frame the avatars, not the fluctuating list of camera detections.
 const spreadGroup=activeCamPlayers.length?activeCamPlayers:players;
 const minX=Math.min(...spreadGroup.map(p=>p.x)),maxX=Math.max(...spreadGroup.map(p=>p.x)),spreadLimit=Math.max(W*.72,260);
 const coOp=players.length>1,viewWidth=visibleWorldWidth();
 const freshnessMs=getMotionFreshnessMs();
 for(const p of players){
  if(settings.mode==="camera"&&motionMode==="pose"&&p.trackingMissing&&p.inputDir==null){p.vx=0;continue}
  if(p.landed&&p.ridePlatform?.motion&&!p.ridePlatform.taken){p.x+=p.ridePlatform.moveX||0;p.y+=p.ridePlatform.moveY||0}
  const standCam=settings.mode==='camera'&&settings.position==='standing';
  const motionAge=performance.now()-(p.motionAt||-Infinity);
  const freshMotion=settings.mode==='camera'&&motionMode!=='off'&&!p.trackingMissing&&motionAge<=freshnessMs;
  // Camera inputs must be fresh; the easy TV stroll is generated by the tracker.
  let dir=p.inputDir??(freshMotion?p.cameraDir:0);
  if(dir)p.autoDir=Math.sign(dir);else if(settings.mode!=='camera'&&settings.autoRun==='on')dir=p.autoDir||1;
  p.blockReason='';
  if(settings.mode==='camera'&&p.inputDir===null){
   if(p.trackingMissing)p.blockReason='missing';
   else if(motionAge>freshnessMs)p.blockReason='stale('+Math.round(motionAge)+'ms)';
  }
  p.kickTimer=Math.max(0,p.kickTimer-dt);
  p.duck=!!((p.duckInput||gameTime<p.duckUntil||(freshMotion&&p.cameraDuck))&&p.landed&&p.kickTimer===0);
  p.duckAmount=clamp((p.duckAmount||0)+(p.duck?1:-1)*dt*9,0,1);
  p.duckScale=crouchHeight(p.avatar??getAvatar(p.id),p.duckAmount);
  if(p.duck||p.kickTimer>0){if(!isBlaster()||p.kickTimer>0)dir=0;p.jumpBuffer=0;p.blockReason=p.duck?'duck':'kick';}
  // Soft braking near the edge of the shared view avoids abrupt co-op lockups.
  const spreadFactor=coOp&&dir?coopSpreadFactor(dir>0?p.x-minX:maxX-p.x,viewWidth):1;
  if(spreadFactor===0){dir=0;p.blockReason='spread';}
  if(!coOp&&dir>0&&p.x-minX>spreadLimit&&activeCamPlayers.includes(p)){dir=0;p.blockReason='spread';}
  if(!coOp&&dir<0&&maxX-p.x>spreadLimit&&activeCamPlayers.includes(p)){dir=0;p.blockReason='spread';}
  const motionFactor=settings.mode==='camera'&&motionMode!=='off'&&p.inputDir===null?p.cameraSpeed:1;
  const target=(p.stun>0?0:dir)*speed*motionFactor*spreadFactor*(boostTimer>0?1.19:1)*(p.haste>0?1.25:1)*(isWater()?.85:isRace()?1.14:1)*(isBlaster()&&p.duck?.48:1);
  if(p.stun>0)p.blockReason='stun';
  p.vx=lerp(p.vx,target,1-Math.exp(-dt*(coOp?10:13)));if(p.trackingMissing||p.duck&&!isBlaster()||p.kickTimer>0)p.vx=0;
  if(Math.abs(p.vx)>10)p.face=p.vx<0?-1:1;
  if(Math.abs(p.vx)<1&&dir===0)p.vx=0;
  const oldX=p.x;let nextX=clamp(p.x+p.vx*dt,70,worldEnd-95-p.id*35);
  for(const o of objects){if(o.type!=='kickbrick'||o.taken||p.y<=o.y+8||p.y-112*heroGeometryScale(p)>=o.y+o.h)continue;const left=o.x-o.w/2-22,right=o.x+o.w/2+22;if(oldX<=left&&nextX>left){nextX=left;p.vx=0;p.blockReason='wall';}else if(oldX>=right&&nextX<right){nextX=right;p.vx=0;p.blockReason='wall';}}
  if(isBlaster()&&!canFinishBlaster(objects))nextX=Math.min(nextX,worldEnd-750);p.x=nextX;
  // Younger children can always recover from a wall with their normal gesture.
  p.wallHelp=p.blockReason==='wall'&&!p.heroCharge&&!p.snowAmmo?(p.wallHelp||0)+dt:0;
  if(p.wallHelp>1.45){p.heroCharge=1;p.wallHelp=0;refreshPowerControls(p);say('Power ready! Blast the wall or jump',1500)}
  // Walk phase is driven by actual distance travelled, not wall-clock time.
  // When blocked or released, the limbs stop instead of cycling in place.
  const distance=Math.abs(p.x-oldX);
  const moving=distance>.025&&p.landed&&(!p.duck||isBlaster())&&p.kickTimer===0;
  if(moving){if(!p.walkMoving)p.walkPhase=.25;p.walkPhase=((p.walkPhase??.25)+distance/Math.max(80,150*viewScale*heroGeometryScale(p)))%1;}
  p.walkMoving=moving;
  if(!p.blockReason&&dir===0&&p.landed)p.blockReason='idle';
  if(p.springLock&&Math.abs(p.x-p.springLock.x)>p.springLock.w/2+55)p.springLock=null;
  const prevY=p.y,wasLanded=p.landed;p.coyote=wasLanded?.12:Math.max(0,p.coyote-dt);p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);p.grow=Math.max(0,p.grow-dt);p.bodyScale=lerp(p.bodyScale,p.grow>0?1.30:1,Math.min(1,dt*8));const head=137*viewScale*heroGeometryScale(p)*p.duckScale;
  p.vy+= (isWater()?420:isSpace()?1120:1540)*dt;if(isWater())p.vy=Math.min(p.vy,130);p.y+=p.vy*dt;p.landed=false;const ceiling=head+49;if(p.y<ceiling){p.y=ceiling;p.vy=Math.max(0,p.vy)}
  let surface=ground,landingSpring=null,landingPlatform=null;
  for(const o of objects){if(o.taken||!['platform','cloud','block','kickbrick','spring'].includes(o.type)||Math.abs(p.x-o.x)>o.w/2+20)continue;
   if((o.type==='block'||o.type==='kickbrick')&&p.vy<0&&prevY-head>=o.y+o.h-7&&p.y-head<=o.y+o.h){p.y=o.y+o.h+head;p.vy=65;hitBlock(o,p)}
   if(!o.taken&&p.vy>=0&&prevY<=o.y+12&&p.y>=o.y&&o.y<surface){surface=o.y;landingSpring=o.type==='spring'?o:null;landingPlatform=o.motion?o:null}
  }
  p.ridePlatform=null;if(p.y>=surface){p.y=surface;p.vy=0;p.landed=true;p.ridePlatform=landingPlatform;if(landingSpring&&p.springLock!==landingSpring)springBounce(p,landingSpring);else if(!p.duck&&p.kickTimer===0&&p.jumpBuffer>0&&gameTime-p.jumpAt>=.23)launch(p,false,p.bufferedJumpKind||'normal')}
  p.rideTime=Math.max(0,(p.rideTime||0)-dt);p.freeze=Math.max(0,p.freeze-dt);p.haste=Math.max(0,p.haste-dt);p.starPower=Math.max(0,p.starPower-dt);p.shield=Math.max(0,p.shield-dt);p.magnet=Math.max(0,p.magnet-dt);p.wings=Math.max(0,p.wings-dt);p.stun=Math.max(0,p.stun-dt);
  if(p.landed&&Math.abs(p.vx)>70&&Math.random()<dt*5)confetti.push({x:p.x-p.face*35,y:p.y-6,vx:-p.face*45,vy:-30,life:.35,color:isSnow()?'#f5fdff':'#f6efcf',size:6,dust:true});
  for(const o of objects){if(o.taken||Math.abs(o.x-p.x)>200)continue;
   if(['coin','star','power','gift','food','snowpower','animal','magic','ride','pet'].includes(o.type)){const dy=(p.y-65*p.bodyScale)-(o.y||ground-45),dx=p.x-o.x;if(Math.abs(dx)<(p.magnet?150:57*p.bodyScale)&&Math.abs(dy)<(p.magnet?200:77*p.bodyScale))collect(o,p)}
   if(o.type==='spring'&&p.springLock!==o&&Math.abs(o.x-p.x)<o.w/2&&p.y>ground-72&&p.vy>=0)springBounce(p,o);
   if(o.type==='enemy'&&!o.hit&&p.freeze>0&&Math.abs(o.x-p.x)<165&&Math.abs(o.y-p.y)<180)freezeEnemy(o);
   if(o.type==='enemy'&&!o.robotKind&&!o.hit&&Math.abs(o.x-p.x)<(p.starPower?100:o.guardian?77:50)){
      const top=o.y-enemyHeight(o)*.88,low=o.y;const bodyTop=p.y-137*viewScale*heroGeometryScale(p)*p.duckScale;
      if(p.starPower>0&&p.y>top-45&&bodyTop<low+48)defeatEnemy(o,p,'Lightning!',3);
      else if(p.vy>0&&prevY<=top+12&&p.y>=top-3&&Math.abs(o.x-p.x)<48){if(defeatEnemy(o,p,'Jump bonk!',3)){p.vy=-490;p.landed=false;p.coyote=0}}
      else if(((p.y<top-7)||(o.flying&&p.duck&&bodyTop>low-10))&&!o.dodged.includes(p.id)){o.dodged.push(p.id);score+=2;p.stars+=2;$('#score').textContent=score;say(o.flying&&p.duck?'Great duck! +2':'Nice dodge! +2',850);sound(720,.09)}
      else if(!(o.frozenUntil>gameTime)&&p.y>top+6&&bodyTop<low-4&&!o.bumped.includes(p.id)){o.bumped.push(p.id);if(p.shield>0){say('Shield protected you!',850);sound(620,.09)}else{p.stun=.25;p.vx=0;say(o.flying?'Duck under the flying critter!':'Jump or kick the little critter!',1000);sound(180,.08)}}
   }
   if(o.type==='portal'&&!o.done&&Math.abs(p.x-o.x)<38&&Math.abs(p.y-(o.elevated?o.y:ground))<(o.elevated?48:80)&&spreadGroup.every(q=>Math.abs(q.x-o.x)<W*.7))pendingPortal=o;
  }
 }
 if(pendingPortal){enterTunnel(pendingPortal);return}
 updateSnowballs(dt);if(isBlaster())updateBlaster(dt);
 const left=Math.min(...spreadGroup.map(p=>p.x)),right=Math.max(...spreadGroup.map(p=>p.x));
 cameraX=coOp?coopCameraStep(cameraX,left,right,viewWidth,dt):singleCameraStep(cameraX,left,viewWidth,dt);
 if(tunnelActive&&players.some(p=>p.x>=worldEnd-185)){exitTunnel();return}
 if((!isBlaster()||canFinishBlaster(objects))&&spreadGroup.every(p=>p.x>=worldEnd-100-p.id*35)){finish();return}
 $('#progress span').style.width=clamp(right/worldEnd*100,0,100)+'%';
 tunnelFlash=Math.max(0,tunnelFlash-dt*1.8);
 confetti=confetti.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.dust?20:200)*dt;p.life-=dt;return p.life>0});
}
function hillLayer(rate,y,h,alpha){const im=sprites.terrain?.[14];if(!im)return;const wi=h*im.width/im.height;const offset=-(cameraX*rate%wi);for(let x=offset-wi;x<drawW+wi;x+=wi*.85)sprite(im,x,y-h,wi,h,alpha)}
function winterBackground(){
 const g=ctx.createLinearGradient(0,0,0,drawH);g.addColorStop(0,'#9ed7ed');g.addColorStop(.62,'#e5f4fa');g.addColorStop(1,'#d0e9f3');ctx.fillStyle=g;ctx.fillRect(0,0,drawW,drawH);
 const bg=calmScenery(ASSET[isChristmas()?'christmas-landscape':'winter-landscape'],settings.level);
 if(bg){
   // Alternating mirrored copies avoid a hard seam on long horizontal runs.
   // The background is independent of physical blocks/platform collisions.
   const hh=drawGround+28,ww=Math.max(1320,hh*bg.width/bg.height);
   const pos=cameraX*.095,idx=Math.floor(pos/ww),shift=-(pos%ww);
   for(let j=-1;shift+j*ww<drawW+ww;j++){
    ctx.save();ctx.translate(shift+j*ww,0);if((idx+j)%2!==0){ctx.translate(ww,0);ctx.scale(-1,1)}ctx.drawImage(bg,0,0,ww+1,hh);ctx.restore();
   }
 }
 if(isChristmas()){ctx.fillStyle='#eef7ff55';ctx.fillRect(0,0,drawW,drawGround)}
 if(caveBlend>.01){ctx.fillStyle='rgba(62,77,134,'+(caveBlend*.52)+')';ctx.fillRect(0,0,drawW,drawGround); }
 // Stable snow ground surface with an icy, subtly layered foundation.
 const floor=ctx.createLinearGradient(0,drawGround,0,drawH);floor.addColorStop(0,'#f9fcff');floor.addColorStop(.15,'#e9f7fd');floor.addColorStop(.46,'#c7e4f2');floor.addColorStop(1,'#91bed8');ctx.fillStyle=floor;ctx.fillRect(0,drawGround,drawW,drawH-drawGround);
 const ice=themedSprites()?.[0];if(ice){
   const tw=325,start=Math.floor(cameraX/tw)*tw;
   for(let x=start;x<cameraX+drawW+tw;x+=tw)sprite(ice,x-cameraX-9,drawGround-8,tw+18,104);
 }
 const edge=ctx.createLinearGradient(0,drawGround+92,0,drawH);edge.addColorStop(0,'#d4edf600');edge.addColorStop(1,'#d4edf688');ctx.fillStyle=edge;ctx.fillRect(0,drawGround+85,drawW,drawH-drawGround-85);
 // Light champagne and silver-toned drifting flakes, very sparse and subtle.
 const rng=rand(1926),count=isChristmas()?Math.min(8,Math.ceil(drawW/220)):Math.min(13,Math.max(6,Math.ceil(drawW/125)));
 for(let i=0;i<count;i++){const sx=(rng()*drawW+elapsed*(1.2+rng()*2.5))%drawW,sy=(rng()*drawGround+elapsed*(3+rng()*5))%drawGround,r=1.3+rng()*2.3;
   ctx.globalAlpha=.18+rng()*.24;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx,sy,r,0,Math.PI*2);ctx.fill();
 }ctx.globalAlpha=1;
 const plane=sprites.winterParty?.[0];if(plane&&caveBlend<.95){const t=(elapsed+4)%27;if(t<15){const w=Math.min(drawW*.31,385),px=-w+(drawW+w*2)*t/15;sprite(plane,px,75,w,w*plane.height/plane.width,.65*(1-caveBlend))}}
}
function elementBackground(){
 const bg=calmScenery(ASSET[tunnelActive?'bonus-cavern':isWater()?'water-landscape':'fire-landscape'],tunnelActive?'cavern':settings.level);
 ctx.fillStyle=tunnelActive?'#222448':isWater()?'#126c9c':'#57304a';ctx.fillRect(0,0,drawW,drawH);
 if(bg){const hh=drawGround+15,ww=Math.max(drawW*.85,hh*bg.width/bg.height),pos=cameraX*.10,idx=Math.floor(pos/ww),offset=-(pos%ww);for(let j=-1;offset+j*ww<drawW+ww;j++){ctx.save();ctx.translate(offset+j*ww,0);if((idx+j)%2!==0){ctx.translate(ww,0);ctx.scale(-1,1)}ctx.drawImage(bg,0,0,ww+1,hh);ctx.restore()}}
 const g=ctx.createLinearGradient(0,drawGround,0,drawH);g.addColorStop(0,isFire()?'#6a3a37':'#376f98');g.addColorStop(1,isFire()?'#311c36':'#183b60');ctx.fillStyle=g;ctx.fillRect(0,drawGround,drawW,drawH-drawGround);
 const tile=themedSprites()?.[0];if(tile){const tw=290;for(let x=Math.floor(cameraX/tw)*tw;x<cameraX+drawW+tw;x+=tw)sprite(tile,x-cameraX-1,drawGround-10,tw+3,Math.min(100,drawH-drawGround))}
 if(isWater()){const rng=rand(735);ctx.strokeStyle='#c7f5ff48';ctx.lineWidth=1.5;for(let i=0;i<9;i++){const x=rng()*drawW,y=drawGround-(rng()*drawGround+elapsed*(8+rng()*9))%drawGround,r=3+rng()*8;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()}}
}
function fantasyBackground(){
 const key=settings.level,bg=calmScenery(ASSET[key+'-landscape'],key);
 const colors={palace:['#75ba55','#426b4a'],jungle:['#5db346','#295c3a'],candy:['#f2a4c8','#b774bb'],race:['#4b5060','#272d3b'],desert:['#e1b362','#ad7545'],safari:['#d4ac58','#9a7137'],space:['#526eaa','#212d5d'],magic:['#3f8c83','#28465d'],dino:['#779e51','#425c38']}[key];
 ctx.fillStyle=colors[0];ctx.fillRect(0,0,drawW,drawH);
 if(bg){const hh=drawGround,sourceH=key==='dino'?Math.round(bg.height*.79):bg.height,ww=hh*bg.width/sourceH,pos=cameraX*.11,idx=Math.floor(pos/ww),offset=-(pos%ww);for(let j=-1;offset+j*ww<drawW+ww;j++){ctx.save();ctx.translate(offset+j*ww,0);if((idx+j)%2!==0){ctx.translate(ww,0);ctx.scale(-1,1)}ctx.drawImage(bg,0,0,bg.width,sourceH,0,0,ww+1,hh);ctx.restore()}}
 const g=ctx.createLinearGradient(0,drawGround,0,drawH);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,drawGround,drawW,drawH-drawGround);
 const floorTile=fantasySurface(key,'ground');
 if(floorTile&&!isRace()){
  const th=drawH-drawGround,tw=Math.max(280,th*floorTile.width/floorTile.height);
  for(let x=Math.floor(cameraX/tw)*tw;x<cameraX+drawW+tw;x+=tw)sprite(floorTile,x-cameraX-12,drawGround,tw+24,th);
 }
 if(isRace()){
  ctx.fillStyle='#f7e6cf';ctx.fillRect(0,drawGround, drawW,5);ctx.fillStyle='#f2d66c';ctx.fillRect(0,drawGround+10,drawW,3);
  for(let x=-cameraX%170-170;x<drawW+170;x+=170){ctx.fillStyle='#ecead6';ctx.fillRect(x,drawGround+60,85,5);ctx.fillStyle='#fff';ctx.fillRect(x,drawGround+89,170,6);ctx.fillStyle='#ef6757';ctx.fillRect(x,drawGround+89,85,6)}
  if(worldEnd-cameraX<drawW+80){for(let i=0;i<5;i++)for(let j=0;j<6;j++){ctx.fillStyle=(i+j)%2?'#faf6e9':'#202839';ctx.fillRect(worldEnd-cameraX-55+i*22,drawGround+j*15,22,15)}}
 }else if(!floorTile){
  ctx.fillStyle=({candy:'#ffdfdf',desert:'#ffe0a0',safari:'#f6d980',space:'#ace3ff',magic:'#8de5bc'})[key]||'#a9db76';ctx.fillRect(0,drawGround,drawW,8);
  ctx.fillStyle=({candy:'#f9d5e770',desert:'#fbe2a850',safari:'#f3dd8d50',space:'#b4e8ff50',magic:'#93edc850'})[key]||'#d4ec8350';for(let x=-cameraX%126-126;x<drawW+126;x+=126){ctx.beginPath();ctx.ellipse(x,drawGround+29,42,5,0,0,Math.PI*2);ctx.fill()}
 }
}
function background(){
  if(isBlaster()){blasterBackground();return;}
  if(isFantasy()){fantasyBackground();return}
  if(tunnelActive||isWater()||isFire()){elementBackground();return}
  if(isSnow()){winterBackground();return}
  const cave=caveBlend>.5;const color=(a,b)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],caveBlend))).join(',')+')';const g=ctx.createLinearGradient(0,0,0,drawH);g.addColorStop(0,color([8,174,240],[33,78,113]));g.addColorStop(1,color([182,239,236],[102,166,177]));ctx.fillStyle=g;ctx.fillRect(0,0,drawW,drawH);
  if(!sprites.terrain)return;
  hillLayer(.075,drawGround+100,390,.3*(1-.7*caveBlend));hillLayer(.13,drawGround+140,295,.42*(1-.6*caveBlend));for(let i=-1;i<Math.ceil(drawW/390)+2;i++){const x=i*390-((cameraX*.08)%390);sized(sprites.terrain[12+(i&1)],x+60,150+((i+4)*89%160),70+(i%2)*12,.65*(1-caveBlend));if(caveBlend>.01)sized(sprites.powers[14],x,140+((i+4)*67%220),48,.45*caveBlend)}
  // side-view artwork, with a continuous warm soil foundation under repeating ground tiles.
  ctx.save();ctx.beginPath();let edge=0;const gaps=objects.filter(o=>o.type==='bridge'&&o.x-cameraX>-150&&o.x-cameraX<drawW+150);for(const o of gaps){const left=clamp(o.x-cameraX-92,0,drawW),right=clamp(o.x-cameraX+92,0,drawW);if(left>edge)ctx.rect(edge,drawGround-55,left-edge,drawH-drawGround+60);edge=Math.max(edge,right)}if(edge<drawW)ctx.rect(edge,drawGround-55,drawW-edge,drawH-drawGround+60);ctx.clip();ctx.fillStyle=color([230,155,48],[185,122,56]);ctx.fillRect(0,drawGround+12,drawW,drawH-drawGround-12);const ter=sprites.terrain[0],tw=300;let start=Math.floor(cameraX/tw)*tw;for(let x=start;x<cameraX+drawW+tw;x+=tw){sprite(ter,x-cameraX-1,drawGround-36,tw+3,drawH-drawGround+70)}ctx.restore()
  // A small looping banner plane in the open sky.
  if(caveBlend<.95){const t=(elapsed+4)%27;if(t<15){const a=ASSET.plane;const w=Math.min(drawW*.42,475);const px=-w+(drawW+2*w)*t/15;sprite(a,px,67,w,w*a.height/a.width,.65*(1-caveBlend))}}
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
  if(o.taken||o.x<cameraX-440||o.x>cameraX+drawW+440)return;const x=o.x-cameraX;const P=sprites.powers,T=sprites.terrain,E=sprites.creatures,I=themedSprites();
  if(isBlaster()&&drawBlasterObject(o,x))return;
  if(o.type==='star'){const yy=o.y+Math.sin(elapsed*2.8+o.x*.01)*5;sized(P[14],x,yy+26,66);return}
  if(o.type==='coin'){let y=o.y+Math.sin(elapsed*3+o.x*.02)*4;const im=P[0];const w=38+5*Math.sin(elapsed*4+o.x*.01);sprite(im,x-w/2,y-24,w,47);return}
  if(o.type==='platform'||o.type==='cloud'){if(isFantasy()&&drawFantasyPlatform(o,x))return;sprite(I?I[o.type==='cloud'?1:0]:(o.type==='cloud'?sprites.blocks[5]:T[3]),x-o.w/2,o.y-7,o.w,65);return}
  if(o.type==='spring'){const squash=o.bump?Math.sin(o.bump/.35*Math.PI)*.32:0;sprite(I?I[6]:P[6],x-o.w/2,o.y+o.h*squash,o.w,o.h*(1-squash));return}
  if(o.type==='kickbrick'&&isFantasy()){
   const wall=fantasySurface(settings.level,'ground');
   if(wall){const sw=Math.min(wall.width,wall.height*o.w/o.h),sx=(wall.width-sw)/2;
    ctx.drawImage(wall,sx,0,sw,wall.height,x-o.w/2,o.y,o.w,o.h);
    ctx.strokeStyle='#172b4866';ctx.lineWidth=2;ctx.strokeRect(x-o.w/2+1,o.y+1,o.w-2,o.h-2);return;}
  }
  if(o.type==='block'||o.type==='kickbrick'){const block=I?I[o.spent?4:o.reward?3:2]:sprites.blocks[o.spent?3:o.reward?1:0];const bump=o.bump?Math.sin(o.bump/.23*Math.PI)*14:0;sprite(block,x-o.w/2,o.y-bump,o.w,o.h);if(!o.spent&&o.rewardKind==='grow'){if(I)winterGrowth(x,o.y+52-bump,44);else sized(P[7],x,o.y+52-bump,44)}else if(!o.spent&&o.rewardKind==='food')sized(sprites.food[2],x,o.y+53-bump,40);return}
  if(o.type==='enemy'){
   if(o.hit){sized(P[14],x,o.y,36,.8);return}
   if(o.racer&&isRace()){ctx.save();ctx.translate(x,o.y);ctx.scale(o.face||1,1);sized(sprites.cars[o.index%4],0,0,68);ctx.restore();return}
   if(o.guardian){const off=o.guardian==='snow'?0:4,frozen=o.frozenUntil>gameTime,frame=frozen?0:o.throwWindup>0?2:o.hurtUntil>gameTime?3:Math.floor(gameTime*2)%2;const im=o.guardian==='world'?terrainGuardianSprite(o):sprites.giants[off+frame];ctx.save();ctx.translate(x,o.y+1);ctx.scale(o.face||1,1);if(frozen&&!isMobileSafari)ctx.filter='sepia(.3) saturate(1.8) hue-rotate(145deg)';sized(im,0,0,o.carBoss?125:190);if(frozen&&isMobileSafari){ctx.fillStyle='rgba(155,232,255,.35)';ctx.beginPath();ctx.ellipse(0,-95,62,88,0,0,Math.PI*2);ctx.fill();}ctx.restore();for(let j=0;j<o.maxHp;j++){ctx.fillStyle=j<o.hp?'#ffda68':'#43546b';ctx.beginPath();ctx.arc(x+(j-(o.maxHp-1)/2)*16,o.y-(o.carBoss?140:201),5.5,0,Math.PI*2);ctx.fill()}return}
   if(o.flying&&isSnow()){const frozen=o.frozenUntil>gameTime;ctx.save();if(frozen&&!isMobileSafari)ctx.filter='sepia(.5) saturate(1.8) hue-rotate(145deg)';drawFlying(o,x);if(frozen&&isMobileSafari){ctx.fillStyle='rgba(155,232,255,.38)';ctx.beginPath();ctx.arc(x,o.y-26,34,0,Math.PI*2);ctx.fill();}ctx.restore();return}
   const im=o.themeEnemy>=16?avatarSprite(o.themeEnemy===16?75:76,o.flying?'jump':'run',Math.floor(gameTime*4)):o.themeEnemy!==undefined?sprites.worldCreatures[o.themeEnemy]:I?I[8+(o.index%(isChristmas()?3:2))]:E[o.index===0?(Math.floor(elapsed*3)%2):o.index];
   const h=o.snowman?105:o.flying?60:o.themeEnemy!==undefined?73:60,frozen=o.frozenUntil>gameTime;
   ctx.save();ctx.translate(x,o.y+2-(o.themeEnemy!==undefined?Math.abs(Math.sin(gameTime*5+o.base))*3:0));ctx.scale(o.face||1,1);if(frozen&&!isMobileSafari)ctx.filter='sepia(.5) saturate(2) hue-rotate(145deg)';sized(im,0,0,h);if(frozen&&isMobileSafari){ctx.fillStyle='rgba(155,232,255,.38)';ctx.beginPath();ctx.ellipse(0,-h*.5,h*.42,h*.46,0,0,Math.PI*2);ctx.fill();}
   if(frozen&&o.webbed){ctx.strokeStyle='#f3fbff';ctx.lineWidth=2.5;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(0,-h*.48);ctx.lineTo(Math.cos(a)*h*.52,-h*.48+Math.sin(a)*h*.52);ctx.stroke()}for(let j=1;j<=2;j++){ctx.beginPath();ctx.arc(0,-h*.48,h*.20*j,0,Math.PI*2);ctx.stroke()}}
   ctx.restore();
   if(o.throwWindup>0){const a=.8+.2*Math.sin(elapsed*7);sized(sprites.food[5],x+(o.throwFace||1)*43,o.y-90,30,a);}
   return
  }
  if(o.type==='animal'){ctx.save();ctx.translate(x,o.y-Math.abs(Math.sin(gameTime*3+o.base))*7);ctx.scale(o.face||1,1);sized(isWater()?(o.index%2?sprites.dynamic[3]:avatarSprite(6)):sprites.dynamic[o.index],0,0,83);ctx.restore();return}
  if(o.type==='magic'){const y=o.y+29+Math.sin(gameTime*3+o.x*.01)*5;const c=['#a3eaff','#ff9d49','#d7a5ff'][o.index];ctx.save();if(isMobileSafari){ctx.fillStyle=c;ctx.globalAlpha=.28;ctx.beginPath();ctx.arc(x,y-33,38,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}else{ctx.shadowColor=c;ctx.shadowBlur=10;}sized(sprites.dynamic[4+o.index],x,y,66);ctx.restore();return}
  if(o.type==='food'||o.type==='snowpower'){const im=sprites.food?.[o.type==='snowpower'?4:o.index];sized(im,x,o.y+29+Math.sin(elapsed*2.2+o.x*.01)*3,o.type==='snowpower'?65:56);return}
  if(o.type==='power'){const y=o.y+28+Math.sin(elapsed*3)*7;if(I&&o.index===7)winterGrowth(x,y,70);else sized(P[o.index],x,y,o.index===7?74:62);return}
  if(o.type==='gift'){sized(I?I[11]:P[o.index],x,ground+4,66);return}
  if(o.type==='flag'){sized(P[15],x,ground+3,114);return}
  if(o.type==='ride'||o.type==='pet'){
  const yy=o.y+35+Math.sin(gameTime*3+o.x*.01)*5;
  const im=o.type==='ride'?(o.ride===6?sprites.cars[0]:sprites.rides[o.ride]):avatarSprite(o.avatar);
  sized(im,x,yy,o.type==='ride'?90:85);
  ctx.save();ctx.fillStyle='#15334bdc';ctx.font='bold 15px system-ui';ctx.textAlign='center';const label=o.type==='ride'?o.name:'Rescue buddy';const tw=ctx.measureText(label).width+20;ctx.fillRect(x-tw/2,yy-112,tw,23);ctx.fillStyle=o.color;ctx.fillText(label,x,yy-95);ctx.restore();return;
 }
 if(o.type==='portal'&&o.elevated){
  const y=o.y-65;ctx.save();ctx.strokeStyle=o.color;ctx.lineWidth=9;ctx.fillStyle='#5d3883a0';ctx.beginPath();ctx.ellipse(x,y,41,65,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff4ca';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,33,56,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('Bonus',x,y+4);ctx.restore();return;
 }
 if(o.type==='portal'||o.type==='exitPortal'){sized(I?I[5]:T[o.index],x,ground+3,160);return}
  if(o.type==='tree'){sized(I?I[7]:T[15],x,ground+5,I?245:210,I ? .87 : .85);return}
  if(o.type==='bridge'){sprite(T[6],x-106,ground-50,212,104,.98)}
}
function drawHeroGlow(p,x,y,hh,av){
 const powered=p.freeze>0||p.heroCharge>0||p.haste>0||p.starPower>0||p.shield>0||p.grow>0;
 if(!powered)return;
 const color=p.shield>0?'#a5f4ff':p.freeze>0?'#9be8ff':p.heroCharge>0?heroAbility(av).color:p.starPower>0?'#fff0a2':'#ffac60';
 const radius=Math.max(12,hh*.47);
 // Soft halo behind the lower body, not a flat circle or bounding box.
 const glow=ctx.createRadialGradient(x,y-hh*.38,1,x,y-hh*.38,radius);
 glow.addColorStop(0,color+'66');glow.addColorStop(.42,color+'36');glow.addColorStop(1,color+'00');
 ctx.save();ctx.fillStyle=glow;ctx.fillRect(x-radius,y-hh*.38-radius,radius*2,radius*2);ctx.restore();
 // A tiny bright accent conveys stored charge, separate from the actual shield.
 if(p.heroCharge>0||p.shield>0){
  const gx=x+(p.face||1)*hh*.30,gy=y-hh*.35,r=Math.max(5,hh*.095);
  const spark=ctx.createRadialGradient(gx,gy,0,gx,gy,r);
  spark.addColorStop(0,'#ffffffb0');spark.addColorStop(.28,color+'88');spark.addColorStop(1,color+'00');
  ctx.save();ctx.fillStyle=spark;ctx.fillRect(gx-r,gy-r,r*2,r*2);ctx.restore();
 }
}
function drawHero(p){
 const neighbors=players.filter(q=>Math.abs(q.x-p.x)<110&&Math.abs(q.y-p.y)<100).sort((a,b)=>a.x-b.x||a.id-b.id);
 const rank=neighbors.indexOf(p),overlap=neighbors.length>1?Math.max(0,1-(Math.max(...neighbors.map(q=>q.x))-Math.min(...neighbors.map(q=>q.x)))/110):0;
 const targetOffset=(rank-(neighbors.length-1)/2)*115*overlap;p.displayOffset=lerp(p.displayOffset||0,targetOffset,.18);
 const xx=clamp(p.x-cameraX+p.displayOffset,48,drawW-48),air=!p.landed,av=p.avatar??getAvatar(p.id);
 const casting=av>=57&&p.castUntil>gameTime;const kicking=p.kickTimer>0,activeKick=p.kickTimer>.065&&p.kickTimer<.34;
 const crouching=!air&&!kicking&&p.duckAmount>=.18;
 const hh=153*viewScale*heroGeometryScale(p)*(crouching?crouchHeight(av,p.duckAmount):1);
 const walking=!air&&!crouching&&!kicking&&!paused&&!autoHold&&p.walkMoving&&Math.abs(p.vx)>3;
 const phase=p.walkPhase??.25;
 let pose=av>=77?blasterVisualPose({finished:state==='finished',crouching,air,casting:casting||kicking,walking,firing:isBlaster()&&p.fireUntil>gameTime}):state==='finished'?'win':(casting||isBlaster()&&p.fireUntil>gameTime)&&!crouching?'kick':kicking?(activeKick?'kick':'idle'):air?(p.vy<0?'jump':'fall'):walking?'run':'idle';
 if(av>=77&&isBlaster()){if(crouching&&p.walkMoving)pose=phase<.5?'crouchRun':'crouch';else if(!crouching&&!air&&!casting&&p.fireUntil>gameTime&&p.fireAngle<-.24)pose='aim';}
 const im=crouching?crouchSprite(av,p.duckAmount>=.6):avatarSprite(av,pose,Math.floor(phase*(av>=16?8:4)));
 const buddy=(av>=6&&av<10)||(av>=35&&av<57);const bob=!walking||!buddy?0:-Math.abs(Math.sin(phase*Math.PI*2))*3;
 ctx.globalAlpha=.22;ctx.fillStyle=isSnow()?'#537b99':'#28562b';ctx.beginPath();ctx.ellipse(xx,p.landed?p.y+3:Math.min(ground,p.y+30),hh*.28*(air?.65:1),8,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 drawHeroGlow(p,xx,p.y,hh,av);
 if(p.companion!==null&&p.companion!==undefined){const px=xx-(p.face||1)*(hh*.82+18);ctx.save();ctx.translate(px,p.y-Math.abs(Math.sin(gameTime*7+p.id))*5);ctx.scale(p.face||1,1);sized(avatarSprite(p.companion,walking?'run':'idle',Math.floor(gameTime*5)),0,0,Math.min(70,hh*.5),.95);ctx.restore()}
 ctx.save();ctx.translate(xx,p.y+bob);ctx.scale(p.face||1,1);if(isWater()&&air&&!kicking){ctx.translate(0,-hh*.46);ctx.rotate(.63+Math.sin(gameTime*5+p.id)*.12);ctx.translate(0,hh*.46)}if(buddy&&walking&&!air){const stride=Math.sin(phase*Math.PI*2);ctx.rotate(stride*(av>=35?.13:.06))}if(av>=35&&av<57&&(air||activeKick))ctx.rotate(activeKick?.18:Math.max(-.13,Math.min(.13,p.vy/3000)));if(isBlaster()&&p.mechUntil>gameTime){const machine=sprites.actionMachines[BLASTER_THEME[settings.level].index],mh=hh*.93,mw=mh*machine.width/machine.height;sized(avatarSprite(av,'idle'),-mw*.13,-mh*.42,hh*.62);sprite(machine,-mw/2,-mh,mw,mh);p.weaponGrip={face:p.face||1,x:mw*.43,y:-mh*.54};}else if(isRace()||(p.rideTime>0&&p.rideKind!==null)){
  const car=isRace()?sprites.cars[p.id%4]:p.rideKind===6?sprites.cars[p.id%4]:sprites.rides[p.rideKind],cw=hh*1.26,ch=cw*car.height/car.width;
  // Keep the familiar character visible in their own open-cockpit car.
  const driverHeight=hh*.66,driver=avatarSprite(av,crouching?'fall':'idle');sized(driver,-cw*.08,-ch*.37,driverHeight);
  sprite(car,-cw/2,-ch,cw,ch);
  if(walking){ctx.fillStyle='#fff1b5';ctx.globalAlpha=.5;for(let j=0;j<3;j++)ctx.fillRect(-cw*.66-j*14,-ch*.22+j*5,12,3);ctx.globalAlpha=1}
 }else if(av>=77)drawActionHero(p,av,pose,phase,hh);else if(walking&&!buddy&&!casting)drawGait(av,phase,hh);else sized(im,0,0,hh);if(activeKick){ctx.strokeStyle='rgba(255,243,175,.85)';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(hh*.28,-hh*.3);ctx.quadraticCurveTo(hh*.65,-hh*.32,hh*.82,-hh*.12);ctx.stroke()}ctx.restore();
 if(p.starPower>0){sized(sprites.powers[3],xx-hh*.47,p.y-hh*.63,36,.9)}if(p.grow>0){ctx.globalAlpha=.72;sized(sprites.powers[14],xx+hh*.4,p.y-hh*.62,27);ctx.globalAlpha=1}
 if(isWater()&&air){ctx.strokeStyle='#d3faffb0';ctx.lineWidth=2;for(let i=0;i<4;i++){const t=(gameTime*.7+i*.25)%1;ctx.globalAlpha=1-t;ctx.beginPath();ctx.arc(xx-p.face*(26+t*65),p.y-hh*.4-t*60,4+t*5,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1}

 if(p.heroCharge>0){ctx.fillStyle=heroAbility(av).color;ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillText('✦'+p.heroCharge,xx+hh*.46,p.y-hh*.72)}
 if(p.snowAmmo>0){
  const yy=p.y-hh*.92,xx2=xx+hh*.48;ctx.fillStyle='#234e78e8';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(xx2-3,yy-13,48,25,12);else ctx.rect(xx2-3,yy-13,48,25);ctx.fill();
  sized(sprites.food[5],xx2+9,yy+10,19);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText(p.snowAmmo,xx2+30,yy+6);
 }
 if(players.length>1){ctx.fillStyle=palette[p.id];ctx.beginPath();ctx.arc(xx,p.y-hh-15,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillText(p.id+1,xx,p.y-hh-9)}
}
// Small vector effects at canvas resolution, no per-frame image filtering.
function powerStar(cx,cy,r,points=5,rotation=0){
 ctx.beginPath();for(let i=0;i<points*2;i++){const a=rotation+i*Math.PI/points-Math.PI/2,k=i%2?r*.43:r;const x=cx+Math.cos(a)*k,y=cy+Math.sin(a)*k;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();
}
function drawPowerProjectile(b,x){
 const r=b.r,face=Math.sign(b.vx)||1,style=b.style||'bolt';
 ctx.save();ctx.translate(x,b.y);ctx.scale(face,1);ctx.lineCap='round';ctx.lineJoin='round';
 // Colored energy streak and a soft, readable white core.
 ctx.globalAlpha=.34;ctx.strokeStyle=b.color;ctx.lineWidth=r*.91;ctx.beginPath();ctx.moveTo(-r*2.6,0);ctx.lineTo(-r*.45,0);ctx.stroke();ctx.globalAlpha=1;
 ctx.fillStyle=b.color;ctx.strokeStyle='#fff';ctx.lineWidth=2.5;
 if(style==='star'||style==='frost'){
  ctx.save();ctx.rotate(elapsed*4);powerStar(0,0,r,style==='frost'?6:5);ctx.fill();ctx.stroke();
  if(style==='frost'){ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r*.77,Math.sin(a)*r*.77);ctx.stroke()}}ctx.restore();
 }else if(style==='note'){
  ctx.beginPath();ctx.ellipse(-r*.28,r*.31,r*.62,r*.43,-.3,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle=b.color;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(r*.25,r*.27);ctx.lineTo(r*.25,-r);ctx.quadraticCurveTo(r*.94,-r*.75,r*.86,-r*.2);ctx.stroke();
 }else if(style==='leaf'){
  ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,-r*1.45,r,0);ctx.quadraticCurveTo(0,r*1.3,-r,0);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-r*.65,0);ctx.lineTo(r*.7,0);ctx.stroke();
 }else if(style==='heart'){
  ctx.beginPath();ctx.moveTo(0,r*.86);ctx.bezierCurveTo(-r*2,-r*.25,-r*.65,-r*1.4,0,-r*.36);ctx.bezierCurveTo(r*.65,-r*1.4,r*2,-r*.25,0,r*.86);ctx.fill();ctx.stroke();
 }else if(style==='bubble'||style==='web'){
  ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.stroke();
  if(style==='web'){ctx.lineWidth=1.7;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke()}ctx.beginPath();ctx.arc(0,0,r*.56,0,Math.PI*2);ctx.stroke()}
  else{ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-r*.32,-r*.34,r*.22,r*.10,-.6,0,Math.PI*2);ctx.fill()}
 }else if(style==='arrow'){
  ctx.strokeStyle=b.color;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-r*1.65,0);ctx.lineTo(r*.7,0);ctx.stroke();ctx.fillStyle='#fff7be';ctx.beginPath();ctx.moveTo(r*1.3,0);ctx.lineTo(r*.3,-r*.5);ctx.lineTo(r*.3,r*.5);ctx.closePath();ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-r,-r*.5);ctx.lineTo(-r*1.5,0);ctx.lineTo(-r,r*.5);ctx.stroke();
 }else if(style==='prism'||style==='crystal'){
  const sides=style==='prism'?4:6;ctx.save();ctx.rotate(elapsed*3);ctx.beginPath();for(let j=0;j<sides;j++){const a=j*Math.PI*2/sides;const x=Math.cos(a)*r,y=Math.sin(a)*r;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill();ctx.stroke();ctx.globalAlpha=.65;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-r,0);ctx.lineTo(0,-r);ctx.closePath();ctx.fill();ctx.restore();
 }else if(style==='rocket'){
  ctx.fillStyle=b.color;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-r*.8,-r*.65,r*1.75,r*1.3,r*.3);else ctx.rect(-r*.8,-r*.65,r*1.75,r*1.3);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';for(let j=0;j<3;j++)ctx.fillRect(r*.45,-r*.45+j*r*.33,r*.4,r*.13);ctx.fillStyle='#ffe576';ctx.beginPath();ctx.moveTo(-r*.65,-r*.35);ctx.lineTo(-r*1.9,0);ctx.lineTo(-r*.65,r*.35);ctx.closePath();ctx.fill();
 }else if(style==='flame'){
  ctx.beginPath();ctx.moveTo(-r*1.9,0);ctx.quadraticCurveTo(-r*.55,-r*1.45,r*.55,-r*.72);ctx.quadraticCurveTo(r*1.5,0,r*.55,r*.72);ctx.quadraticCurveTo(-r*.65,r*1.45,-r*1.9,0);ctx.fill();ctx.stroke();ctx.fillStyle='#fff0b9';ctx.beginPath();ctx.ellipse(r*.12,0,r*.58,r*.48,0,0,Math.PI*2);ctx.fill();
 }else{
  ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*.73,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(r*.25,0,r*.55,r*.36,0,0,Math.PI*2);ctx.fill();
 }ctx.restore();
}
function drawPowerBurst(b){
 const t=1-b.life/b.max,x=b.x-cameraX,y=b.y,r=b.r*(.18+t),style=b.style||'ring';
 if(x<-750||x>drawW+750)return;
 ctx.save();ctx.globalAlpha=(1-t)*.88;ctx.strokeStyle=b.color;ctx.fillStyle=b.color;ctx.lineCap='round';ctx.lineJoin='round';
 if(style==='spark'){
  const glow=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r*.7));glow.addColorStop(0,'#fff7da');glow.addColorStop(.35,b.color);glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r*.7,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#fff4ce';ctx.lineWidth=Math.max(1,5*(1-t));for(let j=0;j<10;j++){const a=j*Math.PI/5;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.38,y+Math.sin(a)*r*.38);ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.stroke();}
 }else if(b.range){
  const end=x+b.face*b.range,amp=style==='electric'?18:style==='dash'?10:style==='wave'?28:style==='wind'?23:style==='hair'?21:0;
  const line=(offset=0)=>{ctx.beginPath();ctx.moveTo(x,y+offset);for(let i=1;i<=24;i++){const zig=style==='electric'?(i%2?-1:1):Math.sin(i*.65-t*4);ctx.lineTo(x+(end-x)*i/24,y+offset+zig*amp);}};
  if(style==='hair'||style==='wind'||style==='wave'){ctx.globalAlpha=(1-t)*.55;ctx.lineWidth=9;line(-17);ctx.stroke();line(17);ctx.stroke();ctx.globalAlpha=(1-t)*.88;}

  ctx.lineWidth=(style==='dash'?34:29)*(1-t)+4;line();ctx.stroke();
  ctx.strokeStyle='#fff';ctx.lineWidth=10*(1-t)+2;line();ctx.stroke();
  ctx.strokeStyle=b.color;ctx.lineWidth=4;for(let i=1;i<=4;i++){const xx=x+(end-x)*i/4;ctx.beginPath();ctx.moveTo(xx-b.face*22,y-22);ctx.lineTo(xx,y);ctx.lineTo(xx-b.face*22,y+22);ctx.stroke()}
 }else if(style==='stomp'){
  // The earthquake ring spreads along the floor, with visible rock shards.
  ctx.lineWidth=12*(1-t)+2;ctx.beginPath();ctx.ellipse(x,y+32,r,r*.22,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#ffeac0';ctx.lineWidth=3;for(let i=0;i<6;i++){const xx=x+(i-2.5)*r*.34;ctx.beginPath();ctx.moveTo(xx,y+26);ctx.lineTo(xx+16,y+42);ctx.lineTo(xx-2,y+57);ctx.stroke();}
 }else if(style==='vine'){
  ctx.lineWidth=7;for(let i=0;i<7;i++){const xx=x+(i-3)*r*.27;ctx.beginPath();ctx.moveTo(xx,y+28);ctx.quadraticCurveTo(xx-20,y-24,xx+7,y-r*.28);ctx.stroke();ctx.beginPath();ctx.ellipse(xx-9,y-r*.16,16,7,-.7,0,Math.PI*2);ctx.fill()}
 }else if(style==='rose'){
  ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(x,y,r,r*.78,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<10;i++){const a=i*Math.PI/5+elapsed;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*.85,y+Math.sin(a)*r*.65,12,7,a,0,Math.PI*2);ctx.fill();}
 }else if(style==='roar'||style==='wave'){
  for(let j=0;j<3;j++){ctx.globalAlpha=(1-t)*(.9-j*.2);ctx.lineWidth=8-j*2;ctx.beginPath();ctx.ellipse(x,y,r*(1-j*.20),r*.50*(1-j*.15),0,0,Math.PI*2);ctx.stroke();}
 }else if(style==='spin'||style==='beat'||style==='shield'){

  for(let i=0;i<3;i++){ctx.globalAlpha=(1-t)*(.85-i*.19);ctx.lineWidth=7-i;ctx.beginPath();ctx.ellipse(x,y,r*(1-i*.21),r*(style==='spin'?.52:style==='shield'?.85:.72)*(1-i*.18),0,0,Math.PI*2);ctx.stroke()}
  if(style==='beat'){for(let i=0;i<6;i++){const a=i*Math.PI/3+elapsed;ctx.beginPath();ctx.arc(x+Math.cos(a)*r,y+Math.sin(a)*r*.7,5,0,Math.PI*2);ctx.fill()}}
 }else{
  ctx.lineWidth=8*(1-t)+2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  if(style!=='ring'){ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62);ctx.lineTo(x+Math.cos(a)*r*1.09,y+Math.sin(a)*r*1.09);ctx.stroke()}}
 }ctx.restore();
}
function render(){
 if(isSport()&&sportSession&&state!=='menu'&&state!=='setup'){const factor=scale*dpr;ctx.setTransform(factor,0,0,factor,0,0);sportSession.draw(ctx,W,H,{avatar:avatarSprite,...(sportAsset||{})});return;}
 const view=coopView(state!=='menu'&&(players.length>1||isBlaster())?cameraZoom:1,W,H,ground);
 drawW=view.width;drawH=view.height;drawGround=view.ground;
 const factor=scale*dpr*view.zoom;ctx.setTransform(factor,0,0,factor,0,0);background();if(!sprites.heroes)return;
 ctx.translate(0,view.offsetY);
  for(const o of objects)if(['tree','portal','exitPortal'].includes(o.type))drawObj(o);
  for(const o of objects)if(['platform','cloud','spring','block','kickbrick','bridge','flag'].includes(o.type))drawObj(o);
  for(const o of objects)if(['coin','star','power','gift','food','snowpower','enemy','animal','magic','ride','pet','capsule'].includes(o.type))drawObj(o);
  if(isBlaster()&&worldEnd-cameraX<drawW+300)sized(sprites.actionEnemies[8],worldEnd-cameraX,ground+4,205);
  if(!isBlaster()&&!tunnelActive&&worldEnd-cameraX<drawW+300){sized(isSnow()?sprites.winterParty[1]:ASSET.cake,worldEnd-cameraX,ground+6,240);sized(isSnow()?themedSprites()[7]:sprites.powers[10],worldEnd-cameraX+210,ground+4,160)}
  if(state==='menu'){sized(avatarSprite(getAvatar(0)),drawW*.105,ground,145*heroBaseScale(getAvatar(0)));if(settings.players>1)sized(avatarSprite(getAvatar(1)),drawW*.24,ground,145*heroBaseScale(getAvatar(1)));sized(isSnow()?sprites.winterParty[1]:ASSET.cake,drawW*.87,ground,165)}else for(const p of [...players].reverse())drawHero(p);
  if(isBlaster())drawBlasterShots();
  for(const b of snowballs){const x=b.x-cameraX;if(x>-80&&x<drawW+80){if(b.magic||b.worldOrb)drawPowerProjectile(b,x);else sized(sprites.food[5],x,b.y+b.r,b.r*2)}}
  for(const c of confetti){ctx.globalAlpha=clamp(c.life,0,1);if(c.coin)sprite(sprites.powers[0],c.x-cameraX,c.y,c.size*2,c.size*2,clamp(c.life,0,1));else if(c.brick)sprite(isSnow()?themedSprites()[2]:sprites.blocks[4],c.x-cameraX,c.y,c.size*2,c.size*2,clamp(c.life,0,1));else if(c.dust){ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(c.x-cameraX,c.y,c.size*(1.3-c.life),0,Math.PI*2);ctx.fill()}else{ctx.fillStyle=c.color;ctx.fillRect(c.x-cameraX,c.y,c.size,c.size)}ctx.globalAlpha=1}
  for(const b of bursts)drawPowerBurst(b);
  if(tunnelFlash>0){ctx.setTransform(factor,0,0,factor,0,0);ctx.fillStyle='rgba(80,170,225,'+tunnelFlash*.32+')';ctx.fillRect(0,0,drawW,drawH)}
}
let renderFps=60,renderFrameCount=0,renderFpsAt=performance.now();
function loop(now){
 if(state==='menu'&&document.getElementById('menu')?.classList.contains('browsing')){last=now;requestAnimationFrame(loop);return}
 const dt=Math.max(0,(now-last)/1000);last=now;
 renderFrameCount++;if(now-renderFpsAt>=500){renderFps=Math.round(renderFrameCount*1000/(now-renderFpsAt));renderFrameCount=0;renderFpsAt=now;}
 // Preserve real-time movement across occasional slow frames without oversized physics steps.
 for(const step of physicsSteps(dt))update(step);
 render();
 if(cameraUiReady&&stream&&state==='playing')updateCameraAssist(now);
 if(diagVisible&&now-lastDiagPaint>200){lastDiagPaint=now;paintDiag();}
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function dialog(html){$('#overlay').classList.remove('cameraDock');$('#overlay').innerHTML='<div class="dialog">'+html+'</div>';$('#overlay').classList.remove('hidden')}
function closeDialog(){$('#overlay').classList.remove('cameraDock');$('#overlay').classList.add('hidden');$('#overlay').innerHTML=''}
function sportAction(i,type){
 if(!sportSession||state!=='playing'||paused||autoHold||tutorialRemaining>0)return false;
 const ok=sportSession.action(i,type);if(ok)refreshSportHUD();return ok;
}
function updateSport(dt){
 elapsed+=dt;gameTime+=dt;const now=performance.now(),freshness=getMotionFreshnessMs();
 const inputs=players.map(p=>{const active=settings.mode!=='camera'||(!p.trackingMissing&&now-p.motionAt<=freshness);return {active,direction:active?(p.inputDir??(settings.mode==='camera'?p.cameraDir:0)):0,brake:p.duckInput||(active&&settings.mode==='camera'&&p.cameraDuck)};});
 const actual=sportSession.actors||sportSession.players;if(actual)actual.forEach((p,i)=>{p.avatar=players[i]?.avatar??p.avatar;});sportSession.step(dt,inputs);if(gameTime-sportHudAt>.12){sportHudAt=gameTime;refreshSportHUD();}if(sportSession.status().done){refreshSportHUD();finish();}
}
function refreshSportHUD(){
 if(!sportSession)return;const info=sportSession.status(),key=JSON.stringify([info.caption,info.score,info.players]);
 if(sportStatusKey!==key){sportStatusKey=key;$('#score').textContent=info.score;$('#sportHud').innerHTML='<strong>'+info.caption+'</strong><div>'+info.players.map(p=>'<span style="--sport-color:'+palette[p.id]+'"><b>P'+(p.id+1)+'</b> '+p.stat+'</span>').join('')+'</div>';}
 $('#progress span').style.width=(info.progress*100).toFixed(1)+'%';
}
function finishSport(){
 const info=sportSession.status(),handsFree=settings.mode==='camera'&&motionMode!=='off'&&motionReady;clearTouchInputs();state='finished';paused=true;document.body.classList.remove('touchPlaying');$('#touch').classList.add('hidden');if(!handsFree){stopCamera();releaseAwake();}syncTVView();
 const all=medals();all[settings.level]={cleared:true,best:Math.max(info.score,all[settings.level]?.best||0)};try{localStorage.setItem(medalKey,JSON.stringify(all));}catch{}showMedals();sound(750,.25,'triangle');
 dialog('<div class="victory-medal">🏅</div><h2>'+info.title+' complete!</h2><p>'+info.results.join('<br>')+'</p><button id="again" class="primary">'+(handsFree?'Play again in 5 seconds':'Play again')+'</button><button id="finishHome" class="secondary">Main menu</button>');
 $('#again').onclick=startGame;$('#finishHome').onclick=returnMenu;if(handsFree)nextLevelTimer=setTimeout(startGame,5000);
}

function syncGameCards(){
 for(const b of document.querySelectorAll('[data-group="game"] button')){const on=b.dataset.value===settings.game;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}
 for(const b of document.querySelectorAll('[data-group="level"] button'))b.hidden=isSport()?b.dataset.value!==settings.level:isBlaster()?!BLASTER_LEVELS.includes(b.dataset.value):BLASTER_LEVELS.includes(b.dataset.value)||!!SPORTS[b.dataset.value];
}
function beginGestureTutorial(){
 tutorialRemaining=5;tutorialLabel='';tutorialWallAt=performance.now();tutorialWasReady=settings.mode!=='camera';const el=$('#gestureTutorial');el.classList.remove('hidden');
 const list=faceMode()?[['↔','Tilt head','Move'],['☝','Tap screen',isSport()?SPORTS[settings.level].action:'Jump'],['⌃','Raise eyebrows','Power'],...(settings.faceBlink==='on'?[['◉','Double blink','Power']]:[]),...(isBlaster()?[['✦','Auto-fire','Automatic']]:[])]:isSport()?sportTutorial(settings.level,handsMode()?'hands':settings.mode):handsMode()?[['✋','Back of hand','Forward'],['🖐','Palm','Back'],['☝','Flick','Jump'],['✌','V','Leap'],['🤟','3 fingers','Attack'],['✊','Fist','Duck']]:settings.mode==='camera'?[['↔','Lean','Move'],['🙌',settings.position==='standing'?'Hop or hands up':'Hands up','Jump'],['👉','Reach',isBlaster()?'Fire / ↗ aim':'Attack'],['👐','Arms wide','Power'],['⬇','Bend',isBlaster()?'Crouch + fire':'Duck'],['🙅','Cross arms','Pause / resume']]:[['◀ ▶','Arrows','Move'],['↑','Jump','Leap'],['✦',isBlaster()?'Fire':'Kick',isBlaster()?'Aim assists drones':'Attack'],['⬇','Duck',isBlaster()?'Crouch-run':'Crouch'],['Ⅱ','Pause','Menu'],['⚡','Power','Special']];
 el.querySelector('.gesture-grid').innerHTML=list.map(([icon,title,desc])=>'<div><b>'+icon+'</b><strong>'+title+'</strong><small>'+desc+'</small></div>').join('');
 el.querySelector('h2').textContent=levelNames[settings.level];el.querySelector('.gesture-count').textContent='5';$('#blasterHud').classList.toggle('hidden',!isBlaster());if(isBlaster())refreshBlasterHUD();if(isSport())refreshSportHUD();
}
function tickTutorial(dt){
 const now=performance.now(),wallDelta=Math.max(0,(now-tutorialWallAt)/1000);tutorialWallAt=now;if(tutorialWasReady)tutorialRemaining=Math.max(0,tutorialRemaining-wallDelta);tutorialWasReady=true;
 const label=String(Math.ceil(tutorialRemaining));
 if(label!==tutorialLabel){tutorialLabel=label;$('#gestureTutorial .gesture-count').textContent=label;}
 if(tutorialRemaining===0){$('#gestureTutorial').classList.add('hidden');for(const s of slots)if(s.universal){s.universal.armed.jump=false;s.universal.armed.special=false;s.universal.armed.pause=false;}if(typeof faceMode==='function'&&faceMode()&&slots[0]?.faceState)resetFaceActions(slots[0].faceState);clearManualInput();sound(650,.12,'triangle');}
}
const weaponThumbnails=new Map();
let blasterHudKey='';
function weaponThumbnail(id){
 if(!weaponThumbnails.has(id)){const im=sprites.actionProps[id],c=document.createElement('canvas');c.width=64;c.height=40;const ratio=Math.min(62/im.width,38/im.height);c.getContext('2d').drawImage(im,(64-im.width*ratio)/2,(40-im.height*ratio)/2,im.width*ratio,im.height*ratio);weaponThumbnails.set(id,c.toDataURL('image/png'));}
 return weaponThumbnails.get(id);
}
function refreshBlasterHUD(){
 const key=players.map(p=>[p.id,p.health,p.lives,p.weapon,p.heroCharge,Math.ceil(Math.max(0,(p.mechUntil||0)-gameTime))].join(':')).join('|');
 if(key===blasterHudKey)return;blasterHudKey=key;
 $('#blasterHud').innerHTML=players.map(p=>'<div style="--p:'+palette[p.id]+'"><b>P'+(p.id+1)+'</b> <span class="hp">'+('♥'.repeat(p.health))+'</span> <small>'+p.lives+' lives · <img class="weapon-icon" src="'+weaponThumbnail(p.weapon)+'" alt=""> '+WEAPONS[p.weapon].name+' · ⚡ '+p.heroCharge+(p.mechUntil>gameTime?' · ⚙ '+Math.ceil(p.mechUntil-gameTime)+'s':'')+'</small></div>').join('');
}
function shootArcade(i,direction,forceUp=false){
 const p=players[i];if(!p||state!=='playing'||paused||autoHold||tutorialRemaining>0)return false;
 const w=WEAPONS[p.weapon],mech=p.mechUntil>gameTime;if(gameTime-p.shotAt<w.rate*(mech?.63:1))return false;
 const face=direction||p.face||1;p.face=face;p.shotAt=gameTime;p.fireUntil=gameTime+.14;
 const hs=heroGeometryScale(p),grip=(p.avatar>=77||mech)&&p.weaponGrip?.face===face?p.weaponGrip:null;
 let x=p.x+face*(grip?.x??43*hs),y=p.y+(grip?.y??-(p.duck?38:70)*hs);
 let angle=chooseBlasterAngle({x,y},face,objects,forceUp||!!p.cameraAim);
 if(p.avatar>=77&&!mech&&!p.duck&&p.landed&&angle<-.24){const im=avatarSprite(p.avatar,'aim'),a=actionAnchors(im,true),f=153*viewScale*hs/im.height;x=p.x+face*(a.muzzleX-a.anchor)*f;y=p.y+(a.muzzleY-im.height)*f;angle=chooseBlasterAngle({x,y},face,objects,forceUp||!!p.cameraAim);}
 p.fireAngle=angle;
 for(const a of w.spread){const v=blasterVelocity(face,w.speed,angle,a);arcadeShots.push({x,y,...v,r:w.radius*(mech?1.35:1),life:1.45,color:w.color,damage:w.damage+(mech?2:0),owner:i,pierce:w.pierce||mech,homing:w.homing,weapon:p.weapon,hit:new Set()});}
 if(arcadeShots.length>180)arcadeShots.splice(0,arcadeShots.length-180);
 sound(p.weapon===4?170:330+p.weapon*75,.055,'triangle');return true;
}
function arcadeSpecial(p){
 if(!p||paused||tutorialRemaining>0||gameTime-p.heroAt<.65||p.heroCharge<=0)return false;
 const a=heroAbility(p.avatar),face=p.face||1;p.heroCharge--;p.heroAt=gameTime;p.castUntil=gameTime+.36;
 for(const k of ['shield','haste','wings','magnet'])if(a[k])p[k]=Math.max(a[k],p[k]||0);
 const range=Math.max(270,a.range||a.radius||470);
 impact(p.x,p.y-65,a.color,2.6,a.style,face);
 if(a.beam&&bursts.length){bursts.at(-1).range=range;}
 impact(p.x,p.y-65,'#fff4ce',1.5,'spark',face);
 for(const o of objects){if(o.taken||o.hit||Math.abs(o.x-p.x)>range||Math.abs(robotCenter(o)-p.y)>320)continue;if(!a.area&&(o.x-p.x)*face<-70)continue;if(o.robotKind){hitRobot(o,p,o.robotKind==='boss'?12:8,a.name);if(a.freeze)o.frozenUntil=gameTime+3;}else if(o.type==='kickbrick')hitBlock(o,p)}
 if(!a.area)for(let j=-1;j<=1;j++)arcadeShots.push({x:p.x+face*60,y:p.y-85,vx:face*950,vy:j*100,r:22,life:.85,color:a.color,damage:5,owner:p.id,pierce:true,hit:new Set()});
 say(a.name+'!',1000);sound(580,.18,'triangle');return true;
}
function hitRobot(o,p,amount,reason='Blast'){
 if(o.hit||o.taken)return false;const dead=damageRobot(o,amount);o.hitAt=gameTime;
 if(dead){o.hit=true;score+=o.robotKind==='boss'?100:5;if(p)p.stars+=o.robotKind==='boss'?100:5;$('#score').textContent=score;impact(o.x,robotCenter(o),o.guardian?'#d2f7ff':'#ffcc6b',o.guardian?4.0:1.65,'spark');impact(o.x,robotCenter(o),'#fff0ab',o.guardian?2.8:.95,'ring');sound(680,.12,'triangle');if(o.guardian)say('Fortress gate unlocked! Run to the exit!',2200);}
 else if(o.guardian&&gameTime-(o.lastPhaseAt??-10)>2){o.lastPhaseAt=gameTime;say('Guardian phase '+bossPhase(o)+' · '+o.hp+' HP',900);}
 return true;
}
function hurtBlaster(p){
 if(p.shield>0||gameTime-p.hitAt<blasterDifficulty(settings.difficulty).grace)return;
 p.hitAt=gameTime;p.health--;impact(p.x,p.y-45,'#ffb2a5',.6);
 if(p.health<=0){p.lives--;p.health=5;if(p.lives<=0){p.lives=3;p.weapon=0;}p.shield=5;p.x=Math.max(110,p.x-180);p.y=ground;p.vy=0;say('Ready again! Keep going!',1500);}
}
function updateBlaster(dt){
 const difficulty=blasterDifficulty(settings.difficulty);
 const near=o=>players.some(p=>Math.abs(o.x-p.x)<Math.max(visibleWorldWidth(),1000));
 for(const p of players){
  const aiming=[...touchInputs.values()].some(v=>v.player===p.id&&v.action==='aim');
  const freshCamera=settings.mode==='camera'&&!p.trackingMissing&&performance.now()-(p.motionAt??-Infinity)<=getMotionFreshnessMs();
  const held=freshCamera&&p.cameraFire;
  if(aiming||held||((settings.autoFire==='on'||faceMode())&&(settings.mode!=='camera'||freshCamera))||[...touchInputs.values()].some(v=>v.player===p.id&&v.action==='kick'))shootArcade(p.id,held?(p.cameraFireDir||0):0,aiming||(held&&p.cameraAim));
  if(gameTime-p.heroAt>22&&p.heroCharge===0)p.heroCharge=1;
  for(const o of objects){
   if(o.type!=='capsule'||o.taken||Math.abs(o.x-p.x)>62||Math.abs(o.y-(p.y-60))>85)continue;
   if(!claimBlasterCapsule(o,p.id,players.length))continue;
   if(o.kind==='weapon'){p.weapon=(p.weapon+1)%WEAPONS.length;say(WEAPONS[p.weapon].name+'!',1300);}
   else if(o.kind==='mech'){p.mechUntil=gameTime+20;p.shield=Math.max(p.shield,20);p.heroCharge=3;say('Power machine! 20 seconds of boosted fire!',1600);}
   else if(o.kind==='health')p.health=5;
   else if(o.kind==='shield')p.shield=Math.max(p.shield,13);
   else if(o.kind==='life')p.lives=Math.min(7,p.lives+1);
   else p.heroCharge=Math.min(3,p.heroCharge+2);
   impact(o.x,o.y,'#b6fff8',.6);sound(720,.1);
  }
 }
 for(const o of objects){
  if(!o.robotKind||o.hit||!near(o))continue;
  const boss=o.robotKind==='boss',phase=boss?bossPhase(o):1,nearest=players.reduce((b,p)=>!b||Math.abs(p.x-o.x)<Math.abs(b.x-o.x)?p:b,null);
  if(o.frozenUntil>gameTime)continue;
  const m=blasterEnemyMotion(o,gameTime);o.x=m.x;o.y=m.y;o.squash=m.squash;
  if(nearest&&!o.windup)o.face=nearest.x<o.x?-1:1;
  if(nearest&&Math.abs(nearest.x-o.x)<(boss?1100:650)&&gameTime>=o.nextThrow){
   if(!o.windup){o.windupDuration=(boss?1.0:.85)*difficulty.windup;o.windup=gameTime+o.windupDuration;o.face=nearest.x<o.x?-1:1;}
   else if(gameTime>=o.windup){o.windup=0;o.nextThrow=gameTime+(boss?4.3-phase*.55:5.5)*difficulty.cadence;const ey=robotCenter(o),ex=o.x+o.face*robotGeometry(o).halfWidth*.65,dy=nearest.y-64-ey,dx=Math.max(60,Math.abs(nearest.x-ex)),angle=clamp(Math.atan2(dy,dx),-.48,.85);
    for(let j=0;j<(boss?phase+1:1);j++){const v=blasterVelocity(o.face,(boss?230+phase*24:190)*difficulty.projectile,angle,(j-(boss?phase:0)/2)*.14);enemyShots.push({x:ex,y:ey,...v,r:boss?14:10,life:4,color:BLASTER_THEME[settings.level].accent});}}
  }
  for(const p of players)if(Math.abs(p.x-o.x)<robotGeometry(o).halfWidth&&Math.abs((p.y-(p.duck?35:65))-robotCenter(o))<(p.duck?34:60)+robotGeometry(o).height*.35)hurtBlaster(p);
 }
 for(const b of arcadeShots){
  if(b.homing){const target=objects.find(o=>o.robotKind&&!o.hit&&(o.x-b.x)*b.vx>0&&Math.abs(o.x-b.x)<550);if(target)b.vy=lerp(b.vy,clamp((robotCenter(target)-b.y)*5,-450,450),dt*6);}
  const oldX=b.x;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  for(const o of objects){if(o.hit||o.taken||b.hit.has(o)||!['enemy','kickbrick'].includes(o.type))continue;
   if(o.robotKind&&(o.x<cameraX-65||o.x>cameraX+visibleWorldWidth()+25))continue;
   const half=o.robotKind?robotGeometry(o).halfWidth:o.w/2;
   if(o.x<Math.min(oldX,b.x)-half-b.r||o.x>Math.max(oldX,b.x)+half+b.r)continue;
   const top=o.type==='enemy'?o.y-robotGeometry(o).height:o.y,bottom=o.type==='enemy'?o.y:o.y+o.h;
   if(b.y+b.r<top||b.y-b.r>bottom)continue;b.hit.add(o);
   if(o.robotKind){impact(b.x,b.y,b.color,b.weapon===4?.85:.32,'spark');hitRobot(o,players[b.owner],b.damage);}else hitBlock(o,players[b.owner]);
   if(!b.pierce){b.life=0;break;}
  }
 }
 for(const b of enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const p of players){if(Math.abs(p.x-b.x)<32*heroGeometryScale(p)+b.r&&Math.abs(p.y-(p.duck?33:65)*heroGeometryScale(p)-b.y)<(p.duck?29:54)*heroGeometryScale(p)){hurtBlaster(p);b.life=0;break;}}}
 arcadeShots=arcadeShots.filter(b=>b.life>0);enemyShots=enemyShots.filter(b=>b.life>0).slice(-80);
 if(gameTime-blasterHudAt>.2){blasterHudAt=gameTime;refreshBlasterHUD();}
}
function blasterBackground(){
 const theme=BLASTER_THEME[settings.level],ice=theme.index===1,bg=calmScenery(sprites.actionLandscapes?.[theme.index]||ASSET[ice?'winter-landscape':'jungle-landscape'],settings.level);
 ctx.fillStyle=['#32644d','#789bb8','#57352b','#22274d'][theme.index];ctx.fillRect(0,0,drawW,drawH);
 if(bg){const h=drawGround,w=Math.max(drawW*.88,h*bg.width/bg.height),pos=cameraX*.09,idx=Math.floor(pos/w),shift=-(pos%w);for(let x=shift-w,j=-1;x<drawW;x+=w,j++){ctx.save();ctx.translate(x,0);if((idx+j)%2!==0){ctx.translate(w,0);ctx.scale(-1,1);}ctx.drawImage(bg,0,0,w+1,h);ctx.restore();}}
 const baseY=drawGround,station=sprites.actionStations?.[theme.index];
 // Dimensionally rendered outposts on a separate parallax layer.
 if(station)for(let i=Math.floor(cameraX*.18/2400)-1;i*2400-cameraX*.18<drawW+2400;i++){
  const x=720+i*2400-cameraX*.18;
  sized(station,x,baseY+5,Math.min(175,drawGround*.27),.30);
 }
 const g=ctx.createLinearGradient(0,baseY,0,drawH);g.addColorStop(0,['#49675c','#91c4d9','#946047','#655ba1'][theme.index]);g.addColorStop(1,['#1e3a34','#29465e','#392b32','#252541'][theme.index]);ctx.fillStyle=g;ctx.fillRect(0,baseY,drawW,drawH-baseY);
 const tile=theme.index===3?sprites.orbitalProps[0]:sprites.actionProps?.[ice?9:8];
 if(tile){const tileW=Math.max(190,Math.min(340,(drawH-baseY)*tile.width/tile.height));for(let x=Math.floor(cameraX/tileW)*tileW-cameraX;x<drawW;x+=tileW)sprite(tile,x,baseY,tileW+2,drawH-baseY);}
 ctx.fillStyle=ice?'#d3f6ff':'#a6c29b';ctx.fillRect(0,baseY,drawW,5);
}
function drawBlasterObject(o,x){
 const theme=BLASTER_THEME[settings.level],ice=theme.index===1;
 if(o.type==='platform'||o.type==='kickbrick'){
  const art=theme.index===3?sprites.orbitalProps[o.type==='platform'?0:1]:sprites.actionProps?.[(o.type==='platform'?8:10)+(ice?1:0)],h=o.type==='platform'?56:o.h;
  if(o.motion){const m=o.motion;ctx.save();ctx.strokeStyle=theme.accent+'88';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(m.x-cameraX-m.ax,m.y+m.ay+14);ctx.lineTo(m.x-cameraX+m.ax,m.y-m.ay+14);ctx.stroke();ctx.restore();}
  if(art)sprite(art,x-o.w/2,o.y,o.w,h);
  else{ctx.fillStyle=ice?'#315c7c':'#325954';ctx.fillRect(x-o.w/2,o.y,o.w,h);}
  if(o.motion){ctx.fillStyle=theme.accent;ctx.fillRect(x-o.w*.35,o.y+4,o.w*.70,4);}
  return true;
 }
 if(o.type==='capsule'){
  const remaining=players.length-(o.claimed?.length||0);
  if(players.length>1){ctx.save();ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(remaining+' LEFT',x,o.y+35);ctx.restore();}
  if(o.kind==='mech'){const im=sprites.actionMachines[theme.index];sized(im,x,o.y+55,99);ctx.fillStyle='#ffeb9b';ctx.textAlign='center';ctx.font='bold 14px system-ui';ctx.fillText('⚙ POWER RIDE',x,o.y-53);return true;}
  const y=o.y+Math.sin(gameTime*3+o.x)*6,colors={weapon:'#ffe377',health:'#ff9eaf',shield:'#64d5ff',life:'#a5ffab',power:'#d8a7ff'},icons={weapon:'↑',health:'♥',shield:'⬡',life:'+',power:'⚡'};
  const nearest=players.reduce((best,p)=>!best||Math.abs(p.x-o.x)<Math.abs(best.x-o.x)?p:best,null);
  const prop=o.kind==='weapon'?sprites.actionProps?.[((nearest?.weapon??0)+1)%WEAPONS.length]:o.kind==='health'?sprites.actionProps?.[6]:o.kind==='shield'?sprites.actionProps?.[7]:null;
  ctx.save();ctx.translate(x,y);const glow=ctx.createRadialGradient(0,0,5,0,0,38);glow.addColorStop(0,colors[o.kind]);glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,38,0,Math.PI*2);ctx.fill();
  if(prop)sized(prop,0,21,43);else{ctx.fillStyle='#fff';ctx.font='bold 29px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(icons[o.kind],0,0);}
  ctx.restore();return true;
 }
 if(!o.robotKind)return false;if(o.hit)return true;
 const boss=o.robotKind==='boss',drone=o.flying,h=robotGeometry(o).height,ref=actionRobotArt(o,theme.index),art=(ref.atlas==='reinforcements'?sprites.reinforcements:sprites.actionEnemies)?.[ref.slot];
 const pulse=.5+.5*Math.sin(gameTime*4+o.base*.01),lift=Math.max(0,o.baseY-o.y),geometry=robotGeometry(o);
 // Grounded shadow, readable spring compression, and one smooth energy pulse.
 if(!drone){ctx.save();ctx.fillStyle='rgba(17,25,37,.29)';ctx.beginPath();ctx.ellipse(x,o.baseY+1,geometry.halfWidth*(1-lift/400),8,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 ctx.save();ctx.translate(x,o.y);ctx.scale(-(o.face||-1)/(o.squash||1),o.squash||1);
 if(boss||o.windup){const glow=ctx.createRadialGradient(0,-h*.52,h*.06,0,-h*.52,h*.80);glow.addColorStop(0,ice?'rgba(130,228,255,.36)':'rgba(255,187,89,.38)');glow.addColorStop(1,'transparent');ctx.globalAlpha=.55+pulse*.30;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,-h*.52,h*.80,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 if(art){sized(art,0,0,h,o.frozenUntil>gameTime?.8:1);const recent=gameTime-(o.hitAt??-10);if(recent<.16){ctx.globalCompositeOperation='screen';sized(art,0,0,h,.42*(1-recent/.16));ctx.globalCompositeOperation='source-over';}}
 if(o.windup){const c=theme.accent,r=h*(boss?.10:.12),progress=clamp(1-(o.windup-gameTime)/(o.windupDuration||(boss?1:.85)),0,1),gx=-h*.31,gy=-h*.52;ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(gx,gy,r*(1.10+progress*.8),0,Math.PI*2);ctx.stroke();const charge=ctx.createRadialGradient(gx,gy,0,gx,gy,r*2);charge.addColorStop(0,'#fffbe7');charge.addColorStop(.35,c);charge.addColorStop(1,'transparent');ctx.fillStyle=charge;ctx.beginPath();ctx.arc(gx,gy,r*2,0,Math.PI*2);ctx.fill();}
 ctx.restore();
 if(boss){const width=o.wall?265:180,by=o.y-h-16;ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillStyle='#fff';ctx.fillText(o.wall?'MACHINE WALL · PHASE '+bossPhase(o):'GUARDIAN · PHASE '+bossPhase(o),x,by-8);ctx.fillStyle='#243c54';ctx.fillRect(x-width/2,by,width,10);ctx.fillStyle='#6bf8d4';ctx.fillRect(x-width/2,by,width*o.hp/o.maxHp,10);}
 else if(o.hp<o.maxHp){const width=h*.55,by=o.y-h-7;ctx.fillStyle='#283c44';ctx.fillRect(x-width/2,by,width,4);ctx.fillStyle=theme.accent;ctx.fillRect(x-width/2,by,width*o.hp/o.maxHp,4);}
 return true;
}
function drawBlasterShots(){
 for(const p of players){
  const face=p.face||1,hs=heroGeometryScale(p),w=WEAPONS[p.weapon],grip=(p.avatar>=77||p.mechUntil>gameTime)&&p.weaponGrip?.face===face?p.weaponGrip:null;
  const x=p.x-cameraX+(p.displayOffset||0)+face*(grip?.x??43*hs),y=p.y+(grip?.y??-(p.duck?38:70)*hs);
  // The squad has integrated weapons. Legacy heroes cast from glowing
  // hands rather than carrying a poorly aligned floating rectangular gun.
  if(p.fireUntil>gameTime){ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.rotate(p.fireAngle||0);const flare=ctx.createRadialGradient(0,0,1,0,0,19);flare.addColorStop(0,'#fff');flare.addColorStop(.28,w.color);flare.addColorStop(1,'transparent');ctx.fillStyle=flare;ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.fill();ctx.fillStyle=w.color;ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(24,0);ctx.lineTo(-4,8);ctx.closePath();ctx.fill();ctx.restore();}
 }
 for(const b of [...arcadeShots,...enemyShots]){const x=b.x-cameraX;if(x<-65||x>drawW+65)continue;ctx.save();ctx.strokeStyle=b.color;ctx.fillStyle=b.color;ctx.lineCap='round';ctx.lineWidth=b.r*(b.weapon===3?1.7:b.owner===undefined?1.55:1.15);ctx.globalAlpha=.58;ctx.beginPath();ctx.moveTo(x-b.vx*(b.weapon===3?.10:.055),b.y-b.vy*(b.weapon===3?.10:.055));ctx.lineTo(x,b.y);ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=b.r*.38;ctx.strokeStyle='#fff5d9';ctx.beginPath();ctx.moveTo(x-b.vx*.019,b.y-b.vy*.019);ctx.lineTo(x,b.y);ctx.stroke();ctx.beginPath();ctx.arc(x,b.y,b.r*.82,0,Math.PI*2);ctx.fill();if(b.owner===undefined){ctx.strokeStyle='#fff5d9';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,b.y,b.r*1.13,0,Math.PI*2);ctx.stroke();}if(b.weapon===4||b.weapon===5){ctx.strokeStyle='#fff';ctx.globalAlpha=.7;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,b.y,b.r*1.28,gameTime*8,gameTime*8+Math.PI*1.4);ctx.stroke();}ctx.restore();}
}
function startGame(){if(settings.mode==='camera')resetCameraAssist();closeLobbyModal('heroModal',false);closeLobbyModal('settingsModal',false);closeLobbyModal('tvModal',false);clearTimeout(nextLevelTimer);reset();state='playing';paused=false;if(settings.mode==='camera'&&motionMode==='pose')players.forEach((p,i)=>p.trackingMissing=!slots[i]?.present);if(handsMode()&&slots[0]){slots[0].armed=false;slots[0].shape='neutral';slots[0].candidate=null;slots[0].frames=0;}syncTVView();keepAwake();document.body.classList.toggle('touchPlaying',settings.mode==='touch');for(const slot of slots)if(settings.mode==='camera'&&motionMode==='pose'&&slot.landmarks){resetGestures(slot,{y:slot.y,size:slot.size,l:slot.landmarks},performance.now());slot.controlReady=true;slot.resumeFrames=2;}$('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#touch').classList.toggle('hidden',settings.mode!=='touch');$('#trackingToggle').classList.toggle('hidden',settings.mode!=='camera'||motionMode==='off');closeDialog();beginGestureTutorial();for(const slot of slots)resetUniversal(slot);if(settings.mode==='camera'&&motionReady&&motionMode!=='off'){lastFrameAt=performance.now();scheduleInference(0);}say(isSport()?(settings.mode==='camera'?cameraInstructions():SPORTS[settings.level].goal):settings.mode==='camera'?cameraInstructions():settings.mode==='keyboard'?'Arrow keys + Space • A/D/W, J/L/U, N/M/P':isWater()?'Swim up with JUMP / SWIM · kick for powers':settings.autoRun==='on'?'Auto-run on · steer left or right · time your jumps':'Move, jump or kick the bricks!');sound(510,.17)}
function returnMenu(){sportSession=null;sportModule=null;sportAsset=null;$('#sportHud').classList.add('hidden');clearTimeout(nextLevelTimer);tutorialRemaining=0;$('#gestureTutorial').classList.add('hidden');$('#blasterHud').classList.add('hidden');closeLobbyModal('heroModal',false);closeLobbyModal('settingsModal',false);closeLobbyModal('tvModal',false);clearTouchInputs();document.body.classList.remove('touchPlaying');state='menu';cameraZoom=1;releaseAwake();syncTVView();paused=false;objects=[];players=[];snowballs=[];bursts=[];surfaceSnapshot=null;tunnelActive=false;levelPhase='meadow';worldEnd=levelLengths[settings.level];cameraX=0;elapsed=0;stopCamera();renderHeroChoices();closeDialog();$('#hud').classList.add('hidden');$('#trackingToggle').classList.add('hidden');$('#touch').classList.add('hidden');$('#menu').classList.remove('hidden');$('#notice').classList.add('hidden')}
function clearManualInput(){clearTouchInputs();for(const p of players){p.inputDir=null;p.duckInput=false;p.duckUntil=-Infinity;p.duck=false;p.duckAmount=0;p.duckScale=1;p.kickTimer=0;p.jumpBuffer=0;p.vx=0;p.cameraDir=0;p.cameraSpeed=0;p.cameraDuck=false;p.cameraAim=false;p.cameraFire=false;p.cameraFireDir=0;p.motionAt=-Infinity}}
function pauseGame(){if(state!=='playing')return;clearManualInput();paused=true;dialog('<h2>Taking a break?</h2><p>Your stars are safe.</p><div id="pauseHeroPicks" class="heroChoices">'+heroPickMarkup()+'</div><button id="pauseAuto" class="secondary">Auto-run: '+(settings.autoRun==='on'?'On':'Off')+'</button><button id="pauseTV" class="secondary">TV view: '+(settings.tvView==='on'?'On':'Off')+'</button><button id="pauseSound" class="secondary">Sound: '+(muted?'Off':'On')+'</button><button id="resume" class="primary">Keep playing</button><button id="restart" class="secondary">Restart</button><button id="home" class="secondary">Menu</button>');bindHeroChoices($('#pauseHeroPicks'));$('#resume').onclick=()=>{paused=false;if(handsMode()&&slots[0]){slots[0].armed=false;slots[0].candidate=null;slots[0].frames=0;}closeDialog();if(settings.mode==='camera'&&motionReady&&motionMode!=='off'){lastFrameAt=performance.now();scheduleInference(0);}};if(handsMode()||isSport())$('#pauseAuto').classList.add('hidden');$('#pauseAuto').onclick=()=>{settings.autoRun=settings.autoRun==='on'?'off':'on';$('#pauseAuto').textContent='Auto-run: '+(settings.autoRun==='on'?'On':'Off');syncAutoRun()};$('#pauseSound').onclick=toggleSound;$('#pauseTV').onclick=()=>{settings.tvView=settings.tvView==='on'?'off':'on';syncTVView();if(settings.tvView==='on')keepAwake();else releaseAwake()};$('#restart').onclick=startGame;$('#home').onclick=returnMenu}
const medalKey='birthy-world-medals-v1';
function medals(){try{const m=JSON.parse(localStorage.getItem(medalKey)||'{}');return m&&typeof m==='object'?m:{}}catch{return {}}}
function showMedals(){const m=medals();for(const b of document.querySelectorAll('.world-card')){const badge=m[b.dataset.value];b.dataset.cleared=badge?.cleared?'true':'false';}}
function finish(){
 if(isSport()&&sportSession){finishSport();return;}
 const handsFree=settings.mode==='camera'&&motionMode!=='off'&&motionReady;clearTouchInputs();document.body.classList.remove('touchPlaying');state='finished';paused=true;if(!handsFree){releaseAwake();stopCamera();}syncTVView();$('#touch').classList.add('hidden');
 const world=settings.level,all=medals(),prior=all[world],record={cleared:true,best:Math.max(score,prior?.best||0)};
 try{all[world]=record;localStorage.setItem(medalKey,JSON.stringify(all))}catch{}showMedals();
 sound(700,.4,'triangle');setTimeout(()=>sound(920,.4,'triangle'),150);
 const team=players.map(p=>'<div class="victory-hero"><img alt="" src="'+heroThumbnail(p.avatar)+'"><b>'+heroLabel(p.avatar).name+'</b><span style="color:'+heroAbility(p.avatar).color+'">'+heroAbility(p.avatar).name+'</span></div>').join('');
 dialog('<div class="victory-medal">🏅</div><h2>'+levelNames[world]+' conquered!</h2><p>'+(!prior?.cleared?'New world medal! ':'Great adventure! ')+'You collected <b>'+score+' stars</b>.</p><div class="victory-team">'+team+'</div><p>Happy Birthday Aarav!</p><button id="again" class="primary">Play another level</button><button id="finishHome" class="secondary">Main menu</button>');
 const campaign=isBlaster()?BLASTER_LEVELS:themes;const advance=()=>{selectLevel(campaign[(campaign.indexOf(world)+1)%campaign.length]);if(handsFree)startGame();else returnMenu();};$('#again').onclick=advance;$('#finishHome').onclick=returnMenu;if(handsFree){$('#again').textContent='Next level in 5 seconds';nextLevelTimer=setTimeout(advance,5000);}
}

function syncAutoRun(){document.querySelectorAll('[data-group="autoRun"] button').forEach(b=>{b.classList.toggle('selected',b.dataset.value===settings.autoRun);b.setAttribute('aria-pressed',String(b.dataset.value===settings.autoRun))});updateLobby()}
function selectLevel(level){
 if(!(level in levelNames))return;const previous=settings.game;settings.level=level;settings.game=SPORTS[level]?.game||(isBlaster()?'blaster':'platform');if(previous!==settings.game){campaignAvatars[previous]=settings.avatars.slice();settings.avatars=campaignAvatars[settings.game].slice();renderHeroChoices();}syncGameCards();worldEnd=levelLengths[level];applyTheme();
 for(const b of document.querySelectorAll('[data-group="level"] button')){b.classList.toggle('selected',b.dataset.value===level);b.setAttribute('aria-pressed',String(b.dataset.value===level))}updateLobby()
}
for(const panel of document.querySelectorAll('[data-group]'))panel.addEventListener('click',e=>{const b=e.target.closest('button[data-value]');if(!b)return;panel.querySelectorAll('button').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))});const k=panel.dataset.group;if(k==='mode'){setControlMode(b.dataset.value);return;}if(k==='game'){selectLevel(sportLevelForGame(b.dataset.value)||(b.dataset.value==='blaster'?'assault':'meadow'));return;}settings[k]=k==='players'?Number(b.dataset.value):b.dataset.value;if(k==='players')renderHeroChoices();if(k==='level')selectLevel(b.dataset.value);if(k==='autoRun')syncAutoRun();updateLobby();});
$('#play').onclick=async()=>{if(!sprites.heroes)return;const selected=settings.level,play=$('#play');if(isSport()){play.disabled=true;play.textContent='Loading game…';try{sportModule=await loadSport(selected);if(settings.level!==selected)return;sportAsset=sportModule.loadArt?.()||null;}catch(e){console.error('Sports module unavailable',e);say('Game unavailable. Try again.',2600);return;}finally{play.disabled=false;updateLobby();}}sound(500,.12);if(settings.mode==='camera')await setupCamera();else startGame()};
function toggleSound(){muted=!muted;$('#mute').textContent=muted?'×♪':'♪';$('#mute').setAttribute('aria-pressed',String(muted));if($('#pauseSound'))$('#pauseSound').textContent='Sound: '+(muted?'Off':'On')}
$('#tutorialBack').onclick=returnMenu;$('#pause').onclick=pauseGame;$('#mute').onclick=toggleSound;$('#fullscreen').onclick=toggleFullscreen;
const keyDirections={arrowleft:[0,-1],arrowright:[0,1],a:[1,-1],d:[1,1],j:[2,-1],l:[2,1],n:[3,-1],m:[3,1]};
const jumpKeys={' ':0,arrowup:0,w:1,u:2,p:3};const kickKeys={arrowdown:0,s:1,k:2,o:3};const duckKeys={shift:0,q:1,i:2,b:3};
addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(key==='escape'&&(state==='setup'||state==='playing'&&tutorialRemaining>0)){e.preventDefault();returnMenu();return;}if(key===' '&&typeof faceMode==='function'&&faceMode()&&state==='playing'&&e.target?.tagName!=='BUTTON'&&e.target?.tagName!=='SELECT'&&!e.repeat){e.preventDefault();faceTapJump();return;}if(state!=='playing'||e.target?.tagName==='SELECT'||(settings.mode==='camera'&&key!=='escape'))return;if(key in keyDirections||key in jumpKeys||key in kickKeys||key in duckKeys||key==='escape')e.preventDefault();if(key in keyDirections&&!paused){const [i,dir]=keyDirections[key];if(players[i]){players[i].inputDir=dir;players[i].autoDir=dir}}if(!paused&&key in duckKeys&&players[duckKeys[key]])players[duckKeys[key]].duckInput=true;if(e.repeat)return;if(key==='f'&&isBlaster()&&!paused){shootArcade(0,0,true);return;}if(key==='x'&&!paused&&(isSport()||isBlaster())){if(isSport())sportAction(0,'special');else arcadeSpecial(players[0]);return;}if(key==='escape'){if(paused){paused=false;closeDialog()}else pauseGame()}else if(key in jumpKeys)jump(jumpKeys[key]);else if(key in kickKeys)kick(kickKeys[key])});
addEventListener('keyup',e=>{const key=e.key.toLowerCase();if(key in duckKeys&&players[duckKeys[key]])players[duckKeys[key]].duckInput=false;if(key in keyDirections){const [i,dir]=keyDirections[key];if(players[i]?.inputDir===dir)players[i].inputDir=null}});
for(const type of ['contextmenu','selectstart','dragstart','gesturestart'])document.addEventListener(type,e=>{if(settings.mode==='touch'&&state==='playing'&&!paused&&e.cancelable)e.preventDefault();},{passive:false});
addEventListener('blur',clearManualInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseAwake();stopInferenceLoop();if(state==='playing'){clearManualInput();if(!paused)pauseGame()}}else{lastFrameAt=performance.now();last=lastFrameAt;keepAwake();if(settings.mode==='camera'&&motionReady&&motionMode!=='off'&&['setup','playing'].includes(state)){video.play().catch(()=>{});scheduleInference(0);}}});

// Camera input is opt-in. Video is processed on device, not recorded.
const video=$('#camera');let poseStartAt=0,stream=null,poseModel=null,motionMode='off',lastDetect=0,lastVideo=-1,motionReady=false,slots=[],missSince=0,autoHold=false,registered=false,cameraAttempt=0,lastFrameAt=0,detectedCount=0,detectedStable=0;
cameraUiReady=true;
let lastVideoRecovery=0,trackingDelegate='CPU',preferCpu=false,trackerKey='',idleTracker=null,idleTrackerTimer=null,recoveringTracker=false;
const trackingSources=['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21','https://unpkg.com/@mediapipe/tasks-vision@0.10.21'];
const runtimeCache=new Map();
let previewAssist={},previewPinned=false,lastAssistCheck=-Infinity;
let inferenceTimer=null,detectRunning=false,detectDurationMs=85,lastPoseCount=0,lastMatchMargins=[],diagVisible=false,lastDiagPaint=0,detectFps=0,detectCountWindow=0,detectFpsAt=performance.now();
function getMotionFreshnessMs(){return clamp(Math.max(300,detectDurationMs*2.5+140),300,1050);}
const scratch=document.createElement('canvas');scratch.width=160;scratch.height=100;const sample=scratch.getContext('2d',{willReadFrequently:true});let enrollmentFrames=0;
function stopInferenceLoop(){
 if(inferenceTimer!==null){clearTimeout(inferenceTimer);inferenceTimer=null;}
 detectRunning=false;
}
// The old video-frame callback bypassed its own delay and could stop forever
// when an iPhone hid the video. A single timer always yields to rendering,
// polls for fresh frames and remains a watchdog even if callbacks stall.
function scheduleInference(delayMs=0){
 if(inferenceTimer!==null||!stream||!motionReady||motionMode==='off'||!poseModel||document.hidden)return;
 const run=()=>{
  inferenceTimer=null;
  if(!stream||!motionReady||motionMode==='off'||!poseModel||document.hidden)return;
  let processed=false;
  if(['setup','playing'].includes(state)&&(!paused||motionMode==='pose'||motionMode==='face'))processed=motionTick(performance.now());else if(paused)lastFrameAt=performance.now();
  if(stream&&motionReady&&!document.hidden) scheduleInference(paused?90:processed?inferenceDelay(detectDurationMs,settings.players):8);
 };
 inferenceTimer=setTimeout(run,delayMs);
}
function resetCameraAssist(){
 previewAssist={};previewPinned=false;lastAssistCheck=-Infinity;
 const box=$('#cameraBox');box.dataset.assist='guide';
 if(stream)setCameraPreviewVisible(true);
}
function updateCameraAssist(now){
 if(now-lastAssistCheck<100)return;lastAssistCheck=now;
 const ready=motionReady&&registered&&slots.length===settings.players&&lastFrameAt>0&&now-lastFrameAt<=getMotionFreshnessMs()&&slots.some((z,i)=>z.present&&z.controlReady&&!z.missFrames&&!players[i]?.trackingMissing&&now-z.lastSeen<=getMotionFreshnessMs());
 const phase=cameraAssist(previewAssist,now,{ready,force:previewPinned||diagVisible,initial:tutorialRemaining>0});
 const box=$('#cameraBox');
 if(box.dataset.assist!==phase||box.classList.contains('previewParked')!==(phase==='hidden')){
  box.dataset.assist=phase;setCameraPreviewVisible(phase!=='hidden');cameraLabels();
 }
 // Hand/face have one player. A lost person cannot continue auto movement.
 if(closeupMode()&&!paused&&!recoveringTracker){
  if(!ready){if(!missSince)missSince=now;if(now-missSince>1100)autoHold=true;}
  else {missSince=0;autoHold=false;}
 }
}
function setCameraPreviewVisible(show){
 const box=$('#cameraBox');
 // Keep the active video rendered at a tiny size rather than display:none.
 // Safari may stop delivering frames to a fully hidden video.
 box.classList.remove('hidden');box.classList.toggle('previewParked',!show);
 box.setAttribute('aria-hidden',String(!show));box.inert=!show;
}
function stopCamera({keepModel=true}={}){stopInferenceLoop();cameraAttempt++;recoveringTracker=false;const old=stream;stream=null;if(old)old.getTracks().forEach(t=>t.stop());video.pause();video.srcObject=null;motionReady=false;motionMode='off';autoHold=false;registered=false;enrollmentFrames=0;detectedCount=0;detectedStable=0;lastVideo=-1;lastDetect=0;lastFrameAt=0;lastVideoRecovery=0;detectDurationMs=40;detectFps=0;detectCountWindow=0;const box=$('#cameraBox');box.classList.remove('previewParked','diagnosticOpen');box.classList.add('hidden');previewPinned=false;previewAssist={};diagVisible=false;$('#motionDiag')?.classList.add('hidden');box.dataset.assist='guide';box.inert=false;box.setAttribute('aria-hidden','true');if(box.parentElement!==document.body)document.body.insertBefore(box,$('#overlay'));const labels=$('#cameraLabels');labels?.getContext('2d').clearRect(0,0,labels.width,labels.height);if(poseModel){const oldModel=poseModel;poseModel=null;if(keepModel&&trackerKey){parkTracker(oldModel,trackerKey,trackingDelegate);}else{try{oldModel.close()}catch{}}}trackerKey='';}

function setMotionSlots(){slots=Array.from({length:settings.players},(_,i)=>({slotIndex:i,x:0,y:0,size:.18,armed:true,present:false,registered:false,lastSeen:0,lastTrigger:0,direction:0,missFrames:0,lastGesture:null}));enrollmentFrames=0;detectedCount=0;detectedStable=0;missSince=0;autoHold=false;registered=false}
function setupScreen(){
 dialog('<div class="dock-row"><div id="cameraPreview"></div><div class="dock-content"><strong>'+ (faceMode()?'Face camera · Beta':handsMode()?'Hand camera':'Body camera')+'</strong><p id="setupText">'+(faceMode()?'Sit comfortably, face the camera and look straight ahead.':handsMode()?'Show the back of your right hand, fingers up.':'Keep all players in view.')+'</p><p class="camera-guide" id="setupGuide" role="status" aria-live="polite">Connecting camera…</p><div id="statusDots">'+Array.from({length:settings.players},()=>'<i></i>').join('')+'</div></div></div><div class="dock-actions"><button id="useDetectedPlayers" class="secondary hidden"></button><button id="testTracking" class="secondary hidden">Check tracker</button><button id="retryTracking" class="secondary hidden">Retry</button><button id="resetTracking" class="hidden">Reassign</button><button id="cancelMotion" class="secondary">‹ Back</button></div>');
 $('#overlay').classList.add('cameraDock');
 $('#cameraPreview').appendChild($('#cameraBox'));
 $('#useDetectedPlayers').onclick=()=>{if(!motionReady||registered||detectedCount<1||detectedCount>=settings.players)return;settings.players=detectedCount;renderHeroChoices();updateLobby();reset();setMotionSlots();$('#statusDots').innerHTML=Array.from({length:settings.players},()=>'<i></i>').join('');$('#useDetectedPlayers').classList.add('hidden');$('#setupGuide').textContent='Finding players…'};
 $('#testTracking').onclick=async()=>{const b=$('#testTracking'),guide=$('#setupGuide'),id=cameraAttempt;b.disabled=true;guide.textContent='Checking the tracking engine…';try{const m=await loadTrackingModel(id);if(m)m.close();if(id===cameraAttempt&&state==='setup')guide.textContent='Tracker loaded. Retry camera access.';}catch(e){if(id===cameraAttempt&&state==='setup')guide.textContent='Tracker could not load: '+errorDetail(e);}finally{if(id===cameraAttempt&&b.isConnected)b.disabled=false}};
 $('#cancelMotion').onclick=returnMenu;
 $('#retryTracking').onclick=setupCamera;
 $('#resetTracking').onclick=()=>{setMotionSlots();$('#setupGuide').textContent='Finding players…'};
}
function beginCameraWhenReady(){
 // Do not route automatic startup through a disabled or hidden DOM button.
 if(state!=='setup'||!motionReady||!registered||slots.length!==settings.players||!slots.some(s=>s.controlReady&&s.present))return false;
 document.body.insertBefore($('#cameraBox'),$('#overlay'));
 startGame();
 setCameraPreviewVisible(true);
 return true;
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
function closeIdleTracker(){clearTimeout(idleTrackerTimer);idleTrackerTimer=null;if(idleTracker){try{idleTracker.model.close()}catch{}idleTracker=null;}}
function parkTracker(model,key,delegate){closeIdleTracker();idleTracker={model,key,delegate};idleTrackerTimer=setTimeout(closeIdleTracker,120000);}
function requestedTrackerKey(){return faceMode()?'face:1':handsMode()?'hands:1':'pose:'+Math.max(1,Math.min(4,settings.players));}
function getVisionRuntime(url){
 if(!runtimeCache.has(url)){
  const promise=import(url+'/vision_bundle.mjs').then(async mod=>({mod,resolver:await mod.FilesetResolver.forVisionTasks(url+'/wasm')}));
  runtimeCache.set(url,promise);promise.catch(()=>{if(runtimeCache.get(url)===promise)runtimeCache.delete(url);});
 }
 return runtimeCache.get(url);
}
function warmTrackingRuntime(){getVisionRuntime(trackingSources[0]).catch(()=>{});}
async function loadTrackingModel(attempt,{allowPlaying=false,forceCPU=false}={}){
 const key=requestedTrackerKey(),hands=key.startsWith('hands'),face=key.startsWith('face'),numPoses=Number(key.split(':')[1]);
 const active=()=>attempt===cameraAttempt&&(state==='setup'||allowPlaying&&state==='playing');
 const status=message=>{if(active()&&state==='setup'&&$('#setupGuide'))$('#setupGuide').textContent=message};
 if(!active())return null;
 if(idleTracker?.key===key&&(!forceCPU||idleTracker.delegate==='CPU')){
  const cached=idleTracker;idleTracker=null;clearTimeout(idleTrackerTimer);idleTrackerTimer=null;trackingDelegate=cached.delegate;trackerKey=key;return cached.model;
 }
 closeIdleTracker();
 let lastError;
 for(const [i,url] of trackingSources.entries()){
  if(!active())return null;
  let cancelled=false,timer;
  const valid=()=>!cancelled&&active();
  const task=(async()=>{
   status(i?'Trying backup tracker…':'Preparing motion tracking…');
   const {mod,resolver}=await getVisionRuntime(url);if(!valid())return null;
   // Try GPU even on modern iOS; fall back to CPU transparently on failure.
   const delegates=preferCpu||forceCPU?['CPU']:['GPU','CPU'];
   for(const delegate of delegates){
    if(!valid())return null;
    status('Preparing '+(face?'face':hands?'hand':'body')+' tracking…');
    try{
     const model=face?await mod.FaceLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.45,minFacePresenceConfidence:.45,minTrackingConfidence:.45,outputFaceBlendshapes:true}):hands?await mod.HandLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.40,minHandPresenceConfidence:.40,minTrackingConfidence:.40}):await mod.PoseLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate},runningMode:'VIDEO',numPoses,minPoseDetectionConfidence:.35,minPosePresenceConfidence:.35,minTrackingConfidence:.40,outputSegmentationMasks:false});
     if(!valid()){model.close();return null;}
     trackingDelegate=delegate;trackerKey=key;if(delegate==='CPU'&&delegates.includes('GPU'))preferCpu=true;return model;
    }catch(e){lastError=e;if(delegate==='CPU')throw e;}
   }
   return null;
  })();
  try{const model=await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>{cancelled=true;runtimeCache.delete(url);reject(new Error('Tracking download timed out'))},22000)})]);if(model)return model;if(!active())return null;}
  catch(e){lastError=e;console.warn('Tracking source '+(i+1)+' failed: '+errorDetail(e));}
  finally{cancelled=true;clearTimeout(timer);}
 }
 throw lastError||new Error('Tracking model unavailable');
}
async function setupCamera(){
 stopCamera();state='setup';paused=false;syncTVView();reset();$('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#touch').classList.add('hidden');$('#trackingToggle').classList.add('hidden');setupScreen();setMotionSlots();resize();
 const attempt=cameraAttempt,active=()=>attempt===cameraAttempt&&state==='setup',guide=()=>$('#setupGuide');
 const fail=(message)=>{if(!active())return;guide().textContent=message;$('#retryTracking').classList.remove('hidden');$('#testTracking').classList.remove('hidden')};
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){fail('Camera is not supported in this browser or embedded preview. Open the game directly in Safari or Chrome, then grant camera permission.');return}
 let phase='permission';
 // Start downloading/initializing the model while permission/video startup
 // proceeds; this also reuses a warm model when returning to another game.
 const modelTask=loadTrackingModel(attempt).then(model=>({model}),error=>({error}));
 const discardPendingModel=()=>modelTask.then(({model})=>{try{model?.close()}catch{}});
 try{
  let capture;try{capture=await navigator.mediaDevices.getUserMedia(cameraCaptureConstraints(settings.players,closeupMode()))}
  catch(e){if(e?.name!=='OverconstrainedError')throw e;capture=await navigator.mediaDevices.getUserMedia({audio:false,video:true})}
  if(!active()){capture.getTracks().forEach(t=>t.stop());discardPendingModel();return}
  stream=capture;phase='play';setCameraPreviewVisible(true);$('#cameraLabel').textContent='Camera starting…';video.muted=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.srcObject=capture;
  let playTimer;
  try{await Promise.race([video.play(),new Promise((_,reject)=>{playTimer=setTimeout(()=>reject(new Error('Video start timed out')),12000)})])}finally{clearTimeout(playTimer)}
  if(!active()){discardPendingModel();return;}
  lastFrameAt=performance.now();lastVideoRecovery=0;$('#cameraLabel').textContent='Camera connected';guide().textContent='Camera connected. Loading motion tracking…';
  for(const track of capture.getVideoTracks())track.addEventListener('ended',()=>{if(stream===capture&&['setup','playing'].includes(state))trackingFailed(new Error('Camera disconnected or permission removed'),false)},{once:true});
 }catch(e){if(!active()){discardPendingModel();return;}console.warn('Camera startup failed: '+errorDetail(e));const old=stream;stream=null;if(old)old.getTracks().forEach(t=>t.stop());video.srcObject=null;$('#cameraBox').classList.add('hidden');fail(cameraErrorMessage(e,phase));cameraAttempt++;discardPendingModel();return}
 try{
  const {model,error}=await modelTask;if(!active()){model?.close();return}if(error)throw error;if(!model)throw new Error('Model unavailable');
  poseModel=model;motionMode=faceMode()?'face':handsMode()?'hands':'pose';poseStartAt=performance.now();motionReady=true;lastFrameAt=performance.now();guide().textContent=faceMode()?'Look straight ahead. Tap the game to jump.':handsMode()?'Show your right hand near the camera.':'Finding players…';$('#cameraLabel').textContent='Player tracking • '+trackingDelegate+' • local';detectDurationMs=40;detectFpsAt=performance.now();scheduleInference(0);
 }catch(e){if(!active())return;console.warn('Full-body model unavailable: '+errorDetail(e));motionMode='off';motionReady=false;$('#cameraLabel').textContent='Camera connected • tracker unavailable';fail('Camera works, but the tracking engine failed to load. '+errorDetail(e)+'. Check network connection and retry.')}
}
function triggerSlot(idx,now,kind='normal'){if(tutorialRemaining>0)return;if(now-slots[idx].lastTrigger<(motionMode==='pose'?380:tvEasyMode()?420:600))return;slots[idx].lastTrigger=now;if(state==='playing'){const p=players[idx];if((tvEasyMode()||motionMode==="pose")&&p&&!p.cameraDuck&&!p.duckInput&&gameTime>=p.duckUntil)p.duck=false;jump(idx,false,kind);}if(state==='setup'){const dot=document.querySelectorAll('#statusDots i')[idx];if(dot){dot.classList.add('on');setTimeout(()=>dot.classList.remove('on'),550)}sound(630,.08)}}
function confidence(l){return l&&(l.visibility===undefined||l.visibility>.30)}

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
 return {x:1-sx,y:sy,shoulderY:sy,size,aspect,appearance:data?clothingFeature(l,data):null,lowerAppearance:data?lowerClothing(l,data):null,shape,appearanceQuality,l};
}
function cameraLabels(){
 const c=$('#cameraLabels');if(!c)return;
 const count=slots.filter((z,i)=>z.present&&z.controlReady&&!z.missFrames&&!players[i]?.trackingMissing).length;
 if($('#trackingToggle')){$('#trackingToggle').textContent=count+'/'+settings.players;$('#trackingToggle').setAttribute('aria-label','Tracking: '+count+' of '+settings.players+'. Tap to keep camera preview on or return to automatic fade');}
 if($('#cameraLabel')){
  const g=slots[0]?.lastGesture,shape=slots[0]?.shape;
  const action=!count?'Show hand in view':g?.flick?'Finger flick · Jump':shape==='jump'?'Small jump':shape==='leap'?'V · High leap':shape==='shoot'?'3 fingers · Power':shape==='kick'?'Pinch · Kick':g?.duck?'Fist · Duck':g?.direction<0?'Palm · Back':g?.direction>0?'Hand · Forward':'Stop';
  $('#cameraLabel').textContent=faceMode()?(count?'Face ✓ · '+(g?.action||'Ready'):'Look at camera · Keep face in view'):handsMode()?(count?'Hand ✓ · '+action:action):count===settings.players?count+'/'+settings.players+' tracked':count+'/'+settings.players+' · '+slots.filter(z=>!z.present||!z.controlReady).map(z=>'P'+(z.slotIndex+1)).join(', ')+' step into view';
 }
 const tvReadout=$('#tvGestureReadout');
 if(tvReadout&&tvEasyMode()&&state==='playing'){
  const stamp=performance.now();
  const labels=slots.map((z,i)=>{
   const g=z.lastGesture,p=players[i],seen=z.present&&z.controlReady&&!p?.trackingMissing;
   if(!seen)return 'P'+(i+1)+' · Finding player';
   if(g?.jump||g?.shoot){z.tvActionLabel=g.jump?(g.jumpKind==='leap'?'High jump':'Jump'):'Power';z.tvActionUntil=stamp+850;}
   const action=stamp<(z.tvActionUntil||0)?z.tvActionLabel:g?.action||'Ready';
   const waiting=p?.blockReason==='spread'?' · Stay together':p?.blockReason==='wall'&&action==='Forward'?' · Raise hand / spread arms':'';
   return 'P'+(i+1)+' · '+action+waiting;
  });
  const markup=labels.map((label,i)=>'<span class="tv-player-action" style="--player-color:'+(['#80d4ff','#ffcf79','#83e7ab','#f7a0e7'][i]||'#fff')+'">'+label+'</span>').join('');
  if(tvReadout.dataset.markup!==markup){tvReadout.dataset.markup=markup;tvReadout.innerHTML=markup;}
 }
 if($('#cameraBox')?.classList.contains('hidden')||$('#cameraBox')?.classList.contains('previewParked'))return;
 const vw=video.videoWidth||640,vh=video.videoHeight||480;
 const dw=video.clientWidth||240,dh=video.clientHeight||Math.round(dw*vh/vw);
 const w=Math.max(1,Math.round(dw)),h=Math.max(1,Math.round(dh));
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 c.style.width=w+'px';c.style.height=h+'px';
 const a=c.getContext('2d');a.clearRect(0,0,w,h);
 if(motionMode==='off')return;
 // Align skeleton coordinates to actual displayed video rectangle (contain/cover safe).
 const fit=getComputedStyle(video).objectFit||'contain';
 const scaleX=w/vw,scaleY=h/vh,s=fit==='cover'?Math.max(scaleX,scaleY):Math.min(scaleX,scaleY);
 const drawW=vw*s,drawH=vh*s,offX=(w-drawW)/2,offY=(h-drawH)/2;
 const projX=nx=>offX+(1-nx)*drawW,projY=ny=>offY+ny*drawH;
 const bones=motionMode==='face'?[[33,133],[362,263],[10,1],[1,152],[61,13],[13,291],[61,14],[14,291]]:motionMode==='hands'?[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]]:[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
 for(let i=0;i<slots.length;i++){
  const z=slots[i],l=z.landmarks;if(!z.present||!l)continue;
  const handOverlay=(motionMode==='hands'||motionMode==='face')&&state==='playing';
  a.strokeStyle=handOverlay?'#7dffda':palette[i];a.lineWidth=handOverlay?3:2.5;a.globalAlpha=z.controlReady?.96:.45;a.lineCap='round';if(handOverlay){a.shadowColor='#102d43';a.shadowBlur=3}
  for(const [j,k] of bones)if(confidence(l[j])&&confidence(l[k])){a.beginPath();a.moveTo(projX(l[j].x),projY(l[j].y));a.lineTo(projX(l[k].x),projY(l[k].y));a.stroke()}
  if(handOverlay){
   a.fillStyle='#d4fff2';for(const pt of (motionMode==='face'?[l[33],l[263],l[1],l[13],l[14]]:l)){if(!confidence(pt))continue;a.beginPath();a.arc(projX(pt.x),projY(pt.y),2,0,Math.PI*2);a.fill()}
   a.shadowBlur=0;a.globalAlpha=1;continue;
  }
  a.globalAlpha=1;const x=projX(1-z.x),y=Math.max(12,projY(z.shoulderY??z.y)-14);
  a.fillStyle=palette[i];a.beginPath();if(a.roundRect)a.roundRect(x-13,y-10,26,20,6);else a.rect(x-13,y-10,26,20);a.fill();
  a.fillStyle='white';a.font='bold 11px sans-serif';a.textAlign='center';a.fillText('P'+(i+1),x,y+4);
 }
}
function paintDiag(){
 let el=$('#motionDiag');if(!el||!diagVisible)return;
 const fresh=getMotionFreshnessMs();
 const lines=[
  `FPS ${renderFps} | ${trackingDelegate} | Det ${detectFps} (${Math.round(detectDurationMs)}ms) | Fresh ${Math.round(fresh)}ms | Poses ${lastPoseCount} | autoHold ${autoHold}`
 ];
 for(let i=0;i<slots.length;i++){
  const s=slots[i],p=players[i],g=s.lastGesture;
  const age=p?.motionAt?Math.round(performance.now()-p.motionAt):'-';
  const m=lastMatchMargins[i]!==undefined?lastMatchMargins[i].toFixed(2):'-';
  lines.push(`P${i+1} reg:${s.registered?1:0} ok:${s.controlReady?1:0} age:${age} m:${m} dir:${p?.cameraDir??0} spd:${(p?.cameraSpeed??0).toFixed(2)} w:${(g?.walkStrength??0).toFixed(2)} d:${g?.duck?1:0} j:${g?.jump?1:0} k:${g?.kick?1:0} x:${Math.round(p?.x??0)} vx:${Math.round(p?.vx??0)} blk:${p?.blockReason||''}`);
 }
 el.textContent=lines.join('\n');
}
function stopPlayerTracking(p,s){resetUniversal(s);if(s.faceState)s.faceState={};
 s.present=false;s.controlReady=false;s.resumeFrames=0;s.handArmed=false;s.handHigh=0;s.handLow=0;s.kickArmed=false;s.kickHigh=0;s.kickLow=0;s.duck=false;s.duckFrames=0;s.duckReleaseFrames=0;s.walkUntil=0;s.bodyArmed=false;s.landFrames=0;
 if(p){p.trackingMissing=true;p.cameraSpeed=0;p.cameraDir=0;p.cameraDuck=false;p.cameraAim=false;p.cameraFire=false;p.cameraFireDir=0;p.motionAt=-Infinity;}
}
function trackingFailed(e,allowFallback=true){
 if(allowFallback&&trackingDelegate==='GPU'&&stream&&['setup','playing'].includes(state)&&!recoveringTracker){
  recoveringTracker=true;preferCpu=true;motionReady=false;autoHold=true;previewAssist={};lastAssistCheck=-Infinity;stopInferenceLoop();
  for(let i=0;i<slots.length;i++)stopPlayerTracking(players[i],slots[i]);
  if(poseModel){try{poseModel.close()}catch{}poseModel=null;}closeIdleTracker();
  const attempt=cameraAttempt;
  if(state==='setup'&&$('#setupGuide'))$('#setupGuide').textContent='Switching to compatible tracking…';
  else say('Switching to compatible tracking…',1800);
  loadTrackingModel(attempt,{allowPlaying:true,forceCPU:true}).then(model=>{
   if(attempt!==cameraAttempt){model?.close();return;}
   if(!model)throw new Error('Compatible tracking unavailable');poseModel=model;motionReady=true;recoveringTracker=false;lastVideo=-1;lastFrameAt=performance.now();detectDurationMs=40;scheduleInference(0);
  }).catch(error=>{if(attempt===cameraAttempt){recoveringTracker=false;trackingFailed(error,false);}});return;
 }
 console.warn('Motion tracking stopped',e);if(trackingDelegate==='GPU')preferCpu=true;for(let i=0;i<slots.length;i++)stopPlayerTracking(players[i],slots[i]);stopCamera({keepModel:false});
 if(state==='setup'){const guide=$('#setupGuide');if(guide)guide.textContent='Tracking stopped: '+errorDetail(e);$('#retryTracking').classList.remove('hidden');$('#testTracking').classList.remove('hidden');return;}
 if(state==='playing'){paused=true;clearManualInput();dialog('<strong>Camera disconnected</strong><p>Retry starts a new round.</p><div class="dock-actions"><button id="retryRound" class="secondary">Retry</button><button id="trackingHome" class="secondary">Menu</button></div>');$('#overlay').classList.add('cameraDock');$('#retryRound').onclick=setupCamera;$('#trackingHome').onclick=returnMenu;}
}
function detectFace(now){
 const t0=performance.now(),result=poseModel.detectForVideo(video,now);
 detectDurationMs=lerp(detectDurationMs,clamp(performance.now()-t0,10,600),.28);
 detectCountWindow++;if(now-detectFpsAt>=1000){detectFps=Math.round(detectCountWindow*1000/(now-detectFpsAt));detectCountWindow=0;detectFpsAt=now;}
 const signal=faceSignal(result,(video.videoWidth||640)/(video.videoHeight||480)),s=slots[0],p=players[0];
 if(!s)return;lastPoseCount=signal?1:0;
 const gesture=faceControl(s.faceState??={},signal,now,{blinkPower:settings.faceBlink==='on',autoMove:settings.autoRun==='on'&&!isSport(),tutorial:state==='setup'||tutorialRemaining>0||paused});
 if(!signal||!gesture.ready){
  s.present=!!signal;s.controlReady=false;s.lastGesture=gesture;s.landmarks=signal?.landmarks??null;
  if(p){p.cameraDir=0;p.cameraSpeed=0;p.cameraDuck=false;p.cameraFire=false;p.trackingMissing=true;p.motionAt=-Infinity;}
  if(state==='setup'){$('#setupGuide').textContent=signal?'Calibrating… look straight ahead and relax.':'Move your face into the camera view.';$('#statusDots i')?.classList.remove('on');}
  cameraLabels();return;
 }
 s.present=true;s.controlReady=true;s.registered=true;s.lastSeen=now;s.landmarks=signal.landmarks;s.x=signal.x;s.y=signal.y;s.lastGesture=gesture;registered=true;
 if(p){p.trackingMissing=false;p.cameraDir=gesture.direction;p.cameraSpeed=gesture.walkStrength;p.cameraDuck=false;p.cameraAim=false;p.cameraFire=false;p.motionAt=performance.now();}
 if(state==='setup'){$('#setupGuide').textContent='Face found!';$('#statusDots i')?.classList.add('on');cameraLabels();beginCameraWhenReady();return;}
 if(!paused){autoHold=false;
  if(gesture.special&&tutorialRemaining<=0&&p){if(isSport())sportAction(0,'special');else if(isBlaster())arcadeSpecial(p);else if(!shootHandPower(0,gesture.direction))kick(0);}
 }
 cameraLabels();
}
function detectHand(now){
 const t0=performance.now(),result=poseModel.detectForVideo(video,now);
 detectDurationMs=lerp(detectDurationMs,clamp(performance.now()-t0,10,600),.28);
 detectCountWindow++;if(now-detectFpsAt>=1000){detectFps=Math.round(detectCountWindow*1000/(now-detectFpsAt));detectCountWindow=0;detectFpsAt=now;}
 const l=result.landmarks?.[0],signal=handSignal(l,(video.videoWidth||640)/(video.videoHeight||480)),s=slots[0],p=players[0];
 if(!s)return;
 lastPoseCount=signal?1:0;
 if(!signal){handControl(s,null,now);s.present=false;s.controlReady=false;s.resumeFrames=0;if(p){p.cameraDir=0;p.cameraSpeed=0;p.cameraDuck=false;p.cameraFire=false;p.cameraFireDir=0;p.trackingMissing=true;p.motionAt=-Infinity;}if(state==='setup'){$('#setupGuide').textContent='Show your right hand near the camera.';$('#statusDots i')?.classList.remove('on')}cameraLabels();return;}
 s.present=true;s.landmarks=l;s.x=signal.x;s.y=signal.y;s.shoulderY=signal.y;s.lastSeen=now;s.resumeFrames=(s.resumeFrames||0)+1;
 const gesture=handControl(s,signal,now,{fastFire:typeof isBlaster==='function'&&isBlaster()});s.lastGesture=gesture;
 if(s.resumeFrames>=3){s.controlReady=true;s.registered=true;registered=true;}
 if(state==='setup'){
   $('#setupGuide').textContent=s.controlReady?'Hand found!':'Recognising hand…';$('#statusDots i')?.classList.toggle('on',s.controlReady);
   cameraLabels();beginCameraWhenReady();return;
 }
 if(p&&s.controlReady){if(typeof autoHold!=='undefined')autoHold=false;p.trackingMissing=false;p.cameraDir=gesture.direction;p.cameraSpeed=gesture.walkStrength;p.cameraDuck=gesture.duck;p.cameraFire=!!gesture.fireHeld;p.cameraFireDir=gesture.shootDirection||0;p.motionAt=performance.now();if(gesture.jump||gesture.leap){if(!p.duckInput&&gameTime>=p.duckUntil)p.duck=false;jump(0,false,gesture.leap?'leap':'small')}if(gesture.kick)kick(0);if(gesture.shoot){if(typeof isBlaster==='function'&&isBlaster())shootArcade(0,gesture.shootDirection);else shootHandPower(0,gesture.shootDirection);}}
 cameraLabels();
}
let lastPauseGesture=-Infinity;
function detectPose(now){
 const t0=performance.now();
 let result;try{result=poseModel.detectForVideo(video,now)}catch(e){trackingFailed(e);return}
 const dur=performance.now()-t0;
 detectDurationMs=lerp(detectDurationMs,clamp(dur,10,600),.28);
 detectCountWindow++;if(now-detectFpsAt>=1000){detectFps=Math.round(detectCountWindow*1000/(now-detectFpsAt));detectCountWindow=0;detectFpsAt=now;}
 const rawLandmarks=(result.landmarks||[]).filter(l=>confidence(l[11])&&confidence(l[12]));
 lastPoseCount=rawLandmarks.length;
 let detected=[];
 if(rawLandmarks.length>0){
  // A single player has no identity conflict. Avoid a synchronous GPU
  // readback for clothing colors on every frame in solo play.
  let pix=null;
  if(slots.length>1){sample.drawImage(video,0,0,160,100);pix=sample.getImageData(0,0,160,100).data;}
  detected=rawLandmarks.map(l=>poseDescriptor(l,pix));
 }
 if(!registered){
   detectedStable=detected.length===detectedCount?detectedStable+1:1;detectedCount=detected.length;
   const useDetected=$('#useDetectedPlayers');if(useDetected){const canUse=detectedStable>=3&&detectedCount>0&&detectedCount<slots.length;useDetected.classList.toggle('hidden',!canUse);if(canUse)useDetected.textContent='Play with '+detectedCount+(detectedCount===1?' detected player':' detected players');}
   if(state==='setup'&&now-poseStartAt>=1800){
    document.body.insertBefore($('#cameraBox'),$('#overlay'));startGame();setCameraPreviewVisible(true);return;
   }
   const enough=detected.length>0;
   const strong=detected.every(d=>d.appearanceQuality>=.60);
   enrollmentFrames=enough?enrollmentFrames+1:0;
   if(!enough||enrollmentFrames<(strong?2:3)){
     if(state==='setup'&&$('#setupGuide'))$('#setupGuide').textContent='Step into view · Others can join later';
     document.querySelectorAll('#statusDots i').forEach((dot,i)=>dot.classList.toggle('on',enough&&i<detected.length));cameraLabels();return;
   }
   // Initial labels are assigned once. Every subsequent match is independent
   // of left/right order. The full body signature is retained for this session.
   const initial=detected.slice().sort((a,b)=>a.x-b.x).slice(0,slots.length);
   for(let i=0;i<initial.length;i++){updateTrack(slots[i],initial[i],now);slots[i].shoulderY=initial[i].shoulderY;slots[i].controlReady=true;slots[i].resumeFrames=2;}
   registered=true;$('#useDetectedPlayers')?.classList.add('hidden');
   if(state==='setup'&&$('#setupGuide')){$('#setupGuide').textContent='Players found!';$('#resetTracking').classList.remove('hidden');}
 }else{
   const {pairs,margins}=slots.length===1?{pairs:[detected.length?0:-1],margins:[1]}:teamPairs(slots,detected,now,matchTracks);
   lastMatchMargins=margins;
   for(let i=0;i<slots.length;i++){
     const s=slots[i],j=pairs[i],p=players[i];
     if(j<0){
      // Bridge one dropped observation without holding the trigger.
      if(s.controlReady&&now-s.lastSeen<150){if(p)p.cameraFire=false;continue}
      if(p){p.cameraSpeed=0;p.cameraDir=0;p.cameraDuck=false;p.cameraFire=false;p.cameraFireDir=0;p.cameraAim=false;p.trackingMissing=true;}
      s.missFrames=(s.missFrames||0)+1;
      if(now-(s.lastSeen||0)>340||s.missFrames>=4)stopPlayerTracking(p,s);
      continue;
     }
     s.missFrames=0;
     const d=detected[j];
     // Reacquire confidently for two consecutive observations before sending
     // gestures. Uncertain or missing bodies never control another avatar.
     if(!s.controlReady){
       updateTrack(s,d,now,false);s.shoulderY=d.shoulderY;s.resumeFrames=(s.resumeFrames||0)+1;
       if(s.resumeFrames<2){if(p)p.trackingMissing=true;continue;}
       resetGestures(s,d,now);resetUniversal(s);s.controlReady=true;
     }else{updateTrack(s,d,now,margins[i]>.20);s.shoulderY=d.shoulderY;}
     const gesture=universalBodyGesture(s,d,now,{standing:settings.position==='standing',autoMove:!isSport()&&settings.autoRun==='on',autoFire:isBlaster()&&settings.autoFire==='on',crouchMove:isBlaster(),diagonalAim:isBlaster()});
     if(!isSport()&&settings.position==='standing'&&settings.tvSteering==='active'&&settings.autoRun==='off'&&!gesture.direction&&!gesture.duck){const march=motionGesture(s,d,now,true,false);gesture.direction=march.direction;gesture.walkStrength=march.walkStrength;}
     s.lastGesture=gesture;
     if(gesture.pause&&state==='playing'&&tutorialRemaining<=0&&now-(lastPauseGesture??-Infinity)>1000){lastPauseGesture=now;if(paused)$('#resume')?.click();else pauseGame();}
     if(p?.trackingMissing&&!isSport()){
       const lead=players.find(q=>!q.trackingMissing);
       if(lead&&Math.abs(lead.x-p.x)>W*.35)Object.assign(p,{x:lead.x,y:lead.y,vy:lead.vy,landed:lead.landed,ridePlatform:lead.ridePlatform});
     }
     if(p){p.trackingMissing=false;p.cameraDir=gesture.direction;p.cameraSpeed=gesture.walkStrength;p.cameraDuck=gesture.duck;p.cameraAim=gesture.aimUp;p.cameraFire=!!gesture.fireHeld;p.cameraFireDir=gesture.shootDirection||0;p.motionAt=performance.now()}
     if(gesture.jump&&!gesture.duck&&!paused)triggerSlot(i,now,gesture.jumpKind||'normal');
     if(gesture.kick&&state==='playing'&&!gesture.jump&&!gesture.duck&&!paused)kick(i);
     if(gesture.special&&state==='playing'&&!paused&&tutorialRemaining<=0&&p){if(isSport())sportAction(i,'special');else if(isBlaster())arcadeSpecial(p);else shootHandPower(i,gesture.shootDirection);}
     if(gesture.shoot&&state==='playing'&&!gesture.jump&&(!gesture.duck||isBlaster())&&!paused&&tutorialRemaining<=0){
       if(isBlaster()){shootArcade(i,gesture.shootDirection,gesture.aimUp);continue;}
       const fired=shootHandPower(i,gesture.shootDirection);
       if(!fired&&tvEasyMode()&&p&&!p.heroCharge&&!p.snowAmmo){p.duck=false;kick(i);}
     }
   }
 }
 cameraLabels();
 const count=slots.filter(s=>s.present&&s.controlReady).length;
 if(state==='setup'){
   document.querySelectorAll('#statusDots i').forEach((d,i)=>d.classList.toggle('on',slots[i]?.present&&slots[i]?.controlReady));
   if(registered)$('#setupGuide').textContent=count===slots.length?'Players found!':'Others can join anytime';
 }
 if(state==='setup'){beginCameraWhenReady();return;}
 if(state==='playing'){
   if(count===0){if(!missSince)missSince=now;if(now-missSince>1600&&!paused&&!autoHold){autoHold=true}}
   else{autoHold=false;missSince=0;}
 }
}
function motionTick(now){
 if(detectRunning||!stream||!motionReady||motionMode==='off'||!poseModel||!['setup','playing'].includes(state)||document.hidden)return;
 if(video.readyState<2||video.currentTime===lastVideo){
  if(lastFrameAt&&now-lastFrameAt>12000){trackingFailed(new Error('Camera frame stream stalled. Keep the browser visible and retry camera.'),false);return;}
  if(lastFrameAt&&now-lastFrameAt>1500&&now-lastVideoRecovery>2000){lastVideoRecovery=now;video.play().catch(()=>{});}
  return;
 }
 detectRunning=true;lastFrameAt=now;lastDetect=now;lastVideo=video.currentTime;
 try{if(motionMode==='face')detectFace(now);else if(motionMode==='hands')detectHand(now);else detectPose(now)}catch(e){trackingFailed(e)}finally{detectRunning=false}
 return true;
}
if($('#trackingToggle'))$('#trackingToggle').onclick=()=>{previewPinned=!previewPinned;previewAssist={};lastAssistCheck=-Infinity;updateCameraAssist(performance.now());cameraLabels();};
if($('#diagToggle'))$('#diagToggle').onclick=()=>{diagVisible=!diagVisible;$('#cameraBox').classList.toggle('diagnosticOpen',diagVisible);const el=$('#motionDiag');if(el)el.classList.toggle('hidden',!diagVisible);lastAssistCheck=-Infinity;if(diagVisible){setCameraPreviewVisible(true);paintDiag();}if(state==='playing')updateCameraAssist(performance.now());};
