import {path,height} from './play.js?v=64'
export function follow(cam,s,n,jump,behind=2.1,drop=0){
 const x=path(s),y=height(s)
 cam.fov=58+Math.max(0,1-cam.aspect)*58
 cam.updateProjectionMatrix()
 const tan=Math.tan(cam.fov*Math.PI/360)
 const d=Math.max(10,(n>1?11.3:10.65)/(cam.aspect*tan*1.8)+2.7)
 const rise=d*(.63+.12*drop)+jump*.13
 cam.position.set(x,y+rise,-s+d)
 // Frame the feet by screen fraction, even in portrait. Tilt into a missed jump.
 const pitch=Math.atan2(rise+y-height(s-behind),d-behind)-Math.atan((.74-.45*drop)*tan)
 cam.lookAt(x,y+rise-Math.tan(pitch)*d,-s)
}
