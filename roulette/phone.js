// Phone page: join, bet and follow your credits. The TV shows the wheel.
import * as E from './engine.js'
import {createClient, load, store, tabStore, tabLoad, myId} from './net.js'
import {createPractice} from './practice.js'
import {createWheel} from './wheel.js'
import {SPOTS, colourOf, stakeOf, payout} from './table.js'
import {disc, placeOf, snap, rackFor, tableView, quickView, numberPad, outcomes, outlook, map} from './felt.js'
import {cover} from './cover.js'
import {crown} from './shared.js'
import {$, cr, signed, num, ball, describe, btn, title, named, status, summary, roundLine, rejoin, say, network, modal, rules, esc, pin, symbols, colour} from './ui.js'

const live = location.protocol.startsWith('http') && !globalThis.ROULETTE_PREVIEW
const TV = '<svg class="tv" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4H22V17H2ZM8 21H16M12 17V21" stroke-linejoin="round" stroke-linecap="round"/></svg>'
let g = null, room = '', client, practice = null, wheel = null, busy = false, token = 0, drawn = '', seen = ''
let slip = new Map(), undo = [], chip = 10, slipKey = '', op = '', sending = false, dropped = ''
// How this person likes to bet. Kept on this phone.
let view = load('view') === 'table' ? 'table' : 'quick', open = false, buzzing = load('buzz') !== 'off'

client = createClient({tv: false, onRoom: accept, onNetwork: network, onClosed(why) { leave(); if (why) say(why) }})
const line = () => practice ?? client, now = () => line().now()
const me = () => E.seatOf(g, myId), host = () => g.host === myId, bet = () => g.bets[myId]
const total = () => stakeOf([...slip]), here = () => ({sid: g.sid, n: g.round})

