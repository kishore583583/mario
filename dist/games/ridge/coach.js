// The guide is only mounted between the menu and camera calibration.
const modes={
 standing:['Standing','Lean left','Jump','Lean right','Jump or raise a hand. Dip your shoulders to brake.'],
 couch:['Couch','Lean left','Raise a hand','Lean right','Stay seated. Lower your hand between jumps.'],
 face:['Face Beta','Tilt left','Tap','Tilt right','Tilt your head to steer. Tap the screen to jump.']
}
function pose(mode,dir){
 const seated=mode==='couch',face=mode==='face',center=dir===0
 const arrow=dir?'<path d="M94 25h20m-8-8 8 8-8 8"/>':'<path d="M104 45V16m-8 9 8-9 8 9"/>'
 const head='<g class="head"><circle cx="60" cy="34" r="11" fill="#ffcf99"/><path d="M48 34a12 12 0 0 1 24 0l-7-4-4 3-13 1" fill="#263248"/><path d="M47 30a13 13 0 0 1 26 0z" fill="currentColor"/><path d="M56 36h1m6 0h1" stroke="#142034" stroke-width="2.4" stroke-linecap="round"/></g>'
 const person=`<g class="figure">
 ${seated?'<rect x="23" y="65" width="74" height="29" rx="8" fill="#466178"/><path stroke="#86a1b2" stroke-width="6" d="M33 94v11m54-11v11"/>':''}
 <path d="${seated?'M54 76 45 82 45 102M66 76 75 82 75 102':'M54 72 46 102M66 72 74 102'}" stroke="#c4ddef" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
 <g class="upper">
 <rect x="45" y="46" width="30" height="32" rx="9" fill="currentColor"/>
 <path d="M60 49v24" stroke="#fff" stroke-width="2" opacity=".6"/>
 <g stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="9">
 <path d="M51 52 39 60 34 72"/>
 <g class="arm"><path d="M69 52 81 60 86 72"/><circle cx="86" cy="73" r="5" fill="#ffcf99" stroke="none"/></g></g>
 <circle cx="34" cy="73" r="5" fill="#ffcf99"/>
 ${head}</g></g>`
 const tap='<g fill="none" stroke="currentColor" stroke-width="4"><rect x="34" y="12" width="52" height="91" rx="10"/><circle class="ripple" cx="60" cy="52" r="17"/><path class="finger" d="M64 74V53a5 5 0 0 0-10 0v25l-6-5q-9-3-7 6l16 19h27l4-21q1-6-7-7l-17-4" fill="#ffcf99" stroke="#16334a" stroke-linejoin="round"/></g>'
 return `<svg aria-hidden="true" viewBox="0 0 120 116" class="${mode} ${center?'action':'turn'}" style="--turn:${dir*25}deg">
 <ellipse cx="60" cy="108" rx="30" ry="4" fill="#061421" opacity=".55"/>
 ${face&&center?tap:person}
 ${face&&center?'':`<g fill="none" stroke="#ffdc80" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" transform="${dir===-1?'translate(120) scale(-1 1)':''}">${arrow}</g>`}
 </svg>`
}
export function guide(mode,n){
 const [name,left,jump,right,tip]=modes[mode]
 return `<small>${name} · ${n===2?'Two riders':'Solo'}</small>
 <h2>How to ride</h2>
 <div class="poses">${[left,jump,right].map((label,i)=>`<div>${pose(mode,i-1)}<b>${label}</b><span>${i===1?(mode==='standing'?'Lift off':'Jump'):'Steer'}</span></div>`).join('')}</div>
 <p>${tip} ${n===2?'Line up side by side.':''}</p>`
}
