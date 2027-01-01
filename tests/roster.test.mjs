import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {FLAT,JUMP} from '../racing/course/horses.js'
import {card} from '../racing/course/engine.js'
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')
const key=n=>n.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/mister/g,'mr')
test('all 400 additions are new across both codes',()=>{
 const rows=read('HORSES.csv').trim().split(/\r?\n/).slice(1)
 assert.equal(rows.length,1022)
 const used=new Set(rows.slice(0,622).map(l=>key(l.split(',')[1])))
 for(const row of rows.slice(622)){
  const [code,name]=row.split(',')
  assert.equal(code,'Jump')
  assert.ok(JUMP.includes(name),name)
  assert.ok(!used.has(key(name)),name)
  used.add(key(name))
 }
 assert.equal(FLAT.length,317)
 assert.equal(JUMP.length,705)
})
test('TV caller and both pace settings follow the race card order',()=>{
 const app=read('tv/racing/app.js')
 const meta=JSON.parse(read('tv/racing/assets/call.json'))
 assert.equal(meta.voice,'race-day-9110')
 assert.ok(app.includes('Hc=[...cs("'+JUMP.join(';')+'")]'))
 assert.deepEqual(meta.jumpNames,JUMP)
 for(const [i,n] of JUMP.entries()){
  const pair=meta.n[i+meta.flat]
  assert.ok(pair[0][1]>0 && pair[0][2]>0,n)
  assert.deepEqual(pair[0],pair[1])
 }
})
test('every Jump horse appears in graded fields and none in Flat races',()=>{
 const seen=new Set(),flat=new Set(FLAT)
 for(let k=0;k<3000;k++){
  const seed='roster'+k+'/1/G'+(1+k%5)
  const field=card(seed,['hurdles','chase','national'][k%3])
  assert.equal(new Set(field.map(h=>key(h.name))).size,8)
  for(const h of field)seen.add(h.name)
  for(const h of card(seed,'mile'))assert.ok(flat.has(h.name))
 }
 assert.deepEqual(seen,new Set(JUMP))
})
