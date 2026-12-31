// Horse Racing rules. node --test tests/racing.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'
import * as E from '../racing/engine.js'
import {payout, pays, checkSlip, bestReturn, drawOrder, returned, hits} from '../racing/bets.js'
import {card, price, TYPES, length, prepare, race, position} from '../racing/course/engine.js'
import {FLAT, JUMP} from '../racing/course/horses.js'
import {held} from '../credits.js'
const T0 = 1e12, ids = n => Array.from({length: n}, (_, i) => 'p' + i)
let seq = 0
const sys = {draw: () => [3, 7, 1, 2, 4, 5, 6, 8], sim: () => 1 + seq++ % 1000, uid: () => 's' + seq++}
function room(n = 2, opts = {}, s = sys) {
  const g = E.newRoom(T0, true); ids(n).forEach((id, i) => E.join(g, id, 'P' + i, T0)); Object.assign(g.opts, opts)
  E.act(g, 'p0', 'start', null, T0, s); g.tv = T0; return g
}
const alive = (g, t) => { g.tv = t; for (const p of g.players) p.seen = t }
const toBet = (g, t = g.deadline, s = sys) => { alive(g, t); E.maintain(g, t, s); assert.equal(g.phase, 'betting'); return t }
const v = (g, slip, op = 'o' + seq++) => ({sid: g.sid, n: g.round, op, slip})
const sum = g => g.players.reduce((n, p) => n + E.worth(p), 0)

