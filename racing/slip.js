// The betslip as a player sees it. One bet per horse (win, each way or place), plus any forecasts.
// The rules engine keeps its own simple rows, [id, credits]. rowsOf() writes them and groups() reads them back.
import {pays, returned, hits, PLACES} from './bets.js'
import {odds, placeOdds, cr} from './ui.js?v=991'
export const KINDS = {w: 'Win', e: 'Each way', p: 'Place'}
export const keyOf = b => b.k === 'f' ? 'f' + b.n + b.m : 'h' + b.n
export const parts = b => b.k === 'f' ? ['f' + b.n + b.m] : b.k === 'e' ? ['w' + b.n, 'p' + b.n] : [b.k + b.n]
export const cost = b => b.a * parts(b).length
export const rowsOf = bets => bets.filter(b => b.a > 0).flatMap(b => parts(b).map(id => [id, b.a]))
export function groups(rows) {
  const out = [], sum = new Map(rows)
  for (const [id, a] of rows) {
    const n = +id[1], other = sum.get('p' + n)
    if (id[0] === 'f') out.push({k: 'f', n, m: +id[2], a, stake: a, rows: [[id, a]]})
    else if (id[0] === 'w' && other === a) out.push({k: 'e', n, a, stake: a * 2, rows: [[id, a], ['p' + n, a]]})
    else if (!(id[0] === 'p' && sum.get('w' + n) === a)) out.push({k: id[0], n, a, stake: a, rows: [[id, a]]})
  }
  return out
}
export const forecastOdds = (n, m, runners) => cr(pays('f' + n + m, runners) - 1) + '/1'
export const priceOf = (b, runners) => b.k === 'f' ? forecastOdds(b.n, b.m, runners) : b.k === 'p' ? placeOdds(runners[b.n - 1].odds) : odds(runners[b.n - 1].odds)
export const full = (b, runners) => parts(b).reduce((n, id) => n + returned(id, b.a, runners), 0)
export const placed = (b, runners) => returned('p' + b.n, b.a, runners)
export const cameIn = (b, order) => hits(b.rows, order)
export const betName = (b, runners, short) => b.k === 'f' ? `Forecast ${b.n}–${b.m} · ${cr(b.a)}` : short ? `${cr(b.a)} ${KINDS[b.k].toLowerCase()}` : `${KINDS[b.k]} at ${priceOf(b, runners)}`
export const terms = `Each way: 1/5 odds, ${PLACES} places`
