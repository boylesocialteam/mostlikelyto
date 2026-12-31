// Exercise the actual room clients over an isolated in-memory REST transport.
// No browser, sockets, live data or wheel callbacks. Node 22+.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../roulette/engine.js'
import {LINES,VOICE} from '../tv/audio/lines.js'
import {readFileSync,statSync} from 'node:fs'
import {colourOf,SPOTS} from '../roulette/table.js'

test('homepage targets, Roulette phone menu and dealer recordings',()=>{
 const file=name=>new URL('../'+name,import.meta.url)
 const read=name=>readFileSync(file(name),'utf8')
 const home=read('index.html'), games=JSON.parse(home.match(/const games=(.*)/)[1])
 assert.equal(games.length,8)
 assert.equal(games[6].name,'Roulette')
 assert.equal(games[6].tv,true)
 for(const name of ['roulette','roulette-tv'])assert.ok(statSync(file(name+'.html')).size)
 assert.match(read('roulette/style.css'),/#phone\.playing .bar\{display:none/)
 assert.match(read('roulette/phone.js'),/toggle\('playing', s !== 'lobby'\)/)
 for(const [name,takes] of Object.entries(LINES))for(let j=0;j<takes.length;j++){
  assert.ok(statSync(file('tv/audio/'+VOICE+'/'+name+'-'+(j+1)+'.mp3')).size>1000)
 }
 for(let n=0;n<37;n++)for(const [line] of LINES['n'+n])assert.ok(line.toLowerCase().includes(colourOf(n)),line)
})

test('TV and eight separate clients, conflicting writes, lost reply, 10 rounds, rankings and rematch',async t=>{
 const rows=new Map(),players=[],clients=[]
 let time=Date.now(),lost=false,conflicts=0,version=0
 t.mock.method(Date,'now',()=>time)
 const saved={}
 for(const key of ['document','addEventListener','fetch'])saved[key]=globalThis[key]
 globalThis.document={hidden:true,addEventListener(){}}
 globalThis.addEventListener=()=>{}
 t.after(()=>{for(const c of clients)c.close();Object.assign(globalThis,saved)})
 const clean=v=>Array.isArray(v)?(v.length?v.map(clean):undefined):v&&typeof v==='object'?(Object.keys(v).length?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clean(x)])):undefined):v
 globalThis.fetch=async(url,opt)=>{
  const row=rows.get(url)??{data:null,tag:'null_etag'}
  if(opt.method==='PUT'){
   if(opt.headers['If-Match']!==row.tag){conflicts++;return new Response(null,{status:412})}
   row.data=clean(JSON.parse(opt.body));row.tag='t'+(++version);rows.set(url,row)
   if(lost){lost=false;throw new TypeError('lost reply')}
  }
  return Response.json(row.data,{headers:{etag:row.tag}})
 }
 const current=()=>E.normal(JSON.parse(JSON.stringify([...rows.values()][0].data)))
 async function device(id,tv=false){
  const net=await import('../roulette/net.js?client='+id)
  const c=net.createClient({tv,onRoom(){},onClosed(){},onNetwork(){}})
  clients.push(c);c.id=net.myId;return c
 }
 const tv=await device('TV',true);await tv.create()
 const code=tv.code
 assert.equal(current().players.length,0)
 for(let i=0;i<8;i++){const c=await device(i);await c.enter(code,'Player '+i);players.push(c)}
 const host=players[0]
 assert.equal(current().host,host.id)
 await host.send('start')
 const sid=current().sid
 const advance=async()=>{time=current().deadline+1;await tv.enter(code)}
 await advance()
 const totals=players.map(()=>1000)
 for(let n=1;n<=10;n++){
  const g=current()
  assert.equal(g.phase,'betting');assert.equal(g.round,n)
  const requests=players.map((c,i)=>({sid,n,op:n+'-'+i,slip:[['n'+i,5]]}))
  lost=true;await host.send('bet',requests[0]);await host.send('bet',requests[0])
  assert.equal(current().players[0].wallet.bal,totals[0]-5)
  await Promise.all(players.slice(1).map((c,i)=>c.send('bet',requests[i+1])))
  const spin=current().spin
  assert.equal(current().phase,'spin')
  time=spin.startAt+5000
  await tv.enter(code);assert.deepEqual(current().spin,spin)
  await advance()
  const settled=current()
  assert.equal(settled.phase,'results');assert.equal(settled.history.length,n)
  assert.equal(settled.settled,spin.id)
  for(let i=0;i<8;i++)totals[i]+=spin.result===i?175:-5
  for(let i=0;i<8;i++){
   assert.equal(settled.players[i].wallet.bal,totals[i])
   assert.equal(settled.players[i].rank,1+totals.filter(x=>x>totals[i]).length)
  }
  for(let i=0;i<8;i++)await players[i].enter(code,'Player '+i)
  assert.equal(current().history.length,n)
  await advance()
 }
 assert.ok(conflicts>=10);assert.equal(current().phase,'end')
 await host.send('start');assert.notEqual(current().sid,sid)
 assert.equal(current().history.length,0)
 assert.ok(current().players.every(p=>p.wallet.bal===1000))
})