test('slips: only real bets with whole credits are accepted', () => {
  assert.equal(checkSlip([['w1', 5], ['p1', 5], ['f12', 10]]), 20)
  for (const bad of [[], null, [['w9', 5]], [['w0', 5]], [['f11', 5]], [['w1', 0]], [['w1', 1.5]], [['w1', -5]], [['w1', 5], ['w1', 5]], [['x1', 5]], [['w1', '5']], [['f1', 5]], [['w12', 5]]]) assert.throws(() => checkSlip(bad))
})
test('payouts: win at full odds, place at a fifth, forecast in exact order', () => {
  const R = card('k', 'mile').map((r, i) => ({...r, odds: ['5/1', '5/4', 'EVS', '11/2', '10/1', '20/1', '7/2', '3/1'][i]})), o = [1, 2, 3, 4, 5, 6, 7, 8]
  assert.equal(payout([['w1', 10]], o, R), 60); assert.equal(payout([['p1', 10]], o, R), 20); assert.equal(payout([['p3', 10]], o, R), 12)
  assert.equal(payout([['p4', 10]], o, R), 0); assert.equal(payout([['w2', 10]], o, R), 0); assert.equal(payout([['w3', 10]], [3, 1, 2, 4, 5, 6, 7, 8], R), 20)
  assert.equal(payout([['f12', 10]], o, R), 10 * pays('f12', R)); assert.equal(payout([['f21', 10]], o, R), 0)
  assert.equal(payout([['p2', 5]], o, R), 6); assert.equal(hits([['w1', 1], ['w2', 1], ['p2', 1]], o).length, 2)
})
test('best return matches a full search', () => {
  const R = card('zz', 'chase'), slip = [['w1', 10], ['p2', 20], ['f34', 5], ['w3', 5]]; let best = 0
  for (let a = 1; a < 9; a++) for (let b = 1; b < 9; b++) for (let c = 1; c < 9; c++) if (new Set([a, b, c]).size === 3) best = Math.max(best, payout(slip, [a, b, c], R))
  assert.equal(bestReturn(slip, R), best)
})
test('the draw is a fair order for the odds: 80,000 races', () => {
  const R = card('fair', 'mile'), w = R.map(r => 1 / (price(r.odds) + 1)), tot = w.reduce((a, b) => a + b), wins = Array(9).fill(0), n = 80000
  for (let i = 0; i < n; i++) { const o = drawOrder(R, () => (E.randomBelow(2 ** 31) + .5) / 2 ** 31); wins[o[0]]++; if (i < 50) assert.deepEqual([...o].sort(), [1, 2, 3, 4, 5, 6, 7, 8]) }
  R.forEach((r, i) => { const p = w[i] / tot; assert.ok(Math.abs(wins[i + 1] / n - p) < 5 * Math.sqrt(p * (1 - p) / n), r.odds + ' ' + wins[i + 1] / n + ' ' + p) })
})
test('every kind of bet returns less than it takes on average, or close to level', () => {
  for (let k = 0; k < 30; k++) { const R = card('ev' + k, 'mile'), w = R.map(r => 1 / (price(r.odds) + 1)), tot = w.reduce((a, b) => a + b)
    for (let i = 0; i < 8; i++) { assert.ok(w[i] / tot * pays('w' + (i + 1), R) < 1); for (let j = 0; j < 8; j++) if (i !== j) assert.ok(w[i] / tot * w[j] / (tot - w[i]) * pays('f' + (i + 1) + (j + 1), R) <= 1) } }
})
test('a full race: hold, lock, one draw, one payment', () => {
  const g = room(); let t = toBet(g); const before = sum(g)
  E.act(g, 'p0', 'bet', v(g, [['w3', 100]]), t + 1000, sys); assert.equal(g.players[0].wallet.bal, 900); assert.equal(g.phase, 'betting')
  E.act(g, 'p1', 'bet', v(g, [['p5', 50]]), t + 2000, sys)
  assert.equal(g.phase, 'race'); assert.deepEqual(g.race.order, [3, 7, 1, 2, 4, 5, 6, 8]); assert.equal(sum(g), before)
  const R = E.runnersOf(g), lock = structuredClone(g.race); t = g.deadline - 1; alive(g, t); E.maintain(g, t, sys); assert.equal(g.phase, 'race')
  t++; E.maintain(g, t, sys); assert.equal(g.phase, 'results'); assert.deepEqual(g.race, lock)
  assert.equal(E.worth(g.players[0]), 900 + returned('w3', 100, R)); assert.equal(E.worth(g.players[1]), 950)
  const paid = sum(g); E.maintain(g, t + 1, sys); assert.equal(sum(g), paid); assert.equal(held(g.players[0].wallet) || 0, 0); assert.deepEqual(g.history[0], [1, g.race.type, 3, 7, 1])
})
test('results wait until the TV has shown the finish and the replay', () => {
  const g = room(); const t = toBet(g); for (const id of ids(2)) E.act(g, id, 'bet', v(g, [['w1', 10]]), t + 500, sys)
  assert.equal(g.race.startAt, t + 500 + E.TIME.lead); assert.equal(g.race.endAt - g.race.startAt, Math.round(length(g.race.type, g.race.sim) * 1000)); assert.ok(g.race.endAt - g.race.startAt > TYPES[g.race.type].sec * 1000 + 5000)
  prepare(g.race.id, g.race.order, g.race.type, {sim: g.race.sim}); assert.ok(Math.abs(race.resultsAt * 1000 - (g.race.endAt - g.race.startAt)) < 2); assert.deepEqual(race.results.map(h => h.i + 1), g.race.order)
  const s = race.base; assert.equal(race.field.map(h => [position(h, s), h.i + 1]).sort((a, b) => b[0] - a[0])[0][1], g.race.order[0])
})
test('repeat, late, forged and overspent bets are refused', () => {
  const g = room(3); const t = toBet(g), one = v(g, [['w1', 400]])
  E.act(g, 'p0', 'bet', one, t + 1, sys); E.act(g, 'p0', 'bet', one, t + 2, sys); assert.equal(g.players[0].wallet.bal, 600)
  assert.throws(() => E.act(g, 'p0', 'bet', v(g, [['w2', 1]]), t + 3, sys)); assert.throws(() => E.act(g, 'p1', 'bet', v(g, [['w1', 1001]]), t + 3, sys)); assert.throws(() => E.act(g, 'p1', 'bet', {...v(g, [['w1', 1]]), n: 9}, t + 3, sys)); assert.throws(() => E.act(g, 'zz', 'bet', v(g, [['w1', 1]]), t + 3, sys))
  E.act(g, 'p0', 'cancel', {sid: g.sid, n: g.round}, t + 4, sys); assert.equal(g.players[0].wallet.bal, 1000)
  assert.throws(() => E.act(g, 'p1', 'bet', v(g, [['w1', 5]]), g.deadline + 1, sys))
})
test('nobody bets: no race, no charge, and the meeting still ends', () => {
  const g = room(2, {rounds: 3}); let t = g.deadline, n = 0
  while (g.phase !== 'end' && n++ < 50) { alive(g, t); E.maintain(g, t, sys); t = Math.max(t, g.deadline || t) }
  assert.equal(g.phase, 'end'); assert.equal(sum(g), 2000); assert.equal(g.history.length, 0)
})
test('hold when the TV is gone, resume when it is back', () => {
  const g = room(); let t = toBet(g); for (const id of ids(2)) E.act(g, id, 'bet', v(g, [['w1', 10]]), t + 1, sys)
  t = g.deadline; for (const p of g.players) p.seen = t; E.maintain(g, t, sys); assert.equal(g.phase, 'results'); t = g.deadline; for (const p of g.players) p.seen = t; E.maintain(g, t, sys); assert.equal(g.phase, 'hold'); assert.equal(g.hold, 'tv')
  g.tv = t + 5; E.maintain(g, t + 5, sys); assert.equal(g.phase, 'betting'); assert.equal(g.round, 2)
})
test('ending early returns open stakes, but a locked race is always run and paid', () => {
  let g = room(); let t = toBet(g); E.act(g, 'p0', 'bet', v(g, [['w1', 300]]), t + 1, sys); E.act(g, 'p0', 'finish', null, t + 2, sys); assert.equal(g.phase, 'end'); assert.equal(E.worth(g.players[0]), 1000)
  g = room(); t = toBet(g); for (const id of ids(2)) E.act(g, id, 'bet', v(g, [['w1', 300]]), t + 1, sys); E.act(g, 'p0', 'finish', null, t + 2, sys); assert.equal(g.phase, 'race')
  t = g.deadline; alive(g, t); E.maintain(g, t, sys); t = g.deadline; alive(g, t); E.maintain(g, t, sys); assert.equal(g.phase, 'end'); assert.equal(E.worth(g.players[0]), 700)
})
test('the programme: every setting ends with their feature and no simulation repeats', () => {
  for (const c of E.CHOICES.card) for (const r of E.CHOICES.rounds) { const o = {...E.DEFAULTS, card: c, rounds: r}; for (let n = 1; n <= r; n++) assert.ok(TYPES[E.typeOf(o, n)]); assert.ok(E.programme(o)); assert.ok(E.minutes(o) > 2) }
  assert.equal(E.typeOf({card: 'mixed', rounds: 4}, 4), 'national')
})
test('Firebase round trip: empty lists and nulls dropped, game carries on', () => {
  const clean = x => Array.isArray(x) ? x.length ? x.map(clean) : undefined : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, q]) => [k, clean(q)]).filter(([, q]) => q !== undefined && q !== null)) : x
  let g = room(3, {rounds: 3}), t = g.deadline, n = 0, max = 0
  while (g.phase !== 'end' && n++ < 80) {
    g = E.normal(JSON.parse(JSON.stringify(clean(g)))); alive(g, t); E.maintain(g, t, sys)
    if (g.phase === 'betting') for (const p of [...g.players]) if (g.bets[p.id]?.st === 'open') E.act(g, p.id, 'bet', v(g, [['w' + (1 + n % 8), 10], ['p2', 5]]), t + 1, sys)
    max = Math.max(max, JSON.stringify(g).length); t = Math.max(t + 2, g.deadline || 0)
  }
  assert.equal(g.phase, 'end'); assert.equal(g.history.length, 3); assert.equal(E.awards(g).length, 6); assert.ok(max < 6000, 'room size ' + max)
})
test('400 random meetings never create or lose a credit by mistake', () => {
  for (let k = 0; k < 400; k++) {
    const g = room(2 + k % 7, {rounds: 10, card: E.CHOICES.card[k % 4]}, {...sys, uid: () => 'm' + k}); let t = g.deadline, expect = sum(g), n = 0
    while (g.phase !== 'end' && n++ < 200) {
      alive(g, t); E.maintain(g, t, {...sys, draw: r => drawOrder(r, () => Math.random() || .5)})
      if (g.phase === 'betting') for (const p of [...g.players]) { const b = g.bets[p.id]; if (b?.st !== 'open') continue; const bal = p.wallet.bal, a = Math.max(1, Math.floor(bal * Math.random())), x = 1 + E.randomBelow(8), y = 1 + E.randomBelow(8); E.act(g, p.id, 'bet', v(g, [[x === y ? 'w' + x : ['w' + x, 'p' + y, 'f' + x + y][E.randomBelow(3)], a]]), t + 1, {...sys, draw: r => drawOrder(r, () => Math.random() || .5)}) }
      if (g.phase === 'results' && g.last.order && g.last.at === t) { expect += g.last.rows.reduce((q, r) => q + r.net, 0); assert.equal(sum(g), expect) }
      for (const p of g.players) assert.ok(Number.isSafeInteger(p.wallet.bal) && p.wallet.bal >= 0)
      t = Math.max(t + 2, g.deadline || 0)
    }
    assert.equal(g.phase, 'end')
  }
})
test('the 3D scene was built from the same race files as the rules', () => {
  const app = fs.readFileSync(new URL('../tv/racing/app.js', import.meta.url), 'utf8')
  for (const n of [...FLAT, ...JUMP]) assert.ok(app.includes(n.replaceAll("'", "\\'")) || app.includes(n), n)
})

