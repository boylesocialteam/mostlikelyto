// The race in numbers while it is being run: live chances, live prices and the cash-out offer.
// Nothing here looks at the saved result. It only uses what anyone can see: where the horses are, how far is left and their starting prices.
import {race, locate} from './course/engine.js'
import {open} from './follow.js'
import {pays, PLACES} from './bets.js'
import {price} from './course/engine.js'

export const LAG = 1600                                  // phones stay a moment behind the TV, so a phone never gives the finish away
export const CASH = {from: .06, until: .92, keep: .92}   // shares of the race between which bets can be cashed out, and the part of the fair value offered
// How much the starting price (a) and each metre behind the leader (b) matter as the race goes on. Fitted to 21,000 simulated races, not guessed.
const AT = [0, .3, .4, .5, .6, .7, .8, .88, .94, 1]
const FIT = {
  flat: [[1, .98, .97, .95, .88, .74, .57, .42, .29, .2], [.004, .004, .004, .028, .09, .178, .288, .42, .78, 1.5]],
  jump: [[1, 1, 1, .98, .91, .76, .56, .41, .3, .2], [.004, .004, .008, .03, .077, .146, .233, .327, .57, 1.1]]
}
const between = (list, s) => { let i = 0; while (i < AT.length - 2 && s > AT[i + 1]) i++; const k = Math.min(1, Math.max(0, (s - AT[i]) / (AT[i + 1] - AT[i]))); return list[i] + (list[i + 1] - list[i]) * k }

// Everything about one moment. t is a clock time in milliseconds.
export function moment(r, runners, t) {
  open(r)
  const secs = Math.max(0, (t - r.startAt) / 1000), s = secs / race.base, over = s >= 1
  locate(secs)
  const field = race.field.map(h => ({n: h.i + 1, x: h.x, z: h.z})), front = Math.max(...field.map(h => h.x))
  const order = over ? [...r.order] : [...field].sort((a, b) => b.x - a.x).map(h => h.n)
  const [a, b] = FIT[race.type.kind === 'flat' ? 'flat' : 'jump'].map(l => between(l, s))
  const power = field.map((h, i) => Math.exp(-a * Math.log(price(runners[i].odds) + 1) - b * (front - h.x))), all = power.reduce((x, y) => x + y)
  return {secs, share: s, over, field, front, order, chance: over ? field.map(h => h.n === order[0] ? 1 : 0) : power.map(p => p / all)}
}
// The chance of each kind of bet, by drawing first, second and third in turn from the live chances.
export function likely(id, c) {
  const a = +id[1] - 1
  if (id[0] === 'w') return c[a]
  if (id[0] === 'f') { const b = +id[2] - 1; return c[a] * c[b] / Math.max(1e-9, 1 - c[a]) }
  let p = 0
  const draw = (left, total, used) => { for (let i = 0; i < 8; i++) { if (used & 1 << i) continue; const q = total * c[i] / Math.max(1e-9, left); if (i === a) p += q; else if (left - c[i] > 1e-9 && popcount(used) < PLACES - 1) draw(left - c[i], q, used | 1 << i) } }
  draw(1, 1, 0)
  return Math.min(1, p)
}
const popcount = n => { let k = 0; for (; n; n &= n - 1) k++; return k }
// Delayed frames inform prices only. Confirmations expire on the room clock.
export function canCash(r, t) {
  open(r)
  const elapsed = t - r.startAt, duration = race.base * 1000
  return elapsed >= Math.round(duration * CASH.from) && elapsed < Math.round(duration * CASH.until)
}
export const cashWindowOpen = (r, now) => canCash(r, now) && canCash(r, now - LAG)
export function cashValue(slip, r, runners, t) {
  if (!canCash(r, t)) return 0
  const {chance} = moment(r, runners, t)
  return Math.floor(CASH.keep * slip.reduce((n, [id, a]) => n + a * pays(id, runners) * likely(id, chance), 0))
}
// The best offer a phone could have been showing just now. Allows for the delay, a second tap and a slow connection.
export function fairOffer(slip, r, runners, t) { if (!cashWindowOpen(r, t)) return 0; let best = 0; for (let d = 0; d <= LAG + 5000; d += 200) best = Math.max(best, cashValue(slip, r, runners, t - d)); return best }

const LADDER = ['1/100', '1/50', '1/33', '1/20', '1/16', '1/12', '1/10', '1/8', '1/6', '1/5', '2/9', '1/4', '2/7', '3/10', '1/3', '4/11', '2/5', '4/9', '1/2', '4/7', '8/13', '4/6', '8/11', '4/5', '10/11', 'EVS', '11/10', '6/5', '5/4', '11/8', '6/4', '13/8', '7/4', '15/8', '2/1', '9/4', '5/2', '11/4', '3/1', '10/3', '7/2', '4/1', '9/2', '5/1', '11/2', '6/1', '13/2', '7/1', '15/2', '8/1', '9/1', '10/1', '11/1', '12/1', '14/1', '16/1', '18/1', '20/1', '25/1', '28/1', '33/1', '40/1', '50/1', '66/1', '80/1', '100/1', '150/1', '200/1', '500/1']
const RUNGS = LADDER.map(o => Math.log(price(o)))
export function toFraction(value) { const v = Math.log(Math.max(1e-4, value)); let best = 0; RUNGS.forEach((r, i) => { if (Math.abs(r - v) < Math.abs(RUNGS[best] - v)) best = i }); return LADDER[best] }
export const livePrice = p => p > .985 ? '1/100' : toFraction((1 - p) / Math.max(p, 1e-4) * .94)
export {LADDER}

// "2nd, a neck behind". One length is 2.4 metres.
export function lengths(m) {
  const l = Math.abs(m) / 2.4
  if (l < .06) return 'a nose'; if (l < .14) return 'a short head'; if (l < .22) return 'a head'; if (l < .4) return 'a neck'
  if (l < .62) return '½ length'; if (l < .9) return '¾ length'
  const q = Math.round(l * (l < 5 ? 4 : l < 12 ? 2 : 1)) / (l < 5 ? 4 : l < 12 ? 2 : 1), whole = Math.floor(q), part = {.25: '¼', .5: '½', .75: '¾'}[q - whole] ?? ''
  return whole + part + (q > 1 ? ' lengths' : ' length')
}