import * as ui from '../roulette/ui.js'
import {crown} from '../roulette/shared.js'
import vm from 'node:vm'
// Exercise TV presentation with a small DOM stand-in. Does not emulate a physical tap or CSS.
test('four-seat TV figures, private selections, winner and ranks for every pocket',()=>{
 const js=readFileSync(new URL('../roulette/tv.js',import.meta.url),'utf8')
 const views=js.slice(js.indexOf('const people ='),js.indexOf('function meter('))
 for(let n=0;n<37;n++){
  const g=E.newRoom(100000,true), sys={uid:()=> 'four', draw:()=>n}
  const ids=['Ann','Bob','Cam','Dev']
  for(const id of ids)E.join(g,id,id,100000)
  E.act(g,'Ann','start',null,100000,sys)
  let t=g.deadline;g.tv=t;E.maintain(g,t,sys)
  const node=()=>({dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{add(){},toggle(){}},querySelector(key){return this[key]??=node()}})
  const nodes={}, $=key=>nodes[key]??=node()
  $('seats').children=ids.map(node)
  const ctx={...ui,SPOTS,$,E,g,now:()=>t,performance,matchMedia:()=>({matches:true}),CSS:{escape:x=>x},requestAnimationFrame(){},wheel:{state:'ready'},crown}
  ctx.lineOf=vm.runInNewContext(views+'\n;lineOf',ctx)
  const bet=(id,slip)=>E.act(g,id,slip?'bet':'pass',{n:1,sid:g.sid,op:id,slip},t,sys)
  bet('Ann',[['red',100],['blk',100]]);bet('Bob',[['d1',50]])
  ctx.updateBetting()
  assert.equal($('ready').textContent,'2 of 4 ready')
  assert.equal($('pot').textContent,'250')
  assert.doesNotMatch($('seats').innerHTML.replace(/<[^>]*>/g,''),/Red|Black|dozen|100|200/i)
  bet('Cam',[['n7',10]]);bet('Dev')
  assert.match(ctx.view('locked'),/260 credits/)
  assert.match(ctx.view('locked'),/Ann<\/b><span>Red • Black/)
  assert.doesNotMatch(ctx.view('locked'),/>Dev</)
  t=g.spin.startAt
  const during=ctx.view(E.stage(g,t))
  assert.match(during,/Who’s on what/);assert.match(during,/<b>Ann<\/b><span><i class="red">Red<\/i><i class="blk">Black<\/i>/)
  assert.match(during,/<b>Bob<\/b><span><i class="">1st 12</);assert.doesNotMatch(during,/>Dev</)
  assert.doesNotMatch(during,/ hit|won|lost/,'nothing gives the result away during the spin')
  t=g.spin.endAt;E.maintain(g,t,sys)
  ctx.wheel.drew=()=>true
  const after=ctx.view(E.stage(g,t)),wins=(after.match(/class="won"/g)||[]).length
  assert.equal(wins,(n?1:0)+(n>=1&&n<=12?1:0)+(n===7?1:0));assert.equal((after.match(/ hit"/g)||[]).length,wins)
  assert.match(ctx.board(),/Sat out/)
  if(n)assert.match(ctx.board(),/Broke even/)
  t+=E.TIME.reveal+E.TIME.winnings+1400
  ctx.updateBoard('standings',true)
  for(const p of g.players){
   const line=ctx.lineOf(p),row=g.last.rows.find(r=>r.id===p.id)
   assert.equal(line.querySelector('.bal').textContent,ui.cr(row.bal))
   if(row.st==='in')assert.equal(line.querySelector('.net').textContent,ui.signed(row.net))
   const tied=g.players.filter(x=>x.wallet.bal===p.wallet.bal).length>1
   assert.equal(line.querySelector('.rank').textContent,p.rank+(tied?'=':''))
  }
  t=g.deadline;g.tv=t;E.maintain(g,t,sys)
  E.act(g,'Ann','finish',null,t,sys)
  assert.equal(g.phase,'end')
  const end=ctx.ending()
  for(const p of g.players.filter(p=>p.rank===1))assert.ok(end.split('</h2>')[0].includes(p.name))
  assert.equal((end.match(/<div style="--k:/g)||[]).length,6)
 }
})