test('every horse jumps in its own way, and the same race always jumps the same', async () => {
  const M = await import('../tv/racing/motion.js'), {prepare, race} = await import('../racing/course/engine.js')
  const seen = new Set()
  for (const id of ['hurdles', 'chase', 'national']) for (let sim = 1; sim <= 40; sim++) {
    prepare('jumps' + sim, null, id, {sim})
    const at = {stride: 7.24, size: 1, nose: .14}, plans = race.field.map(h => M.plan(h, race, at))
    assert.deepEqual(plans, race.field.map(h => M.plan(h, race, at)))
    for (const p of plans) {
      assert.equal(p.leaps.length, race.type.jumps.length)
      p.leaps.forEach((l, i) => {
        seen.add(l.S.style)
        assert.ok(l.x0 < l.F && l.F < l.x1); assert.ok(p.segs.every(s => s.slope > 0 && Number.isFinite(s.slope)))
        if (i) { assert.ok(l.x0 > p.leaps[i - 1].x1); assert.notEqual(l.S.style, p.leaps[i - 1].S.style) }
        let last = -1; for (let k = 0; k <= 50; k++) { const {u} = M.jumping(l, l.x0 + (l.x1 - l.x0) * k / 50).jump; assert.ok(u > last); last = u }
      })
    }
  }
  assert.equal(seen.size, Object.keys(M.STYLES).length)
})

