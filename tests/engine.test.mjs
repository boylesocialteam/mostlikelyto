// Run from the site root: node --test tests/engine.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {openWallet, hold, release, settle, netWorth} from '../credits.js'
import {SPOTS, spotFor, payout, bestReturn, checkSlip, colourOf} from '../roulette/table.js'
import * as E from '../roulette/engine.js'

const T0 = 1_800_000_000_000
const sys = (...draws) => { let n = 0; return {draw: () => { if (!draws.length) throw Error('Unexpected draw'); return draws.shift() }, uid: () => 'sess' + ++n} }
const json = g => E.normal(fire(JSON.parse(JSON.stringify(g))))
// What Realtime Database does to stored JSON: empty arrays, empty objects and nulls vanish.
function fire(x) {
  if (Array.isArray(x)) return x.length ? x.map(fire) : undefined
  if (x && typeof x === 'object') { const e = Object.entries(x).map(([k, v]) => [k, v === null ? undefined : fire(v)]).filter(([, v]) => v !== undefined); return e.length ? Object.fromEntries(e) : undefined }
  return x
}
function match(names = ['Ann', 'Bob'], opts, s = sys()) {
  const g = E.newRoom(T0, true)
  names.forEach((n, i) => E.join(g, 'p' + i, n, T0, i))
  if (opts) E.act(g, 'p0', 'setup', {...E.DEFAULTS, ...opts}, T0)
  E.act(g, 'p0', 'start', null, T0, s)
  return {g, s, t: T0}
}
const beat = (m, t, tv = true, who) => { m.t = t; if (tv) m.g.tv = t; for (const p of m.g.players) if (!who || who.includes(p.id)) E.touch(m.g, p.id, t); E.maintain(m.g, t, m.s) }
const open = m => beat(m, m.g.deadline)
const bet = (m, id, slip, op = 'op' + id, t = m.t + 1000) => E.act(m.g, id, 'bet', {sid: m.g.sid, n: m.g.round, op, slip}, t, m.s)
const refuse = (m, fn, re) => { const before = JSON.stringify(m.g); const c = structuredClone(m.g); assert.throws(() => fn({...m, g: c}), re); assert.equal(JSON.stringify(m.g), before) }

