// This registry is intentionally tiny: only the selected title is imported.
export const SPORTS = Object.freeze({
 'kart-speedway':{game:'kart',title:'Turbo Kart Racing',action:'Turbo',special:'Super turbo',secondary:'Turbo',brake:'Brake',goal:'Race to the finish · collect stars',load:()=>import('./kart/index.js?v=36')},
 'bowling-alley':{game:'bowling',title:'Family Bowling',action:'Roll',special:'Power roll',secondary:'Roll',brake:'Center aim',goal:'Three frames · two rolls per frame',load:()=>import('./bowling/index.js?v=36')},
 'soccer-stadium':{game:'soccer',title:'Motion Soccer',action:'Shoot',special:'Power shot',secondary:'Shoot',brake:'Center aim',goal:'Team shooting challenge · beat the keeper',load:()=>import('./soccer/index.js?v=36')}
});
export const sportLevelForGame = game=>Object.keys(SPORTS).find(k=>SPORTS[k].game===game);
const loaded=new Map();
export async function loadSport(level){if(!SPORTS[level])return null;if(!loaded.has(level)){const job=SPORTS[level].load().catch(e=>{loaded.delete(level);throw e});loaded.set(level,job);}return loaded.get(level);}
export const sportNames=Object.fromEntries(Object.entries(SPORTS).map(([k,v])=>[k,v.title]));
export function sportTutorial(level,mode){
 const s=SPORTS[level];if(!s)return [];
 if(mode==='hands')return [['✋','Back of hand','Aim right'],['🖐','Palm','Aim left'],['☝','Flick',s.action],['✌','V',s.action],['🤟','Three fingers',s.secondary],['✊','Fist',s.brake]];
 if(mode==='camera')return [['↔','Lean left/right','Steer / aim'],['🙌','Hands up',s.action],['👉','Reach',s.secondary],['👐','Arms wide',s.special],['⬇','Bend',s.brake],['🙅','Cross arms','Pause / resume']];
 return [['◀ ▶','Arrows','Steer / aim'],['↑',s.action,'Action'],['✦','Power',s.special],['⬇',s.brake,'Control'],['Ⅱ','Pause','Menu'],['★','Goal',s.goal]];
}
