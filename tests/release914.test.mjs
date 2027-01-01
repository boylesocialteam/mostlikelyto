import test from 'node:test'
import assert from 'node:assert/strict'
import {ambience,effect,crowdLift} from '../tv/racing/atmosphere.js'
import {TYPES,prepare,locate,position,race,card} from '../racing/course/engine.js'
import {readFileSync} from 'node:fs'
test('course effects are audible and normalised at common sample rates',()=>{
 for(const sr of [44100,48000])for(const kind of ['gate','tape','applause','brush']){
  const d=effect(kind,sr)
  assert.ok(d.every(Number.isFinite))
  assert.ok(d.reduce((m,x)=>Math.max(m,Math.abs(x)),0)<.9)
  assert.ok(d.reduce((m,x)=>m+x*x,0)>1)
 }
})
test('one release per start, one fence impact, applause and mute',()=>{
 globalThis.document={hidden:false}
 let hits=0
 const node=()=>({pan:{},gain:{},connect(n){return n},start(){hits++}})
 const ctx={currentTime:1,state:'running',sampleRate:44100,createBuffer:()=>({copyToChannel(){}}),createBufferSource:node,createGain:node,createStereoPanner:node}
 const r={serial:1,type:TYPES.hurdles,order:[{x:-200},{x:-210}],base:90}
 const s={time:0,state:'race',unlocked:true,project:()=>[800,0,50]}
 const frame=t=>{s.time=t;ambience(ctx,{},s,r,s.state==='race')}
 frame(.01);frame(.03);assert.equal(hits,1)
 r.order[0].x=-194;frame(.05);frame(.06);assert.equal(hits,2)
 frame(89.96);frame(90.01);assert.equal(hits,3)
 s.state='results';frame(.01);frame(.02);assert.equal(hits,4)
 s.state='race';s.muted=true;r.serial=2;frame(0);assert.equal(hits,4)
 const far=crowdLift(r,90);r.order[1].x=-194.3;assert.ok(crowdLift(r,90)>far)
})
test('stable racing styles, positive speed, separated lanes and correct finishing positions',()=>{
 const order=[6,8,1,2,7,5,4,3],styles=new Map()
 for(const type of Object.keys(TYPES))for(let sim=1;sim<=50;sim++){
  prepare('style'+sim+'/2/G2',order,type,{sim})
  for(const h of race.field){
   if(styles.has(h.name))assert.equal(h.styleName,styles.get(h.name))
   styles.set(h.name,h.styleName)
  }
  const lanes=race.field.slice().sort((a,b)=>a.d-b.d)
  for(let t=.2;t<race.replayAt;t+=.2){
   locate(t)
   for(const [i,h] of lanes.entries()){
    assert.ok(h.x>position(h,t-.2))
    if(i&&Math.abs(h.x-lanes[i-1].x)<2.8)assert.ok(h.z-lanes[i-1].z>.88)
   }
  }
  assert.deepEqual(race.order.map(h=>h.number),order)
 }
 assert.equal(new Set(styles.values()).size,5)
})
test('official TV draws use the same script, longitudinal movement and pack positions as phones',()=>{
 const source=readFileSync(new URL('../tv/racing/app.js',import.meta.url),'utf8')
 for(const f of ['raceScript(ae.id,r','linePosition(i,e,ae)','placeField(i,ae)'])assert.ok(source.includes(f))
})
