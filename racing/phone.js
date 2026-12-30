// Phone page: join, bet and follow your credits. The TV shows the race.
import {meeting} from './course/engine.js'
const fixture=()=>meeting(g.sid,g.opts.card)
import * as E from './engine.js'
import {createClient, load, store, tabStore, tabLoad, myId} from './net.js'
import {createPractice} from './practice.js'
import {running, nth} from './follow.js'
import {PLACES, checkSlip, stakeOf, returned, bestReturn, pays, label, hits} from './bets.js'
import {cover} from './cover.js'
import {crown} from './shared.js'
import {$, cr, signed, brief, odds, placeOdds, btn, title, named, status, summary, raceType, raceName, kindOf, raceLine, rejoin, say, network, modal, rules, esc, pin, symbols, colour, silk, cloth} from './ui.js'

const live = location.protocol.startsWith('http')
const CHIPS = [[5, '#c4263a'], [10, '#2467b8'], [25, '#128a55'], [50, '#d9782b'], [100, '#1d1d24'], [500, '#7b3fb0']]
const MODES = [['w', 'Win'], ['p', 'Place'], ['e', 'Each way'], ['f', 'Forecast']]
const HELP = {w: 'First past the post.', p: `Finishes in the first ${PLACES === 3 ? 'three' : PLACES}.`, e: 'One chip to win and one to be placed.', f: 'First and second, in the right order.'}
const TV = '<svg class="tv" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4H22V17H2ZM8 21H16M12 17V21" stroke-linejoin="round" stroke-linecap="round"/></svg>'
const LAG = 1600 // Phones stay a moment behind the TV, so a phone never gives the finish away.
let g = null, room = '', client, practice = null, busy = false, token = 0, drawn = '', seen = ''
let slip = new Map(), undo = [], chip = 10, mode = 'w', first = 0, touched = '', slipKey = '', op = '', sending = false

client = createClient({tv: false, onRoom: accept, onNetwork: network, onClosed(why) { leave(); if (why) say(why) }})
const line = () => practice ?? client, now = () => line().now()
const me = () => E.seatOf(g, myId), host = () => g.host === myId, bet = () => g.bets[myId]
const total = () => stakeOf([...slip]), here = () => ({sid: g.sid, n: g.round})
let cardKey = '', field = []
const runners = () => { const k = E.raceId(g) + g.opts.card; if (k !== cardKey) { cardKey = k; field = E.runnersOf(g) } return field }

