// Phone page: join, bet and follow your credits. The TV shows the race.
import {meeting} from './course/engine.js'
const fixture=()=>meeting(g.sid,g.opts.card)
import * as E from './engine.js?v=991'
import {createClient, load, store, tabStore, tabLoad, myId} from './net.js?v=9140'
import {createPractice} from './practice.js?v=9140'
import {nth} from './follow.js'
import {checkSlip, returned, bestReturn} from './bets.js'
import {details} from './form.js?v=991'
import * as Live from './inplay.js?v=9140'
import {KINDS, keyOf, cost, rowsOf, groups, forecastOdds, priceOf, full, placed, cameIn, betName, terms} from './slip.js?v=991'
import {price, GRADES, TYPES} from './course/engine.js'
import {cover} from './cover.js'
import {crown} from './shared.js'
import {$, cr, signed, odds, placeOdds, btn, title, named, status, summary, raceType, raceName, kindOf, raceLine, rejoin, say, network, modal, rules, esc, pin, symbols, colour, silk, cloth} from './ui.js?v=9140'

const live = location.protocol.startsWith('http')
const STAKES = [5, 10, 25, 50, 100, 500]
const TV = '<svg class="tv" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4H22V17H2ZM8 21H16M12 17V21" stroke-linejoin="round" stroke-linecap="round"/></svg>'
let g = null, room = '', client, practice = null, busy = false, token = 0, drawn = '', seen = ''
// bets: every bet on this phone's slip. sel: the one in the stake tray. more: the runner opened for its details.
let bets = new Map(), undo = [], sel = null, kind = 'w', market = 'card', sort = 'price', more = 0, pickA = 0, pickB = 0, slipKey = '', op = '', sending = false, trayUp = false, armed = null, typing = ''   // typing: the keypad is open ('new' until the first key)

client = createClient({tv: false, onRoom: accept, onNetwork: network, onClosed(why) { leave(); if (why) say(why) }})
const line = () => practice ?? client, now = () => line().now()
const me = () => E.seatOf(g, myId), host = () => g.host === myId, bet = () => g.bets[myId]
const all = () => [...bets.values()].filter(b => b.a > 0), total = () => all().reduce((n, b) => n + cost(b), 0), here = () => ({sid: g.sid, n: g.round})
let cardKey = '', field = []
const runners = () => { const k = E.raceId(g) + g.opts.card; if (k !== cardKey) { cardKey = k; field = E.runnersOf(g) } return field }
const about = () => details(E.raceId(g) + g.opts.card, raceType(g), runners(), fixture().going)
const scene = () => ({g, me: myId, now, field: runners()})

