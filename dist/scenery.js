// Scenic art is a separate, quiet layer. Keep foreground sprites and the
// original dashboard thumbnails unmodified. Downsample/tone once, not per frame.
const profiles={
 winter:[220,'#93adbf',.14,.28],christmas:[180,'#a5c2d0',.20,.37],
 water:[165,'#227b99',.23,.40],fire:[175,'#6c4248',.25,.43],
 cavern:[180,'#444267',.20,.37],
 palace:[195,'#86a8a0',.18,.36],jungle:[160,'#4a7861',.24,.44],
 candy:[180,'#c8a0bb',.23,.40],race:[190,'#687686',.17,.34],
 desert:[200,'#c39e78',.18,.34],safari:[190,'#bca078',.19,.36],
 space:[165,'#485876',.25,.44],magic:[165,'#4d6b78',.26,.43],
 dino:[165,'#74927a',.24,.43],
 assault:[145,'#426e5c',.28,.53],fortress:[180,'#7899b0',.21,.42],
 foundry:[145,'#684c48',.28,.53],citadel:[145,'#414969',.28,.53],
};
export const SCENERY_PROFILES=Object.freeze(Object.fromEntries(Object.entries(profiles).map(([key,[height,tint,top,bottom]])=>[key,Object.freeze({height,tint,top,bottom})])));
export function sceneryProfile(level){return SCENERY_PROFILES[level]||SCENERY_PROFILES.palace;}
export function scenerySize(width,height,targetHeight){
 const h=Math.max(1,Math.min(height,targetHeight));
 return {width:Math.max(1,Math.round(width*h/height)),height:h};
}
// A WeakMap prevents holding discarded source images and avoids repetitive
// canvas creation or a live CSS/Canvas filter on slower iOS devices.
const cache=new WeakMap();
export function calmScenery(source,level,createCanvas=()=>document.createElement('canvas')){
 if(!source||!source.width||!source.height)return source;
 let levels=cache.get(source);if(!levels){levels=new Map();cache.set(source,levels);}
 if(levels.has(level))return levels.get(level);
 const p=sceneryProfile(level),size=scenerySize(source.width,source.height,p.height);
 const c=createCanvas();c.width=size.width;c.height=size.height;
 const a=c.getContext('2d',{alpha:false});if(!a)return source;
 a.imageSmoothingEnabled=true;a.imageSmoothingQuality='high';
 a.drawImage(source,0,0,c.width,c.height);
 // A restrained atmosphere wash gets stronger behind the most important
 // play area at the bottom, without washing out actors or projectiles.
 const g=a.createLinearGradient(0,0,0,c.height);
 const stop=(alpha)=>p.tint+Math.round(alpha*255).toString(16).padStart(2,'0');
 g.addColorStop(0,stop(p.top));g.addColorStop(.45,stop((p.top+p.bottom)*.5));g.addColorStop(1,stop(p.bottom));
 a.fillStyle=g;a.fillRect(0,0,c.width,c.height);
 levels.set(level,c);return c;
}
