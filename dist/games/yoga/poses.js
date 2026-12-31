// Angles from hanging vertical, outward positive for either arm. Each joint
// belongs to a fixed-length articulated rig, so interpolation preserves limbs.
export const POSES=[
 {name:'Mountain',cue:'Stand tall. Let your arms relax.',zones:['Core','Legs'],hot:['core','legs'],angles:[8,4,8,4],stance:.10,lean:0},
 {name:'Star',cue:'Open your arms wide and stand comfortably.',zones:['Shoulders','Arms','Core'],hot:['arms','shoulders','core'],angles:[88,90,88,90],stance:.26,lean:0},
 {name:'Sun Reach',cue:'Reach up gently, without forcing your shoulders.',zones:['Shoulders','Upper back','Core'],hot:['shoulders','back','core'],angles:[155,171,155,171],stance:.13,lean:0},
 {name:'Cactus',cue:'Open your elbows and lift your hands.',zones:['Shoulders','Upper back','Arms'],hot:['shoulders','back','arms'],angles:[90,178,90,178],stance:.12,lean:0},
 {name:'Heart',cue:'Bring your hands together near your chest.',zones:['Arms','Chest'],hot:['arms','chest'],angles:[-8,-146,-8,-146],stance:.11,lean:0,prayer:1},
 {name:'Side Stretch',cue:'Reach one arm up and lean a little to the side.',zones:['Side body','Shoulders'],hot:['side','shoulders'],angles:[154,166,12,8],stance:.17,lean:.15},
 {name:'Other Side',cue:'Switch arms and stretch gently the other way.',zones:['Side body','Shoulders'],hot:['side','shoulders'],angles:[12,8,154,166],stance:.17,lean:-.15},
 {name:'Warrior Arms',cue:'Take a wider stance and open your arms.',zones:['Legs','Shoulders','Core'],hot:['legs','shoulders','core'],angles:[90,90,90,90],stance:.36,lean:0}
];
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function blendPose(a,b,t){t=smooth(t);return {angles:a.angles.map((n,i)=>lerp(n,b.angles[i],t)),stance:lerp(a.stance,b.stance,t),lean:lerp(a.lean,b.lean,t),prayer:lerp(a.prayer||0,b.prayer||0,t)};}
export const FAMILY=[
 {label:'Adult 1',shirt:'#168e82',pants:'#254859',skin:'#b97b53',hair:'#24232b',height:1,style:'dad'},
 {label:'Kid 1',shirt:'#9d83d9',pants:'#6b588b',skin:'#c58b62',hair:'#27252b',height:.74,style:'girl'},
 {label:'Kid 2',shirt:'#54a9db',pants:'#365b82',skin:'#be8059',hair:'#27252b',height:.65,style:'boy'},
 {label:'Adult 2',shirt:'#e8947c',pants:'#534657',skin:'#b9825c',hair:'#22252a',height:.94,style:'mom'}
];
export const roster=n=>n===2?FAMILY.slice(1,3):FAMILY;
export function makeSkeleton(p,breath=0){
 const hipY=Math.sqrt(.56**2-(p.stance*.65)**2)+Math.sqrt(.54**2-(p.stance*.35)**2)+.10;
 const hip=[0,hipY,0],chest=[p.lean*.60,hipY+.60+breath,0],head=[p.lean*.83,hipY+.94+breath,0];
 const arms=[-1,1].map((side,i)=>{
  const s=[chest[0]+side*.27,chest[1]-.02,0],a=p.angles[i*2]*Math.PI/180,b=p.angles[i*2+1]*Math.PI/180;
  const e=[s[0]+side*Math.sin(a)*.40,s[1]-Math.cos(a)*.40,0.015],w=[e[0]+side*Math.sin(b)*.39,e[1]-Math.cos(b)*.39,0.04];
  return {s,e,w};
 });
 const legs=[-1,1].map(side=>{const h=[side*.15,hipY,0],k=[side*(.15+p.stance*.65),hipY-Math.sqrt(.56**2-(p.stance*.65)**2),.025],f=[side*(.15+p.stance),.10,.04];return {h,k,f}});
 return {hip,chest,head,arms,legs};
}
