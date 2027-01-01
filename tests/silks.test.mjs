import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {JUMP,FLAT} from '../racing/course/horses.js'
import {kit} from '../racing/course/wardrobe.js?v=9120'
import * as RaceKit from '../racing/course/colours.js?v=9120'
import {silk,cloth} from '../racing/silk.js?v=9120'
const app=fs.readFileSync(new URL('../tv/racing/app.js',import.meta.url),'utf8')
globalThis.Path2D=class{arc(){}}
function canvas(){
 let depth=0, marks=0
 const ctx=new Proxy({save(){depth++},restore(){assert.ok(--depth>=0)},createLinearGradient(){return {addColorStop(){}}},fillRect(){marks++}},{
 get(o,k){return o[k]??(()=>{})}
 })
 return {getContext:()=>ctx,toDataURL:()=>String(ctx.fillStyle)+marks,check(){assert.equal(depth,0);assert.ok(marks>0)}}
}
globalThis.document={createElement:canvas}
test('each horse has three valid panels independent of saddlecloth number',()=>{
 const all=[...FLAT,...JUMP]
 assert.deepEqual(new Set(Object.keys(kit)),new Set(all))
 const source=fs.readFileSync(new URL('../racing/course/colours.js',import.meta.url),'utf8')
 for(const name of all){
  const h={name,i:0,number:1}
  const panels=RaceKit.outfit(h)
  assert.equal(panels.length,3)
  assert.deepEqual(panels,RaceKit.outfit({...h,i:6,number:7}))
  for(const part of panels){
   assert.match(part,/^[a-f0-9]{6}(\.[a-f0-9]{6}\.[a-z]+)?$/)
   if(part.includes('.'))assert.ok(source.includes("case '"+part.split('.')[2]+"'"),part)
  }
  const a=canvas(),b=canvas(),c=canvas()
  RaceKit.draw(a.getContext(),h,0,0,200,{halo:true})
  RaceKit.texture(h,b,c)
  for(const view of [a,b,c])view.check()
  assert.match(silk(h),/<img/)
  assert.ok(cloth(h).includes(RaceKit.baseColour(h)))
 }
})
test('known examples preserve patterns and separate cap colours',()=>{
 assert.deepEqual(kit['Tiger Roll'],['81102e.fcfcfa.star','81102e.fcfcfa.armlets','81102e.fcfcfa.star'])
 assert.deepEqual(kit.Frankel,['00914c.ff91bc.sash','fcfcfa','ff91bc'])
 assert.deepEqual(kit['Red Rum'],['81102e.ffdf09.diamond','81102e','ffdf09'])
 assert.notEqual(silk({name:'Red Rum',number:1}),silk({name:'Frankel',number:1}))
})
test('TV jockey refreshes the existing materials when the race changes',()=>{
 const src=app.slice(app.indexOf('let dressedFor='),app.indexOf('return{root:n,pose:Me'))
 const map=()=>({image:canvas(),needsUpdate:false})
 const color=()=>({set(x){this.value=x}})
 const u={j_silk:{map:map()},j_cap:{map:map()},brow:{color:color()}},peak=color()
 const dress=Function('RaceKit','u','peakColour',src+';return dress')(RaceKit,u,peak)
 for(const name of ['Frankel','Tiger Roll','Red Rum','Frankel']){
  dress({name});assert.equal(peak.value,'#'+kit[name][2].split('.')[0])
  for(const m of [u.j_silk.map,u.j_cap.map]){assert.ok(m.needsUpdate);m.needsUpdate=false}
  dress({name});assert.ok(!u.j_silk.map.needsUpdate)
 }
 assert.ok(app.includes('Q.dress(ae.field[$.i])'))
 assert.ok(app.includes('RaceKit.draw(u,i'))
})