function entry() {
  const old = new URLSearchParams(location.search).get('room')?.toUpperCase() || load('room')
  document.body.className = 'entry'; $('entry').hidden = false; $('phone').hidden = true
  if (globalThis.ROULETTE_PREVIEW) { $('entry').innerHTML = `<small>Game Night · Phone preview</small>${title}${cover}<p>Play five rounds against the computer with fictional credits. You have a minute to bet each round. In a real game the wheel is on the TV.</p>${btn('practice', 'Start', 'primary')}${btn('rules', 'How to play', 'wide')}<p>Nothing connects to your website.</p>`; return }
  $('entry').innerHTML = `<small>Game Night · European table</small>${title}${cover}
  <p>Place your bets on your phone and watch the wheel on the TV. Most credits after the last spin wins.</p>
  <div class="need-tv">${TV.replace('class="tv" ', '')}<span>Needs a TV or shared screen. Open Game Night there and choose Roulette under TV display.</span></div>
  ${live ? `<form id="join"><label for="name">Your name</label><input id="name" autocomplete="nickname" maxlength="14" value="${esc(load('name'))}" placeholder="Enter a name"><label>Choose your avatar</label><div class="tokens">${symbols.map((v, n) => `<button type="button" data-a="token-${n}" aria-label="${v}" aria-pressed="${n === token}" class="${n === token ? 'on' : ''}" style="--p:${colour[n]}">${pin({token: n})}<span>${v}</span></button>`).join('')}</div>
  <label for="roomcode">Room code from the TV</label><input id="roomcode" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD" value="${esc(old)}">${btn('join', 'Join the game', 'primary')}${btn('create', 'Host from this phone', 'wide')}</form>` : '<p>Offline preview · Live play requires the hosted website.</p>'}
  <a href="roulette-tv.html">Open on a shared screen ↗</a>${btn('practice', 'Practise against the computer', 'wide')}${btn('rules', 'How to play', 'wide')}
  <p>2–8 players · Fictional credits only</p><a href="index.html">← Game Night</a>`
  if ($('join')) $('join').onsubmit = e => { e.preventDefault(); handle('join') }
}
function leave() { document.documentElement.classList.remove('still'); wheel?.destroy(); wheel = null; practice?.close(); practice = null; g = null; drawn = seen = ''; entry() }
// Fetched ahead, so the wheel is already turning when the waiting screen opens.
const ready = new Image()
function accept(next, code) {
  if (!ready.src) ready.src = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'roulette/wheel-still.webp' : 'roulette/wheel-spin.webp'
  g = next; room = code
  document.body.className = ''; $('entry').hidden = true; $('phone').hidden = false
  paint()
}
// Unconfirmed chips survive a refresh, but only for the same round of the same match.
function syncSlip() {
  const k = g.sid + '/' + g.round
  if (slipKey === k) return
  slipKey = k; undo = []; op = ''; open = false
  const saved = tabLoad('draft')
  slip = new Map(saved?.k === k ? saved.slip.filter(([id, a]) => SPOTS.has(id) && a > 0) : [])
}
function edit(next, spot = '') {
  undo.push([...slip]); if (undo.length > 60) undo.shift()
  slip = new Map(next); dropped = spot; op = ''; tabStore('draft', {k: slipKey, slip: [...slip]}); paintBets()
}
function place(id) {
  if (bet()?.st !== 'open' || sending) return
  const left = me().wallet.bal - total()
  if (left <= 0) { paintBets(); return say('Every credit is on the table.') }
  if (chip > left) { paintBets(); return say(`Only ${cr(left)} left to stake. Choose a smaller chip.`) }
  buzz()
  edit(new Map(slip).set(id, (slip.get(id) || 0) + chip), id)
}
// A light tap you can feel. Android vibrates; iPhones have no vibration for websites, so a hidden switch gives its click where Safari allows it.
let click
function buzz(ms = 9) {
  if (!buzzing) return
  try {
    if (navigator.vibrate) return navigator.vibrate(ms)
    if (!click) { click = document.createElement('label'); click.setAttribute('aria-hidden', 'true'); click.style.cssText = 'position:fixed;left:-99px;width:1px;height:1px;overflow:hidden'; click.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(click) }
    click.click()
  } catch {}
}
// ---- Rounds this phone has played, so any of them can be looked back on.
const rounds = () => { const r = tabLoad('rounds'); return r?.sid === g.sid ? r.list : [] }
let kept = ''
function keep() {
  const b = bet(), done = g.phase === 'results' && g.last?.n === g.round && g.last.result >= 0, k = [g.sid, g.round, g.phase, b?.st].join()
  if (b?.st !== 'in' || !['spin', 'results'].includes(g.phase) || kept === k) return
  kept = k; const list = rounds().filter(x => x.n !== g.round).slice(-39), row = done ? g.last.rows.find(r => r.id === myId) : null
  tabStore('rounds', {sid: g.sid, list: [...list, {n: g.round, slip: b.slip, stake: b.stake, bal: row?.bal}]})
}
function pastLine() {
  const h = g.history.slice(-10).reverse()
  return h.length ? `<button type="button" class="past" data-a="history" aria-label="Previous results">${h.map(([, r]) => num(r)).join('')}<em>Look back</em></button>` : ''
}
const where = s => { const [u, v] = placeOf(s); return `--x:${u / 3};--y:${v / 14}` }
function paintBets() {
  const T = $('table'); if (!T) return
  for (const el of T.querySelectorAll('.chip')) el.remove()
  for (const b of T.querySelectorAll('[data-spot],[data-n]')) {
    const id = b.dataset.spot ?? 'n' + b.dataset.n, a = slip.get(id) || 0
    if (a) b.insertAdjacentHTML('beforeend', disc(a, '', dropped === id ? 'new' : ''))
    b.setAttribute('aria-label', SPOTS.get(id).label + (b.dataset.n ? ' ' + colourOf(+b.dataset.n) : '') + (a ? ', ' + a + ' staked' : ''))
  }
  const inside = [...slip].filter(([id]) => ['split', 'street', 'corner', 'line'].includes(SPOTS.get(id).type))
  if ($('spots')) $('spots').innerHTML = inside.map(([id, a]) => disc(a, where(SPOTS.get(id)), dropped === id ? 'new' : '')).join('')
  // Quick bets shows chips on numbers and combinations too, so nothing on the slip is out of sight.
  if ($('picked')) { const singles = [...slip].filter(([id]) => SPOTS.get(id).type === 'straight'), rest = inside.length; $('picked').innerHTML = singles.slice(0, 4).map(([id]) => num(+id.slice(1))).join('') + (singles.length > 4 ? `<em>+${singles.length - 4}</em>` : '') + (rest ? `<em>${rest} on the table</em>` : '') }
  dropped = ''
  light()
  dockBets()
}
// Outline the numbers a bet covers. dim darkens the rest, while a chip is being dragged.
function light(spot, dim = false) {
  const T = $('table'); if (!T) return
  const lit = new Set(spot?.nums); T.classList.toggle('aiming', dim)
  for (const b of T.querySelectorAll('[data-n]')) b.classList.toggle('lit', lit.has(+b.dataset.n))
}
function dockBets() {
  const bal = me().wallet.bal, rack = rackFor(bal), rows = [...slip], o = outcomes(rows), stake = o.stake, last = tabLoad('last'), again = last?.sid === g.sid && last.slip.length
  if (!rack.some(([v]) => v === chip)) chip = rack[0][0]
  const hint = view === 'quick' ? 'Pick a chip, then tap a bet.' : 'Tap a number, or the lines between them.'
  const top = stake ? `<button type="button" class="slipbar" data-a="slip" aria-expanded="${open}" aria-controls="slip"><span><b id="stake">${cr(stake)}</b> · ${rows.length} ${rows.length === 1 ? 'bet' : 'bets'}</span><span class="${o.profit > 0 ? 'up' : 'down'}"><em>Best result </em>${signed(o.profit)}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 12.5l6-6 6 6"/></svg></button>`
    : `<div class="hint"><span>${hint}</span><b id="stake" hidden>0</b></div>`
  const drawer = open && stake ? `<div class="drawer" id="slip"><div class="sheet-rows">${rows.map(([id, a]) => { const s = SPOTS.get(id); return `<div class="row"><span class="grow">${s.label}<span>Returns ${cr(a * s.pays)} if it wins</span></span>${btn('less-' + id, '−', 'step', `aria-label="Take ${chip} off ${s.label}"`)}<b>${cr(a)}</b>${btn('more-' + id, '+', 'step', `aria-label="Add ${chip} to ${s.label}" ${chip > bal - stake ? 'disabled' : ''}`)}</div>` }).join('')}</div>${sums(o)}<p>${outlook(o)}. ${rows.length > 1 ? 'Best result adds up every bet that wins on the same number.' : ''}</p></div>` : ''
  const at = $('actions').querySelector('.sheet-rows')?.scrollTop ?? 0
  $('actions').innerHTML = `${drawer}${top}<div class="chips" role="group" aria-label="Chip value">${rack.map(([v]) => `<button type="button" data-chip="${v}" aria-pressed="${v === chip}" aria-label="${v} credit chip" ${v > bal ? 'disabled' : ''}>${disc(v)}</button>`).join('')}</div>
  <div class="go">${tool('undo', 'Undo', 'M8 5L4 9l4 4M4.5 9H12a4.5 4.5 0 010 9H8', undo.length)}${tool('clear', 'Clear', 'M5 7h12M9 7V5h4v2M7 7l.7 11h6.600L15 7', stake)}${tool('repeat', 'Repeat', 'M5 11a6 6 0 0110.500-4M17 4v4h-4M17 11a6 6 0 01-10.500 4M5 18v-4h4', again)}${tool('double', 'Double', null, stake)}${stake ? btn('confirm', sending ? 'Sending…' : 'Confirm', 'primary', sending ? 'disabled' : '') : btn('pass', 'Sit out', 'sit', sending ? 'disabled' : '')}</div>`
  const list = $('actions').querySelector('.sheet-rows'); if (list) list.scrollTop = at
  if ($('bal')) $('bal').textContent = cr(bal - stake)
}
const tool = (a, label, path, on) => `<button type="button" class="tool" data-a="${a}" ${on ? '' : 'disabled'}>${path ? `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="${path}"/></svg>` : '<i>×2</i>'}<span>${label}</span></button>`
const sums = o => `<div class="sums"><div><span>Total stake</span><b>${cr(o.stake)}</b></div><div><span>Best return</span><b>${cr(o.best)}</b></div><div><span>Best profit</span><b class="${o.profit > 0 ? 'up' : 'down'}">${signed(o.profit)}</b></div></div>`
// Winning bets first once the number is known.
const slipRows = (rows, result) => (result === undefined ? rows : [...rows].sort((a, b) => payout([b], result) - payout([a], result))).map(([id, a]) => { const s = SPOTS.get(id), won = result !== undefined && s.nums.includes(result); return `<div class="row ${won ? 'won' : result === undefined ? '' : 'lost'}"><span class="grow">${s.label}<span>${cr(a)} staked</span></span><b class="${won ? 'up' : ''}">${result === undefined ? `<small class="quiet">returns</small> ${cr(a * s.pays)}` : won ? '+' + cr(a * s.pays - a) : '−' + cr(a)}</b></div>` }).join('')
const mySlip = b => `${sums(outcomes(b.slip))}<h3>What each number does for you</h3>${map(b.slip)}<h3>Your bets</h3>${slipRows(b.slip)}`
// ---- Looking back
function history() {
  const mine = new Map(rounds().map(r => [r.n, r]))
  modal('<h2>Results</h2>' + ([...g.history].reverse().map(([n, r]) => { const m = mine.get(n), net = m && payout(m.slip, r) - m.stake; return `<button type="button" class="row look" data-a="round-${n}">${num(r)}<span class="grow">Round ${n}<span>${describe(r)}</span></span><b class="${net > 0 ? 'up' : net < 0 ? 'down' : ''}">${m ? signed(net) : 'No bets'}</b><span aria-hidden="true">›</span></button>` }).join('') || '<p>No spins yet.</p>'))
}
function lookBack(n) {
  const hit = g.history.find(([k]) => k === n), m = rounds().find(r => r.n === n); if (!hit) return
  const r = hit[1], gross = m ? payout(m.slip, r) : 0
  modal(`<small>Round ${n}</small><div class="landing">${ball(r)}<div><h2>${describe(r)}</h2>${m ? `<p class="${gross > m.stake ? 'up' : gross < m.stake ? 'down' : ''}">${signed(gross - m.stake)} for you</p>` : '<p>You had no bets on this phone.</p>'}</div></div>${m ? `<div class="sums"><div><span>Staked</span><b>${cr(m.stake)}</b></div><div><span>Returned</span><b>${cr(gross)}</b></div><div><span>Balance after</span><b>${m.bal === undefined ? '—' : cr(m.bal)}</b></div></div>${map(m.slip, r)}<h3>Your bets</h3>${slipRows(m.slip, r)}` : ''}${btn('history', 'All results')}`)
}
const standings = () => E.ranking(g).map(({p, rank}) => `<div class="row ${p.id === myId ? 'me' : ''}"><b>${rank}</b>${pin(p)}<span class="grow">${named(p)}${p.id === myId ? ' · You' : ''}<span>${E.worth(p) ? status(g, p, now()) : 'Out of credits'}</span></span><b>${cr(E.worth(p))}</b></div>`).join('')
// The 3D wheel from the TV, spinning. Used wherever a player is waiting. A still picture for anyone who prefers less motion.
const spinning = (inside = '', cl = '') => `<div class="scene ${cl}"><picture><source media="(prefers-reduced-motion: reduce)" srcset="roulette/wheel-still.webp"><img src="roulette/${cl === 'still' ? 'wheel-still' : 'wheel-spin'}.webp" alt="" width="760" height="480"></picture>${inside}</div>`
const watch = (h, p, cl = '') => `<div class="wait">${spinning('', cl)}<div class="words"><h2>${h}</h2><p>${p}</p></div></div>`
function opening() {
  const rack = rackFor(g.opts.start), pays = [[36, 'Single number', 'Tap the middle of a square'], [18, 'Split', 'Tap the line between two numbers'], [9, 'Corner', 'Tap where four numbers meet'], [12, 'Street', 'Tap the left edge of a row'], [2, 'Red, black, odd or even', 'Tap the boxes at the side']]
  return `<div class="wait">${spinning(`<div class="over"><small>European table · Single zero</small><h2>Tonight’s table</h2><em class="rounds">${g.opts.rounds} rounds</em></div>`, 'tall')}
  <div class="opens"><span>Betting opens in <b id="opens"></b></span><i><u id="opensbar"></u></i></div></div>
  <ol class="steps"><li><span class="demo">${disc(25)}</span><b>Pick a chip</b><small>${cr(rack[0][0])} up to ${cr(rack.at(-1)[0])}</small></li><li><span class="demo cells"><i class="red">16</i><i>17</i>${disc(25)}</span><b>Tap the table</b><small>Numbers or lines</small></li><li><span class="demo ok">Confirm</span><b>Lock it in</b><small>Before time’s up</small></li></ol>
  <h3>What a winning chip returns</h3><div class="pays">${pays.map(([x, name, how], i) => `<div class="${i ? '' : 'next'}"><b>${x}×</b><span>${name}<small>${how}</small></span>${i ? '' : '<em>Top prize</em>'}</div>`).join('')}</div>
  <p class="goal">Everyone starts with ${cr(g.opts.start)} credits. The highest balance after round ${g.opts.rounds} wins.</p>`
}

