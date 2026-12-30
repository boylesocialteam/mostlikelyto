// The phone's table geometry and slip sums. Run from the site root: node --test tests/*.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.document ??= {getElementById: () => null}
const {placeOf, snap, outcomes, outlook, map, disc, rackFor, tableView, quickView} = await import('../roulette/felt.js'), {SPOTS, payout} = await import('../roulette/table.js')
const INSIDE = ['straight', 'split', 'street', 'corner', 'line']

test('a chip dropped where a bet is drawn lands on that bet, for every inside bet', () => {
  let n = 0; for (const s of SPOTS.values()) if (INSIDE.includes(s.type)) { const [u, v] = placeOf(s); assert.equal(snap(u, v), s.id, s.label); for (const [du, dv] of [[.1, .1], [-.1, .1], [.1, -.1], [-.1, -.1]]) if (u + du >= 0) assert.equal(snap(u + du, v + dv), s.id, 'near ' + s.label); n++ }
  assert.equal(n, 37 + 60 + 14 + 23 + 11)
})
test('every point on the table is a legal bet, and outside it is nothing', () => { for (let u = 0; u <= 3; u += .04) for (let v = 0; v <= 14; v += .04) assert.ok(SPOTS.has(snap(u, v)), `${u} ${v} ${snap(u, v)}`); for (const [u, v] of [[-.5, 3], [3.2, 3], [1, -.2], [1, 14.3]]) assert.equal(snap(u, v), null) })
test('return and profit add overlapping bets together', () => {
  const o = outcomes([['n17', 10], ['blk', 20], ['odd', 5]]) // 17 is black and odd: 360 + 40 + 10
  assert.deepEqual([o.stake, o.best, o.profit], [35, 410, 375]); assert.equal(o.net[17], 375); assert.equal(o.net[0], -35); assert.equal(o.net[2], 5); assert.equal(o.net[1], -25)
  assert.equal(o.wins + o.even + o.part + o.lose, 37); assert.equal(o.net.every((x, n) => x === payout([['n17', 10], ['blk', 20], ['odd', 5]], n) - 35), true)
})
test('a slip that cannot profit says so', () => { const both = outcomes([['red', 10], ['blk', 10]]); assert.equal(both.profit, 0); assert.match(outlook(both), /stake back/); const worse = outcomes([['red', 10], ['blk', 10], ['n0', 1]]); assert.equal(worse.profit, 15); const all = outcomes([['d1', 10], ['d2', 10], ['d3', 10], ['red', 1], ['blk', 1]]); assert.equal(all.profit, 0); assert.match(outlook(outcomes([['d1', 10], ['d2', 10], ['d3', 10], ['n0', 0]])), /stake back/) })
test('the map marks the winning number and matches the sums', () => { const h = map([['red', 10]], 9); assert.equal((h.match(/class="win/g) || []).length, 18 + 1); assert.match(h, /class="win hit"[^>]*>9</); assert.equal((h.match(/ hit"/g) || []).length, 1) })
test('chips show the amount, and the rack suits the balance', () => { assert.match(disc(125), />125</); assert.match(disc(1500), />1.5k</); assert.deepEqual(rackFor(1000).map(c => c[0]), [5, 10, 25, 50, 100, 500]); assert.deepEqual(rackFor(9000).map(c => c[0]), [10, 25, 50, 100, 500, 1000]) })
test('both views only offer real bets', () => { for (const html of [tableView('straight'), quickView()]) for (const [, id] of html.matchAll(/data-spot="(\w+)"/g)) assert.ok(SPOTS.has(id)); assert.equal([...tableView('x').matchAll(/data-n=/g)].length, 37) })
