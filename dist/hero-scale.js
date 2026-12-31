// On-screen silhouettes are relative to the existing human hero baseline.
// This does not alter jump strength, powers, collectible reach or world speed.
export function heroBaseScale(id){
 if(id===6)return .68; // Bubbles is exceptionally wide/round.
 if(id>=7&&id<=9)return .82; // Small animal/insect friends.
 if(id>=35&&id<=50)return .84; // Pocket-sized world companions.
 if(id>=53&&id<=56)return .84;
 return .90; // Standard and larger playable heroes.
}
export function heroGeometryScale(p){return heroBaseScale(p.avatar)*(p.bodyScale??1);}