function wallet(s) {
  const p = me(), b = bet(), stake = b?.st === 'in' && ['betting', 'spin'].includes(g.phase) ? b.stake : 0, menu = btn('menu', '•••', 'dots', 'aria-label="Menu"')
  const clock = ['betting', 'countdown'].includes(s) ? '<div class="clock" role="timer" aria-label="Seconds left to bet"></div>' : ''
  if (clock && b?.st === 'open') return `<div class="wallet"><div class="who"><span>${roundLine(g)}</span><b id="bal" aria-label="Credits left">${cr(p.wallet.bal)}</b></div><div class="views" role="group" aria-label="How to bet"><button type="button" data-view="table" aria-pressed="${view === 'table'}">Table</button><button type="button" data-view="quick" aria-pressed="${view === 'quick'}">Quick</button></div>${clock}${menu}</div>`
  return `<div class="wallet">${pin(p)}<div class="who"><span>${named(p)} · ${roundLine(g)}</span><b id="bal">${cr(p.wallet.bal)}</b></div>${stake ? `<div class="staked"><span>Staked</span><b>${cr(stake)}</b></div>` : ''}${clock}${menu}</div>`
}
function screen(s) {
  const p = me(), b = bet(), t = now()
  if (s === 'lobby') return [`<div class="hero"><small>Room code</small><div class="code">${room}</div><p>${summary(g)}</p></div>
    ${E.tvOn(g, t) ? '' : `<div class="need-tv">${TV.replace('class="tv" ', '')}<span>No TV connected yet. Open Game Night on the big screen, choose TV display, then Roulette, and enter ${room}.</span></div>`}
    ${g.players.map(q => `<div class="row">${pin(q)}<span class="grow">${named(q)}${q === p ? ' · You' : ''}<span>${status(g, q, t)}</span></span>${host() && q !== p ? btn('remove-' + q.id, 'Remove') : ''}</div>`).join('')}
    ${host() ? btn('settings', 'Game settings', 'wide') : '<p style="margin-top:14px">Waiting for the host to start.</p>'}${btn('rules', 'How to play', 'wide')}`,
    host() ? (g.players.length < 2 ? '<p>Share the code with another player.</p>' : !E.tvOn(g, t) ? '<p>Connect a TV to start.</p>' : btn('start', 'Start game', 'primary wide')) : '']
  if (s === 'intro') return [opening(), '']
  if (s === 'betting' || s === 'countdown') {
    if (b?.st === 'open') return [(view === 'quick' ? quickView() : tableView()) + pastLine(), null]
    if (b?.st === 'in') { const [ready, all] = E.readyCount(g); return [`<div class="hero slim good"><div class="tick" aria-hidden="true"></div><div><h2>Bets confirmed</h2><p>${ready < all ? `Waiting for ${all - ready} more ${all - ready === 1 ? 'player' : 'players'}.` : 'Everyone is ready.'} Then look up at the TV.</p></div></div>${mySlip(b)}`, btn('cancel', 'Change my bets', 'wide')] }
    if (b?.st === 'pass') return [watch('Sitting this one out', 'No credits staked this round. Watch the wheel on the TV.'), btn('unpass', 'Place bets after all', 'wide')]
    return [E.worth(p) ? watch('You’re in next round', 'Your table opens when this spin finishes.') : watch('Out of credits', 'You can still watch the wheel and follow the standings.') + '<h3>Standings</h3>' + standings(), '']
  }
  if (s === 'locked' || s === 'spinning') return [(practice ? '<div class="practice" id="wheel"></div>' : `<div class="hero slim">${TV}<div><h2>${s === 'locked' ? 'No more bets' : 'Eyes on the TV'}</h2><p>${b?.st === 'in' ? 'Your bets are safe.' : b?.st === 'late' ? 'Time ran out, so no bets were placed. Nothing was charged.' : 'You have no bets on this spin.'}</p></div></div>`) + (b?.st === 'in' ? mySlip(b) : practice ? '<p>No bets this round.</p>' : '<h3>Standings</h3>' + standings()), '']
  if (s === 'skipped') return [watch('No bets this round', 'Nobody staked anything, so the wheel stays still. Nothing was charged.', 'still'), '']
  if (['reveal', 'winnings', 'standings'].includes(s)) {
    const r = g.last.rows.find(r => r.id === myId), n = g.last.result, up = r ? (r.was || r.rank) - r.rank : 0, place = n => ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n]
    const words = !r?.stake ? '' : r.single ? 'Straight up on the number!' : r.net > 0 ? 'You won this round.' : r.net === 0 ? 'You broke even.' : r.gross ? 'Some of your bets came in.' : 'No winning bets this time.'
    return [`<div class="hero ${r?.net > 0 ? 'good' : ''}"><div class="landing">${ball(n)}<div><small>Winning number</small><p>${describe(n)}</p></div></div>${r?.stake ? `<h2 class="big ${r.net > 0 ? 'up' : r.net < 0 ? 'down' : ''}">${signed(r.net)}</h2><p>${words}</p>` : '<p>You had no bets on this spin.</p>'}${r && g.players.length > 1 ? `<p class="rankline">You’re ${place(r.rank)}${up > 0 ? ` <span class="up">▲ ${up}</span>` : up < 0 ? ` <span class="down">▼ ${-up}</span>` : ''}</p>` : ''}</div>
    ${r?.stake ? `<div class="sums"><div><span>Staked</span><b>${cr(r.stake)}</b></div><div><span>Returned</span><b>${cr(r.gross)}</b></div><div><span>Balance</span><b>${cr(r.bal)}</b></div></div>${map(b?.slip ?? [], n)}<h3>Your bets</h3>${slipRows(b?.slip ?? [], n)}` : ''}<h3>Standings</h3>${standings()}`, '']
  }
  if (s === 'hold') { const [h, q] = rejoin[g.hold]; return [watch(h, g.hold === 'paused' && host() ? 'Resume when everyone is ready.' : q) + '<h3>Standings</h3>' + standings(), g.hold === 'paused' && host() ? btn('resume', 'Resume', 'primary wide') : ''] }
  const list = E.ranking(g), top = list.filter(x => x.rank === 1), mine = list.find(x => x.p.id === myId)
  return [`<div class="hero good"><div style="width:62px;margin:auto">${crown}</div><small>${top.length > 1 ? 'Joint winners' : 'Winner'}</small><h2>${top.map(x => named(x.p)).join(' &amp; ')}</h2><p>${cr(E.worth(top[0].p))} credits${mine && mine.rank > 1 ? ` · You finished ${['', '', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][mine.rank]}` : ''}</p></div><h3>Final standings</h3>${standings()}<h3>Match awards</h3><div class="awards">${E.awards(g).map(a => `<div><small>${a.name}</small><strong>${a.winners.map(named).join(', ') || '—'}</strong><span>${a.value}</span></div>`).join('')}</div>`,
    practice ? btn('practice', 'New practice game', 'primary wide') : host() ? `<div class="go">${btn('lobby', 'Back to lobby')}${btn('start', 'Play again', 'primary')}</div>${E.tvOn(g, t) ? '' : '<p>Connect the TV to play again.</p>'}` : '<p>Waiting for the host.</p>']
}

