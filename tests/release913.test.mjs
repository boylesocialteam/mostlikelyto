import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as E from '../racing/engine.js'
import {race,prepare,arrive,locate,TYPES,card,position} from '../racing/course/engine.js'
import {moment} from '../racing/live.js'
import {cloth} from '../racing/silk.js'
import {draw,texture,outfit} from '../racing/course/colours.js'
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')
test('TV backers show numbered cloths including forecasts and overflow',()=>{
 const src=read('racing/tv.js')
 const html=vm.runInNewContext(src.slice(src.indexOf('function backers()'),src.indexOf('const plain ='))+';backers()',{
 g:{players:[{id:'p'}],bets:{p:{st:'in',slip:[['w4',40],['p4',5],['f23',20],['w8',1]]}}},
 cloth,pin:()=>'',named:()=> 'Sam',runners:()=>card('seed')})
 assert.ok(!html.includes('undefined') && html.includes('+1'))
 assert.deepEqual([...html.matchAll(/>(\d)<\/span>/g)].map(x=>x[1]),['4','2','3'])
})
test('three separated body hoops and sleeve bands on icons and rider textures',()=>{
 globalThis.Path2D=class{arc(){}}
 for(const name of ["Buveur d'Air","Majborough"]){
  const h={name}
  assert.deepEqual(outfit(h),['089663.fab23d.hoops','089663.fab23d.bands','fcfcfa'])
  for(const mode of ['icon','texture']){
   const boxes=[],c=new Proxy({fillRect(x,y,w,height){if(this.fillStyle==='#fab23d')boxes.push([y,height])},createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]??(()=>{})})
   const canvas={getContext:()=>c}
   if(mode==='icon')draw(c,h,0,0,124);else texture(h,canvas,canvas)
   assert.equal(boxes.length,mode==='icon'?9:6)
   for(let i=0;i<boxes.length;i++)if(i%3)assert.ok(boxes[i][0]>boxes[i-1][0]+boxes[i-1][1])
  }
 }
})
test('every programme, grade and length deals two disjoint meetings and survives a room reload',()=>{
 for(const cardName of E.CHOICES.card)for(const grade of E.CHOICES.grade)for(const rounds of E.CHOICES.rounds){
  const g=E.newRoom(1000,true)
  for(const id of ['a','b'])E.join(g,id,id,1000)
  Object.assign(g.opts,{card:cardName,rounds,grade})
  const seen=new Set()
  for(let k=0;k<2;k++){
   E.act(g,'a','start',null,1000,{uid:()=>[cardName,grade,rounds,k].join('-')})
   const clone=JSON.parse(JSON.stringify(g))
   for(let n=1;n<=rounds;n++){
    const field=E.cardOf(g,n)
    assert.deepEqual(field,card(E.raceId(clone,n),E.typeOf(g.opts,n)))
    assert.ok(field.filter(h=>/phil|louise|chloe|mick|mary/i.test(h.name)).length<=1)
    for(const h of field){assert.ok(!seen.has(h.name),h.name);seen.add(h.name)}
   }
   g.phase='end'
  }
 }
})
test('all 6000 simulations preserve official order at finish and through TV run-out',()=>{
 const app=read('tv/racing/app.js')
 const tv=vm.runInNewContext(app.slice(app.indexOf('function Si(i,e)'),app.indexOf('function Vc(i)'))+';Si',
 {linePosition:position,ae:race,Gc:Math.min,zc:Math.PI,Em:Math.sin,Mm:Math.exp,js:x=>Math.min(1,x)})
 const order=[4,7,8,1,5,3,6,2]
 for(const type of Object.keys(TYPES))for(let sim=1;sim<=1000;sim++){
  const id='test/'+sim+'/G3',r={id,type,sim,order,startAt:0}
  prepare(id,order,type,{sim})
  const times=race.results.map(h=>arrive(h,800))
  assert.ok(times.every((t,i)=>!i||t>times[i-1]))
  const m=moment(r,race.field,race.base*1000)
  assert.deepEqual(m.order,order)
  for(const t of [race.base,race.results.at(-1).finish+.001,race.replayAt]){
   locate(t)
   for(const h of race.field)assert.ok(Math.abs(tv(h,t)-position(h,t))<1e-6)
   if(t>race.base)assert.deepEqual(race.order.map(h=>h.number),order)
  }
 }
})