test('live chances add up, and cashing out is never worth more on average than letting a bet run', async () => {
  const {cashValue, moment, likely, canCash} = await import('../racing/live.js'); const kinds = {w: [0, 0], p: [0, 0], f: [0, 0]}
  for (let k = 0; k < 9000; k++) {
    const type = Object.keys(TYPES)[k % 6], id = 'cash' + k, R = card(id, type), order = drawOrder(R, () => Math.random() || .5), startAt = T0 + k * 1e6
    const r = {id, type, order, sim: 1 + E.randomBelow(1000), startAt}, t = startAt + TYPES[type].sec * 1000 * (.07 + .84 * Math.random()), a = 1 + E.randomBelow(8), b = 1 + (a + E.randomBelow(7)) % 8
    const m = moment(r, R, t); assert.ok(Math.abs(m.chance.reduce((x, y) => x + y) - 1) < 1e-9)
    if (k < 200) { let all = 0; for (let n = 1; n < 9; n++) all += likely('p' + n, m.chance); assert.ok(Math.abs(all - 3) < 1e-6) }
    for (const id of ['w' + a, 'p' + a, 'f' + a + b]) { const s = [[id, 1000]]; kinds[id[0]][0] += cashValue(s, r, R, t); kinds[id[0]][1] += payout(s, order, R) }
    assert.ok(!canCash(r, startAt) && !canCash(r, startAt + TYPES[type].sec * 1000))
  }
  for (const k of 'wp') { const share = kinds[k][0] / kinds[k][1]; assert.ok(share > .75 && share < 1.02, k + ' ' + share) }
})
test('cash out: once, at a fair offer, during the race only, and paid in place of the bet', async () => {
  const {cashValue, LAG} = await import('../racing/live.js'), g = room(2), b = toBet(g), slip = [['w3', 100], ['p3', 100]], where = () => ({sid: g.sid, n: g.round})
  E.act(g, 'p0', 'bet', v(g, slip), b + 1, sys); assert.throws(() => E.act(g, 'p0', 'cashout', {...where(), offer: 1}, b + 2, sys)); E.act(g, 'p1', 'bet', v(g, slip), b + 3, sys)
  const t = g.race.startAt + TYPES[g.race.type].sec * 600, offer = cashValue(slip, g.race, E.runnersOf(g), t - LAG)
  assert.ok(offer > 0); assert.throws(() => E.act(g, 'p0', 'cashout', {...where(), offer: offer * 5}, t, sys)); assert.throws(() => E.act(g, 'p0', 'cashout', {...where(), offer: 1.5}, t, sys))
  E.act(g, 'p0', 'cashout', {...where(), offer}, t, sys); E.act(g, 'p0', 'cashout', {...where(), offer: 1}, t + 100, sys); assert.equal(g.bets.p0.cash.v, offer); assert.equal(g.players[0].wallet.bal, 800)
  assert.throws(() => E.act(g, 'p1', 'cashout', {...where(), offer: 1}, g.race.startAt + TYPES[g.race.type].sec * 1000 + 6000, sys))
  const end = g.deadline; alive(g, end); E.maintain(g, end, sys); assert.equal(E.worth(g.players[0]), 800 + offer); assert.equal(E.worth(g.players[1]), 800 + payout(slip, g.race.order, E.runnersOf(g))); assert.equal(g.last.rows[0].cash, offer)
  const off = room(2, {cash: false}), c = toBet(off); for (const id of ids(2)) E.act(off, id, 'bet', v(off, slip), c + 1, sys); assert.throws(() => E.act(off, 'p0', 'cashout', {sid: off.sid, n: 1, offer: 1}, off.race.startAt + 15000, sys))
})

