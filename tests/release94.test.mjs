import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {card,meeting,rating,price,TYPES} from '../racing/course/engine.js'
const file=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8')
const src=file('property-wars.html')
const code=[src.match(/^const range=.*$/m)[0],src.slice(src.indexOf('const boardData='),src.indexOf('const DB=')),src.match(/^const randomN=.*$/m)[0],src.match(/^const rollMs=.*$/m)[0]].join('\n')
const P=vm.runInNewContext(code+'\n;({room,seat,begin,next,act,asset,worth,roll80,bankrupt86,funds94})',{document:{addEventListener(){}},crypto})
function game(n,limit=-1){
 const g=P.room(10);g.limit=limit
 for(let i=0;i<n;i++)P.seat(g,'p'+i,'Player'+i,10,i)
 P.begin(g,10)
 return g
}
test('Property Wars phone and TV run identical rules',()=>{
 assert.equal(src.replace('const tvPage=false','const tvPage=true'),file('property-wars-tv.html'))
})
test('Auto and custom rounds give each player one turn per round, alternating directions',()=>{
 for(let n=2;n<=8;n++)for(const limit of [-1,4,25]){
  const g=game(n,limit)
  assert.equal(g.host,'p0')
  assert.equal(g.limit,limit===-1?[0,0,16,12,10,8,8,8,8][n]:limit)
  for(let r=1;r<=g.limit;r++)for(let i=0;i<n;i++){
   assert.equal(g.round,r);assert.equal(g.at,r%2?i:n-i-1)
   assert.equal(g.phase,'roll');P.next(g,20)
  }
  assert.equal(g.phase,'end')
  P.act(g,g.host,'lobby',null,21,g.rev);assert.equal(g.limit,limit)
 }
})
test('Survival skips bankrupt players and still charges rising upkeep',()=>{
 const g=game(4,0);P.bankrupt86(g,3);P.bankrupt86(g,1)
 g.round=11;g.at=2;P.next(g,30)
 assert.equal(g.at,2);assert.equal(g.players[2].cash,1485)
 P.next(g,31);assert.equal(g.at,0);P.bankrupt86(g,0);P.next(g,32)
 assert.equal(g.phase,'end');assert.equal(g.at,2)
})
test('Fixed game bills can use half of base value but purchases cannot use credit',()=>{
 const g=game(2);g.owner[1]=0;g.owner[2]=1;g.players[0].cash=10
 assert.equal(P.funds94(g),110)
 g.round=3;P.roll80(g,40,[1,1]);assert.equal(g.players[0].cash,-100)
 assert.equal(g.players[1].cash,1610);assert.equal(P.worth(g,0),100)
 assert.equal(P.funds94(g),0)
 g.phase='roll';g.deadline=200
 assert.throws(()=>P.act(g,g.players[0].id,'upgrade',1,60,g.rev))
})
test('Improvements use resale values in fixed matches and full values in survival',()=>{
 for(const limit of [0,8]){
 const g=game(2,limit);g.owner[1]=0
 for(const [i,v] of (limit?[0,120,240,360,480,720]:[0,150,300,450,600,800]).entries()){
 g.up[1]=i;assert.equal(P.asset(g,1),200+v)
 }
 }
})
test('Race Day form, ground, ratings and price order agree on every course',()=>{
 for(const id of Object.keys(TYPES))for(let k=0;k<50;k++){
 const key=k+'/1',field=card(key,id),going=meeting(String(k)).going
 assert.deepEqual(field,card(key,id))
 assert.equal(new Set(field.map(h=>h.name)).size,8)
 let last=0
 for(const h of field.sort((a,b)=>b.rating-a.rating)){
  assert.equal(rating(h,TYPES[id],going),h.rating)
  assert.ok(price(h.odds)>=last);last=price(h.odds)
  const score=form=>rating({...h,form},TYPES[id],going)
  assert.ok(score('88881')>score('18888'))
 }
 }
 assert.ok(file('tv/racing/app.js').includes("import {card as Kh} from '../../racing/course/engine.js'"))
})
test('Quick is default and an explicit Table setting wins',()=>{
 const expr=file('roulette/phone.js').match(/let view = (.*?), open =/)[1]
 for(const v of [null,'quick','table'])assert.equal(vm.runInNewContext(expr,{load:()=>v}),v||'quick')
})
test('First-round rent exemption preserves perks and only applies to fixed games',()=>{
 for(const limit of [0,8]){
  const g=game(2,limit);g.owner[2]=1;g.players[0].shield=1
  P.roll80(g,40,[1,1])
  assert.equal(g.players[0].shield,limit?1:0)
  assert.equal(g.feed83[0].what,limit?'free94':'holiday')
 }
})