test('wallet holds, releases and settles exactly once', () => {
  const w = openWallet(1000)
  assert.equal(hold(w, 'r1', 30), true); assert.equal(hold(w, 'r1', 30), false); assert.equal(w.bal, 970); assert.equal(netWorth(w), 1000)
  assert.throws(() => hold(w, 'r1', 40)); assert.throws(() => hold(w, 'r2', 971)); assert.throws(() => hold(w, 'r2', 1.5)); assert.throws(() => hold(w, 'r2', 0)); assert.throws(() => hold(w, 'r2', -5))
  assert.equal(release(w, 'r1'), true); assert.equal(release(w, 'r1'), false); assert.equal(w.bal, 1000)
  hold(w, 'r1', 100); assert.equal(settle(w, 'r1', 200), true); assert.equal(settle(w, 'r1', 200), false); assert.equal(w.bal, 1100)
  assert.throws(() => hold(w, 'r1', 5)); assert.equal(settle(w, 'nope', 5), false)
})
test('table has the 157 standard selections and correct odds', () => {
  const by = {}
  for (const s of SPOTS.values()) by[s.type] = (by[s.type] || 0) + 1
  assert.deepEqual(by, {straight: 37, split: 60, street: 14, corner: 23, line: 11, dozen: 3, column: 3, even: 6})
  const pays = {straight: 36, split: 18, street: 12, corner: 9, line: 6, dozen: 3, column: 3, even: 2}
  for (const s of SPOTS.values()) {
    assert.equal(s.pays, pays[s.type]); assert.equal(new Set(s.nums).size, s.nums.length)
    // Numbers covered x return is always 36, so every selection has the same single-zero edge.
    assert.equal(s.nums.length * s.pays, 36, s.id)
    for (let n = 0; n <= 36; n++) assert.equal(payout([[s.id, 10]], n), s.nums.includes(n) ? 10 * s.pays : 0)
  }
  assert.deepEqual([0, 1, 2, 10, 11, 18, 19, 28, 29, 36].map(colourOf), ['green', 'red', 'black', 'black', 'black', 'red', 'red', 'black', 'black', 'red'])
})
test('boundary adjacency is enforced', () => {
  for (const bad of [[3, 4], [6, 7], [1, 3], [0, 4], [33, 34], [1, 5], [0, 1, 3], [3, 4, 6, 7], [2, 3, 4], [34, 35, 37], [35, 36, 38, 39], [2, 3, 4, 5, 6, 7]]) assert.equal(spotFor(bad), null, bad.join())
  for (const ok of [[0, 1], [0, 2], [0, 3], [33, 36], [35, 36], [1, 4], [0, 1, 2], [0, 2, 3], [0, 1, 2, 3], [32, 33, 35, 36], [31, 32, 33, 34, 35, 36], [34, 35, 36]]) assert.ok(spotFor(ok), ok.join())
  assert.throws(() => checkSlip([['s3_4', 5]])); assert.throws(() => checkSlip([['n37', 5]])); assert.throws(() => checkSlip([['n1', 5], ['n1', 5]])); assert.throws(() => checkSlip([])); assert.throws(() => checkSlip([['n1', '5']]))
})
for (const [result, final] of [[17, 1370], [2, 1010], [1, 970], [0, 970]]) test(`10 on 17 plus 20 on black, result ${result}, ends at ${final}`, () => {
  const m = match(undefined, undefined, sys(result)); open(m)
  bet(m, 'p0', [['n17', 10], ['blk', 20]]); assert.equal(m.g.players[0].wallet.bal, 970)
  E.act(m.g, 'p1', 'pass', {sid: m.g.sid, n: 1}, m.t + 1100, m.s)
  assert.equal(m.g.phase, 'spin'); open(m)
  assert.equal(m.g.players[0].wallet.bal, final); assert.equal(m.g.last.rows[0].net, final - 1000)
})
test('5 on zero plus 10 on even returns 180 on zero', () => {
  const slip = [['n0', 5], ['evn', 10]]
  assert.equal(payout(slip, 0), 180); assert.equal(1000 - 15 + 180, 1165); assert.equal(bestReturn(slip), 180)
})
test('overlapping winners all pay', () => {
  assert.equal(payout([['n17', 1], ['s17_20', 1], ['t16', 1], ['c16', 1], ['l16', 1], ['d2', 1], ['k2', 1], ['blk', 1], ['odd', 1], ['low', 1], ['red', 1]], 17), 36 + 18 + 12 + 9 + 6 + 3 + 3 + 2 + 2 + 2)
})
test('duplicate, stale, late, over-budget and foreign bets are refused without charge', () => {
  const m = match(undefined, undefined, sys(5)); open(m)
  bet(m, 'p0', [['red', 100]], 'same'); bet(m, 'p0', [['red', 100]], 'same')
  assert.equal(m.g.players[0].wallet.bal, 900)
  refuse(m, x => bet(x, 'p0', [['blk', 50]], 'other'), /already in/)
  refuse(m, x => bet(x, 'p1', [['red', 1001]]), /Not enough/)
  refuse(m, x => E.act(x.g, 'p1', 'bet', {sid: x.g.sid, n: 0, op: 'a', slip: [['red', 5]]}, x.t + 5, x.s), /finished/)
  refuse(m, x => E.act(x.g, 'p1', 'bet', {sid: 'old', n: 1, op: 'a', slip: [['red', 5]]}, x.t + 5, x.s), /finished/)
  refuse(m, x => E.act(x.g, 'ghost', 'bet', {sid: x.g.sid, n: 1, op: 'a', slip: [['red', 5]]}, x.t + 5, x.s), /Rejoin/)
  refuse({...m, s: sys(5)}, x => bet(x, 'p1', [['red', 5]], 'late', x.g.deadline), /closed/)
})
test('changing confirmed bets returns the stake once; sit out can be undone', () => {
  const m = match(undefined, undefined, sys(5)); open(m); const v = {sid: m.g.sid, n: 1}
  bet(m, 'p0', [['red', 100]]); E.act(m.g, 'p0', 'cancel', v, m.t + 1500, m.s); assert.equal(m.g.players[0].wallet.bal, 1000)
  refuse(m, x => E.act(x.g, 'p0', 'cancel', v, x.t + 1600, x.s))
  E.act(m.g, 'p0', 'pass', v, m.t + 1700, m.s); E.act(m.g, 'p0', 'unpass', v, m.t + 1800, m.s)
  bet(m, 'p0', [['blk', 40]], 'again', m.t + 1900); assert.equal(m.g.players[0].wallet.bal, 960)
})
test('timeout passes unconfirmed players and draws once', () => {
  const m = match(undefined, undefined, sys(8)); open(m); bet(m, 'p0', [['blk', 10]])
  beat(m, m.g.deadline - 1); assert.equal(m.g.phase, 'betting')
  open(m); assert.equal(m.g.phase, 'spin'); assert.equal(m.g.bets.p1.st, 'late')
  const spin = JSON.stringify(m.g.spin)
  for (let i = 0; i < 20; i++) beat(m, m.t + 500) // any more draws would throw
  assert.equal(JSON.stringify(m.g.spin), spin)
  assert.equal(m.g.spin.endAt - m.g.spin.startAt, 12250)
})
test('all pass skips the spin, charges nobody and still ends', () => {
  const m = match(undefined, {rounds: 5}); let guard = 0
  while (m.g.phase !== 'end' && guard++ < 50) open(m)
  assert.equal(m.g.phase, 'end'); assert.equal(m.g.round, 5); assert.equal(m.g.history.length, 0)
  assert.deepEqual(m.g.players.map(p => p.wallet.bal), [1000, 1000])
})
test('settlement is single even when replayed, late or run by several devices', () => {
  const m = match(undefined, undefined, sys(17)); open(m); bet(m, 'p0', [['n17', 10]]); open(m)
  const at = m.g.spin.endAt + 3_600_000 // everyone vanished for an hour
  const copies = [0, 1, 2].map(() => { const c = json(m.g); c.tv = at; E.maintain(c, at, sys()); return c })
  for (const c of copies) { assert.equal(c.players[0].wallet.bal, 1350); for (let i = 0; i < 5; i++) E.maintain(c, at + 1, sys()); assert.equal(c.players[0].wallet.bal, 1350); assert.equal(c.history.length, 1) }
})
test('TV is required to start and to open each round, but not to finish one', () => {
  const g = E.newRoom(T0, false); E.join(g, 'a', 'A', T0); E.join(g, 'b', 'B', T0)
  assert.throws(() => E.act(g, 'a', 'start', null, T0), /TV/)
  const m = match(undefined, undefined, sys(3, 4)); open(m); bet(m, 'p0', [['red', 10]])
  beat(m, m.g.deadline, false); assert.equal(m.g.phase, 'spin')
  beat(m, m.g.deadline, false); assert.equal(m.g.phase, 'results'); assert.equal(m.g.players[0].wallet.bal, 1010)
  beat(m, m.g.deadline, false); assert.equal(m.g.phase, 'hold'); assert.equal(m.g.hold, 'tv')
  beat(m, m.t + 60000); assert.equal(m.g.phase, 'betting'); assert.equal(m.g.round, 2)
})
test('late joiner waits for the next window; return keeps balance and committed bet', () => {
  const m = match(undefined, undefined, sys(1)); open(m); bet(m, 'p0', [['red', 100]])
  E.join(m.g, 'p9', 'Zed', m.t + 2000)
  refuse(m, x => bet(x, 'p9', [['red', 5]]), /next round/)
  E.join(m.g, 'p0', 'Someone else', m.t + 3000); assert.equal(m.g.players[0].name, 'Ann'); assert.equal(m.g.players[0].wallet.bal, 900)
  open(m); open(m); assert.equal(m.g.players[0].wallet.bal, 1100)
  open(m); assert.equal(m.g.bets.p9.st, 'open')
})
test('disconnect keeps the slip; away seats never block; returning reopens the seat', () => {
  const m = match(['A', 'B', 'C'], undefined, sys(1, 2)); open(m); bet(m, 'p0', [['red', 100]])
  const later = m.g.deadline
  beat(m, later, true, ['p1', 'p2']); assert.equal(m.g.bets.p0.st, 'in')
  beat(m, m.g.deadline, true, ['p1', 'p2']); assert.equal(m.g.players[0].wallet.bal, 1100)
  beat(m, m.t + 40000, true, ['p1', 'p2']); assert.equal(m.g.bets.p0.st, 'away')
  assert.deepEqual(E.readyCount(m.g), [0, 2])
  const c = structuredClone(m.g); E.touch(c, 'p0', m.t + 100); assert.equal(c.bets.p0.st, 'open')
  const v = {sid: m.g.sid, n: 2}; bet(m, 'p1', [['red', 5]]); E.act(m.g, 'p2', 'pass', v, m.t + 1200, m.s); assert.equal(m.g.phase, 'spin')
})
test('host loss hands over to a connected phone, never to the TV', () => {
  const m = match(); beat(m, T0 + 46000, true, ['p1']); assert.equal(m.g.host, 'p1')
  assert.throws(() => E.act(m.g, 'p0', 'pause', null, m.t), /host/)
  const g = E.newRoom(T0, true); E.maintain(g, T0 + 60000); assert.equal(g.host, ''); assert.equal(g.players.length, 0)
  E.join(g, 'x', 'X', T0 + 60000); assert.equal(g.host, 'x')
})
test('zero balance spectates; game ends when nobody can play', () => {
  const m = match(undefined, undefined, sys(1, 1)); open(m); bet(m, 'p0', [['blk', 1000]]); E.act(m.g, 'p1', 'pass', {sid: m.g.sid, n: 1}, m.t + 1100, m.s)
  open(m); open(m); assert.equal(m.g.bets.p0, undefined); refuse(m, x => bet(x, 'p0', [['red', 5]]), /out of credits/)
  bet(m, 'p1', [['blk', 1000]]); open(m); open(m); assert.equal(m.g.phase, 'end'); assert.deepEqual(E.ranking(m.g).map(r => r.rank), [1, 1])
})
test('host can pause between rounds, end safely and rematch from clean state', () => {
  const m = match(undefined, undefined, sys(1, 1, 1)); open(m); bet(m, 'p0', [['red', 10]]); E.act(m.g, 'p0', 'pause', null, m.t + 1200, m.s); open(m); open(m); open(m)
  assert.equal(m.g.hold, 'paused'); beat(m, m.t + 5000); assert.equal(m.g.phase, 'hold')
  E.act(m.g, 'p0', 'resume', null, m.t, m.s); assert.equal(m.g.phase, 'betting')
  bet(m, 'p0', [['red', 200]]); E.act(m.g, 'p0', 'finish', null, m.t + 2000, m.s)
  assert.equal(m.g.phase, 'end'); assert.equal(m.g.players[0].wallet.bal, 1010); assert.equal(m.g.round, 1)
  const sid = m.g.sid; m.g.tv = m.t; E.act(m.g, 'p0', 'start', null, m.t + 3000, {...m.s, uid: () => 'fresh'})
  assert.notEqual(m.g.sid, sid); assert.deepEqual(m.g.history, []); assert.equal(m.g.settled, ''); assert.equal(m.g.spin, undefined); assert.equal(m.g.players[0].wallet.bal, 1000)
  open(m); bet(m, 'p0', [['red', 10]]); open(m); E.act(m.g, 'p0', 'finish', null, m.t + 100, m.s); assert.equal(m.g.phase, 'spin')
  open(m); assert.equal(m.g.players[0].wallet.bal, 1010); open(m); assert.equal(m.g.phase, 'end')
})
test('10,000 random rounds conserve credits through Firebase-style storage', () => {
  let rounds = 0
  while (rounds < 10000) {
    const m = match(['A', 'B', 'C', 'D'], {rounds: 30}, {draw: () => E.randomBelow(37), uid: E.uid}), ids = [...SPOTS.keys()]
    while (m.g.phase !== 'end') {
      open(m); m.g = json(m.g)
      if (m.g.phase === 'betting') {
        rounds++
        for (const p of [...m.g.players]) {
          if (m.g.phase !== 'betting' || !m.g.bets[p.id] || Math.random() < .2) continue
          const bal = seat(m, p.id).wallet.bal, slip = []; let left = bal
          for (let i = 0; i < 6 && left; i++) { const id = ids[E.randomBelow(ids.length)]; if (slip.some(r => r[0] === id)) continue; const a = 1 + E.randomBelow(left); slip.push([id, a]); left -= a }
          bet(m, p.id, slip); if (Math.random() < .2 && m.g.phase === 'betting') { E.act(m.g, p.id, 'cancel', {sid: m.g.sid, n: m.g.round}, m.t + 1500, m.s); assert.equal(seat(m, p.id).wallet.bal, bal) }
          m.g = json(m.g)
        }
      }
      for (const p of m.g.players) { assert.ok(p.wallet.bal >= 0 && Number.isSafeInteger(p.wallet.bal)); if (p.wallet.bal < 1e12) assert.equal(E.worth(p), p.wallet.start - p.wallet.staked + p.wallet.returned) }
    }
  }
})
const seat = (m, id) => m.g.players.find(p => p.id === id)
test('draw is uniform over 0 to 36 and rejects biased values', () => {
  const n = Array(37).fill(0); for (let i = 0; i < 370000; i++) n[E.randomBelow(37)]++
  const chi = n.reduce((s, x) => s + (x - 10000) ** 2 / 10000, 0); assert.ok(chi < 80, 'chi-square ' + chi)
  const feed = [4294967295, 5]; assert.equal(E.randomBelow(37, a => { a[0] = feed.shift() }), 5)
})

