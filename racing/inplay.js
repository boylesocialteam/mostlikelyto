// The race on a phone: a moving bird's-eye view of the runners, your bets as they stand, live prices and the room's standings.
// It runs a moment behind the TV and only shows what the TV has already shown.
import {LAG, moment, livePrice, lengths, cashValue, cashWindowOpen} from './live.js?v=991'
import {race, furlongs, distance} from './course/engine.js'
import {baseColour,numberInk} from './course/colours.js?v=9140'
import {payout, hits, returned} from './bets.js'
import {nth} from './follow.js'
import {$, cr, signed, odds, esc, pin, named, silk, cloth} from './ui.js?v=9140'
import * as E from './engine.js?v=991'
import {groups, betName} from './slip.js?v=991'

const COAT = ['#9a5630', '#23201f', '#b9b5ae', '#3d261b', '#74402a', '#8d8f94', '#7a4323', '#4a2f20']
const {min, max, sin, PI, floor, round, abs} = Math
let ctx = null                                         // {g, me, room, now}
let live = null                                        // everything remembered while one race is on screen
const mineOf = b => [...new Set((b?.st === 'in' ? b.slip : []).flatMap(([id]) => [...id.slice(1)].map(Number)))]

export function html(c) {
  ctx = c; const {g, me, field} = c, b = g.bets[me], mine = mineOf(b), rows = b?.st === 'in' ? groups(b.slip) : []
  live = {id: g.race.id, cam: null, t: 0, at: 0, rank: null, said: '', until: 0, lead: 0, leadAt: 0, jumped: 0, mark: 99, prices: {}, order: [], over: false}
  const stakes = mine.map(n => [n, rows.filter(r => r.n === n || r.m === n).reduce((s, r) => s + r.stake, 0)]).sort((x, y) => y[1] - x[1])
  const backed = n => g.players.filter(p => g.bets[p.id]?.st === 'in' && g.bets[p.id].slip.some(([id]) => id.slice(1).includes(String(n))))
  const card = ([n], i) => `<article class="mount${i ? '' : ' first'}" data-mine="${n}">${silk(field[n-1])}<div class="who"><b>${esc(field[n - 1].name)}</b><span>${rows.filter(r => r.n === n || r.m === n).map(r => betName(r, field, true)).join(' · ')}</span><i class="gap"></i></div><div class="now-at"><strong>–</strong><em></em></div><div class="odds"><span>Live</span><b></b><small>${odds(field[n - 1].odds)}</small></div><div class="hope"><i></i></div></article>`
  const why = b?.st === 'late' ? 'Time ran out, so nothing was staked.' : b?.st === 'pass' ? 'You sat this one out.' : 'You have no bets on this race.'
  return `<section class="live" id="live"><header><span class="onair"><i></i>In play</span><b id="lv-left"></b></header>
  <div class="view"><canvas id="lv-map" aria-label="Bird’s-eye view of the race"></canvas><p id="lv-call" role="status"></p><div id="lv-off" hidden></div></div>
  <div class="track"><i id="lv-run"></i><span id="lv-marks"></span><b id="lv-dot"></b></div>
  ${rows.length ? `<div class="asis" id="lv-now"><span>As it stands</span><b></b><small></small></div><div class="mounts">${stakes.map(card).join('')}</div>` : `<p class="nobet">${why} Pick one to cheer for.</p>`}
  <h3 id="lv-heading">Running order</h3><div class="field" id="lv-field">${field.map(r => `<div data-n="${r.number}" class="${mine.includes(r.number) ? 'mine' : ''}"><b class="pos"></b>${cloth(r)}<span class="who">${esc(r.name)}</span><span class="fans">${backed(r.number).map(pin).join('')}</span><span class="gap"></span><b class="px"></b></div>`).join('')}</div>
  <h3>If it finished now</h3><div class="field table" id="lv-table" style="--n:${E.contenders(g).length}">${E.contenders(g).map(p => `<div data-p="${esc(p.id)}" class="${p.id === me ? 'mine' : ''}"><b class="pos"></b>${pin(p)}<span class="who">${named(p)}</span><span class="gap"></span><b class="px"></b></div>`).join('')}</div></section>`
}