function entry() {
  const old = new URLSearchParams(location.search).get('room')?.toUpperCase() || load('room')
  document.body.className = 'entry'; $('entry').hidden = false; $('phone').hidden = true
  $('entry').innerHTML = `<small>Game Night · Kingswood Park</small>${title}${cover}
  <p>Back your horses on your phone and watch the race on the TV. Most credits after the last race wins.</p>
  <div class="need-tv">${TV.replace('class="tv" ', '')}<span>Needs a TV or shared screen. Open Game Night there and choose Race Day under TV display.</span></div>
  ${live ? `<form id="join"><label for="name">Your name</label><input id="name" autocomplete="nickname" maxlength="14" value="${esc(load('name'))}" placeholder="Enter a name"><label>Preferred token</label><div class="tokens">${symbols.map((v, n) => `<button type="button" data-a="token-${n}" aria-label="${v}" aria-pressed="${n === token}" class="${n === token ? 'on' : ''}" style="--p:${colour[n]}">${pin({token: n})}<span>${v}</span></button>`).join('')}</div>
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
const real = id => { try { return checkSlip([[id, 1]]) > 0 } catch { return false } }
function syncSlip() {
  const k = g.sid + '/' + g.round
  if (slipKey === k) return
  slipKey = k; undo = []; first = 0; op = ''; touched = ''
  const saved = tabLoad('draft')
  slip = new Map(saved?.k === k ? saved.slip.filter(([id, a]) => real(id) && a > 0) : [])
}
function edit(next, spot = '') {
  undo.push([...slip]); if (undo.length > 60) undo.shift()
  slip = new Map(next); touched = spot; op = ''; tabStore('draft', {k: slipKey, slip: [...slip]}); paintBets()
}
function place(ids) {
  if (bet()?.st !== 'open' || sending) return
  const left = me().wallet.bal - total(), cost = chip * ids.length
  if (left <= 0) return say('Every credit is staked.')
  if (cost > left) return say(`Only ${cr(left)} left to stake.${ids.length > 1 ? ' Each way places two chips.' : ''} Choose a smaller chip.`)
  try { navigator.vibrate?.(8) } catch {}
  const next = new Map(slip); for (const id of ids) next.set(id, (next.get(id) || 0) + chip)
  edit(next, ids[0])
}
function tapRunner(n) {
  if (mode === 'w' || mode === 'p') return place([mode + n])
  if (mode === 'e') return place(['w' + n, 'p' + n])
  if (!first) first = n; else if (first === n) first = 0; else return place(['f' + first + n])
  paintBets()
}

const disc = v => { const c = CHIPS.find(x => x[0] === v)[1]; return `<span class="chip" style="--c:${c}">${brief(v)}</span>` }
const formLine = f => [...f].map(x => `<i class="${x === '1' ? 'one' : ''}">${x}</i>`).join('')
const card = () => `<div class="card" id="card">${runners().map(r => `<button type="button" class="runner" data-n="${r.number}">${silk(r.number, false)}${cloth(r.number)}<span class="who"><b>${esc(r.name)}</b><span class="form" aria-label="Recent form ${r.form}">${formLine(r.form)}</span><small class="trait94">${r.note}</small><span class="bets"></span></span><span class="price"><b></b><small></small></span></button>`).join('')}</div>`
function paintBets() {
  if (!$('card')) return
  const fc = [...slip].filter(([id]) => id[0] === 'f')
  for (const b of $('card').querySelectorAll('.runner')) {
    const n = +b.dataset.n, r = runners()[n - 1], w = slip.get('w' + n), p = slip.get('p' + n), tags = []
    if (w) tags.push(`<em>Win ${cr(w)}</em>`); if (p) tags.push(`<em>Place ${cr(p)}</em>`)
    for (const [id, a] of fc) if (+id[1] === n) tags.push(`<em class="fc">${n}–${id[2]} forecast ${cr(a)}</em>`)
    b.querySelector('.bets').innerHTML = tags.join('')
    const [big, small] = mode === 'w' ? [odds(r.odds), 'to win'] : mode === 'p' ? [placeOdds(r.odds), 'to place'] : mode === 'e' ? [odds(r.odds), placeOdds(r.odds) + ' place']
      : !first ? [odds(r.odds), 'pick 1st'] : first === n ? ['1st', 'chosen'] : ['×' + cr(pays('f' + first + n, runners())), 'for 2nd']
    b.querySelector('.price b').textContent = big; b.querySelector('.price small').textContent = small
    b.classList.toggle('picked', mode === 'f' && first === n); b.classList.toggle('backed', tags.length > 0)
    b.setAttribute('aria-label', `Number ${n}, ${r.name}, form ${r.form.split("").join(" ")}, ${r.note} ${odds(r.odds)}${w ? `, ${w} to win` : ''}${p ? `, ${p} to place` : ''}. ${big} ${small}`)
  }
  for (const b of $('panel').querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mode)
  dockBets()
}
function dockBets() {
  const stake = total(), bal = me().wallet.bal, rows = [...slip], last = slip.has(touched) ? touched : ''
  const info = mode === 'f' && first ? `<b>${esc(runners()[first - 1].name)} first.</b><br>Now tap the horse to finish second.`
    : !stake ? `<b>${MODES.find(m => m[0] === mode)[1]}</b><br>${HELP[mode]}`
    : last ? `<b>${esc(label(last, runners()))}</b><br>${cr(slip.get(last))} staked · returns ${cr(returned(last, slip.get(last), runners()))}`
    : `<b>${rows.length} ${rows.length === 1 ? 'bet' : 'bets'}</b><br>Best result returns ${cr(bestReturn(rows, runners()))}`
  $('actions').innerHTML = `<div class="slipline"><span>${info}</span>${stake ? btn('slip', `My slip · ${rows.length}`) : ''}</div>
  <div class="chips" role="group" aria-label="Chip value">${CHIPS.map(([v]) => `<button type="button" data-chip="${v}" aria-pressed="${v === chip}" aria-label="${v} credit chip" ${v > bal ? 'disabled' : ''}>${disc(v)}</button>`).join('')}</div>
  <div class="tools">${btn('undo', 'Undo', '', undo.length ? '' : 'disabled')}${btn('clear', 'Clear', '', stake ? '' : 'disabled')}${btn('double', 'Double', '', stake ? '' : 'disabled')}</div>
  <div class="go">${btn('pass', 'Sit out', 'sit', sending ? 'disabled' : '')}${btn('confirm', sending ? 'Sending…' : stake ? 'Confirm · ' + cr(stake) : 'Confirm bets', 'primary', stake && !sending ? '' : 'disabled')}</div>`
  if ($('stake')) { $('stake').textContent = cr(stake); $('bal').textContent = cr(bal - stake) }
}
const slipRows = (rows, change, order) => { const won = order ? new Set(hits(rows, order).map(r => r[0])) : null; return rows.map(([id, a]) => `<div class="row">${cloth(+id[1])}<span class="grow">${esc(label(id, runners()))}<span>${cr(a)} staked · ${!won ? 'returns ' + cr(returned(id, a, runners())) : won.has(id) ? '<span class="up">returned ' + cr(returned(id, a, runners())) + '</span>' : 'lost'}</span></span>${change ? btn('drop-' + id, 'Remove') : won?.has(id) ? '<b class="up">✓</b>' : ''}</div>`).join('') }
function slipSheet() {
  const rows = [...slip], stake = total()
  modal(`<h2>My slip</h2>${slipRows(rows, true) || '<p>No bets yet.</p>'}<div class="sums"><div><span>Total stake</span><b>${cr(stake)}</b></div><div><span>Best return</span><b>${cr(rows.length ? bestReturn(rows, runners()) : 0)}</b></div><div><span>Left over</span><b>${cr(me().wallet.bal - stake)}</b></div></div><p>Best return is the most this slip can pay in one race, including stakes.</p>`)
}
const standings = () => E.ranking(g).map(({p, rank}) => `<div class="row ${p.id === myId ? 'me' : ''}"><b>${rank}</b>${pin(p)}<span class="grow">${named(p)}${p.id === myId ? ' · You' : ''}<span>${E.worth(p) ? status(g, p, now()) : 'Out of credits'}</span></span><b>${cr(E.worth(p))}</b></div>`).join('')
const watch = (h, p, extra = '') => `<div class="hero">${TV}<h2>${h}</h2><p>${p}</p>${extra}</div>`
const raceHead = () => { const Y = raceType(g); return `<div class="racehead"><b>${raceName(Y)}</b><span>${raceLine(g)} · ${kindOf(Y)} · ${fixture().going}</span></div>` }

function wallet(s) {
  const p = me(), b = bet(), stake = b?.st === 'in' && ['betting', 'race'].includes(g.phase) ? b.stake : 0
  return `<div class="wallet">${pin(p)}<div class="who"><b>${named(p)}</b><span>Race ${Math.max(1, g.round)}/${g.opts.rounds}</span></div><div><span>Balance</span><b id="bal">${cr(p.wallet.bal)}</b></div><div><span>Stake</span><b id="stake">${cr(stake)}</b></div>${['betting', 'countdown'].includes(s) ? '<div class="clock" role="timer" aria-label="Seconds left to bet"></div>' + btn('menu', '•••', '', 'aria-label="Menu"') : ''}</div>`
}
// The race on a phone: who is where, with your own horses picked out.
function follow() {
  const b = bet(), mine = new Set((b?.st === 'in' ? b.slip : []).flatMap(([id]) => [...id.slice(1)].map(Number)))
  return `<div class="follow" id="follow">${mine.size?'<div class="my94">'+[...mine].map(n=>`<div data-horse="${n}">${silk(n,false)}${cloth(n)}<b>${esc(runners()[n-1].name)}</b><strong>–</strong></div>`).join('')+'</div>':''}<div class="fhead"><b>Running order</b><span id="left"></span></div><div class="run"><i id="share"></i></div><div class="order">${runners().map(r => `<div class="spot${mine.has(r.number) ? ' mine' : ''}" data-n="${r.number}"><b class="pos"></b>${cloth(r.number)}<span class="who">${esc(r.name)}</span>${mine.has(r.number) ? '<em>Your bet</em>' : ''}</div>`).join('')}</div></div>`
}
function paintFollow() {
  const el = $('follow'); if (!el || g.phase !== 'race') return
  const f = running(g.race, now() - (practice ? 0 : LAG))
  $('left').textContent = f.left; $('share').style.width = f.share * 100 + '%'
  f.list.forEach((h, i) => { const r = el.querySelector(`[data-n="${h.n}"]`); r.style.setProperty('--i', i); r.querySelector('.pos').textContent = i + 1
    const mark=el.querySelector(`[data-horse="${h.n}"] strong`); if(mark)mark.textContent=nth(i) })
}
const result = () => g.last.order.slice(0, 3).map((n, i) => `<div class="row">${silk(n, false)}<b class="pos">${nth(i)}</b>${cloth(n)}<span class="grow">${esc(runners()[n - 1].name)}</span><b>${odds(runners()[n - 1].odds)}</b></div>`).join('')
function screen(s) {
  const p = me(), b = bet(), t = now()
  if (s === 'lobby') return [`<div class="hero"><small>Room code</small><div class="code">${room}</div><p>${summary(g)}</p></div>
    ${E.tvOn(g, t) ? '' : `<div class="need-tv">${TV.replace('class="tv" ', '')}<span>No TV connected yet. Open Game Night on the big screen, choose TV display, then Race Day, and enter ${room}.</span></div>`}
    ${g.players.map(q => `<div class="row">${pin(q)}<span class="grow">${named(q)}${q === p ? ' · You' : ''}<span>${status(g, q, t)}</span></span>${host() && q !== p ? btn('remove-' + q.id, 'Remove') : ''}</div>`).join('')}
    ${host() ? btn('settings', 'Game settings', 'wide') : '<p style="margin-top:14px">Waiting for the host to start.</p>'}${btn('rules', 'How to play', 'wide')}`,
    host() ? (g.players.length < 2 ? '<p>Share the code with another player.</p>' : !E.tvOn(g, t) ? '<p>Connect a TV to start.</p>' : btn('start', 'Start game', 'primary wide')) : '']
  if (s === 'intro') return [watch(fixture().name, `${cr(g.opts.start)} credits each. ${g.opts.rounds} races. Highest balance wins.`, `<p>Kingswood Park · ${fixture().going} going</p>`) + rulesBrief(), '']
  if (s === 'betting' || s === 'countdown') {
    if (b?.st === 'open') return [`${raceHead()}<div class="modes" role="group" aria-label="Bet type">${MODES.map(([m, l]) => `<button type="button" data-mode="${m}" aria-pressed="${m === mode}">${l}</button>`).join('')}</div>${card()}`, null]
    if (b?.st === 'in') return [watch('Bets confirmed', 'You’re in. Look up and watch the TV.', `<div class="sums"><div><span>Staked</span><b>${cr(b.stake)}</b></div><div><span>Best return</span><b>${cr(bestReturn(b.slip, runners()))}</b></div><div><span>Ready</span><b>${E.readyCount(g).join(' / ')}</b></div></div>`) + '<h3>Your slip</h3>' + slipRows(b.slip), btn('cancel', 'Change my bets', 'wide')]
    if (b?.st === 'pass') return [watch('Sitting this one out', 'No credits staked on this race. Watch it on the TV.'), btn('unpass', 'Place bets after all', 'wide')]
    return [E.worth(p) ? watch('You’re in the next race', 'Your racecard opens when this race finishes.') : watch('Out of credits', 'You can still watch the racing and follow the standings.') + '<h3>Standings</h3>' + standings(), '']
  }
  if (s === 'locked' || s === 'racing') return [(practice ? raceHead() : `<div class="hero slim">${TV}<div><h2>${s === 'locked' ? 'Betting closed' : 'Eyes on the TV'}</h2><p>${b?.st === 'in' ? 'Your bets are in. Good luck.' : b?.st === 'late' ? 'Time ran out, so nothing was staked or charged.' : 'The race is on the big screen.'}</p></div></div>`) + follow() + (b?.st === 'in' ? `<h3>Your slip · ${cr(b.stake)} staked</h3>` + slipRows(b.slip) : ''), '']
  if (s === 'skipped') return [watch('No bets on this race', 'Nobody staked anything, so the race was not run. Nothing was charged.'), '']
  if (['reveal', 'winnings', 'standings'].includes(s)) {
    const r = g.last.rows.find(r => r.id === myId), w = runners()[g.last.order[0] - 1]
    return [`<div class="hero ${r?.net > 0 ? 'good' : ''}"><small>Winner</small><div class="won">${silk(w.number)}</div><h2>${esc(w.name)}</h2><p>Number ${w.number} · ${odds(w.odds)}</p>${r?.stake ? `<h2 class="big ${r.net > 0 ? 'up' : r.net < 0 ? 'down' : ''}">${signed(r.net)}</h2><p>${r.net > 0 ? 'You won on this race.' : r.net === 0 ? 'You broke even.' : r.gross ? 'Some of your bets came in.' : 'No luck this time.'}</p>` : '<p>You had no bets on this race.</p>'}</div>
    ${r?.stake ? `<div class="sums"><div><span>Staked</span><b>${cr(r.stake)}</b></div><div><span>Returned</span><b>${cr(r.gross)}</b></div><div><span>Balance</span><b>${cr(r.bal)}</b></div></div>${slipRows(b?.slip ?? [], false, g.last.order)}` : ''}<h3>First three</h3>${result()}<h3>Standings</h3>${standings()}`, '']
  }
  if (s === 'hold') { const [h, q] = rejoin[g.hold]; return [watch(h, g.hold === 'paused' && host() ? 'Resume when everyone is ready.' : q) + '<h3>Standings</h3>' + standings(), g.hold === 'paused' && host() ? btn('resume', 'Resume', 'primary wide') : ''] }
  const list = E.ranking(g), top = list.filter(x => x.rank === 1), mine = list.find(x => x.p.id === myId)
  return [`<div class="hero good"><div style="width:62px;margin:auto">${crown}</div><small>${top.length > 1 ? 'Joint winners' : 'Winner'}</small><h2>${top.map(x => named(x.p)).join(' &amp; ')}</h2><p>${cr(E.worth(top[0].p))} credits${mine && mine.rank > 1 ? ` · You finished ${nth(mine.rank - 1)}` : ''}</p></div><h3>Final standings</h3>${standings()}<h3>Match awards</h3><div class="awards">${E.awards(g).map(a => `<div><small>${a.name}</small><strong>${a.winners.map(named).join(', ') || '—'}</strong><span>${a.value}</span></div>`).join('')}</div>`,
    practice ? btn('practice', 'New practice game', 'primary wide') : host() ? `<div class="go">${btn('lobby', 'Back to lobby')}${btn('start', 'Play again', 'primary')}</div>${E.tvOn(g, t) ? '' : '<p>Connect the TV to play again.</p>'}` : '<p>Waiting for the host.</p>']
}
const rulesBrief = () => `<div class="row"><span class="grow">Pick a chip and tap a horse<span>Win, Place, Each way or Forecast</span></span></div><div class="row"><span class="grow">Confirm before the clock runs out<span>Unconfirmed bets are not played</span></span></div>`

function paint() {
  if (!g || !me()) return
  const t = now(), s = E.stage(g, t)
  if (s !== 'lobby' && !me().wallet) return
  const wait = ['betting', 'countdown'].includes(s), st = bet()?.st
  if (g.sid) syncSlip()
  // Redraw only when something on this phone's screen changes, so the card never jumps mid-tap.
  const online = g.players.map(p => status(g, p, t))
  const key = JSON.stringify(wait && st === 'open' ? [g.sid, g.round, 'open'] : wait ? [g.sid, g.round, st, g.rev] : g.phase === 'race' ? [g.sid, g.round, s] : [room, g.sid, g.rev, ['winnings', 'standings'].includes(s) ? 'reveal' : s, online, E.tvOn(g, t)])
  if (key !== drawn) {
    drawn = key
    const [html, foot] = screen(s), top = [g.sid, g.round, g.phase, st].join()
    $('phone').classList.toggle('betting', wait); $('scores').hidden = s === 'lobby' || s === 'intro' || s === 'end'
    $('dock').hidden = s === 'lobby'; $('dock').innerHTML = s === 'lobby' ? '' : wallet(s)
    $('panel').innerHTML = html
    if (foot === null) paintBets(); else $('actions').innerHTML = foot
    if (seen !== top) { seen = top; scrollTo(0, 0); if ($('sheet').open && ['betting', 'race', 'end'].includes(g.phase)) $('sheet').close() }
  }
  paintFollow()
  const c = $('dock').querySelector('.clock')
  if (c) { const left = Math.max(0, g.deadline - t); c.textContent = Math.ceil(left / 1000); c.style.setProperty('--left', left / g.opts.secs / 10 + '%'); c.classList.toggle('hot', s === 'countdown') }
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
  modal(`<h2>Game settings</h2>${pick('cardtype', 'Race programme', E.CHOICES.card, g.opts.card, k => E.CARDS[k])}${pick('rounds', 'Races', E.CHOICES.rounds, g.opts.rounds)}${pick('secs', 'Time to bet', E.CHOICES.secs, g.opts.secs, n => n + ' seconds')}${pick('start', 'Starting credits', E.CHOICES.start, g.opts.start)}<p id="howlong"></p><p>Betting closes early when everyone is ready. Credits are fictional.</p>${btn('save', 'Save settings', 'primary wide')}`)
  $('body').onchange = () => { if ($('howlong')) $('howlong').textContent = 'About ' + E.minutes(chosen()) + ' minutes. ' + E.programme(chosen()) }
  $('body').onchange()
}
const chosen = () => ({start: +$('start').value, rounds: +$('rounds').value, secs: +$('secs').value, card: $('cardtype').value})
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
      if (a === 'undo') { if (undo.length) { slip = new Map(undo.pop()); op = ''; first = 0; touched = ''; tabStore('draft', {k: slipKey, slip: [...slip]}); paintBets() } return }
      if (a === 'clear') { first = 0; return edit([]) }
      if (act === 'drop') { const m = new Map(slip); m.delete(v); edit(m); return slipSheet() }
      if (a === 'double') { if (total() * 2 > me().wallet.bal) return say(`Doubling needs ${cr(total() * 2)}. You have ${cr(me().wallet.bal)}.`); return edit([...slip].map(([id, n]) => [id, n * 2])) }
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
      const rows = [...slip]; if (!rows.length) return
      op ||= E.uid(); sending = true; dockBets()
      try { await line().send('bet', {...here(), op, slip: rows}) } finally { sending = false; if (bet()?.st === 'open') paintBets() }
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
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-a]')
  if (!b || b.disabled) return
  if (b.dataset.a) { e.preventDefault(); return handle(b.dataset.a) }
  if (b.dataset.chip) { chip = +b.dataset.chip; return dockBets() }
  if (b.dataset.mode) { mode = b.dataset.mode; first = 0; touched = ''; return paintBets() }
  if (b.dataset.n) return tapRunner(+b.dataset.n)
})
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint() })
setInterval(paint, 250)
entry(); client.resume()
