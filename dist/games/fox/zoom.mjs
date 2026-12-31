// Camera zoom around a focal point; two-finger midpoint translation also pans.
export const ZOOM_MIN=.72,ZOOM_MAX=3.2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function zoomAt(base,ratio,from,to,w,h){
 const zoom=clamp(base.zoom*ratio,ZOOM_MIN,ZOOM_MAX),r=zoom/base.zoom;
 const panX=clamp(to[0]-w/2-(from[0]-w/2-base.panX)*r,-w*zoom,w*zoom);
 const panY=clamp(to[1]-h/2-(from[1]-h/2-base.panY)*r,-h*zoom,h*zoom);
 return {zoom,panX,panY};
}
export function pinchMetrics(a,b){return {distance:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),mid:[(a[0]+b[0])/2,(a[1]+b[1])/2]};}
export function applyZoom(fit,view){const k=fit.k*view.zoom;return {...fit,k,u:fit.u-view.panX/k,v:fit.v-view.panY/k};}
