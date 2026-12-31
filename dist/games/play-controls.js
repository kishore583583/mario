export function controls(host,help,onChange,animal=false){
 let mode='standing'
 const labels={touch:'Touch',standing:'Standing',couch:'Couch',face:'Face · Beta'}
 const hints={
 touch:animal?'Tap to jump. Swipe sideways to steer or down to duck.':'Drag to steer. Tap to jump. Each player uses their side.',
 standing:'Lean to steer. Jump or raise your hands.',
 couch:'Sit facing the camera. Lean to steer and raise a hand to jump.'+(animal?' Dip your shoulders to duck.':''),
 face:'Solo · Tilt your head to steer and tap to jump.'+(animal?' Raise eyebrows to boost. Swipe down to duck.':'')
 }
 host.setAttribute('role','group');host.setAttribute('aria-label','Controls')
 for(const [id,label] of Object.entries(labels)){
 const button=document.createElement('button')
 button.textContent=label;button.dataset.mode=id;button.type='button'
 button.onclick=()=>choose(id);host.append(button)
 }
 function choose(value,notify=true){
 mode=value
 for(const b of host.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 help.textContent=hints[mode]
 if(notify)onChange(mode)
 }
 choose(mode,false)
 return {choose,get mode(){return mode}}
}