// ---- what is happening, in a few words
function commentary(m, F, mine) {
  const L = live, name = n => F[n - 1].name, Y = race.type, left = furlongs(800 - m.front), rank = Object.fromEntries(m.order.map((n, i) => [n, i])), out = []
  const lead = m.order[0]
  if (m.over) { const tight = race.script.gaps[1] < .05; return m.secs - race.base < 2.4 && tight ? ['Photo finish!', 9] : [`${name(m.order[0])} wins${tight ? ' the photo' : ''}!`, 9] }
  if (m.secs < 2.6) return ['And they’re off!', 9]
  const cleared = Y.jumps.filter(x => m.front > x + 3).length
  if (cleared > L.jumped) { L.jumped = cleared; const n = Y.jumps.length; out.push([cleared === n ? `${name(lead)} is first over the last` : cleared === n - 1 ? 'One more to jump' : `${name(lead)} leads over ${Y.kind === 'hurdle' ? 'hurdle' : 'fence'} ${cleared}`, 4]) }
  const f = Math.ceil(left); if (f < L.mark) { L.mark = f; if (f === 3) out.push(['Three furlongs out', 5]); if (f === 2) out.push(['Two furlongs out, and the pressure is on', 6]); if (f === 1) out.push(['Into the final furlong!', 8]) }
  if (lead !== L.lead) { if (!L.leadAt) L.leadAt = m.secs; if (!L.lead || m.secs - L.leadAt > .7) { if (L.lead) out.push([mine.includes(lead) ? `${name(lead)} hits the front for you!` : `${name(lead)} takes it up`, 6]); L.lead = lead; L.leadAt = 0 } } else L.leadAt = 0
  if (!L.rank || m.secs - L.rankAt > 3.2) {
    if (L.rank) for (const n of mine) { const d = L.rank[n] - rank[n]; if (d >= 2) out.push([`${name(n)} is making ground, up to ${nth(rank[n])}`, 5]); else if (d <= -2) out.push([`${name(n)} is losing its place`, 3]) }
    L.rank = rank; L.rankAt = m.secs
  }
  if (!out.length && performance.now() - L.until > 2600) { // nothing new: say where things stand, turn and turn about
    const at = m.field.map(h => [h.n, m.front - h.x]).sort((a, b) => a[1] - b[1]), n = mine[(L.turn = (L.turn || 0) + 1) % (mine.length || 1)]
    out.push([L.turn % 2 && n && rank[n] ? `${name(n)} is ${nth(rank[n])}, ${lengths(at[rank[n]][1])} off the lead` : `${name(lead)} leads ${name(at[1][0])} by ${lengths(at[1][1])}`, 1])
  }
  return out.sort((a, b) => b[1] - a[1])[0]
}
function call(text, weight, now) { const L = live, el = $('lv-call'); if (!text || text === L.said || now < L.until && weight <= L.weight) return; L.said = text; L.weight = weight; L.until = now + 1900; el.textContent = text; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in') }

const set = (el, text) => { if (el && el.textContent !== text) el.textContent = text }
// ---- four times a second: positions, prices, money
export function update(c) {
  if (!live || !$('live')) return
  ctx = c; const {g, me, field: F} = c, t = clock(), b = g.bets[me], mine = mineOf(b), waiting = t < g.race.startAt, m = moment(g.race, F, t), rank = Object.fromEntries(m.order.map((n, i) => [n, i])), at = Object.fromEntries(m.field.map(h => [h.n, h.x]))
  if (live.over !== m.over) set($('lv-heading'), m.over ? 'Official result' : 'Running order')
  live.over = m.over; $('live').classList.toggle('done', m.over)
  set($('lv-left'), waiting ? 'Under starter’s orders' : m.over ? 'Finished' : distance(furlongs(800 - m.front)).toLowerCase() + ' to go')
  const go = Math.ceil((g.race.startAt - t) / 1000); $('lv-off').hidden = !waiting; if (waiting) { const s = go > 5 ? 'Ready' : String(go); if ($('lv-off').textContent !== s) { $('lv-off').textContent = s; $('lv-off').classList.remove('beat'); void $('lv-off').offsetWidth; $('lv-off').classList.add('beat') } }
  const share = min(1, max(0, 1 - (800 - m.front) / race.type.run)) * 100; $('lv-run').style.width = $('lv-dot').style.left = share + '%'
  if (!$('lv-marks').childElementCount && race.type.jumps.length) $('lv-marks').innerHTML = race.type.jumps.map(x => `<i style="left:${(1 - (800 - x) / race.type.run) * 100}%"></i>`).join('')
  if (!waiting) { const say = commentary(m, F, mine); if (say) call(say[0], say[1], performance.now()) }
  // prices, with a flash when they move
  const price = n => m.over ? (rank[n] ? nth(rank[n]) : 'Won') : waiting ? odds(F[n - 1].odds) : odds(livePrice(m.chance[n - 1]))
  if (!live.pricedAt || performance.now() - live.pricedAt > 900 || m.over) { live.pricedAt = performance.now(); for (const r of F) { const n = r.number, was = live.prices[n], p = m.over ? 0 : m.chance[n - 1]; live.prices[n] = {text: price(n), p, up: was ? p > was.p * 1.04 : null, down: was ? p < was.p * .96 : null} } }
  const gap = n => m.over ? (rank[n] === 0 ? 'Winner' : 'Finished '+nth(rank[n])) : rank[n] === 0 ? 'Leads by ' + lengths(at[n] - at[m.order[1]]) : lengths(m.front - at[n]) + ' back'
  const paint = (el, n) => { const p = live.prices[n]; if (el.textContent !== p.text) { el.textContent = p.text; el.className = el.className.replace(/ ?(up|down)\b/g, ''); void el.offsetWidth; if (p.up) el.classList.add('up'); if (p.down) el.classList.add('down') } }
  for (const el of $('lv-field').children) { const n = +el.dataset.n; el.style.setProperty('--i', rank[n]); set(el.querySelector('.pos'), String(rank[n] + 1)); set(el.querySelector('.gap'), waiting ? '' : m.over ? '' : rank[n] ? '+' + lengths(m.front - at[n]).replace(/ lengths?/, 'L').replace(/^an? /, '') : 'Leader'); paint(el.querySelector('.px'), n) }
  const inn = b?.st === 'in', worth = inn ? payout(b.slip, m.order, F) : 0
  for (const el of $('live').querySelectorAll('.mount')) {
    const n = +el.dataset.mine, i = rank[n], strong = el.querySelector('strong'); set(strong, waiting ? '–' : nth(i)); set(el.querySelector('.gap'), waiting ? 'At the start' : gap(n)[0].toUpperCase() + gap(n).slice(1)); paint(el.querySelector('.odds b'), n)
    el.querySelector('.hope i').style.width = round((m.over ? +!i : m.chance[n - 1]) * 100) + '%'
    const landing = !waiting && hits(b.slip, m.order).some(([id]) => id.slice(1).includes(String(n))); el.classList.toggle('landing', landing)
    if (live.order.length && !waiting) { const d = live.order.indexOf(n) - i, em = el.querySelector('em'); if (d) { em.textContent = d > 0 ? '▲' : '▼'; em.className = d > 0 ? 'up' : 'down'; live['m' + n] = performance.now() } else if (performance.now() - (live['m' + n] || 0) > 1600) em.textContent = '' }
  }
  if (!waiting) live.order = m.order
  const box = $('lv-now')
  if (box) { const v = b.cash ? b.cash.v : waiting ? 0 : worth, net = v - b.stake; box.className = 'asis ' + (b.cash ? 'taken' : waiting ? '' : net > 0 ? 'good' : v ? 'part' : ''); set(box.querySelector('span'), b.cash ? 'Cashed out' : m.over ? 'Your bets returned' : 'As it stands you’d get'); set(box.querySelector('b'), cr(v)); set(box.querySelector('small'), waiting ? cr(b.stake) + ' staked' : signed(net) + ' on the race') }
  // the room, if the race stopped here
  const list = E.contenders(g).map(p => { const q = g.bets[p.id], bal = q?.st === 'in' ? p.wallet.bal + (q.cash?.v ?? (waiting ? q.stake : payout(q.slip, m.order, F))) : E.worth(p); return {p, q, bal} }).sort((x, y) => y.bal - x.bal)
  for (const {p, q, bal} of list) { const el = $('lv-table').querySelector(`[data-p="${CSS.escape(p.id)}"]`); if (!el) continue; el.style.setProperty('--i', list.findIndex(x => x.p === p)); set(el.querySelector('.pos'), String(1 + list.filter(x => x.bal > bal).length)); set(el.querySelector('.gap'), q?.cash ? 'Cashed out' : q?.st === 'in' ? cr(q.stake) + ' staked' : 'No bet'); const d = q?.st === 'in' ? bal - p.wallet.bal - q.stake : 0, px = el.querySelector('.px'); set(px, cr(bal)); px.className = 'px' + (waiting || !d ? '' : d > 0 ? ' win' : ' lose') }
}
export const offer = c => { const b = c.g.bets[c.me]; return b?.st === 'in' && !b.cash && offerOpen(c) && c.g.opts.cash ? cashValue(b.slip, c.g.race, c.field, clock()) : 0 }
export const offerOpen = c => c.g.phase === 'race' && cashWindowOpen(c.g.race, c.now())

// ---- the picture. A steady clock that follows the screen's frames and leans gently towards the room's.
function clock() { return live?.t && performance.now() - live.at < 400 ? live.t : ctx.now() - LAG }
function tick() { const now = performance.now(), aim = ctx.now() - LAG, dt = now - (live.at || now); live.at = now; live.t = !live.t || abs(aim - live.t) > 400 ? aim : live.t + dt + (aim - live.t - dt) * min(1, dt / 600); return live.t }
function frame() {
  requestAnimationFrame(frame)
  const cv = $('lv-map'); if (!cv || !live || ctx.g.phase !== 'race' || document.hidden) return
  const t = tick(), m = moment(ctx.g.race, ctx.field, t); draw(cv, m, t)
}
function draw(cv, m, t) {
  const W = cv.clientWidth, H = cv.clientHeight, D = min(3, devicePixelRatio || 1); if (!W) return
  if (cv.width !== round(W * D)) { cv.width = round(W * D); cv.height = round(H * D) }
  const c = cv.getContext('2d'), Y = race.type, mine = mineOf(ctx.g.bets[ctx.me]), back = min(...m.field.map(h => h.x)), span = min(58, max(27, m.front - back + 9)), aim = {x: min(m.front, 806), s: span}
  const k = live.cam ??= {...aim}; k.s += (aim.s - k.s) * .03; k.x = aim.x
  const px = W / k.s, py = (H - 62) / 13.4, X = x => W * .87 + (x - k.x) * px, Z = z => 22 + (z + 6.7) * py, from = k.x - k.s * .9, to = k.x + k.s * .2
  c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#2c6a35'; c.fillRect(0, 0, W, H)
  for (let i = floor(from / 6) - 1; i * 6 < to + 6; i++) { c.fillStyle = i % 2 ? '#3f8a43' : '#3a8040'; c.fillRect(X(i * 6), Z(-6.7), 6 * px + 1, 13.4 * py) }
  // furlong markers and the winning post
  for (let f = 1; f < Y.f; f++) { const x = 800 - f * Y.run / Y.f; if (x < from || x > to) continue; c.fillStyle = '#ffffff2e'; c.fillRect(X(x) - 1, Z(-6.7), 2, 13.4 * py); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(x), Z(-6.7) - 1, 9, 0, 7); c.fill(); c.fillStyle = '#c4122f'; c.font = '800 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f, X(x), Z(-6.7) - .5) }
  if (800 > from && 800 < to) { const x = X(800), s = 13.4 * py / 12; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#15171c'; c.fillRect(x + j * 5, Z(-6.7) + i * s, 5, s + .5) } }
  for (const x of Y.jumps) if (x > from - 3 && x < to + 3) { const w = max(5, (Y.kind === 'national' ? 1.35 : Y.kind === 'chase' ? .9 : .5) * px), a = X(x) - w / 2; c.fillStyle = '#00000038'; c.fillRect(a + 3, Z(-6.7), w + 3, 13.4 * py); c.fillStyle = Y.kind === 'national' ? '#1f4a26' : Y.kind === 'chase' ? '#6d4a22' : '#a5813f'; c.fillRect(a, Z(-6.7), w, 13.4 * py); c.fillStyle = '#ffffff26'; for (let z = -6.5; z < 6.5; z += .7) c.fillRect(a, Z(z), w, 1); c.fillStyle = '#fff'; c.fillRect(a - 3, Z(-6.7), 2, 13.4 * py) }
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; for (const z of [-6.7, 6.7]) { c.beginPath(); c.moveTo(0, Z(z)); c.lineTo(W, Z(z)); c.stroke(); c.fillStyle = '#e9edf2'; for (let i = floor(from / 3.6); i * 3.6 < to; i++) c.fillRect(X(i * 3.6) - 1.5, Z(z) - 2.5, 3, 5) }
  // runners, those further away first
  const L = 2.5 * max(px, 9), B = .46 * py
  for (const h of [...m.field].sort((a, b) => a.z - b.z)) {
    const leap = Y.jumps.reduce((u, x) => { const q = (h.x - x + 3.2) / 7.4; return q > 0 && q < 1 ? sin(q * PI) : u }, 0), x = X(h.x), y = Z(h.z), up = 1 + leap * .2, ph = h.x / 7.2 * 2 * PI + h.n, run = m.secs > .2 ? 1 : 0, own = mine.includes(h.n)
    if (x < -10) continue
    c.fillStyle = '#0000003d'; c.beginPath(); c.ellipse(x - L * .5, y + 3 + leap * 9, L * .48, B * 1.05, 0, 0, 7); c.fill()
    c.save(); c.translate(x, y - leap * 5); c.scale(up, up)
    if (own) { c.fillStyle = '#ffd24a5c'; c.beginPath(); c.ellipse(-L * .5, 0, L * .66, B * 2.1, 0, 0, 7); c.fill() }
    c.fillStyle = c.strokeStyle = COAT[h.n - 1]; c.lineCap = 'round'
    c.lineWidth = 3.2; c.beginPath(); c.moveTo(-L * .9, 0); c.quadraticCurveTo(-L * 1.05, sin(ph) * 2 * run, -L * 1.2, sin(ph + 1) * 3 * run); c.stroke()                  // tail
    c.lineWidth = 2.4; for (const [a, s, o] of [[-.2, 1, 0], [-.2, -1, .7], [-.78, 1, 2.6], [-.78, -1, 3.2]]) { const r = sin(ph + o) * L * .17 * run; c.beginPath(); c.moveTo(L * a, s * B * .55); c.lineTo(L * a + r, s * B * .85); c.stroke() }   // legs
    c.beginPath(); c.ellipse(-L * .53, 0, L * .39, B, 0, 0, 7); c.fill()
    const n = sin(ph) * L * .025 * run; c.beginPath(); c.moveTo(-L * .24, -B * .62); c.lineTo(-L * .07 + n, -B * .3); c.lineTo(n, -B * .22); c.lineTo(n, B * .22); c.lineTo(-L * .07 + n, B * .3); c.lineTo(-L * .24, B * .62); c.fill()
    const r = max(8, min(10, py * .8)), s = ctx.field[h.n - 1]; c.beginPath(); c.arc(-L * .52, 0, r, 0, 7); c.fillStyle = baseColour(s); c.fill(); c.lineWidth = 2; c.strokeStyle = own ? '#ffd24a' : '#fff'; c.stroke()
    c.fillStyle = numberInk(s); c.font = `800 ${round(r * 1.35)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(h.n, -L * .52, .8); c.restore()
  }
}
requestAnimationFrame(frame)
