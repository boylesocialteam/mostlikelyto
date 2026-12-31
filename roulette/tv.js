// TV page. Creates or shows a room, never takes a seat. The supplied wheel fills the screen.
import {SPOTS} from './table.js'
import * as E from './engine.js'
import {createClient, load} from './net.js'
import {createPractice} from './practice.js'
import {createWheel} from './wheel.js'
import {createSound} from '../tv/audio/engine.js'
import {createSoundtrack} from './dealer.js'
import {cover} from './cover.js'
import {inviteQR, crown} from './shared.js'
import {$, cr, signed, num, ball, describe, btn, title, named, status, summary, roundLine, rejoin, say, network, modal, rules, fullscreen, esc, pin} from './ui.js'

const live = location.protocol.startsWith('http')
let g = null, room = '', client, practice = null, wheel = null, busy = false, sid = null, drawn = '', joined = null, qr = ['', '']
client = createClient({tv: true, onRoom: accept, onNetwork: network, onClosed(why) { leave(); if (why) say(why) }})
const now = () => practice ? practice.now() : client.now()
// Sound belongs to this page, not to the wheel or the match, so it survives rematches, new rooms and a wheel reload.
const sound = createSound(), track = createSoundtrack({sound, now})

function entry() {
  const old = new URLSearchParams(location.search).get('room')?.toUpperCase() || load('tv')
  document.body.className = 'entry'
  $('entry').hidden = false; $('live').hidden = true
  // The standalone preview file has no website behind it, so it only offers the demonstration.
  if (globalThis.ROULETTE_PREVIEW) {
    $('entry').innerHTML = `<small>Game Night · TV preview</small>${title}${cover}<p>Computer players, three rounds, fictional credits. Nothing connects to your website.</p>${btn('demo', 'Preview with 4 players', 'primary')}${btn('demo8', 'Preview with 8 players', 'wide')}${btn('rules', 'How to play', 'wide')}<p>This preview has sound. Move the pointer to show Mute, Sound settings and the classic wheel.</p>`
    return
  }
  $('entry').innerHTML = `<small>Game Night · The big wheel</small>${title}${cover}
  <p>Open the wheel here, then scan the code on each phone. The first player to join hosts.</p>
  <form id="join">${btn('create', 'Create room', 'primary')}<label for="roomcode">Or enter a room code</label><input id="roomcode" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD" value="${esc(old)}">${btn('join', 'Show this room', 'primary')}</form>
  ${btn('demo', 'Preview with computer players', 'wide')}${btn('rules', 'How to play', 'wide')}
  <p>2–8 players · Bets are placed on phones · Fictional credits only</p><a href="index.html?display=tv">← Game Night</a>`
  $('join').onsubmit = e => { e.preventDefault(); handle('join') }
}
function begin() {
  document.body.className = 'display'
  $('entry').hidden = true; $('live').hidden = false
  if (wheel) return
  wheel = createWheel($('tv'), {now, sound, onLanded: spin => track.landed(spin), onState: () => paint()})
  $('code').textContent = room === 'DEMO' ? 'Preview' : room
}
function leave() {
  track.stop(); mixer(false); wheel?.destroy(); wheel = null; practice?.close(); practice = null; g = null; sid = null; drawn = ''; room = ''
  $('over').innerHTML = ''; entry()
}
function accept(next, code) {
  room = code; begin()
  if (sid !== null && (next.sid || '') !== sid) wheel.reset()
  sid = next.sid || ''
  g = next; paint()
}
const people = () => E.ranking(g).map(({p, rank}) => ({p, rank}))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const seatRow = (p, right, left = '') => `<div class="seat">${left}${pin(p)}<span class="who">${named(p)}</span>${right}</div>`
const pot = () => Object.values(g.bets).reduce((n, b) => n + (b.stake || 0), 0)
const place = (rank, list) => rank + (list.filter(x => x.rank === rank).length > 1 ? '=' : '')

