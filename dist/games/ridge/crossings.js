export const stride=110
export const crossing=s=>36+stride*Math.max(0,Math.round((s-36)/stride))
export const distance=s=>Math.abs(s-crossing(s))
export const half=s=>[22,32,18,26][(crossing(s)-36)/stride%4]
export const onDeck=s=>distance(s)<=half(s)
export const bankDistance=s=>distance(s)-half(s)
export function breakSide(s){
 const z=crossing(s),i=(z-36)/stride
 return i%3===2?0:i%2?-1:1
}
export function hole(s){return distance(s)<3?breakSide(s):0}
export function gradeAt(s,l){
 const z=crossing(s),a=s<z?z-stride:z,b=a+stride
 if(a<0)return -.095*z+Math.max(0,z-half(z)-s)**2*.005
 const start=a+half(a),end=b-half(b)
 const f=Math.max(0,Math.min(1,(s-start)/(end-start)))
 const wave=Math.sin(Math.PI*f)**2
 return -.095*(a+stride*f*f*(3-2*f))+wave*(.78*Math.sin(.17*s+l)+.16*l*Math.sin(s*.32))
}
export function coinLane(s){
 const d=distance(s)
 if(s<=17)return 0
 if(d<=half(s))return -breakSide(s)*2.24*Math.min(1,(half(s)-d)/10)
 return 1.45*Math.sin(s*.1)*Math.min(1,bankDistance(s)/9)
}
export function bridgeStep(p){
 const side=hole(p.s),z=crossing(p.s)
 if(!side||p.y>.08||side*p.x<.36)return
 if(p.rescue!==z)p.v*=.61
 p.rescue=z;p.vx=-side*2;p.x=-side*.44
 p.hit=.35;p.boostTime=0;p.msg='Bridge rescue';p.flash=.85
}