function paint() {
  if (!g || !me()) return
  const t = now(), s = E.stage(g, t)
  if (s !== 'lobby' && !me().wallet) return
  const wait = ['betting', 'countdown'].includes(s), st = bet()?.st
  if (g.sid) { syncSlip(); keep() }
  // Redraw only when something on this phone's screen changes, so the table never jumps mid-tap.
  const online = g.players.map(p => status(g, p, t))
  const key = JSON.stringify(wait && st === 'open' ? [g.sid, g.round, 'open', view] : wait ? [g.sid, g.round, st, g.rev] : [room, g.sid, g.rev, ['winnings', 'standings'].includes(s) ? 'reveal' : s, online, E.tvOn(g, t)])
  if (key !== drawn) {
    drawn = key
    const [html, foot] = screen(s), top = [g.sid, g.round, g.phase, st].join()
    $('phone').classList.toggle('betting', wait && st === 'open'); document.documentElement.classList.toggle('still', wait && st === 'open'); const bar = s === 'lobby' || s === 'intro' // The title bar instead of the wallet
    $('phone').classList.toggle('playing', !bar); $('dock').hidden = bar; $('dock').innerHTML = bar ? '' : wallet(s)
    if (!(practice && g.phase === 'spin' && $('wheel'))) { wheel?.destroy(); wheel = null; $('panel').innerHTML = html }
    if (foot === null) { fit(); paintBets() } else $('actions').innerHTML = foot
    if (practice && $('wheel') && !wheel) { wheel = createWheel($('wheel'), {now, managed: false, look: 'classic'}); wheel.unlock(); wheel.show(g.spin) }
    if (seen !== top) { seen = top; scrollTo(0, 0); if ($('sheet').open && ['betting', 'spin', 'end'].includes(g.phase)) $('sheet').close() }
  }
  if (s === 'intro' && $('opens')) { const left = Math.max(0, g.deadline - t); $('opens').textContent = Math.max(1, Math.ceil(left / 1000)); $('opensbar').style.width = Math.min(100, 100 - left / E.TIME.intro * 100) + '%' }
  const c = $('dock').querySelector('.clock')
  if (c) { const left = Math.max(0, g.deadline - t); c.textContent = Math.ceil(left / 1000); c.style.setProperty('--left', left / g.opts.secs / 10 + '%'); c.classList.toggle('hot', s === 'countdown') }
}