// ---- Counting numbers. Driven by the clock, so a slow or hidden tab still ends on the exact figure.
const counts = new Map()
function count(el, to, {from = 0, wait = 0, ms = 900, show = cr} = {}) {
  if (!el) return
  if (el._to === to) return
  el._to = to
  if (calm || from === to) { counts.delete(el); el.textContent = show(to); return }
  counts.set(el, {from, to, at: performance.now() + wait, ms, show}); el.textContent = show(from)
}
function tally() {
  const t = performance.now()
  for (const [el, c] of counts) {
    const k = Math.min(1, Math.max(0, (t - c.at) / c.ms)), e = 1 - (1 - k) ** 3
    el.textContent = c.show(k === 1 ? c.to : Math.round(c.from + (c.to - c.from) * e))
    if (k === 1 || !el.isConnected) counts.delete(el)
  }
}
;(function loop() { if (counts.size) tally(); requestAnimationFrame(loop) })()

// ---- Betting. Built once per round, then updated in place so nothing flickers.
const STATUS = {in: ['ok', 'Bets in'], pass: ['', 'Sitting out'], away: ['dim', 'Away'], open: ['wait', 'Betting'], late: ['dim', 'No bet']}
function betting() {
  const fresh = g.opts.secs * 1000 - (g.deadline - now()) < 1800
  return `${fresh ? `<div class="title-card"><small>${roundLine(g)}</small><h2>Place your bets</h2><i></i></div>` : ''}
  <div class="side${fresh ? ' late' : ''}"><small>${roundLine(g)}</small><h2>Place your bets</h2><div id="seats" class="plates"></div><div class="pot"><span>On the table</span><b id="pot">0</b></div></div>
  <div class="corner up1"><div class="ring clock"></div><strong id="ready"></strong></div><div class="five" id="five" aria-hidden="true"></div>`
}
function updateBetting() {
  const ids = g.players.map(p => p.id).join()
  if ($('seats').dataset.ids !== ids) { $('seats').dataset.ids = ids; $('seats').innerHTML = g.players.map(p => seatRow(p, '<em></em>')).join('') }
  g.players.forEach((p, i) => {
    const b = g.bets[p.id], [cl, text] = b ? STATUS[b.st] : ['dim', p.from > g.round ? 'Next round' : 'Watching'], el = $('seats').children[i].querySelector('em')
    if (el.textContent !== text) { el.className = cl; el.textContent = text }
  })
  const [a, b] = E.readyCount(g), ready = `${a} of ${b} ready${g.paused ? ' · Pausing after this round' : ''}`
  if ($('ready').textContent !== ready) $('ready').textContent = ready
  const total = pot(); count($('pot'), total, {from: $('pot')._to ?? 0, ms: 600})
  const left = Math.ceil((g.deadline - now()) / 1000), five = left > 0 && left <= 5 ? String(left) : ''
  if ($('five').textContent !== five) { $('five').textContent = five; if (five && !calm) { $('five').classList.remove('beat'); void $('five').offsetWidth; $('five').classList.add('beat') } }
}

// ---- Who has bet on what: stays in the top right corner from the spin until the standings.
const SHORT = {red: 'Red', blk: 'Black', odd: 'Odd', evn: 'Even', low: '1–18', high: '19–36', d1: '1st 12', d2: '2nd 12', d3: '3rd 12', k1: 'Col 1', k2: 'Col 2', k3: 'Col 3', c0: '0–3'}
const short = ({id, type, nums}) => SHORT[id] ?? (type === 'straight' ? String(nums[0]) : type === 'line' || type === 'street' && nums[0] ? nums[0] + '–' + nums.at(-1) : nums.join('/'))
// Biggest stakes first, as many as fit on one line. result is only passed once the round is settled.
function picks(result = -1) {
  const over = result >= 0, rows = g.players.filter(p => g.bets[p.id]?.st === 'in').map(p => {
    const all = g.bets[p.id].slip.map(([id, a]) => ({s: SPOTS.get(id), a})).sort((x, y) => y.a - x.a), hit = x => over && x.s.nums.includes(result)
    let n = 0, room = 24
    for (const x of all) { room -= short(x.s).length + 2.4; if (n && room < (n < all.length - 1 ? 3 : 0)) break; n++ }
    const chip = x => `<i class="${x.s.id === 'red' || x.s.id === 'blk' ? x.s.id : ''}${hit(x) ? ' hit' : ''}">${x.s.type === 'straight' ? num(x.s.nums[0]) : short(x.s)}</i>`, rest = all.slice(n)
    return `<div class="${over ? all.some(hit) ? 'won' : 'lost' : ''}">${pin(p)}<b>${named(p)}</b><span>${all.slice(0, n).map(chip).join('')}${rest.length ? `<i class="more${rest.some(hit) ? ' hit' : ''}">+${rest.length}</i>` : ''}</span></div>`
  })
  return rows.length ? `<aside class="picks${over ? ' over' : ''}" style="--n:${rows.length}"><header><b>Who’s on what</b><span>${roundLine(g)}</span></header>${rows.join('')}</aside>` : ''
}
// How much of the screen the picks take, so the winning number can sit below them. Sizes match .picks in style.css.
const picksEnd = () => { const n = g.players.filter(p => g.bets[p.id]?.st === 'in').length; return n ? 5 + n * 3 : 0 }

