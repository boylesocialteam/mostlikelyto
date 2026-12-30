// The phone's betting surface: table, quick bets, chips and the map of outcomes. Drawing and geometry only, no game state.
import {SPOTS, colourOf, payout, stakeOf} from './table.js'
import {brief, cr, signed} from './ui.js'
const seq = (n, f = 0) => Array.from({length: n}, (_, i) => i + f)

// ---- Chips. Value, clay colour, edge spots.
export const CHIPS = [[5, '#b8233a', '#fff4dc'], [10, '#1f62b5', '#fff4dc'], [25, '#0f8a52', '#fff4dc'], [50, '#d56b1e', '#2a1405'], [100, '#202027', '#f3cf7e'], [500, '#6d35a3', '#ffd9f4'], [1000, '#c79a34', '#3a1408']]
// Larger balances swap the smallest chip for a 1,000.
export const rackFor = bal => bal >= 4000 ? CHIPS.slice(1) : CHIPS.slice(0, 6)
const look = v => CHIPS.find(c => c[0] === v) ?? CHIPS[0]
function face(v, label) {
  const [, clay, spot] = look(v), size = label.length > 4 ? 10 : label.length > 3 ? 11.5 : label.length > 2 ? 13.5 : 16
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23.4" fill="${clay}"/><circle cx="24" cy="24" r="20.2" fill="none" stroke="${spot}" stroke-width="6.4" stroke-dasharray="8.2 12.95" stroke-dashoffset="4.1"/><circle cx="24" cy="24" r="23" fill="none" stroke="#0005" stroke-width="1"/><circle cx="24" cy="24" r="16.6" fill="${clay}"/><circle cx="24" cy="24" r="16.6" fill="none" stroke="#0004" stroke-width="1.2"/><circle cx="24" cy="24" r="14.4" fill="#fff8e8"/><circle cx="24" cy="24" r="12.9" fill="none" stroke="${clay}" stroke-width=".9" stroke-dasharray="1.6 1.4"/><text x="24" y="24.6" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="800" letter-spacing="-.4" fill="#1d130a" font-family="system-ui,sans-serif">${label}</text></svg>`
}
// A stake is shown as the chips that make it up: the largest on top, up to four deep.
export function disc(amount, extra = '', cl = '') {
  const parts = []; let left = amount
  for (const [v] of [...CHIPS].reverse()) while (left >= v && parts.length < 4) { parts.push(v); left -= v }
  const top = parts[0] ?? 5, under = parts.slice(1).map((v, i) => `0 ${(i + 1) * 2.5}px 0 -.5px ${look(v)[1]},0 ${(i + 1) * 2.5}px 0 .3px #0007`).join(',')
  return `<span class="chip ${cl}" style="--stack:${under || '0 0 0 0 #0000'};${extra}">${face(top, brief(amount))}</span>`
}

// ---- Geometry. Measured in cells: u runs across the three columns, v from zero (0) to the column bets (14).
export function placeOf({type, id, nums}) {
  const real = nums.filter(Boolean), avg = f => real.reduce((s, n) => s + f(n), 0) / real.length
  let u = real.length ? avg(n => (n - 1) % 3 + .5) : 1.5, v = real.length ? avg(n => Math.floor((n - 1) / 3) + 1.5) : .5
  if (nums.includes(0) && real.length) v = 1
  if (type === 'line' || type === 'street' && real.length === 3 || id === 'c0') u = 0
  return [u, v]
}
// The bet under a point, for a chip dropped on the table. Lines and corners have a margin so a finger can find them.
export function snap(u, v, reach = .23) {
  if (u < -reach || u > 3 || v < 0 || v > 14) return null
  u = Math.max(0, Math.min(2.999, u)); v = Math.min(13.999, v)
  const col = Math.floor(u), fu = u - col, between = fu < reach && col > 0 ? col : fu > 1 - reach && col < 2 ? col + 1 : 0, edge = u < reach
  if (v >= 13) return 'k' + (col + 1)
  if (v < 1 - reach) return 'n0'
  if (v < 1 + reach) return edge ? 'c0' : between ? (between === 1 ? 't0a' : 't0b') : `s0_${col + 1}`
  const row = Math.floor(v), fv = v - row, cross = fv < reach ? row - 1 : fv > 1 - reach && row < 12 ? row : 0, first = r => (r - 1) * 3 + 1
  if (edge) return cross ? 'l' + first(cross) : 't' + first(row)
  if (between) { const r = cross || row, a = first(r) + between - 1; return cross ? 'c' + a : `s${a}_${a + 1}` }
  if (cross) { const a = first(cross) + col; return `s${a}_${a + 3}` }
  return 'n' + (first(row) + col)
}