// The table takes exactly the space between the header and the chips. If that would make the rows too small to tap, it scrolls in its own frame instead, so no row is ever covered.
const wide = matchMedia('(min-aspect-ratio: 1.1/1) and (min-width: 560px)')
function fit() {
  const P = $('panel'), T = $('table'); more(); if (!T || !T.classList.contains('table') || !$('actions').firstChild && !P.clientHeight) return
  if (!$('actions').firstChild) dockBets()
  const css = getComputedStyle(P), rows = wide.matches ? 5 : 14, spare = P.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - (wide.matches ? 23 : 14) - (rows - 1) * 3
  const past = P.querySelector('.past'), row = (spare - (past ? 38 : 0)) / rows, roomy = row >= (wide.matches ? 44 : 33)
  if (past) past.classList.toggle('below', !roomy)
  const size = roomy ? row : spare / rows
  T.style.setProperty('--row', Math.min(wide.matches ? 92 : 58, size >= (wide.matches ? 38 : 29.500) ? size : wide.matches ? 42 : 36).toFixed(2) + 'px'); more()
  T.classList.toggle('fits', P.scrollHeight - P.clientHeight < 5) // With nothing to scroll, a finger can slide freely between bets.
}
// A soft shadow above the chips says there is more table below.
const more = () => { const P = $('panel'); $('phone').classList.toggle('more', P.scrollHeight - P.clientHeight - P.scrollTop > 12) }
$('panel').addEventListener('scroll', more, {passive: true})
for (const e of ['resize', 'orientationchange']) addEventListener(e, () => { if ($('table')) { fit(); setTimeout(fit, 250) } })

