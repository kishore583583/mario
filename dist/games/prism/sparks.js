import {surgeFX} from '../fx/surge.js'
// Night Surge uses world units. Orthographic projection keeps its sprays pinned to the hit.
export function sparks(canvas){
 let gl,fx,life=0
 const matrix=(x,y,z,t)=>({elements:new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,t,1])})
 const cam={matrixWorldInverse:matrix(1,1,1,-8)}
 try{
  gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true})
  if(gl)fx=surgeFX({domElement:canvas,getContext:()=>gl})
 }catch{}
 return {
  emit(b,i){
   if(!fx||canvas.dataset.effects==='native')return
   const W=innerWidth,H=innerHeight,unit=12/Math.min(W,H)
   fx.emit((b.p.x-.5)*W*unit,(.5-b.p.y)*H*unit,0,i,i===0);life=.8
  },
  draw(dt){
   if(!fx||life<=0)return
   const W=innerWidth,H=innerHeight,unit=12/Math.min(W,H)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   cam.projectionMatrix=matrix(2/(W*unit),2/(H*unit),-.05,0)
   life-=dt;fx.step(dt);if(life>0)fx.draw(cam)
  },
  reset(){life=0;fx?.reset();if(gl)gl.clear(gl.COLOR_BUFFER_BIT)}
 }
}