// ---- Winnings and standings share one set of slim cards: they first show the result, then climb or fall.
let boardAt = 0
function board() {
  const n = g.last.result, rows = new Map(g.last.rows.map(r => [r.id, r])), list = people(), size = list.length
  const names = {in: '', pass: 'Sat out', late: 'No bet placed', away: 'Away'}
  boardAt = performance.now()
  return `<section class="board" style="--n:${size}"><header><div><small id="over-title">${roundLine(g)}</small><h2 id="board-title"></h2></div><div class="landed"><span>${describe(n)}</span>${ball(n)}</div></header>
  <div class="lines">${list.map(({p}) => {
    const r = rows.get(p.id), bet = r?.st === 'in'
    const note = !r ? (E.worth(p) ? 'Joined late' : 'Out of credits') : !bet ? names[r.st] : r.single ? `<em class="star">Straight up on ${n}</em>` : r.net === 0 ? 'Broke even' : ''
    return `<div class="line${r?.single ? ' single' : ''}" data-id="${esc(p.id)}"><span class="rank"></span>${pin(p)}<span class="who"><b>${named(p)}</b>${note ? `<small>${note}</small>` : ''}</span><span class="move"></span><b class="net ${bet ? r.net > 0 ? 'up' : r.net < 0 ? 'down' : '' : 'none'}">${bet ? '' : '—'}</b><b class="bal"></b></div>`
  }).join('')}</div></section>`
}
const lineOf = p => $('over').querySelector(`.line[data-id="${CSS.escape(p.id)}"]`)
const arrange = order => order.forEach((p, i) => lineOf(p)?.style.setProperty('--i', i))
function updateBoard(s, first) {
  const rows = new Map(g.last.rows.map(r => [r.id, r])), list = people(), net = p => rows.get(p.id)?.st === 'in' ? rows.get(p.id).net : -Infinity
  const before = list.map(({p, rank}) => ({p, rank: rows.get(p.id)?.was ?? rank})), old = [...before].sort((a, b) => a.rank - b.rank)
  const title = s === 'standings' ? 'Standings' : [...rows.values()].some(r => r.net > 0) ? 'Winnings' : [...rows.values()].some(r => r.stake && r.net === 0) ? 'Round result' : 'The house wins'
  if ($('board-title').textContent !== title) $('board-title').textContent = title
  const el = $('over').querySelector('.board')
  if (first) {
    list.forEach(({p}, i) => {
      const r = rows.get(p.id), l = lineOf(p), jump = s === 'standings', bal = r?.bal ?? E.worth(p)
      l.style.setProperty('--d', i); l.querySelector('.rank').textContent = g.last.n > 1 ? place(before.find(x => x.p === p).rank, before) : ''
      if (r?.st === 'in') count(l.querySelector('.net'), r.net, {wait: jump ? 0 : 700 + i * 60, ms: jump ? 1 : 900, show: signed})
      count(l.querySelector('.bal'), bal, {from: bal - (r?.net ?? 0), wait: jump ? 0 : 1700, ms: jump ? 1 : 1100})
    })
    arrange([...list].sort((a, b) => net(b.p) - net(a.p) || a.rank - b.rank).map(x => x.p))
  }
  if (s !== 'standings') return
  const t = now() - g.last.at - E.TIME.reveal - E.TIME.winnings
  // Back to the old order, a short pause, then everyone takes their new place.
  if (!el.dataset.step) { el.dataset.step = 'old'; el.classList.add('table'); $('over-title').textContent = 'After round ' + g.round; arrange(old.map(x => x.p)) }
  if (el.dataset.step === 'old' && t > 1150) {
    el.dataset.step = 'new'; arrange(list.map(x => x.p))
    for (const {p, rank} of list) {
      const l = lineOf(p), up = (rows.get(p.id)?.was ?? rank) - rank
      l.querySelector('.rank').textContent = place(rank, list); l.classList.toggle('leader', rank === 1); l.classList.toggle('rise', up > 0)
      l.querySelector('.move').innerHTML = up > 0 ? `<span class="up">▲ ${up}</span>` : up < 0 ? `<span class="down">▼ ${-up}</span>` : ''
    }
  }
}

