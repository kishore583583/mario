// View-only zoom: no changes to world coordinates or physics.
export const COOP_ZOOM=.85;
export const coopZoomForPlayers=n=>n>=4?.73:n===3?.79:n===2?COOP_ZOOM:1;
// Wider battle view even for solo play; increase field of view on narrow phones.
export const blasterCameraZoom=(n,width=1600)=>Math.max(.57,Math.min(width<800?.76:.88,coopZoomForPlayers(n)*.94)/1.20);
export const CAMERA_ZONES=Object.freeze({solo:Object.freeze([.20,.50]),team:Object.freeze([.15,.85])});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function coopView(cameraZoom,width,height,ground){
 const zoom=Math.max(.55,Math.min(1,cameraZoom));
 return {zoom,width:width/zoom,height:height/zoom,ground:ground/zoom,offsetY:ground/zoom-ground};
}
// A position-only dead zone, not a function of facing or velocity. The lens
// remains stationary until the leading or trailing avatar reaches a boundary.
export function deadZoneCameraStep(current,left,right,width,dt,multiplayer=false){
 if(!Number.isFinite(width)||width<=0||dt<=0)return current;
 const [lo,hi]=multiplayer?CAMERA_ZONES.team:CAMERA_ZONES.solo;
 const minimum=right-width*hi,maximum=left-width*lo;
 // If the group cannot fit (e.g. a viewport resized), center its span,
 // otherwise leave the current camera position untouched while inside.
 const target=Math.max(0,minimum<=maximum?clamp(current,minimum,maximum):(left+right)/2-width*.5);
 const step=clamp(dt,0,.12),maxSpeed=Math.max(460,width*.85);
 const delta=(target-current)*(1-Math.exp(-step*4.2));
 let next=Math.max(0,current+clamp(delta,-maxSpeed*step,maxSpeed*step));
 // Only a narrow viewport, a teleport or an unusually fast avatar can get
 // outside these safe screen margins. Catch up before a hero is clipped.
 const safeMin=right-width*.94,safeMax=left-width*.06;
 if(safeMin<=safeMax)next=Math.max(0,clamp(next,safeMin,safeMax));
 return next;
}
export const singleCameraStep=(current,x,width,dt)=>deadZoneCameraStep(current,x,x,width,dt,false);
export const coopCameraStep=(current,left,right,width,dt)=>deadZoneCameraStep(current,left,right,width,dt,true);
export function coopSpreadFactor(distance,width){
 const limit=Math.max(width*.69,260),ramp=Math.max(width*.13,65);
 return clamp((limit-distance)/ramp,0,1);
}