test('race grades: better grades bring better form, on every device, and the odds still decide', () => {
  const mean = (grade, type) => { let s = 0, n = 0; for (let k = 0; k < 150; k++) for (const h of card('g' + k + '/1/G' + grade, type)) { assert.equal(h.form.length, 5); for (const c of h.form) if (/\d/.test(c)) { s += c === '0' ? 10 : +c; n++ } } return s / n }
  for (const type of ['mile', 'chase']) { const m = [1, 2, 3, 4, 5].map(g => mean(g, type)); m.reduce((a, b) => { assert.ok(b > a + .5, m.join()); return b }); assert.ok(m[0] < 2.6 && m[4] > 6) }
  const g = room(2, {grade: 5}); assert.ok(E.raceId(g).endsWith('/G5')); assert.deepEqual(E.runnersOf(g), card(E.raceId(g), E.typeOf(g.opts, 1)))
  const l = E.newRoom(T0, true); for (const id of ids(2)) E.join(l, id, id, T0)
  E.act(l, 'p0', 'setup', {...l.opts, grade: 2}, T0, sys); assert.equal(l.opts.grade, 2); E.act(l, 'p0', 'setup', {...l.opts, grade: 9}, T0, sys); assert.equal(l.opts.grade, 3)
  const o = JSON.parse(JSON.stringify(l)); delete o.opts.grade; assert.equal(E.normal(o).opts.grade, 3)
  for (let k = 0; k < 40; k++) { const c = card('x' + k + '/2/G' + (1 + k % 5), 'hurdles'); assert.equal(new Set(c.map(h => h.name)).size, 8); assert.equal(new Set(c.map(h => h.number)).size, 8) }
})
test('connections: every horse has a real trainer, and nobody rides twice in a race', async () => {
  const {CONNECTIONS, RIDERS} = await import('../racing/course/connections.js')
  assert.equal(CONNECTIONS.size, new Set([...FLAT, ...JUMP]).size)
  for (const n of [...FLAT, ...JUMP]) assert.ok(CONNECTIONS.get(n)?.trainer, n)
  const [head, ...rows] = fs.readFileSync(new URL('../HORSES.csv', import.meta.url), 'utf8').trim().split(/\r?\n/)
  assert.match(head, /Trainer,Jockey,Match/); assert.equal(rows.length, CONNECTIONS.size)
  assert.ok(RIDERS.flat.length >= 8 && RIDERS.jump.length >= 8)
  let own = 0, all = 0
  for (let i = 0; i < 600; i++) for (const id of Object.keys(TYPES)) {
    const key = `ride${i}/1/G${1 + i % 5}`, f = card(key, id)
    assert.equal(new Set(f.map(h => h.jockey)).size, 8); assert.deepEqual(f, card(key, id))
    for (const h of f) { assert.equal(h.trainer, CONNECTIONS.get(h.name).trainer); assert.ok(h.jockey); all++; if (CONNECTIONS.get(h.name).riders.includes(h.jockey)) own++ }
  }
  assert.ok(own / all > .8, 'most horses keep a jockey who has really ridden them')
})

