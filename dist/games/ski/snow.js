// Adapted from Huisky's Cold Smoke, src/07_game.js and src/10_spray.js.
// Copyright (c) 2026 Huisky. MIT license in LICENSE.txt.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sat=x=>clamp(x,0,1),lerp=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
export function spring(o, k, to, w, dt) { const kv = k + 'V', x = (o[k] || 0) - to, v = o[kv] || 0, e = Math.exp(-w * dt), b = (v + w * x) * dt; o[k] = to + (x + b) * e; o[kv] = (v - w * b) * e; return o[k]; }
export function edge(S,eL,sp){
 const turnFA=1
      const grip = lerp(1.0, 0.8, S.powder), sb = Math.sin(S.beta), cb = Math.cos(S.beta);
      const aC = S.bite * Math.tan(eL) * grip * turnFA;
      const aSk = (0.95 + 0.25 * S.powder) * S.bite * sat(Math.abs(sb) / 0.34) * smooth(0.5, 3, sp);
 return clamp(aC+aSk*cb*Math.sign(sb),-1.95*S.bite,1.95*S.bite)
}
export const curtainK = function (powder) {
    const v = typeof Variants !== 'undefined' ? Variants.val.curtain : 'c', s = smooth(0.25, 0.9, powder);
    if (v === 'a') return [1, 1];
    if (v === 'b') return [lerp(0.32, 1.2, s), lerp(0.45, 1.6, s)];
    return [lerp(0.62, 1.12, s), lerp(0.62, 1.4, s)];
  };
export const sheet = (al, tj) => {
      const a = al * 5.0 + tj * 6.0, gust = 0.5 + 0.5 * Math.sin(tj * 1.31 + 1.7 * Math.sin(tj * 0.53 + 0.8));
      return clamp(0.5 + (0.30 * Math.sin(a + 1.7 * Math.sin(tj * 2.3 + al * 2.0)) + 0.20 * Math.sin(a * 2.7 + tj * 9.0)) * (0.5 + 0.7 * gust)
        + 0.15 * Math.sin(al * 21.0 + tj * 47.0 + 2.2 * Math.sin(tj * 6.1 + al * 3.0)) * (1.2 - gust), 0, 1);          // 0..1
    };
export function plume(S,Ie,skid){
 const [hk,lk]=curtainK(S.powder), hard=1-S.powder
 const pwS = smooth(0.25, 0.9, S.powder || 0), pwN = 1 / (1 + 1.6 * pwS), pwR = 1 + 0.6 * pwS;
 const reach=(0.75+1.95*Math.pow(sat(Ie/2.6),0.7))*hk
 const elBase = lerp(0.42, lerp(0.62, 0.92, sat(skid / 0.5)), hard) * lerp(0.62, 1, sat(hk)), alMax = lerp(0.42, 0.88, sat(skid / 0.3));
 return {reach,lk,pwN,pwR,elBase,alMax}
}