// ---- Drag a chip from the rack onto the table. Tapping does everything too.
let drag = null
function target(x, y) {
  const T = $('table'); if (!T) return null
  const N = T.querySelector('.nums')
  if (N) { const b = N.getBoundingClientRect(), a = (x - b.left) / b.width, c = (y - b.top) / b.height, u = wide.matches ? (1 - c) * 3 : a * 3, v = wide.matches ? a * 14 : c * 14; if (a > -.05 && a < 1 && c >= 0 && c < 1.05) { const id = snap(u, v); if (id) return id } }
  return document.elementFromPoint(x, y)?.closest('#table [data-spot]')?.dataset.spot ?? null
}
function dragTo(e) {
  if (!drag || e.pointerId !== drag.id) return
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12) return
    chip = drag.value; drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost'; drag.ghost.innerHTML = disc(chip); document.body.append(drag.ghost)
  }
  const lift = e.pointerType === 'mouse' ? 0 : 44, x = e.clientX, y = e.clientY - lift, hit = target(x, y)
  drag.ghost.style.transform = `translate(${x}px,${y}px)`
  if (hit !== drag.hit) { drag.hit = hit; for (const b of $('table').querySelectorAll('.over')) b.classList.remove('over'); const s = SPOTS.get(hit), inside = s && !['dozen', 'column', 'even'].includes(s.type); light(inside ? s : null, !!inside); $('table').querySelector(`[data-spot="${hit}"]`)?.classList.add('over'); const h = $('actions').querySelector('.hint span,.slipbar span'); if (h && s) h.textContent = s.label; if (hit) buzz(4) }
}
function dragEnd(e) {
  if (!drag || e.pointerId !== drag.id) return
  const d = drag; drag = null; if (!d.ghost) return
  d.ghost.remove(); d.done = true; blocked = Date.now() + 350
  if (e.type === 'pointerup' && d.hit && bet()?.st === 'open') place(d.hit); else paintBets()
}
let blocked = 0
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-chip]'); if (!b || b.disabled || drag || e.button || bet()?.st !== 'open' || sending) return; drag = {id: e.pointerId, x: e.clientX, y: e.clientY, value: +b.dataset.chip} })
addEventListener('pointermove', dragTo); addEventListener('pointerup', dragEnd); addEventListener('pointercancel', dragEnd)

