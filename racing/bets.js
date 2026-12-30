// Racing bets. A slip is a list of [id, credits]: w3 = number 3 to win, p3 = number 3 to finish in the first three, f37 = 3 first and 7 second.
import {price} from './course/engine.js'
export const PLACES = 3, FRACTION = 5
const chance = runners => { const w = runners.map(r => 1 / (price(r.odds) + 1)), t = w.reduce((a, b) => a + b); return w.map(x => x / t) }
// Total returned per credit on a winning bet, stake included.
export function pays(id, runners) {
  const [a, b] = [...id.slice(1)].map(n => n - 1)
  if (id[0] === 'w') return price(runners[a].odds) + 1
  if (id[0] === 'p') return price(runners[a].odds) / FRACTION + 1
  // A forecast pays the true chance of that exact one-two, less the house share, in whole credits.
  const p = chance(runners)
  return Math.min(2500, Math.max(2, Math.floor(.86 / (p[a] * p[b] / (1 - p[a])))))
}
export const returned = (id, stake, runners) => Math.floor(stake * pays(id, runners) + 1e-9)
const valid = /^(?:[wp][1-8]|f([1-8])(?!\1)[1-8])$/
export function checkSlip(slip) {
  const bad = () => { throw Error('That bet is not valid.') }
  if (!Array.isArray(slip) || !slip.length || slip.length > 72) bad()
  const seen = new Set(); let total = 0
  for (const row of slip) {
    if (!Array.isArray(row) || row.length !== 2 || !valid.test(row[0]) || seen.has(row[0]) || !Number.isSafeInteger(row[1]) || row[1] < 1) bad()
    seen.add(row[0]); total += row[1]
  }
  if (!Number.isSafeInteger(total) || total > 1e12) bad()
  return total
}
export const stakeOf = slip => slip.reduce((n, [, a]) => n + a, 0)
const wins = (id, order) => id[0] === 'w' ? +id[1] === order[0] : id[0] === 'p' ? order.indexOf(+id[1]) < PLACES : +id[1] === order[0] && +id[2] === order[1]
export const hits = (slip, order) => slip.filter(([id]) => wins(id, order))
export const payout = (slip, order, runners) => hits(slip, order).reduce((n, [id, a]) => n + returned(id, a, runners), 0)
// The most a slip can pay, over every possible first three.
export function bestReturn(slip, runners) {
  let best = 0
  for (let a = 1; a < 9; a++) for (let b = 1; b < 9; b++) for (let c = 1; c < 9; c++) if (a !== b && b !== c && a !== c) best = Math.max(best, payout(slip, [a, b, c], runners))
  return best
}
// A fair race: each runner's chance matches its price. rnd() gives a uniform number above 0 and below 1.
export const drawOrder = (runners, rnd) => runners.map(r => [-Math.log(rnd()) * (price(r.odds) + 1), r.number]).sort((a, b) => a[0] - b[0]).map(x => x[1])
export function label(id, runners) {
  const name = n => runners[n - 1].name
  return id[0] === 'w' ? name(+id[1]) + ' to win' : id[0] === 'p' ? name(+id[1]) + ' to be placed' : name(+id[1]) + ' to beat ' + name(+id[2])
}