// ---- Views
export const MODES = [['straight', 'Single'], ['split', 'Split'], ['street', 'Street'], ['corner', 'Corner'], ['line', 'Six line']]
export function tableView(mode) {
  const out = (id, label, cl = '') => `<button type="button" data-spot="${id}" class="${cl}"><span>${label}</span></button>`
  const cell = n => { const c = n ? (n - 1) % 3 + 1 : 1, r = n ? Math.ceil(n / 3) + 1 : 1; return `<button type="button" data-n="${n}" class="${colourOf(n)}" style="--r:${r};--c:${c};--f:${4 - c}">${n}</button>` }
  return `<div class="modes" role="group" aria-label="Bet type">${MODES.map(([m, label]) => `<button type="button" data-mode="${m}" aria-pressed="${m === mode}">${label}</button>`).join('')}</div>
  <div class="table" id="table"><div class="outs evens">${out('low', '1–18')}${out('evn', 'Even')}${out('red', 'Red', 'red')}${out('blk', 'Black', 'blk')}${out('odd', 'Odd')}${out('high', '19–36')}</div>
  <div class="outs dozens">${out('d1', '1st 12')}${out('d2', '2nd 12')}${out('d3', '3rd 12')}</div>
  <div class="nums">${seq(37).map(cell).join('')}${[1, 2, 3].map(c => `<button type="button" data-spot="k${c}" class="col" style="--r:14;--c:${c};--f:${4 - c}">2 to 1</button>`).join('')}<div class="spots" id="spots"></div></div></div>`
}
export function quickView() {
  const big = (id, label, cl = '') => `<button type="button" data-spot="${id}" class="${cl}"><b>${label}</b><small>Returns ${SPOTS.get(id).pays}×</small></button>`
  return `<div class="quick" id="table"><div class="q2">${big('red', 'Red', 'red')}${big('blk', 'Black', 'blk')}${big('odd', 'Odd')}${big('evn', 'Even')}${big('low', '1–18')}${big('high', '19–36')}</div>
  <div class="q3">${big('d1', '1st 12')}${big('d2', '2nd 12')}${big('d3', '3rd 12')}</div><div class="q3">${[1, 2, 3].map(c => big('k' + c, 'Column ' + c)).join('')}</div>
  <button type="button" data-a="numbers" class="pick"><b>Pick a number</b><small>Returns 36×</small><span id="picked"></span></button></div>`
}
export const numberPad = slip => `<h2>Pick a number</h2><div class="pad">${seq(37).map(n => `<button type="button" data-n="${n}" class="${colourOf(n)}" aria-label="Number ${n} ${colourOf(n)}${slip.get('n' + n) ? ', ' + slip.get('n' + n) + ' staked' : ''}">${n}${slip.get('n' + n) ? disc(slip.get('n' + n)) : ''}</button>`).join('')}</div>`

// ---- What a slip can do. Every number is worked out, so overlapping bets are added together correctly.
export function outcomes(slip) {
  const stake = stakeOf(slip), net = seq(37).map(n => payout(slip, n) - stake), best = Math.max(...net) + stake
  return {stake, net, best, profit: best - stake, wins: net.filter(x => x > 0).length, even: net.filter(x => x === 0).length, part: net.filter(x => x < 0 && x > -stake).length, lose: net.filter(x => x === -stake).length}
}
export const outlook = o => o.profit > 0 ? `Profit on ${o.wins} of 37 numbers` : o.profit === 0 ? 'Best result: your stake back' : 'Every result loses credits'
// The whole wheel at a glance, laid out like the table.
export function map(slip, result) {
  const o = outcomes(slip), cls = x => x > 0 ? 'win' : x === 0 ? 'even' : x > -o.stake ? 'part' : 'lose'
  const cell = n => `<i class="${cls(o.net[n])}${n === result ? ' hit' : ''}" style="--r:${n ? Math.ceil(n / 3) + 1 : 1};--f:${n ? 3 - (n - 1) % 3 : 1}">${n}</i>`
  const keys = [o.wins && ['win', 'Profit'], o.even && ['even', 'Stake back'], o.part && ['part', 'Part back'], o.lose && ['lose', 'Loses']].filter(Boolean)
  return `<div class="map" role="img" aria-label="${outlook(o)}. Best result returns ${cr(o.best)}, ${signed(o.profit)} after your stake.">${seq(37).map(cell).join('')}</div><div class="key" aria-hidden="true">${keys.map(([k, t]) => `<span><i class="${k}"></i>${t}</span>`).join('')}</div>`
}