function entry() {
  const old = new URLSearchParams(location.search).get('room')?.toUpperCase() || load('room')
  document.body.className = 'entry'; $('entry').hidden = false; $('phone').hidden = true
  $('entry').innerHTML = `<small>Game Night · Kingswood Park</small>${title}${cover}
  <p>Back your horses on your phone and watch the race on the TV. Most credits after the last race wins.</p>
  <div class="need-tv">${TV.replace('class="tv" ', '')}<span>Needs a TV or shared screen. Open Game Night there and choose Race Day under TV display.</span></div>
  ${live ? `<form id="join"><label for="name">Your name</label><input id="name" autocomplete="nickname" maxlength="14" value="${esc(load('name'))}" placeholder="Enter a name"><label>Choose your character</label><div class="tokens">${symbols.map((v, n) => `<button type="button" data-a="token-${n}" aria-label="${v}" aria-pressed="${n === token}" class="${n === token ? 'on' : ''}" style="--p:${colour[n]}">${pin({token: n})}<span>${v}</span></button>`).join('')}</div>
  <label for="roomcode">Room code from the TV</label><input id="roomcode" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD" value="${esc(old)}">${btn('join', 'Join the game', 'primary')}${btn('create', 'Host from this phone', 'wide')}</form>` : '<p>Offline preview · Live play requires the hosted website.</p>'}
  <a href="racing-tv.html">Open on a shared screen ↗</a>${btn('practice', 'Practise against the computer', 'wide')}${btn('rules', 'How to play', 'wide')}
  <p>2–8 players · Fictional credits only</p><a href="index.html">← Game Night</a>`
  if ($('join')) $('join').onsubmit = e => { e.preventDefault(); handle('join') }
}
function leave() { practice?.close(); practice = null; g = null; drawn = seen = ''; entry() }
function accept(next, code) {
  g = next; room = code
  document.body.className = ''; $('entry').hidden = true; $('phone').hidden = false
  paint()
}
// Unconfirmed bets survive a refresh, but only for the same race of the same match.
const real = b => { try { return !!b && keyOf(b) && checkSlip(rowsOf([b])) > 0 } catch { return false } }
function syncSlip() {
  const k = g.sid + '/' + g.round
  if (slipKey === k) return
  slipKey = k; undo = []; op = ''; sel = null; more = pickA = pickB = 0; market = 'card'; trayUp = false; armed = null
  const saved = tabLoad('draft')
  bets = new Map((saved?.k === k && Array.isArray(saved.bets) ? saved.bets : []).filter(real).map(b => [keyOf(b), b]))
}
const keep = () => { op = ''; tabStore('draft', {k: slipKey, bets: all()}) }
const locked = () => bet()?.st !== 'open' || sending

// ---- The racecard
const chev = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5 8 10.5 13 5.5"/></svg>', shut = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5"/></svg>'
const inOrder = () => sort === 'number' ? runners() : [...runners()].sort((a, b) => price(a.odds) - price(b.odds) || a.number - b.number)
function card() {
  const D = about(), best = Math.min(...runners().map(r => price(r.odds)))
  return `<div class="markets"><div role="group" aria-label="Market">${[['card', 'Racecard'], ['forecast', 'Forecast']].map(([k, l]) => `<button type="button" data-market="${k}" aria-pressed="${k === market}">${l}</button>`).join('')}</div><button type="button" class="sort" data-a="sort">Sort: <b>${sort === 'price' ? 'Price' : 'Number'}</b></button></div>
  <p class="terms">${market === 'forecast' ? 'Pick the horses to finish first and second, in that order.' : terms}</p>
  <div class="card" id="card">${inOrder().map(r => { const n = r.number, d = D[n - 1]
    return `<article class="runner" data-n="${n}"><button type="button" class="more" data-more="${n}" aria-expanded="false" aria-label="More about ${esc(r.name)}"><b>${n}</b>${d.badge ? `<em title="Course or distance winner">${d.badge}</em>` : ''}${chev}</button>
    <button type="button" class="horse" data-pick="${n}">${silk(r)}<span><b>${esc(r.name)}</b><small>Jockey: ${esc(d.jockey)}</small><small>Trainer: ${esc(d.trainer)}</small><small>F: ${r.form} | Age: ${d.age} | Wgt: ${d.weight}</small></span></button>
    <div class="buy">${market === 'forecast' ? `<div class="pair"><button type="button" class="box" data-fc="1${n}">1st</button><button type="button" class="box" data-fc="2${n}">2nd</button></div><small class="now"></small>`
      : `<button type="button" class="box" data-pick="${n}"><b>${odds(r.odds)}</b><i></i></button><small class="now">${d.was.length ? d.was.map(odds).join(' ▸ ') : price(r.odds) === best ? 'Favourite' : ''}</small>`}</div>
    <div class="tags"></div><div class="detail" hidden></div></article>` }).join('')}</div>`
}
function detail(n) {
  const r = runners()[n - 1], d = about()[n - 1]
  return `<p><b>${r.styleName}</b> · ${esc(d.text)}</p><div class="bars">${d.bars.map(([k, v]) => `<span>${k}</span><i aria-label="${v} out of 5">${'<b></b>'.repeat(v)}${'<b class="off"></b>'.repeat(5 - v)}</i>`).join('')}</div>
  <div class="lastfive"><span>Last five</span>${[...r.form].map(x => `<b class="${x === '1' ? 'one' : '23'.includes(x) ? 'near' : ''}">${x}</b>`).join('')}</div>
  <div class="quick">${Object.entries(KINDS).map(([k, l]) => `<button type="button" class="box" data-quick="${k}${n}"><small>${l}</small><b>${k === 'p' ? placeOdds(r.odds) : odds(r.odds)}</b></button>`).join('')}</div>`
}
const taps = b => b.k === 'f' ? `${cr(b.a)} forecast ${b.n}–${b.m}` : `${cr(b.a)} ${KINDS[b.k].toLowerCase()}`
function paintBets() {
  if (!$('card')) return
  for (const el of $('card').querySelectorAll('.runner')) {
    const n = +el.dataset.n, r = runners()[n - 1], mine = all().filter(b => b.n === n), on = sel?.k !== 'f' && sel?.n === n, straight = bets.get('h' + n), open = more === n
    el.classList.toggle('sel', on || market === 'forecast' && (pickA === n || pickB === n)); el.classList.toggle('backed', mine.length > 0)
    el.querySelector('.tags').innerHTML = mine.map(b => `<button type="button" data-edit="${keyOf(b)}">${taps(b)}</button>`).join('')
    el.querySelector('.more').setAttribute('aria-expanded', open); const box = el.querySelector('.detail'); if (box.hidden === open) { box.hidden = !open; box.innerHTML = open ? detail(n) : '' }
    const buy = el.querySelector('.buy .box[data-pick]')
    if (buy) { buy.classList.toggle('on', on || straight?.a > 0); buy.querySelector('i').textContent = straight?.a > 0 ? cr(cost(straight)) + ' on' : ''; buy.setAttribute('aria-label', `Bet on ${r.name} at ${odds(r.odds)}`) }
    for (const b of el.querySelectorAll('[data-fc]')) b.classList.toggle('on', b.dataset.fc[0] === '1' ? pickA === n : pickB === n)
    if (market === 'forecast') el.querySelector('.now').textContent = pickA && pickA !== n && !pickB ? forecastOdds(pickA, n, runners()) : ''
  }
  tray()
}
function choose(b) { // open the stake tray for a bet
  if (locked()) return
  const old = bets.get(keyOf(b)); if (sel && !(sel.a > 0)) bets.delete(keyOf(sel))
  typing = ''; sel = old ?? {...b, a: 0}; if (b.k !== 'f' && old && b.set) retype(b.k); delete sel.set; undo = []
  if (sel.k !== 'f') { pickA = pickB = 0 }
  paintBets(); bringUp(sel.n)
}
// Keep the chosen horse in view above the tray.
function bringUp(n) {
  requestAnimationFrame(() => { const el = $('card')?.querySelector(`[data-n="${n}"]`); if (!el) return; const r = el.getBoundingClientRect(), top = $('dock').getBoundingClientRect().bottom + 6, low = $('actions').getBoundingClientRect().top - 6
    const by = r.bottom > low ? Math.min(r.bottom - low, r.top - top) : r.top < top ? r.top - top : 0; if (Math.abs(by) > 2) scrollBy({top: by, behavior: 'smooth'}) })
}
function pick(n) { if (sel?.k !== 'f' && sel?.n === n) return done(); market === 'forecast' ? pickFc(pickA && pickA !== n ? 2 : 1, n) : choose({k: bets.get('h' + n)?.k ?? kind, n}) }
function pickFc(place, n) {
  if (locked()) return
  if (place === 1) { pickA = pickA === n ? 0 : n; if (pickB === n) pickB = 0 } else { pickB = pickB === n ? 0 : n; if (pickA === n) pickA = 0 }
  if (pickA && pickB) { const [a, b] = [pickA, pickB]; choose({k: 'f', n: a, m: b}); pickA = a; pickB = b; return paintBets() }
  if (sel?.k === 'f') { sel = null }
  paintBets()
}
function done() { sel = null; typing = ''; pickA = pickB = 0; paintBets() }
function setStake(a) {
  if (!sel || locked()) return
  const was = sel.a, left = me().wallet.bal - total() + (was > 0 ? cost(sel) : 0), each = cost({...sel, a: 1})
  if (a * each > left) { const most = Math.floor(left / each); return say(most > 0 ? `You can stake up to ${cr(most)}${sel.k === 'e' ? ' each way' : ''} on this bet.` : 'Every credit is staked.') }
  sel.a = a; a > 0 ? bets.set(keyOf(sel), sel) : bets.delete(keyOf(sel)); keep(); try { navigator.vibrate?.(8) } catch {} paintBets(); bringUp(sel.n)
}
function retype(k) {
  if (!sel || sel.k === k) return
  const next = {...sel, k}, left = me().wallet.bal - total() + (sel.a > 0 ? cost(sel) : 0)
  if (cost(next) > left) next.a = Math.floor(left / cost({...next, a: 1}))
  kind = k; sel = next; if (sel.a > 0) bets.set(keyOf(sel), sel); undo = []; keep()
}
// The foot of the screen: a quiet line, then the stake tray for a chosen horse, then the betslip.
function tray() {
  const stake = total(), bal = me().wallet.bal, list = all(), R = runners(), foot = $('actions'), n = list.length
  const placeBtn = btn('confirm', sending ? 'Placing…' : n ? `<span>${n > 1 ? `Place ${n} bets` : 'Place bet'}</span><b>${cr(stake)}</b>` : 'Add a stake', 'buyit', n && !sending ? '' : 'disabled')
  if ($('bal')) $('bal').textContent = cr(bal - stake)
  foot.classList.toggle('open', !!sel)
  if (sel) {
    const b = sel, h = R[b.n - 1], fresh = !trayUp; trayUp = true
    const back = b.k === 'e' ? [['If it wins', full(b, R)], ['If placed', placed(b, R)]] : [['Returns', full(b, R)]]
    foot.innerHTML = `<div class="tray${fresh ? ' rise' : ''}"><div class="picked">${silk(h, false)}<div><b>${b.k === 'f' ? `${esc(h.name)} <i>to beat</i> ${esc(R[b.m - 1].name)}` : esc(h.name)}</b><span>${b.k === 'f' ? 'Straight forecast' : `${KINDS[b.k]} at`} <strong>${priceOf(b, R)}</strong>${b.k === 'e' ? ` · place ${placeOdds(h.odds)}` : ''}</span></div><button type="button" class="x" data-a="done" aria-label="Close stake">${shut}</button></div>
    ${b.k === 'f' ? '' : `<div class="kinds" role="group" aria-label="Bet type">${Object.entries(KINDS).map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === b.k}">${l}</button>`).join('')}</div>`}
    <div class="figures"><button type="button" class="stake${typing ? ' on' : ''}" data-a="keys" aria-expanded="${!!typing}" aria-label="Stake ${b.a}. Type an amount"><span>${b.k === 'e' ? 'Stake each way' : 'Stake'}</span><b class="${b.a ? '' : 'none'}">${cr(b.a)}</b>${b.k === 'e' && b.a ? `<em>${cr(cost(b))} total</em>` : ''}</button>${back.map(([l, v]) => `<div><span>${l}</span><b>${b.a ? cr(v) : '–'}</b></div>`).join('')}</div>
    ${typing ? keypad() : `<div class="adds" role="group" aria-label="Add to stake">${STAKES.map(v => `<button type="button" data-add="${v}" aria-label="Add ${v}" ${v * cost({...b, a: 1}) > bal - stake ? 'disabled' : ''}>+${v}</button>`).join('')}</div>`}
    <div class="tools">${btn('undo', 'Undo', '', undo.length ? '' : 'disabled')}${btn('double', 'Double', '', b.a ? '' : 'disabled')}${btn('clear', 'Clear', '', b.a ? '' : 'disabled')}</div>
    <div class="go">${btn('done', b.a ? 'Add another' : 'Close', 'plain-btn')}${placeBtn}</div></div>`
  } else {
    trayUp = false
    foot.innerHTML = n ? `<div class="go"><button type="button" class="slipbar" data-a="slip"><i>${n}</i><span><b>Betslip</b><small>Returns ${cr(bestReturn(rowsOf(list), R))}</small></span>${chev}</button>${placeBtn}</div>`
      : `<div class="idle"><span>${market === 'forecast' ? pickA ? `<b>${esc(R[pickA - 1].name)} first.</b> Now pick second.` : 'Pick your first and second.' : 'Tap a horse or its price to bet.'}</span>${btn('pass', 'Sit out', 'plain-btn')}</div>`
  }
}
const keypad = () => `<div class="keys" role="group" aria-label="Type a stake">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-key="${n}">${n}</button>`).join('')}<button type="button" data-key="max">Max</button><button type="button" data-key="0">0</button><button type="button" data-key="back" aria-label="Delete">⌫</button></div>`
// Typing a stake. The first key replaces what was there, like tapping into a stake box.
function typed(k) {
  const was = sel?.a ?? 0, each = cost({...sel, a: 1}), left = me().wallet.bal - total() + (was > 0 ? cost(sel) : 0), most = Math.floor(left / each)
  const next = k === 'max' ? most : k === 'back' ? Math.floor(was / 10) : Number((typing === 'new' ? '' : was || '') + k)
  typing = 'on'; setStake(next); if (sel.a !== was) undo.push(was); tray()
}

// ---- Betslip and receipts
function lines(list, {change = false, order = null, cash = 0} = {}) {
  const R = runners()
  return list.map(b => {
    const won = order ? cameIn(b, order) : null, got = won ? won.reduce((n, [id, a]) => n + returned(id, a, R), 0) : 0, h = R[b.n - 1]
    return `<div class="bet${won ? got ? ' won' : ' lost' : ''}">${silk(h, false)}<div><b>${b.k === 'f' ? `${esc(h.name)} to beat ${esc(R[b.m - 1].name)}` : esc(h.name)}</b><span>${b.k === 'f' ? 'Forecast' : KINDS[b.k]} · ${priceOf(b, R)}</span><small>${cr(b.a)}${b.k === 'e' ? ' each way' : ''} staked · ${won ? got ? `returned ${cr(got)}` : cash ? 'would have lost' : 'lost' : `returns ${cr(full(b, R))}`}</small></div>${change ? `<button type="button" data-edit="${keyOf(b)}">Edit</button>${btn('drop-' + keyOf(b), shut, 'x', `aria-label="Remove ${esc(h.name)}"`)}` : won ? `<em>${got ? '✓' : '✕'}</em>` : ''}</div>`
  }).join('')
}
function slipSheet() {
  const list = all(), stake = total()
  if (!list.length) { if ($('sheet').open) $('sheet').close(); return }
  modal(`<header><h2>Betslip</h2>${btn('close', shut, 'x', 'aria-label="Close betslip"')}</header><div class="ticket">${lines(list, {change: true})}</div><div class="sums"><div><span>Total stake</span><b>${cr(stake)}</b></div><div><span>Returns up to</span><b>${cr(bestReturn(rowsOf(list), runners()))}</b></div><div><span>Left over</span><b>${cr(me().wallet.bal - stake)}</b></div></div><p>The most this slip can return from one race, stakes included.</p><div class="go">${btn('wipe', 'Clear slip', 'plain-btn')}${btn('confirm', `<span>Place ${list.length > 1 ? list.length + ' bets' : 'bet'}</span><b>${cr(stake)}</b>`, 'buyit')}</div>`, 'slip')
}
const standings = () => E.ranking(g).map(({p, rank}) => `<div class="row ${p.id === myId ? 'me' : ''}"><b>${rank}</b>${pin(p)}<span class="grow">${named(p)}${p.id === myId ? ' · You' : ''}<span>${E.worth(p) ? status(g, p, now()) : 'Out of credits'}</span></span><b>${cr(E.worth(p))}</b></div>`).join('')
// The runners galloping past Kingswood Park, taken from the 3D course. Used wherever a player is waiting.
const course = (inside = '', cl = '') => `<div class="course ${cl}"><i class="trees"></i><i class="hedge"></i><i class="turf"></i><i class="rail"></i><i class="gallop a"></i><i class="gallop b"></i><i class="gallop c"></i>${inside}</div>`
const watch = (h, p, extra = '') => `<div class="wait">${course()}<div class="words"><h2>${h}</h2><p>${p}</p>${extra}</div></div>`
const grade = () => `<em class="grade g${g.opts.grade}">Grade ${g.opts.grade}</em>`
function opening() {
  const races = Array.from({length: g.opts.rounds}, (_, i) => TYPES[E.typeOf(g.opts, i + 1)]), last = races.length - 1
  return `<div class="wait">${course(`<div class="over"><small>Kingswood Park · ${fixture().going} going</small><h2>${fixture().name}</h2>${grade()}</div>`, 'tall')}
  <div class="opens"><span>Race 1 opens in <b id="opens"></b></span><i><u id="opensbar"></u></i></div></div>
  <ol class="steps"><li><span class="demo price">5/2</span><b>Pick a horse</b><small>Tap its price</small></li><li><span class="demo add">+10</span><b>Set your stake</b><small>Before time’s up</small></li><li><span class="demo ${g.opts.cash ? 'out' : 'tv'}">${g.opts.cash ? 'Cash out' : TV}</span><b>Watch it run</b><small>${g.opts.cash ? 'Hold on, or cash out' : 'On the big screen'}</small></li></ol>
  <h3>Today’s races</h3><div class="programme">${races.map((Y, i) => `<div class="${i ? '' : 'next'}"><b>${i + 1}</b><span>${raceName(Y)}<small>${kindOf(Y).replace(/\d+[FM]/g, x => x.toLowerCase())}</small></span>${i ? i === last ? '<em>Feature</em>' : '' : '<em>Up first</em>'}</div>`).join('')}</div>
  <p class="goal">Everyone starts with ${cr(g.opts.start)} credits. The highest balance after race ${races.length} wins.</p>`
}
const raceHead = () => { const Y = raceType(g); return `<header class="racehead"><small>${raceLine(g)} · Kingswood Park ${grade()}</small><b>${raceName(Y)}</b><span>${kindOf(Y).replace(/\d+[FM]/g, x => x.toLowerCase())} · ${fixture().going} · ${runners().length} runners</span></header>` }

function wallet(s) {
  const p = me(), b = bet(), stake = b?.st === 'in' && ['betting', 'race'].includes(g.phase) ? b.stake : 0, open = ['betting', 'countdown'].includes(s)
  return `<div class="wallet">${pin(p)}<div class="who"><span>${named(p)}</span><b id="bal">${cr(p.wallet.bal)}</b></div>${stake ? `<div class="who"><span>Staked</span><b>${cr(stake)}</b></div>` : ''}${open ? '<div class="clock" role="timer" aria-label="Seconds left to bet"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="ring" cx="22" cy="22" r="19" pathLength="100"/></svg><b></b></div>'  : `<span class="round">Race ${Math.max(1, g.round)} of ${g.opts.rounds}</span>`}${open || g.phase === 'race' ? btn('menu', '•••', '', 'aria-label="Menu"') : ''}</div>`
}
// Cash out: the first tap holds the offer for a moment, the second takes it.
let cashKey = ''
function cashBar() {
  if (g.phase !== 'race' || !$('live')) return
  const b = bet(), t = performance.now(); if (armed && (t >= armed.until || b?.cash || !Live.offerOpen(scene()))) armed = null
  const v = Live.offer(scene()), on = b?.st === 'in' && !b.cash && g.opts.cash, open = Live.offerOpen(scene())
  const key = !on ? b?.cash ? 'out' + b.cash.v : '' : sending ? 'send' : armed ? 'arm' + armed.v : open ? 'v' + v : live0() ? 'soon' : 'shut'
  if (key === cashKey) return
  cashKey = key
  $('actions').innerHTML = !key ? '' : key.startsWith('out') ? `<div class="cashed"><b>Cashed out for ${cr(b.cash.v)}</b><span>Paid when the race is settled.</span></div>`
    : `<button type="button" class="cash${armed ? ' armed' : ''}" data-a="cash" ${sending || !armed && (!open || !v) ? 'disabled' : ''}>${sending ? '<b>Cashing out…</b>' : armed ? `<b>Take ${cr(armed.v)}?</b><span>Tap again to confirm</span>` : open ? v ? `<b>Cash out ${cr(v)}</b><span>${cr(b.stake)} staked</span>` : '<b>No offer</b><span>Nothing of value left to buy back</span>' : key === 'soon' ? '<b>Cash out</b><span>Opens once they’re running</span>' : '<b>Cash out closed</b><span>It’s all on the finish now</span>'}</button>`
}
const live0 = () => now() < g.race.startAt + 9000
const result = () => g.last.order.map((n, i) => `<div class="row">${silk(runners()[n-1], false)}<b class="pos">${nth(i)}</b>${cloth(runners()[n-1])}<span class="grow">${esc(runners()[n - 1].name)}</span><b>${odds(runners()[n - 1].odds)}</b></div>`).join('')
function screen(s) {
  const p = me(), b = bet(), t = now()
  if (s === 'lobby') return [`<div class="wait">${course(`<div class="over"><small>Room code</small><div class="code">${room}</div></div>`, 'tall')}<div class="words"><p>${summary(g)}</p></div></div>
    ${E.tvOn(g, t) ? '' : `<div class="need-tv">${TV.replace('class="tv" ', '')}<span>No TV connected yet. Open Game Night on the big screen, choose TV display, then Race Day, and enter ${room}.</span></div>`}
    <h3 class="count">Players <em>${g.players.length} / 8</em></h3><div class="lineup">${g.players.map(q => `<div>${pin(q)}<span><b>${named(q)}${q === p ? ' · You' : ''}</b><small>${status(g, q, t) === 'Online' ? 'Ready' : status(g, q, t)}</small></span>${host() && q !== p ? btn('remove-' + q.id, shut, 'x', `aria-label="Remove ${named(q)}"`) : ''}</div>`).join('')}</div>
    ${host() ? btn('settings', 'Game settings', 'wide') : '<p style="margin-top:14px">Waiting for the host to start.</p>'}${btn('rules', 'How to play', 'wide')}`,
    host() ? (g.players.length < 2 ? '<p>Share the code with another player.</p>' : !E.tvOn(g, t) ? '<p>Connect a TV to start.</p>' : btn('start', 'Start game', 'primary wide')) : '']
  if (s === 'intro') return [opening(), '']
  if (s === 'betting' || s === 'countdown') {
    if (b?.st === 'open') return [raceHead() + card(), null]
    if (b?.st === 'in') return [`<div class="receipt"><div class="tick"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27 23 35 38 18"/></svg></div><h2>${groups(b.slip).length > 1 ? 'Bets placed' : 'Bet placed'}</h2><p>${raceName(raceType(g))} · ${raceLine(g)}</p><div class="ticket">${lines(groups(b.slip))}</div><div class="sums"><div><span>Staked</span><b>${cr(b.stake)}</b></div><div><span>Returns up to</span><b>${cr(bestReturn(b.slip, runners()))}</b></div></div></div>
    <h3>Who’s ready <em>${E.readyCount(g).join(' of ')}</em></h3><div class="readies">${E.contenders(g).filter(q => g.bets[q.id]).map(q => `<div class="${g.bets[q.id].st === 'open' ? '' : 'yes'}">${pin(q)}<span>${named(q)}</span><small>${{open: 'Choosing', in: 'Bets in', pass: 'Sitting out', away: 'Away'}[g.bets[q.id].st] ?? ''}</small></div>`).join('')}</div>`, btn('cancel', 'Change my bets', 'wide')]
    if (b?.st === 'pass') return [watch('Sitting this one out', 'No credits staked on this race. Watch it on the TV.'), btn('unpass', 'Place bets after all', 'wide')]
    return [E.worth(p) ? watch('You’re in the next race', 'Your racecard opens when this race finishes.') : watch('Out of credits', 'You can still watch the racing and follow the standings.') + '<h3>Standings</h3>' + standings(), '']
  }
  if (s === 'locked' || s === 'racing') { cashKey = '?'; return [raceHead() + Live.html(scene()), ''] }
  if (s === 'skipped') return [watch('No bets on this race', 'Nobody staked anything, so the race was not run. Nothing was charged.'), '']
  if (['reveal', 'winnings', 'standings'].includes(s)) {
    const r = g.last.rows.find(r => r.id === myId), w = runners()[g.last.order[0] - 1], mine = groups(b?.slip ?? [])
    const missed = r?.cash ? mine.reduce((n, x) => n + cameIn(x, g.last.order).reduce((q, [id, a]) => q + returned(id, a, runners()), 0), 0) : 0
    return [`<div class="hero ${r?.net > 0 ? 'good' : ''}"><small>Race ${g.last.n} winner</small><div class="won">${silk(w)}</div><h2>${esc(w.name)}</h2><p>Number ${w.number} · ${odds(w.odds)}</p>${r?.stake ? `<h2 class="big ${r.net > 0 ? 'up' : r.net < 0 ? 'down' : ''}">${signed(r.net)}</h2><p>${r.cash ? missed > r.cash ? `You cashed out for ${cr(r.cash)}. Holding on would have returned ${cr(missed)}.` : `Good call. You cashed out for ${cr(r.cash)}${missed ? `, and holding on would have returned only ${cr(missed)}` : ', and the bets lost'}.` : r.net > 0 ? 'You won on this race.' : r.net === 0 ? 'You broke even.' : r.gross ? 'Some of your bets came in.' : 'No luck this time.'}</p>` : '<p>You had no bets on this race.</p>'}</div>
    ${r?.stake ? `<div class="sums"><div><span>Staked</span><b>${cr(r.stake)}</b></div><div><span>Returned</span><b>${cr(r.gross)}</b></div><div><span>Balance</span><b>${cr(r.bal)}</b></div></div><div class="ticket">${lines(mine, {order: g.last.order, cash: r.cash})}</div>` : ''}<h3>Official result · Race ${g.last.n}</h3>${result()}<h3>Standings</h3>${standings()}`, '']
  }
  if (s === 'hold') { const [h, q] = rejoin[g.hold]; return [watch(h, g.hold === 'paused' && host() ? 'Resume when everyone is ready.' : q) + '<h3>Standings</h3>' + standings(), g.hold === 'paused' && host() ? btn('resume', 'Resume', 'primary wide') : ''] }
  const list = E.ranking(g), top = list.filter(x => x.rank === 1), mine = list.find(x => x.p.id === myId)
  return [`<div class="hero good"><div style="width:62px;margin:auto">${crown}</div><small>${top.length > 1 ? 'Joint winners' : 'Winner'}</small><h2>${top.map(x => named(x.p)).join(' &amp; ')}</h2><p>${cr(E.worth(top[0].p))} credits${mine && mine.rank > 1 ? ` · You finished ${nth(mine.rank - 1)}` : ''}</p></div><h3>Final standings</h3>${standings()}<h3>Match awards</h3><div class="awards">${E.awards(g).map(a => `<div><small>${a.name}</small><strong>${a.winners.map(named).join(', ') || '—'}</strong><span>${a.value}</span></div>`).join('')}</div>`,
    practice ? btn('practice', 'New practice game', 'primary wide') : host() ? `<div class="go">${btn('lobby', 'Back to lobby')}${btn('start', 'Play again', 'primary')}</div>${E.tvOn(g, t) ? '' : '<p>Connect the TV to play again.</p>'}` : '<p>Waiting for the host.</p>']
}

// Lay the racecard out again, for a new market or order.
function deal() { $('panel').innerHTML = raceHead() + card(); paintBets() }
function paint() {
  if (!g || !me()) return
  const t = now(), s = E.stage(g, t)
  if (s !== 'lobby' && !me().wallet) return
  const wait = ['betting', 'countdown'].includes(s), st = bet()?.st
  if (g.sid) syncSlip()
  // Redraw only when something on this phone's screen changes, so the card never jumps mid-tap.
  const online = g.players.map(p => status(g, p, t))
  const key = JSON.stringify(wait && st === 'open' ? [g.sid, g.round, 'open'] : wait ? [g.sid, g.round, st, g.rev] : g.phase === 'race' ? [g.sid, g.round, 'race', g.race.startAt, g.race.order] : [room, g.sid, g.rev, ['winnings', 'standings'].includes(s) ? 'reveal' : s, online, E.tvOn(g, t)])
  if (key !== drawn) {
    drawn = key
    const [html, foot] = screen(s), top = [g.sid, g.round, g.phase, st].join()
    $('phone').classList.toggle('betting', wait && st === 'open'); $('phone').classList.toggle('racing', g.phase === 'race'); $('phone').classList.toggle('inrace', wait || g.phase === 'race'); document.querySelector('meta[name=theme-color]').content = wait || g.phase === 'race' ? '#0b43ba' : '#0a1531'; $('phone').classList.toggle('waiting', s === 'intro'); $('scores').hidden = s === 'lobby' || s === 'intro' || s === 'end'
    $('dock').hidden = s === 'lobby' || s === 'intro'; $('dock').innerHTML = $('dock').hidden ? '' : wallet(s)
    $('panel').innerHTML = html
    if (foot === null) paintBets(); else $('actions').innerHTML = foot
    if (seen !== top) { seen = top; scrollTo(0, 0); if ($('sheet').open && ['betting', 'race', 'end'].includes(g.phase)) $('sheet').close() }
  }
  if (g.phase === 'race' && $('live')) { Live.update(scene()); cashBar() }
  if (s === 'intro' && $('opens')) { const left = Math.max(0, g.deadline - t); $('opens').textContent = Math.max(1, Math.ceil(left / 1000)); $('opensbar').style.width = Math.min(100, 100 - left / E.TIME.intro * 100) + '%' }
  const c = $('dock').querySelector('.clock')
  if (c) { const left = Math.max(0, g.deadline - t); c.querySelector('b').textContent = Math.ceil(left / 1000); c.style.setProperty('--left', left / g.opts.secs / 10); c.classList.toggle('hot', s === 'countdown') }
}

const past = () => [...g.history].reverse().map(([n, type, ...top]) => { const f = E.cardOf(g, n); return `<div class="row"><span class="grow">Race ${n} · ${esc(f[top[0] - 1].name)}<span>2nd ${esc(f[top[1] - 1].name)} · 3rd ${esc(f[top[2] - 1].name)}</span></span><b>${odds(f[top[0] - 1].odds)}</b></div>` }).join('')
function menu() {
  const on = E.playing(g)
  modal(`<h2>Game menu</h2><p>${practice ? 'Offline practice' : 'Room ' + room + ' · ' + g.players.length + ' players'}</p>${btn('rules', 'How to play')}${g.sid ? btn('scores', 'Standings') + btn('history', 'Results') : ''}
  ${host() && on ? '<h3>Host controls</h3>' + (g.paused ? btn('resume', 'Resume') : btn('pause', 'Pause after this race')) + btn('finish', 'End game') : ''}${host() && !practice && g.players.length > 1 ? btn('players', 'Change host') : ''}
  <p>${practice ? '' : 'Rejoin with the same phone, browser and code. Your credits and confirmed bets are kept.'}</p>${btn('leave', practice ? 'Leave practice' : 'Leave room')}`)
}
function settings() {
  const pick = (id, name, list, v, f = cr) => `<label for="${id}">${name}</label><select id="${id}">${list.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${f(n)}</option>`).join('')}</select>`
  modal(`<h2>Game settings</h2><fieldset class="grades"><legend>Quality of the racing</legend><div>${E.CHOICES.grade.map(n => `<button type="button" data-grade="${n}" aria-pressed="${n === g.opts.grade}" class="g${n}"><small>Grade</small>${n}</button>`).join('')}</div><p id="gradesay"></p></fieldset>
  <div class="pairs"><div>${pick('cardtype', 'Race programme', E.CHOICES.card, g.opts.card, k => E.CARDS[k])}</div><div>${pick('rounds', 'Races', E.CHOICES.rounds, g.opts.rounds)}</div><div>${pick('secs', 'Time to bet', E.CHOICES.secs, g.opts.secs, n => n + ' seconds')}</div><div>${pick('start', 'Starting credits', E.CHOICES.start, g.opts.start)}</div></div><label for="cashopt">Cash out during races</label><select id="cashopt"><option value="1" ${g.opts.cash ? 'selected' : ''}>On</option><option value="" ${g.opts.cash ? '' : 'selected'}>Off</option></select><p id="howlong"></p><p>Betting closes early when everyone is ready. Credits are fictional.</p>${btn('save', 'Save settings', 'primary wide')}`, 'settings')
  $('body').onchange = () => { if ($('howlong')) $('howlong').textContent = 'About ' + E.minutes(chosen()) + ' minutes. ' + E.programme(chosen()) }
  $('body').onchange(); setGrade(g.opts.grade)
}
// Grade 1 to 5, with a taste of the form each one brings.
function setGrade(n) {
  for (const b of $('body').querySelectorAll('[data-grade]')) b.setAttribute('aria-pressed', +b.dataset.grade === n)
  $('gradesay').innerHTML = `${GRADES[n].say}<span class="lastfive"><span>Typical form</span>${[...GRADES[n].form].map(x => `<b class="${x === '1' ? 'one' : '23'.includes(x) ? 'near' : ''}">${x}</b>`).join('')}</span>`
}
const chosen = () => ({start: +$('start').value, rounds: +$('rounds').value, secs: +$('secs').value, card: $('cardtype').value, cash: !!$('cashopt').value, grade: +$('body').querySelector('[data-grade][aria-pressed=true]').dataset.grade})
async function handle(a) {
  const cut = a.indexOf('-'), act = cut < 0 ? a : a.slice(0, cut), v = cut < 0 ? '' : a.slice(cut + 1)
  // Racecard controls are local and instant.
  if (a === 'close') return $('sheet').close()
  if (a === 'rules') return rules()
  if (act === 'token') { token = +v; for (const [i, b] of document.querySelectorAll('.tokens button').entries()) { b.classList.toggle('on', i === token); b.setAttribute('aria-pressed', i === token) } return }
  if (g) {
    if (a === 'menu') return menu()
    if (a === 'scores') return modal('<h2>Standings</h2>' + standings())
    if (a === 'settings') return settings()
    if (a === 'slip') return slipSheet()
    if (a === 'history') return modal('<h2>Results</h2>' + (past() || '<p>No races yet.</p>'))
    if (a === 'players') return modal('<h2>Change host</h2>' + g.players.filter(p => p.id !== myId).map(p => `<div class="row">${pin(p)}<span class="grow">${named(p)}<span>${status(g, p, now())}</span></span>${E.connected(p, now()) ? btn('handover-' + p.id, 'Make host') : ''}</div>`).join(''))
    if (bet()?.st === 'open' && !sending) {
      if (a === 'done') return done()
      if (a === 'keys') { typing = typing ? '' : 'new'; tray(); return bringUp(sel.n) }
      if (a === 'sort') { sort = sort === 'price' ? 'number' : 'price'; return deal() }
      if (a === 'undo') { if (undo.length) setStake(undo.pop()); return }
      if (a === 'clear') { undo.push(sel?.a ?? 0); return setStake(0) }
      if (a === 'double') { const was = sel?.a ?? 0; setStake(was * 2); if (sel?.a !== was) undo.push(was), tray(); return }
      if (act === 'drop') { bets.delete(v); if (sel && keyOf(sel) === v) sel = null; keep(); paintBets(); return slipSheet() }
      if (a === 'wipe') { bets.clear(); sel = null; keep(); $('sheet').close(); return paintBets() }
    }
    if (a === 'cash') {
      if (sending) return
      if (!Live.offerOpen(scene()) || (armed && performance.now() >= armed.until)) {
        armed = null
        return cashBar()
      }
      if (!armed) { const v = Live.offer(scene()); if (v) armed = {v, until: performance.now() + 3200}; return cashBar() }
      const offer = armed.v; sending = true; cashBar()
      try { await line().send('cashout', {...here(), offer}) } catch (e) { say(e.message) } finally { sending = false; armed = null; if (g) cashBar() }
      return
    }
  }
  if (busy) return
  busy = true
  try {
    if (a === 'practice') { practice?.close(); drawn = seen = ''; $('sheet').close(); practice = createPractice({me: myId, name: $('name')?.value.trim() || load('name') || 'You', opts: {rounds: 3, secs: 60, card: 'mixed'}, onRoom: accept}); return }
    if (a === 'join' || a === 'create') {
      const name = $('name').value.trim(); E.need(name, 'Enter your name.'); store('name', name)
      a === 'create' ? await client.create(name, token) : await client.enter($('roomcode').value, name, token); return
    }
    if (!g) return
    if (a === 'leave') { if (!practice && !confirm(E.playing(g) ? 'Leave the room? Your seat and credits are kept if you come back.' : 'Leave this room?')) return; $('sheet').close(); if (practice) leave(); else { await client.send('leave'); client.close() } return }
    if (a === 'confirm') {
      const rows = rowsOf(all()); if (!rows.length) return
      op ||= E.uid(); sending = true; sel = null; typing = ''; pickA = pickB = 0; paintBets()
      try { await line().send('bet', {...here(), op, slip: rows}) } finally { sending = false; if (bet()?.st === 'open') paintBets() }
      if ($('sheet').open) $('sheet').close()
      return
    }
    if (['pass', 'unpass', 'cancel'].includes(a)) { await line().send(a, here()); return }
    if (a === 'finish' && !confirm(g.phase === 'betting' ? 'End the game now? Stakes for this race are returned.' : 'End the game and show the final standings?')) return
    if (act === 'remove' && !confirm('Remove this player from the lobby?')) return
    if (a === 'save') await line().send('setup', chosen())
    else await line().send(act, v)
    $('sheet').close()
  } catch (e) { say(e.name === 'AbortError' || e instanceof TypeError ? 'Connection interrupted. Try again.' : e.message) }
  finally { busy = false }
}
$('sheet').addEventListener('click', e => { if (e.target === $('sheet') && $('sheet').className === 'slip') $('sheet').close() })
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-a]')
  if (!b || b.disabled) return
  if (b.dataset.a) { e.preventDefault(); return handle(b.dataset.a) }
  const d = b.dataset
  if (d.key) return typed(d.key)
  if (d.add) { const was = sel?.a ?? 0; setStake(was + +d.add); if (sel && sel.a !== was) { undo.push(was); tray() } return }
  if (d.grade) return setGrade(+d.grade)
  if (d.kind) { retype(d.kind); return paintBets() }
  if (d.market) { market = d.market; sel = null; pickA = pickB = 0; return deal() }
  if (d.more) { more = more === +d.more ? 0 : +d.more; return paintBets() }
  if (d.quick) return choose({k: d.quick[0], n: +d.quick[1], set: true})
  if (d.fc) return pickFc(+d.fc[0], +d.fc[1])
  if (d.edit) { const e = bets.get(d.edit); if (!e) return; if ($('sheet').open) $('sheet').close(); const m = e.k === 'f' ? 'forecast' : 'card'; if (m !== market) { market = m; deal() } choose(e); if (e.k === 'f') { pickA = e.n; pickB = e.m; paintBets() } return }
  if (d.pick) return pick(+d.pick)
})
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint() })
setInterval(paint, 250)
entry(); client.resume()
