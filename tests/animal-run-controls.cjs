const fs=require('fs'),assert=require('assert'),vm=require('vm')
const source=fs.readFileSync(require('path').join(__dirname,'../dist/games/animal-run/game.js'),'utf8')
let events={},pads=[],sandbox={assert,addEventListener:(k,f)=>events[k]=f,navigator:{getGamepads:()=>pads},sound(){},$:()=>({click(){sandbox.state='race'}}),state:'race',n:4,drivers:Array.from({length:4},()=>({j:0,duck:0,cool:0,x:0,dash:0,hold:0}))}
vm.runInNewContext(source.slice(source.indexOf('function jump'),source.indexOf('function pause'))+'function pause(){state="paused"}\n'+source.slice(source.indexOf('function act'),source.indexOf('function motion')),sandbox)
const key=code=>events.keydown({code,preventDefault(){}})
key('KeyF');assert.equal(sandbox.drivers[1].j,.91);assert(!sandbox.drivers[0].j)
let b={setPointerCapture(){}}
sandbox.bindPad(b,2)
b.onpointerdown({preventDefault(){},target:b,clientX:0,clientY:0});b.onpointerup({clientX:60,clientY:0})
sandbox.tick(sandbox.drivers[2],.05);assert(sandbox.drivers[2].x>0)
sandbox.act(3,'duck');sandbox.act(3,'jump');assert.equal(sandbox.drivers[3].j,0)
pads=[{buttons:[{pressed:false},{pressed:false},{pressed:true}],axes:[0,0]}]
sandbox.gamepads();let d=sandbox.drivers[0];assert.equal(d.dash,2.2);sandbox.tick(d,3);sandbox.act(0,'boost');assert.equal(d.dash,0);sandbox.tick(d,6);sandbox.act(0,'boost');assert.equal(d.dash,2.2)
key('KeyP');assert.equal(sandbox.state,'paused');key('Escape');assert.equal(sandbox.state,'race')
const score=source.slice(source.indexOf('let d=drivers[i],msg'),source.indexOf('d.msg=msg'))
for(const [k,y,duck,dash,expected] of [['gate',0,1,0,15],['gate',0,0,0,5],['block',1,0,0,15],['block',0,0,1,15],['coin',0,0,0,20]]){
Object.assign(d,{y,duck,dash,points:10});vm.runInNewContext(score,{drivers:[d],i:0,k,sound(){}});assert.equal(d.points,expected)}
console.log('Input, isolation, pause, cooldown and scoring passed')