// ---- Bet like a real table: a number, the line between two, the corner of four, or the outside edge of a row.
// Touching shows where the chip will land and what it covers. Slide to adjust, lift to place, slide off to cancel.
let press = null, pressed = 0
function pressTo(e) {
  if (!press || e.pointerId !== press.id || !$('table')) return
  const over = document.elementFromPoint(e.clientX, e.clientY), hit = over?.closest('#table') && !over.closest('.outs') ? target(e.clientX, e.clientY) : null
  if (hit === press.hit) return
  if (press.hit !== undefined && hit) buzz(4)
  press.hit = hit; const s = SPOTS.get(hit)
  light(s?.type === 'column' ? null : s)
  for (const b of $('table').querySelectorAll('.col')) b.classList.toggle('over', b.dataset.spot === hit)
  $('spots').querySelector('.aim')?.remove()
  if (!s) return press.tag.hidden = true
  if (s.type !== 'straight' && s.type !== 'column') $('spots').insertAdjacentHTML('beforeend', disc(chip, where(s), 'aim'))
  const [u, v] = placeOf(s), N = $('spots').getBoundingClientRect(), x = N.left + N.width * (wide.matches ? v / 14 : u / 3), y = N.top + N.height * (wide.matches ? 1 - u / 3 : v / 14)
  press.tag.hidden = false; press.tag.textContent = s.label; const half = press.tag.offsetWidth / 2 + 6
  press.tag.style.transform = `translate(${Math.max(half, Math.min(innerWidth - half, x))}px,${Math.max(46, y - 34)}px)`
}
function pressEnd(e) {
  if (!press || e.pointerId !== press.id) return
  const {hit, tag} = press, s = SPOTS.get(hit), put = e.type === 'pointerup' && s && bet()?.st === 'open' && $('table'); press = null; pressed = Date.now() + 500
  // The name of a combination stays up for a moment, to confirm which numbers it covers.
  if (put && s.nums.length > 1 && s.type !== 'column') { tag.classList.add('placed'); setTimeout(() => tag.remove(), 900) } else tag.remove()
  for (const b of $('table')?.querySelectorAll('.over') ?? []) b.classList.remove('over')
  if (put) place(hit); else if ($('table')) { light(); $('spots')?.querySelector('.aim')?.remove() }
}
document.addEventListener('pointerdown', e => {
  if (press || drag || e.button || !e.target.closest('.table') || e.target.closest('.outs') || open || sending || bet()?.st !== 'open') return
  document.querySelector('.tag')?.remove()
  const tag = document.createElement('div'); tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true'); document.body.append(tag)
  if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId)
  press = {id: e.pointerId, tag, hit: undefined}; pressTo(e)
})
addEventListener('pointermove', pressTo); addEventListener('pointerup', pressEnd); addEventListener('pointercancel', pressEnd)

