import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {test} from 'node:test'
import {createWheel} from '../roulette/wheel.js'
const source=readFileSync(new URL('../tv/Game-Night-Roulette-v9.1.2.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
function environment() {
 const calls=[], elements={}, child=new EventTarget(), nav={}
 let tick, clock=0
 const fake=new Proxy({measureText:()=>({width:170}),createImageData:()=>({data:[]}),createRadialGradient:()=>fake,createLinearGradient:()=>fake,
   connect:()=>fake, gain:{value:1,setTargetAtTime(){}},frequency:{},Q:{},pan:{setTargetAtTime(){}}},{get:(o,k)=>o[k]??(()=>{})})
 const element=()=>({style:{},classList:{add(){},remove(){},contains(){return false}},getContext:()=>fake,replaceChildren(...items){this.items=items},setAttribute(){},click(){this.onclick()}})
 const document={body:element(),querySelector:()=>nav,createElement:element,getElementById:id=>elements[id]??=element()}
 child.speechSynthesis={cancel(){},speak(u){calls.push(u.text)}}
 class AudioContext {
  state='suspended';sampleRate=100;currentTime=0
  createGain(){return fake}createBiquadFilter(){return fake}createBufferSource(){return fake}createStereoPanner(){return fake}
  createBuffer(){return {getChannelData:()=>[]}}
  async resume(){this.state='running'}
 }
 const env={document,window:child,innerWidth:1280,innerHeight:720,devicePixelRatio:1,location:{search:'?tv&controls=0'},URLSearchParams,
 AudioContext,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},CustomEvent,performance:{now:()=>clock},setTimeout,clearTimeout,
 requestAnimationFrame:fn=>tick=fn,addEventListener(){}}
 vm.runInNewContext(source,env)
 return {api:child.RouletteTV,child,calls,elements,nav,step(ms){tick(clock+=ms)}}
}
test('all pockets, repeated outcomes, badge fade, resets and dealer',async()=>{
 const {api,child,nav,calls,step,elements:e}=environment()
 let events=0
 child.addEventListener('roulette:complete',()=>events++)
 assert.equal(nav.hidden,true)
 assert.equal(api.audioState(),'locked')
 await api.unlockAudio()
 assert.equal(api.audioState(),'on')
 api.toggleSound();assert.equal(api.audioState(),'muted');api.toggleSound()
 assert.ok(api.setHistory([17,0,17]))
 assert.deepEqual(e.history.items.map(b=>b.textContent),[17,0,17])
 assert.equal(api.setHistory([37]),false)
 api.toggleDealer()
 for(const cue of ['place-bets','last-call','no-more-bets'])assert.ok(api.announce(cue))
 for(let i=0;i<37;i++){
   const input={id:String(i),result:i}
   assert.ok(api.spin(input))
   if(!i)assert.equal(calls.filter(x=>x==='No more bets').length,1)
   step(12260)
   assert.equal(e.history.items[0].textContent,i)
   assert.equal(e.win.hidden,false)
   assert.equal(api.spin(input),false)
 }
 assert.equal(events,37)
 api.clearResult();await new Promise(ok=>setTimeout(ok,320))
 assert.equal(e.win.hidden,true);assert.equal(e.history.items.length,6)
 api.spin({id:'cancel',result:1});api.reset();step(14000)
 assert.equal(events,37);assert.equal(e.past.hidden,true);assert.equal(api.audioState(),'on')
 assert.ok(api.spin({id:'0',result:0}))
})
test('controller uses one frame, restores settled history, cancels a pending start and keeps sound',async()=>{
 const {api,child,calls,elements:e,step}=environment()
 const frame=Object.assign(new EventTarget(),{contentWindow:child,remove(){}})
 let mounts=0
 globalThis.document={createElement:()=>frame}
 const w=createWheel({replaceChildren(f){if(f)mounts++}},{now:Date.now})
 try{
  frame.dispatchEvent(new Event('load'));await Promise.resolve()
  assert.match(frame.src,/tv&controls=0/)
  w.unlock();w.dealer()
  let g={sid:'a',round:2,history:[[1,17]],deadline:Date.now()+15000,spin:{id:'a/2',result:0,startAt:Date.now()+4200}}
  for(const stage of ['betting','betting','countdown','countdown','locked','locked'])w.present(g,stage)
  assert.deepEqual(calls,['Dealer on','Place your bets','Last bets, please','No more bets'])
  assert.equal(e.history.items[0].textContent,17)
  w.show(g.spin);w.reset()
  assert.equal(e.history.items.length,0);assert.equal(mounts,1);assert.equal(w.audioState(),'on')
  w.show({...g.spin,startAt:Date.now()-5000});step(7300)
  assert.equal(e.history.items[0].textContent,0);assert.ok(w.drew('a/2'))
  w.reset();assert.equal(e.win.hidden,true);assert.equal(mounts,1)
 }finally{w.destroy();delete globalThis.document}
})