test('match statistics for the awards come from real results', () => {
  const m = match(['A', 'B', 'C'], {rounds: 10}, sys(17, 17, 2, 1, 1)), v = () => ({sid: m.g.sid, n: m.g.round}), P = i => m.g.players[i]
  const round = (a, b, c) => { while (m.g.phase !== 'betting') open(m); for (const [i, slip] of [a, b, c].entries()) slip ? bet(m, 'p' + i, slip, 'r' + m.g.round) : E.act(m.g, 'p' + i, 'pass', v(), m.t + 1000, m.s); m.g = json(m.g); open(m); m.g = json(m.g) }
  round([['n17', 10], ['red', 5]], [['red', 500]], null) // A: straight-up profit 350, net 345. B: loses 500.
  assert.equal(P(0).straight, 350); assert.equal(m.g.last.rows[0].single, 350); assert.equal(m.g.last.rows[1].single, undefined); assert.equal(m.g.last.rows[0].net, 345)
  round([['blk', 10]], null, null); assert.equal(P(0).streak, 2)
  round(null, [['blk', 400]], null); assert.equal(P(0).run, 2, 'sitting out keeps a streak alive')
  round([['blk', 10]], [['red', 900]], null); assert.equal(P(0).run, 0); assert.equal(P(0).streak, 2)
  assert.equal(P(1).low, 500); assert.equal(E.worth(P(1)), 1800)
  const a = Object.fromEntries(E.awards(m.g).map(x => [x.name, [x.winners.map(p => p.name).join(), x.value]]))
  assert.deepEqual(a['Best straight up'], ['A', '+350 on one number']); assert.deepEqual(a['Biggest comeback'], ['B', 'Up 1,300 from their lowest']); assert.deepEqual(a['Longest streak'], ['A,B', '2 in a row'])
  assert.deepEqual(a['Biggest win'], ['B', '+900 in one spin']); assert.equal(Object.keys(a).length, 6)
  while (m.g.phase !== 'betting') open(m); E.act(m.g, 'p0', 'finish', null, m.t + 5, m.s); m.g.tv = m.t; E.act(m.g, 'p0', 'start', null, m.t + 9, m.s)
  for (const p of m.g.players) assert.deepEqual([p.hits, p.best, p.streak, p.straight, p.low], [0, 0, 0, 0, 1000], 'cleared for a rematch')
})
