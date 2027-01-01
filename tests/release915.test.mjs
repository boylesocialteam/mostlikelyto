import test from 'node:test'
import assert from 'node:assert/strict'
import {connections,clockData} from '../racing/broadcast.js'
import {stage,TIME} from '../racing/engine.js'
import {TYPES} from '../racing/course/engine.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
test('multiple runners, skipped race, wins included in top three',()=>{
 const card=[1,2,3,4].map(number=>({number,trainer:number<=2?'A':'B',jockey:String(number)}))
 const g={last:{n:3,order:[2,3,4,1]},history:[[1,'flat',1,2,3],[2,'flat'],[3,'flat',2,3,4]]}
 const {rows,winner}=connections(g,()=>card)
 assert.equal(winner.number,2)
 assert.deepEqual(rows.map(r=>[r.starts,r.wins,r.placed]),[[4,2,3],[2,1,2]])
})
test('return adds six seconds only to settled races',()=>{
 const g={phase:'results',last:{at:0,order:[1]}}
 assert.equal(TIME.reveal-TIME.official,6000)
 assert.equal(stage(g,TIME.reveal-1),'reveal')
 assert.equal(stage(g,TIME.reveal),'winnings')
 delete g.last.order
 assert.equal(stage(g,0),'skipped')
})
const app=readFileSync(new URL('../tv/racing/app.js',import.meta.url),'utf8')
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)))
const code=section('function og(i,e)','function Nf(')+section('function raceWatch(t)','function ag(i)')+';og(10,1);raceWatch(10)'
for(const [name,type] of Object.entries(TYPES))test('TV clock '+name,()=>{
 const at=x=>clockData(type,10,x)
 assert.equal(at(800-type.run).distance,type.f+'.0F')
 type.jumps.forEach((p,i)=>{
  assert.equal(at(p-.01).jumps,type.jumps.length-i)
  assert.equal(at(p).jumps,type.jumps.length-i-1)
 })
 const x=800-type.run/type.f*.5
 assert.match(at(x).distance,/^11[01]Y$/)
 assert.equal(at(800).phase,'FINISH')
 if(type.sec>61)assert.equal(clockData(type,61.6,x).time,'01:01.6')
 const labels=[],noop=()=>{}
 runInNewContext(code,{ae:{order:[{x}],type},clockData,hs:noop,nr:Math.max,wi:x=>x,vn:x=>x,AM:()=>[],On:812,Fn:47,Qt:(x,y,w,h,t,draw)=>draw(),lo:noop,je:x=>labels.push(x),xt:1,Cf:2,Ut:noop,ya:x=>x,Uf:1,wM:noop,ro:1,Be:{save:noop,restore:noop},Ma:noop,kn:1})
 assert.ok(labels.includes('00:10.0')&&labels.includes(at(x).distance))
 assert.ok(labels.includes(type.jumps.length?'RUN-IN':'FINAL FURLONG'))
 if(type.jumps.length)assert.ok(labels.includes(type.kind==='hurdle'?'HURDLES':'FENCES'))
 else assert.equal(labels.length,5)
})