function ending() {
  const list = people(), top = list.filter(x => x.rank === 1), show = list.slice(0, Math.max(3, Math.min(4, top.length)))
  const order = show.length >= 3 ? [show[1], show[0], ...show.slice(2)] : show, profit = p => E.worth(p) - p.wallet.start
  return `<div class="curtain soft"></div>${calm ? '' : `<div class="gold">${Array.from({length: 26}, (_, i) => `<i style="--x:${(i * 37) % 100};--t:${5 + i % 5};--w:${(i * 13 % 40) / 10};--s:${.5 + i % 4 * .22}"></i>`).join('')}</div>`}
  <div class="finale"><div class="winner"><div class="crown">${crown}</div><small>${top.length > 1 ? 'Joint winners' : 'Winner'}</small><h2>${top.map(x => named(x.p)).join(' &amp; ')}</h2>
  <div class="podium">${order.map(({p, rank}) => `<div data-rank="${rank}" style="--k:${Math.min(3, rank)}">${pin(p)}<b>${named(p)}</b><strong style="--rise:${[0, 14, 10.5, 8][rank] ?? 5}"><span>${place(rank, list)}</span>${cr(E.worth(p))}</strong></div>`).join('')}</div></div>
  <div class="final"><h2>Final standings</h2>${list.map(({p, rank}) => seatRow(p, `<em class="${profit(p) > 0 ? 'up' : profit(p) < 0 ? 'down' : ''}">${signed(profit(p))}</em><b>${cr(E.worth(p))}</b>`, `<span class="rank">${place(rank, list)}</span>`)).join('')}</div>
  <div class="honours">${E.awards(g).map((a, i) => `<div style="--k:${i}"><small>${a.name}</small><b>${a.winners.length > 3 ? a.winners.length + ' players' : a.winners.map(named).join(' &amp; ') || '—'}</b><span>${a.value}</span></div>`).join('')}</div></div>`
}
function view(s) {
  const t = now()
  if (s === 'lobby') {
    if (qr[0] !== room) qr = [room, inviteQR(new URL('roulette.html?room=' + room, location.href).href)]
    const n = g.players.length, here = g.players.filter(p => E.connected(p, t)).length
    return `<div class="lobby"><div>${title}<small>Scan to join · Room code</small><div class="code">${room}</div>${qr[1]}<p>Open Game Night on your phone and choose Roulette.</p></div>
    <aside class="roster"><header><b>Players</b><span>${n} / 8</span></header><div class="cards" style="--n:${Math.max(n, 1)}">${g.players.map(p => { const st = status(g, p, t), fresh = joined && !joined.has(p.id); return `<div class="${fresh ? 'arrived' : ''}${st === 'Away' ? ' away' : ''}">${pin(p)}<strong>${named(p)}</strong><em class="${st === 'Host' ? 'host' : ''}">${st === 'Online' ? 'Ready' : st}</em></div>` }).join('') || '<div class="none"><strong>Waiting for players</strong><em>The first phone to join hosts</em></div>'}</div>
    <footer><b>${here < 2 ? n ? 'Waiting for 1 more player' : 'Scan the code to join' : `${here} ready · ${named(E.seatOf(g, g.host) ?? g.players[0])} can start`}</b><span>${summary(g)}</span></footer></aside></div>`
  }
  if (s === 'intro') return `<div class="intro"><small>European roulette · Single zero</small>${title}<p>${cr(g.opts.start)} credits each · ${g.opts.rounds} rounds · Highest balance wins</p><p>Bet on your phone, then watch the wheel.</p></div>`
  if (s === 'betting') return betting()
  if (s === 'locked') { const n = pot(); return `<section class="title-card closed94 glass"><header><h2>No more bets</h2><span>${roundLine(g)} · ${cr(n)} credits</span></header>${g.players.map(p=>{
    const b=g.bets[p.id]
    if(b?.st!=='in')return ''
    const picks=b.slip.map(([id])=>SPOTS.get(id).label.replace(/^Number /,''))
    let shown=picks.length
    while(shown>1&&picks.slice(0,shown).join(' • ').length>51)shown--
    return `<div class="who94">${pin(p)}<b>${named(p)}</b><span>${picks.slice(0,shown).join(' • ')}${shown<picks.length?' <em>+'+(picks.length-shown)+' more</em>':''}</span></div>`
  }).join('')}</section>` }
  if (s === 'spinning') return picks() + (wheel?.state === 'ready' ? '' : `<div class="repair glass"><h2>The wheel is spinning</h2><p>The picture did not load. The official result will still appear here.</p>${btn('repair', 'Reload wheel', 'primary')}</div>`)
  if (s === 'skipped') return `<div class="banner glass pop"><small>${roundLine(g)}</small><h2>No bets this round</h2><p>Nobody was charged</p></div>`
  // The wheel shows its own number. This is only for a display that missed the spin.
  if (s === 'reveal') return picks(g.last.result) + (wheel?.drew(g.spin.id) ? '' : `<div class="official" style="--below:${picksEnd()}"><small>Winner</small>${ball(g.last.result)}<small>${describe(g.last.result)}</small></div>`)
  if (s === 'winnings') return board()
  if (s === 'hold') { const [h, p] = rejoin[g.hold]; return `<div class="banner glass pop"><small>${g.round < g.opts.rounds ? 'Next up: round ' + (g.round + 1) + ' of ' + g.opts.rounds : ''}</small><h2>${h}</h2><p>${p}</p></div>` }
  return ending()
}
// Preview only: shows the measured frame rate and drawing size.
function meter() {
  const h = document.querySelector('#tv iframe')?.contentWindow?.RouletteTV?.health?.()
  $('code').textContent = h ? Math.round(1000 / h.frame) + ' fps · ' + h.size.join('×') : 'Classic'
}
function audioControls() {
  if (globalThis.ROULETTE_PREVIEW) meter()
  const state = sound.state(), button = $('sound'), label = {locked: 'Turn on sound', on: 'Mute', muted: 'Unmute'}[state]
  if (button.textContent !== label) button.textContent = label
  button.classList.toggle('wanted', state !== 'on'); button.classList.toggle('ask', state === 'locked')
  const look = wheel?.look() === 'classic' ? '3D wheel' : 'Classic wheel'
  if ($('look').textContent !== look) $('look').textContent = look
  wheel?.follow()
}
// ---- Sound settings, kept on this device.
const SLIDERS = [['master', 'Overall volume'], ['effects', 'Wheel and chips'], ['dealer', 'Dealer'], ['room', 'Room']]
function mixer(open = $('mixer').hidden) {
  $('mixer').hidden = !open; $('levels').setAttribute('aria-expanded', String(open))
  if (!open) return
  const s = sound.settings(), row = ([k, name]) => `<label>${name}<input type="range" min="0" max="100" step="5" data-level="${k}" value="${Math.round(s[k] * 100)}"><output>${Math.round(s[k] * 100)}</output></label>`
  $('mixer').innerHTML = `<h3>Sound</h3>${SLIDERS.map(row).join('')}<button type="button" data-a="voice" aria-pressed="${s.voice}">${s.voice ? 'Dealer on' : 'Dealer off'}</button>`
}
$('mixer').addEventListener('input', e => { const k = e.target.dataset.level; if (!k) return; sound.unlock(); sound.change({[k]: e.target.value / 100}); e.target.nextElementSibling.textContent = e.target.value })
// Let go of a slider to hear it at the new level.
$('mixer').addEventListener('change', e => { const k = e.target.dataset.level; if (k === 'dealer') sound.say('hello', {take: 1}); else if (k && k !== 'room') sound.play('chip', {gain: .5}) })
const SCENE = {countdown: 'betting', standings: 'winnings'}
function paint() {
  if (!g) return
  const s = E.stage(g, now()), scene = SCENE[s] ?? s
  if (s === 'spinning' || s === 'reveal') wheel?.leave(picksEnd())
  wheel?.present(g, s)
  wheel?.show(g.phase === 'spin' || g.phase === 'results' && g.last.result >= 0 ? g.spin : null)
  track.update(g); audioControls()
  // Live scenes are updated in place. The rest are redrawn when the room changes.
  const steady = ['betting', 'winnings', 'locked', 'end'].includes(scene)
  const key = JSON.stringify([scene, room, g.sid, g.round, steady ? 0 : g.rev, steady ? 0 : wheel?.state, s === 'lobby' && g.players.map(p => status(g, p, now()))])
  const first = key !== drawn
  if (first) {
    const same = drawn && JSON.parse(drawn)[0] === scene
    drawn = key; $('over').innerHTML = view(scene)
    joined = scene === 'lobby' ? new Set(g.players.map(p => p.id)) : null
    if (same) for (const el of $('over').querySelectorAll('.pop')) el.style.animation = 'none'
  }
  if ($('live').dataset.stage !== s) $('live').dataset.stage = s
  $('fix').hidden = wheel?.state !== 'failed'; $('bar').hidden = s === 'spinning' || s === 'locked'
  if (scene === 'betting') updateBetting()
  if (scene === 'winnings') updateBoard(s, first)
  tally()
  const c = $('over').querySelector('.clock')
  if (c) { const left = Math.max(0, g.deadline - now()); c.textContent = Math.ceil(left / 1000); c.style.setProperty('--left', left / g.opts.secs / 10 + '%'); c.classList.toggle('hot', s === 'countdown') }
}
async function handle(a) {
  if (a === 'close') return $('sheet').close()
  if (a === 'rules') return rules()
  if (a === 'full') return fullscreen()
  if (a === 'sound') { sound.state() === 'locked' ? sound.unlock().then(() => { sound.play('chip', {gain: .5}); audioControls() }) : sound.toggle(); audioControls(); return }
  if (a === 'levels') return mixer()
  if (a === 'voice') { sound.unlock(); sound.toggleDealer(); return mixer(true) }
  if (a === 'repair') return wheel?.retry()
  if (a === 'look') return wheel?.swap()
  if (a === 'exit') { if (practice) { leave(); return } return client.close() }
  if (busy) return
  busy = true
  try {
    if (a === 'demo' || a === 'demo8') { practice = createPractice({bots: a === 'demo8' ? 8 : 4, opts: {rounds: globalThis.ROULETTE_PREVIEW ? 3 : 5, secs: 20}, linger: !!globalThis.ROULETTE_PREVIEW, onRoom: accept}); return }
    E.need(live, 'Open the hosted website to create live rooms.')
    if (a === 'create') await client.create()
    if (a === 'join') await client.enter($('roomcode').value)
  } catch (e) { say(e.name === 'AbortError' || e instanceof TypeError ? 'Connection interrupted. Try again.' : e.message) }
  finally { busy = false }
}
// Browsers allow sound only after a tap or key press, so the first one anywhere on this page switches it on.
for (const type of ['pointerup', 'keydown', 'click']) addEventListener(type, e => { if (sound.state() === 'locked' && e.key !== 'Escape') sound.unlock() }, true)
addEventListener('keydown', e => { if (!g || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'KeyM') handle('sound'); else if (e.code === 'KeyD') { sound.toggleDealer(); if (!$('mixer').hidden) mixer(true) } else if (e.code === 'Escape') mixer(false) })
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); handle(b.dataset.a) } })
let idle
function stir() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (g && $('mixer').hidden) document.body.classList.add('idle') }, 4500) }
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, stir)
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint() })
addEventListener('pagehide', e => { if (!e.persisted) { wheel?.destroy(); sound.close() } })
setInterval(paint, 100)
entry(); client.resume()
