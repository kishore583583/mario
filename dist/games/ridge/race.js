// Dynamics adapted from Downhill, Copyright 2026 Yohann Calpu, MIT (LICENSE.txt).
import {G,M,STEER_MAX_LOW,STEER_OVERDEMAND,STEER_RETURN,STEER_SLEW,WHEELBASE,BRAKE_RAMP,LOAD_MIN,LOAD_MAX,LOAD_TAU,LOAD_PROBE,RHO,CDA,PEDAL_POWER,PEDAL_FMAX,BOOST_ACCEL,HOP_SPEED} from './constants.js'
export const trails=['Copper Creek','Autumn Ridge','Eagle Summit']
export const lengths=[900,1200,1500]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function moveToward(value, target, amount) {
  if (value < target) return Math.min(target, value + amount);
  return Math.max(target, value - amount);
}
export const center=(s,l)=>8*Math.sin(s*.023+l)+3*Math.sin(s*.046+l*2)
export {height}
import {gradeAt as height,bridgeStep,breakSide,distance,coinLane} from "./crossings.js?v=59"
export const width=l=>5.4-.45*l
export function course(l){
 const out=[]
 for(let j=0,s=30;s<lengths[l]-20;j++,s+=30-3*l){
  const kind=['boost','ramp','star','log','boost','star','rock','ramp','star','log'][j%10]
  if(breakSide(s)&&distance(s)<9)continue
  if((kind==="log"||kind==="rock")&&Math.abs(s-Math.round(s/8)*8)<1.5)continue
  out.push({s,kind,x:j===0?0:2.65*Math.sin(j*1.81+l),span:kind==='rock'?1.23:kind==='log'?2.3:1.75})
 }
 return out
}
export function rider(i,n){
 return {i,x:n===1?0:i?1:-1,s:0,v:7,vx:0,load:1,steer:0,brake:0,boostTime:0,boostTarget:23,vy:0,y:0,air:0,flip:false,angle:0,spin:0,score:0,coins:0,coinAt:8,next:0,time:0,done:false,msg:'',flash:0,lean:0,prime:0,slip:0,compression:0,springV:0,pitch:0,impact:0,hit:0,bank:0,bankRate:0,landings:0,roll:0}
}
function bonus(p,msg,value){
 p.msg=msg;p.flash=1.05;p.score+=value
}
function launch(p,v,flip,deck=0){p.deck=deck;p.origin=null;p.air=v*2/G;p.vy=v;p.flip=flip;p.elapsed=0}
export function jump(p,objects){
 if(p.done)return
 if(p.air){if(p.elapsed<p.air*.23)p.flip=true;return}
 const o=objects[p.next]
 if(o?.kind==='ramp'&&o.s-p.s<10&&Math.abs(o.x-p.x)<2.1)p.prime=1.4
 else launch(p,HOP_SPEED,false)
}
export function step(state,input,l,objects,dt){
 if(state.done)return
 const verge=Math.abs(state.x)>width(l)-.6
 const surface={mu:verge ? .48 : l===1 ? .73 : .91,crr:verge ? .091 : .023}
  const speedForSteering = Math.max(state.v, 1);
  const deltaMax = Math.min(
    STEER_MAX_LOW,
    Math.atan(
      (STEER_OVERDEMAND * (state.gripLimit ?? surface.mu * G) * WHEELBASE) /
        (speedForSteering * speedForSteering),
    ),
  );
  const steerTarget = input.steer * deltaMax;
  state.steer = clamp(
    moveToward(
      state.steer,
      steerTarget,
      (input.steer === 0 ? STEER_RETURN : STEER_SLEW) * dt,
    ),
    -deltaMax,
    deltaMax,
  );

  const brakeRate = input.brake ? 1 / BRAKE_RAMP : 2 / BRAKE_RAMP;
  state.brake = clamp(
    moveToward(state.brake, input.brake, brakeRate * dt),
    0,
    1,
  );


 const h=height(state.s,l),hF=height(state.s+LOAD_PROBE,l),hB=height(state.s-LOAD_PROBE,l),h0=h
 const grade=(hF-hB)/(2*LOAD_PROBE),theta=Math.atan(grade),cosTheta=Math.cos(theta),sinTheta=Math.sin(theta),cosPhi=1,gRight=0
    const curvature =
      ((hF - 2 * h0 + hB) / (LOAD_PROBE * LOAD_PROBE)) /
      (1 + grade * grade) ** 1.5;
    const loadRaw = clamp(
      (G * cosTheta + state.v * state.v * curvature) / (G * cosTheta),
      LOAD_MIN,
      LOAD_MAX,
    );
    state.load += (loadRaw - state.load) * (1 - Math.exp(-dt / LOAD_TAU));


    const grip = surface.mu * G * cosTheta * cosPhi * state.load;
    state.gripLimit = grip;
    const brakeDemand = state.brake * grip;
    const drag = (0.5 * RHO * CDA * state.v * state.v) / M;
    const pedalForce = Math.min(
      PEDAL_FMAX,
      PEDAL_POWER / Math.max(state.v, 0.1),
    );
    const boostAcceleration =
      state.boostTime > 0 && state.v < state.boostTarget && !input.brake
        ? BOOST_ACCEL
        : 0;
    const acceleration =
      -G * sinTheta -
      surface.crr * G * cosTheta * (state.v > 0 ? 1 : 0) -
      drag +
      (input.throttle && !input.brake ? pedalForce / M : 0) -
      brakeDemand +
      boostAcceleration;

    state.aLong = acceleration;
    const aReq = (state.v * state.v * Math.tan(state.steer)) / WHEELBASE;
    const tyreNeed = aReq - gRight;
    const availableLat = Math.sqrt(Math.max(0, grip * grip - brakeDemand * brakeDemand));

 const p=state
 const airborne=p.air>0
 const bend=(center(p.s+1,l)-2*center(p.s,l)+center(p.s-1,l))*p.v*p.v
 // Conserve heading in flight. On dirt the tires share their grip between
 // braking and cornering, with light line assist for motion players.
 const demand=tyreNeed*1.35+bend*.68-p.vx*(input.steer?1.12:2.55)
 const lateral=airborne?0:clamp(demand,-availableLat,availableLat)
 p.slip=airborne?0:clamp((Math.abs(demand)-availableLat)/7+.48*p.brake*p.v/15,0,1)
 const rolling=acceleration-.0045*p.v*p.v-.42*p.slip-.052*Math.abs(lateral)
 p.v=clamp(p.v+(airborne?0:rolling)*dt,2.2,25)
 p.vx+=(lateral-bend)*dt
 p.x+=p.vx*dt
 if(Math.abs(p.x)>width(l)){
   const side=Math.sign(p.x)
   p.x=side*width(l)
   if(side*p.vx>2.4){p.v=Math.max(2.2,p.v*.82);p.hit=.26}
   p.vx=-.26*p.vx
 }
 const bankTarget=airborne?0:Math.atan2(lateral,G)
 p.bankRate+=((bankTarget-p.bank)*78-p.bankRate*13)*dt
 p.bank+=p.bankRate*dt
 p.lean=p.bank/.83
 p.pitch+=((airborne?clamp(p.vy*.044,-.28,.29):-.095*p.brake)-p.pitch)*(1-Math.exp(-dt*9))
 p.springV+=((clamp((p.load-1)*.08,-.035,.07)+.045*p.brake-p.compression)*175-16*p.springV)*dt
 p.compression=clamp(p.compression+p.springV*dt,-.05,.19)
 p.impact=Math.max(0,p.impact-dt*3);p.hit=Math.max(0,p.hit-dt)
 const ds=p.v*cosTheta*Math.sqrt(Math.max(.55,1-(p.vx/Math.max(6,p.v))**2))*dt
 p.roll+=dt*p.v*(1-.9*p.brake)/.36
 if(airborne&&p.origin===null){p.origin=h;p.vy+=grade*p.v}
 p.time+=Math.min(dt,(lengths[l]-p.s)*dt/ds)
 p.s=Math.min(lengths[l],p.s+ds);p.spin+=ds/.36
 for(const key of ['flash','boostTime','prime'])p[key]=Math.max(0,p[key]-dt)
 const event=objects[p.next]
 if(event&&p.s>=event.s){
  p.next++
  if(Math.abs(p.x-event.x)<event.span){
   switch(event.kind){
    case 'boost':p.boostTime=1.6;bonus(p,'Turbo +50',50);break
    case 'star':bonus(p,'Sun token +100',100);break
    case 'ramp':if(!p.air){launch(p,3.65+.145*p.v,p.prime>0,.85);p.origin=height(p.s,l);p.vy+=grade*p.v;bonus(p,'Launch +50',50)}break
    default:if(p.y>.58)bonus(p,'Cleared +125',125)
    else {p.v=Math.max(2.2,p.v*.55);p.boostTime=0;p.hit=.42;p.springV=1.5;p.vx+=p.x<event.x?-2:2;bonus(p,'Bump',0)}
   }
  }
 }
 if(p.air){
  p.elapsed+=dt
  const u=Math.min(1,p.elapsed/p.air)
  p.vy-=G*dt
  p.origin+=p.vy*dt
  p.y=p.deck+p.origin-height(p.s,l)
  const f=clamp((u-.09)/.72,0,1)
  p.angle=p.flip?2*Math.PI*f*f*(3-2*f):0
  if(p.y<=0){
    const impact=Math.max(0,grade*p.v-p.vy)
    p.impact=clamp(impact/6,.25,1);p.landings++;p.springV=impact*.93
    if(p.flip&&f>.94)bonus(p,'Backflip +250',250)
    else if(p.flip){p.v=Math.max(2.2,p.v*.68);p.hit=.32;bonus(p,'Short landing',0)}
    p.air=p.angle=p.y=p.vy=0;p.flip=false
  }
 }
 bridgeStep(p)
 if(p.s>=p.coinAt){
  const x=coinLane(p.coinAt)
  if(Math.abs(p.x-x)<1.45&&p.y<2.45){
   p.coinTime=p.time;p.coins++;p.score+=25
  }
  p.coinAt+=8
 }
 p.done=p.s>=lengths[l]
}