function menu() {
  const on = E.playing(g)
  modal(`<h2>Game menu</h2><p>${practice ? 'Offline practice' : 'Room ' + room + ' · ' + g.players.length + ' players'}</p>${btn('rules', 'How to play')}${g.sid ? btn('scores', 'Standings') + btn('history', 'Previous rounds') : ''}${btn('buzz', buzzing ? 'Vibration on' : 'Vibration off')}
  ${host() && on ? '<h3>Host controls</h3>' + (g.paused ? btn('resume', 'Resume') : btn('pause', 'Pause after this round')) + btn('finish', 'End game') : ''}${host() && !practice && g.players.length > 1 ? btn('players', 'Change host') : ''}
  <p>${practice ? '' : 'Rejoin with the same phone, browser and code. Your credits and confirmed bets are kept.'}</p>${btn('leave', practice ? 'Leave practice' : 'Leave room')}`)
}
function settings() {
  const pick = (id, label, list, v, f = cr) => `<label for="${id}">${label}</label><select id="${id}">${list.map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${f(n)}</option>`).join('')}</select>`
  modal(`<h2>Game settings</h2>${pick('start', 'Starting credits', E.CHOICES.start, g.opts.start)}${pick('rounds', 'Rounds', E.CHOICES.rounds, g.opts.rounds)}${pick('secs', 'Time to bet', E.CHOICES.secs, g.opts.secs, n => n + ' seconds')}<p>Betting closes early when everyone is ready. Credits are fictional.</p>${btn('save', 'Save settings', 'primary wide')}`)
}
async function handle(a) {
  const cut = a.indexOf('-'), act = cut < 0 ? a : a.slice(0, cut), v = cut < 0 ? '' : a.slice(cut + 1)
  // Table controls are local and instant.
  if (a === 'close') return $('sheet').close()
  if (a === 'rules') return rules()
  if (act === 'token') { token = +v; for (const [i, b] of document.querySelectorAll('.tokens button').entries()) { b.classList.toggle('on', i === token); b.setAttribute('aria-pressed', i === token) } return }
  if (g) {
    if (a === 'menu') return menu()
    if (a === 'scores') return modal('<h2>Standings</h2>' + standings())
    if (a === 'settings') return settings()
    if (a === 'buzz') { buzzing = !buzzing; store('buzz', buzzing ? 'on' : 'off'); buzz(); return menu() }
    if (a === 'slip') { open = !open; return dockBets() }
    if (a === 'numbers') return modal(numberPad(slip))
    if (act === 'round') return lookBack(+v)
    if (a === 'history') return history()
    if (a === 'players') return modal('<h2>Change host</h2>' + g.players.filter(p => p.id !== myId).map(p => `<div class="row">${pin(p)}<span class="grow">${named(p)}<span>${status(g, p, now())}</span></span>${E.connected(p, now()) ? btn('handover-' + p.id, 'Make host') : ''}</div>`).join(''))
    if (bet()?.st === 'open' && !sending) {
      if (a === 'undo') { if (undo.length) { slip = new Map(undo.pop()); op = ''; tabStore('draft', {k: slipKey, slip: [...slip]}); paintBets() } return }
      if (a === 'clear') return edit([])
      if (act === 'more') return place(v)
      if (act === 'less') { const m = new Map(slip), left = (m.get(v) || 0) - chip; left > 0 ? m.set(v, left) : m.delete(v); buzz(); return edit(m) }
      if (a === 'double') { if (total() * 2 > me().wallet.bal) return say(`Doubling needs ${cr(total() * 2)}. You have ${cr(me().wallet.bal)}.`); return edit([...slip].map(([id, n]) => [id, n * 2])) }
      if (a === 'repeat') { const last = tabLoad('last'); if (last?.sid !== g.sid) return; if (stakeOf(last.slip) > me().wallet.bal) return say(`Your last slip cost ${cr(stakeOf(last.slip))}. You have ${cr(me().wallet.bal)}.`); return edit(last.slip) }
    }
  }
  if (busy) return
  busy = true
  try {
    if (a === 'practice') { practice?.close(); wheel?.destroy(); wheel = null; drawn = seen = ''; $('sheet').close(); practice = createPractice({me: myId, name: $('name')?.value.trim() || load('name') || 'You', opts: {rounds: 5, ...(globalThis.ROULETTE_PREVIEW && {secs: 60})}, onRoom: accept}); return }
    if (a === 'join' || a === 'create') {
      const name = $('name').value.trim(); E.need(name, 'Enter your name.'); store('name', name)
      a === 'create' ? await client.create(name, token) : await client.enter($('roomcode').value, name, token); return
    }
    if (!g) return
    if (a === 'leave') { if (!practice && !confirm(E.playing(g) ? 'Leave the room? Your seat and credits are kept if you come back.' : 'Leave this room?')) return; $('sheet').close(); if (practice) leave(); else { await client.send('leave'); client.close() } return }
    if (a === 'confirm') {
      const rows = [...slip]; if (!rows.length) return
      op ||= E.uid(); sending = true; open = false; buzz(16); dockBets()
      try { await line().send('bet', {...here(), op, slip: rows}); tabStore('last', {sid: g.sid, slip: rows}) } finally { sending = false; if (bet()?.st === 'open') paintBets() }
      return
    }
    if (['pass', 'unpass', 'cancel'].includes(a)) { await line().send(a, here()); return }
    if (a === 'finish' && !confirm(g.phase === 'betting' ? 'End the game now? Stakes for this round are returned.' : 'End the game and show the final standings?')) return
    if (act === 'remove' && !confirm('Remove this player from the lobby?')) return
    if (a === 'save') await line().send('setup', {start: +$('start').value, rounds: +$('rounds').value, secs: +$('secs').value})
    else await line().send(act, v)
    $('sheet').close()
  } catch (e) { say(e.name === 'AbortError' || e instanceof TypeError ? 'Connection interrupted. Try again.' : e.message) }
  finally { busy = false }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-a]')
  if (open && !e.target.closest('#actions') && $('table')) { open = false; dockBets(); if (e.target.closest('#panel')) return } // The first tap outside an open slip closes it.
  if (!b || b.disabled || Date.now() < blocked || b.closest('.nums') && Date.now() < pressed) return
  if (b.dataset.a) { e.preventDefault(); return handle(b.dataset.a) }
  if (b.dataset.chip) { chip = +b.dataset.chip; buzz(5); return dockBets() }
  if (b.dataset.view) { view = b.dataset.view; store('view', view); open = false; return paint() }
  if (b.dataset.n && b.closest('#sheet')) { $('sheet').close(); return place('n' + b.dataset.n) }
  if (b.dataset.n) return place('n' + b.dataset.n) // Keyboard and screen reader. Fingers and mice are handled by the press above.
  if (b.dataset.spot) return place(b.dataset.spot)
})
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint() })
setInterval(paint, 250)
entry(); client.resume()