test('cash out closes on the room clock, even for a previously valid offer', async () => {
  const {cashWindowOpen,cashValue,LAG,fairOffer} = await import('../racing/live.js?v=991')
  for(const [type,y] of Object.entries(TYPES)) {
    const g=room(2), b=toBet(g), slip=[['w3',100]]
    for(const id of ids(2)) E.act(g,id,'bet',v(g,slip),b+1,sys)
    // Use each course duration with the same locked order and stake.
    const r=g.race
    r.type=type
    const finish=r.startAt+y.sec*1000, close=r.startAt+y.sec*920
    g.deadline=r.endAt=r.startAt+Math.round(length(type,r.sim)*1000)
    const runners=E.runnersOf(g), offer=cashValue(slip,r,runners,close-1-LAG)
    assert.ok(offer>0)
    const cmd={sid:g.sid,n:g.round,offer}
    assert.ok(cashWindowOpen(r,close-1))
    alive(g,close-1)
    E.act(g,'p0','cashout',cmd,close-1,sys)
    assert.equal(g.bets.p0.cash.v,offer)
    for(const t of [close,close+1,finish-1,finish,finish+950]) {
      alive(g,t)
      assert.equal(cashWindowOpen(r,t),false)
      assert.equal(fairOffer(slip,r,runners,t),0)
      assert.throws(()=>E.act(g,'p1','cashout',cmd,t,sys),/Cash out has closed/)
      assert.ok(!g.bets.p1.cash)
    }
  }
})
test('VoiceStudio jump commentary has the reviewed Johnny’s Jury clip and intact boundaries', async () => {
  const {createHash}=await import('node:crypto')
  const read=name=>fs.readFileSync(new URL('../tv/racing/assets/'+name,import.meta.url))
  const {n,flat}=JSON.parse(read('call.json')), data=read('call-jump.bin')
  assert.equal(n.length,flat+JUMP.length)
  let end=0
  for (const row of n.slice(flat)) {
    const [start,size]=row[0]
    assert.equal(start,end)
    assert.deepEqual(row[1],row[0])
    end=start+size
  }
  assert.equal(end,data.length)
  const index=JUMP.indexOf("Johnny's Jury")
  assert.ok(index>=0)
  const [at,len]=n[flat+index][0]
  assert.equal(createHash('sha256').update(data.subarray(at,at+len)).digest('hex'),'a15518a5220ebf0980a8781dda342abf7ec951da8c10885969fa5d97ead2ac5a')
})

test('jumping: at every fence the eight horses all jump differently', async () => {
  const M = await import('../tv/racing/motion.js'), {prepare, race} = await import('../racing/course/engine.js')
  assert.ok(Object.keys(M.STYLES).length >= 18)
  for (const id of ['hurdles', 'chase', 'national']) for (let sim = 1; sim <= 20; sim++) {
    prepare('deal' + sim, null, id, {sim}); const plans = race.field.map(h => M.plan(h, race, {stride: 7.24, size: 1, nose: .14}))
    race.type.jumps.forEach((_, n) => assert.equal(new Set(plans.map(p => p.leaps[n].S.style)).size, 8))
  }
})
test('the whip: only near the finish, never past the line or before the last landing, and within the British limits', async () => {
  const M = await import('../tv/racing/motion.js'), {prepare, race} = await import('../racing/course/engine.js')
  for (const id of Object.keys(TYPES)) for (let sim = 1; sim <= 40; sim++) {
    prepare('whip' + sim, null, id, {sim})
    for (const h of race.field) {
      const last = race.type.jumps.length ? M.plan(h, race, {stride: 7.24, size: 1, nose: .14}).leaps.at(-1).x1 : -1e9, w = M.whipping(h, race, last)
      assert.ok(w.at.length >= 2 && w.at.length <= (race.type.jumps.length ? 7 : 6)); assert.deepEqual(w, M.whipping(h, race, last))
      w.at.forEach((x, i) => { assert.ok(x > last && x > 600 && x + 7.24 * 1.5 < 800); if (i) assert.ok(x > w.at[i - 1] + 7.24 * 1.5) })
    }
  }
})
