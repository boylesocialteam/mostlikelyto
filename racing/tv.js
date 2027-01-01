// TV page. Creates or shows a room, never takes a seat. The 3D racecourse fills the screen.
import {clockData} from './broadcast.js?v=9150'
import {winnerCard} from './winners.js?v=9150'
import {meeting} from './course/engine.js'
const fixture=()=>meeting(g.sid,g.opts.card)
import * as E from './engine.js?v=991'
import {createClient, load} from './net.js?v=9140'
import {createPractice} from './practice.js?v=9140'
import {createScene} from './scene.js?v=9150'
import {createSound, cues} from './sound.js'
import {running, nth} from './follow.js'
import {cover} from './cover.js'
import {inviteQR, crown} from './shared.js'
import {$, cr, signed, odds, btn, title, named, status, summary, raceType, raceName, kindOf, raceLine, rejoin, say, network, modal, rules, fullscreen, esc, pin, silk, cloth} from './ui.js?v=9140'

const live = location.protocol.startsWith('http')
let g = null, room = '', client, practice = null, scene = null, busy = false, sid = null, drawn = '', qr = ['', ''], heard = null
client = createClient({tv: true, onRoom: accept, onNetwork: network, onClosed(why) { leave(); if (why) say(why) }})
const now = () => practice ? practice.now() : client.now()
const sound = createSound({scene: () => scene?.api()})
let cardKey = '', field = []
const runners = () => { const k = E.raceId(g) + g.opts.card; if (k !== cardKey) { cardKey = k; field = E.runnersOf(g) } return field }

function entry() {
  const old = new URLSearchParams(location.search).get('room')?.toUpperCase() || load('tv')
  document.body.className = 'entry'
  $('entry').hidden = false; $('live').hidden = true
  $('entry').innerHTML = `<small>Game Night · Live from Kingswood Park</small>${title}${cover}
  <p>Open the racecourse here, then scan the code on each phone. The first player to join hosts.</p>
  <form id="join">${btn('create', 'Create room', 'primary')}<label for="roomcode">Or enter a room code</label><input id="roomcode" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD" value="${esc(old)}">${btn('join', 'Show this room', 'primary')}</form>
  ${btn('demo', 'Preview with computer players', 'wide')}${btn('rules', 'How to play', 'wide')}
  <p>2–8 players · Bets are placed on phones · Fictional credits only</p><p>The 3D racecourse is about 25 MB the first time it opens. Use a computer with a recent version of Chrome or Safari.</p><a href="index.html?display=tv">← Game Night</a>`
  $('join').onsubmit = e => { e.preventDefault(); handle('join') }
}
function begin() {
  document.body.className = 'display'
  $('entry').hidden = true; $('live').hidden = false
  if (scene) return
  scene = createScene($('tv'), {now, onState: () => { sound.fresh(); paint() }})
  $('code').textContent = room === 'DEMO' ? 'Preview' : room
}
function leave() {
  mixer(false); scene?.destroy(); scene = null; practice?.close(); practice = null; g = null; sid = null; drawn = ''; room = ''; heard = null
  $('over').innerHTML = ''; entry()
}
function accept(next, code) { room = code; begin(); sid = next.sid || ''; g = next; $('code').textContent = room === 'DEMO' ? 'Preview' : room; paint() }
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

// ---- Betting: the racecard and the players, either side of the parade.
const STATUS = {in: ['ok', 'Bets in'], pass: ['', 'Sitting out'], away: ['dim', 'Away'], open: ['wait', 'Choosing'], late: ['dim', 'No bet']}
const opened = () => g.deadline - g.opts.secs * 1000
function meetingBar(){
 const m=fixture()
 return `<div class="fixture94" style="--trim:${m.colour}"><b>${m.name}</b><span>${g.round===g.opts.rounds?'Feature · ':''}Grade ${g.opts.grade} · ${m.going}</span></div>`
}
function betting() {
  const fresh = now() - opened() < 2500, Y = raceType(g)
  return `${fresh ? `<div class="title-card"><small>${fixture().name} · ${g.round===g.opts.rounds?"Feature race":raceLine(g)}</small><h2>${raceName(Y)}</h2><p>${kindOf(Y)}</p></div>` : ''}
  ${meetingBar()}<section class="racecard${fresh ? ' late' : ''}"><header><b>Racecard</b><span>Form</span><span>Odds</span></header>${runners().map(r => `<div class="entryline" data-n="${r.number}">${cloth(r)}${silk(r)}<b>${esc(r.name)}</b><span class="form">${r.form}</span><strong>${odds(r.odds)}</strong></div>`).join('')}</section>
  <section class="players${fresh ? ' late' : ''}"><header><b>Place your bets</b><span class="clock"></span></header><div id="seats"></div><footer><span id="ready"></span><span>Staked <b id="pot">0</b></span></footer></section>
  <div class="five" id="five" aria-hidden="true"></div>`
}
let beat = 0, down = null, joined = null
function updateBetting() {
  const ids = g.players.map(p => p.id).join()
  if ($('seats').dataset.ids !== ids) { $('seats').dataset.ids = ids; $('seats').innerHTML = g.players.map(p => seatRow(p, '<em></em>')).join('') }
  g.players.forEach((p, i) => {
    const b = g.bets[p.id], [cl, text] = b ? STATUS[b.st] : ['dim', p.from > g.round ? 'Next race' : 'Watching'], el = $('seats').children[i].querySelector('em')
    if (el.textContent !== text) { el.className = cl; el.textContent = text }
  })
  const [a, b] = E.readyCount(g), ready = `${a} of ${b} ready${g.paused ? ' · Pausing after this race' : ''}`
  if ($('ready').textContent !== ready) $('ready').textContent = ready
  const total = pot(); count($('pot'), total, {from: $('pot')._to ?? 0, ms: 600})
  // The runner in the picture is picked out on the card.
  const on = scene?.state === 'ready' ? Math.floor(Math.max(0, now() - opened()) / 5000) % 8 + 1 : 0
  for (const r of $('over').querySelectorAll('.entryline')) r.classList.toggle('on', +r.dataset.n === on)
  const left = Math.ceil((g.deadline - now()) / 1000), five = left > 0 && left <= 5 ? String(left) : ''
  if ($('five').textContent !== five) { $('five').textContent = five; if (five && !calm) { $('five').classList.remove('beat'); void $('five').offsetWidth; $('five').classList.add('beat') } }
  if (left !== beat) { if (left > 0 && left <= 5) sound.play(left === 1 ? 'tock' : 'tick', {gain: .34 + .03 * (5 - left)}); beat = left }
  const now2 = Object.keys(g.bets).filter(id => g.bets[id].st === 'in')
  if (down) for (const id of now2) if (!down.has(id)) sound.play('ticket', {gain: .5})
  down = new Set(now2)
}

// ---- The race: who is cheering for what, shown for the first few seconds and then cleared away.
function backers() {
  const rows = g.players.filter(p => g.bets[p.id]?.st === 'in').map(p => {
    const sum = new Map(); for (const [id, a] of g.bets[p.id].slip) for (const n of id.slice(1)) sum.set(+n, (sum.get(+n) || 0) + a)
    const top = [...sum].sort((a, b) => b[1] - a[1]).map(x => x[0])
    return `<div class="seat">${pin(p)}<span class="who">${named(p)}</span>${top.slice(0, 3).map(n => cloth(runners()[n - 1])).join('')}${top.length > 3 ? `<em>+${top.length - 3}</em>` : ''}</div>`
  })
  return `<section class="players backers"><header><b>Who’s on what</b></header>${rows.join('')}</section>`
}
// Without 3D: the same race as a running order.
const plain = () => `<section class="plain"><header><b>${raceName(raceType(g))}</b><span id="left"></span></header><div class="run"><i id="share"></i></div><div class="order">${runners().map(r => `<div class="spot" data-n="${r.number}"><b class="pos"></b>${cloth(r)}${silk(r)}<span class="who">${esc(r.name)}</span></div>`).join('')}</div><p>The 3D picture is not available on this screen, so the race is shown as a running order. ${btn('repair', 'Try 3D again')}</p></section>`
// Use the live order only. Never read out the result ahead of the finish.
function tracker(){
 const groups=runners().map(r=>({r,players:g.players.filter(p=>g.bets[p.id]?.st==='in'&&g.bets[p.id].slip.some(([id])=>id.slice(1).includes(String(r.number))))})).filter(x=>x.players.length)
 return `<div id="challenge" hidden></div><div class="tracker94"><header>${fixture().name} · Backed</header>${groups.map(({r,players})=>`<div data-runner="${r.number}"><b>–</b>${cloth(r)}<span>${esc(r.name)}</span><aside>${players.map(pin).join('')}</aside></div>`).join('')}<p class="cashed" hidden></p></div>`
}
function track(){
 const box=document.querySelector('.tracker94');if(!box)return
 const t=now(),f=running(g.race,t)
 box.hidden=f.over
 const story=$('challenge')
 if(story){
  const remaining=raceType(g).sec-(t-g.race.startAt)/1000
  const leader=f.list[0].n
  const fans=g.players.filter(p=>g.bets[p.id]?.st==='in'&&!g.bets[p.id].cash&&g.bets[p.id].slip.some(([id])=>id==='w'+leader))
  story.hidden=remaining>14||remaining<4||!fans.length
  const label=fans.map(p=>p.name).join(', ')
  if(!story.hidden&&story.dataset.key!==leader+label){
   story.dataset.key=leader+label
   story.innerHTML=`<small>Leading · No. ${leader}</small><b>${esc(runners()[leader-1].name)}</b><span>Backed to win by ${esc(label)}</span>`
  }
 }
 // Tell the room when somebody takes the money.
 const outs=g.players.filter(p=>g.bets[p.id]?.cash).sort((a,b)=>g.bets[b.id].cash.at-g.bets[a.id].cash.at),note=box.querySelector('.cashed'),text=outs.length?`${outs[0].name} cashed out · ${cr(g.bets[outs[0].id].cash.v)}`:''
 if(note.textContent!==text){note.textContent=text;note.hidden=!text;note.classList.remove('pop');void note.offsetWidth;note.classList.add('pop')}
 if(f.over)return
 f.list.forEach((h,i)=>{const row=box.querySelector(`[data-runner="${h.n}"]`);if(row){row.style.order=i;row.firstChild.textContent=nth(i)}})
}
function updatePlain() {
  const t=now(),f=running(g.race,t)
  const data=clockData(raceType(g),(t-g.race.startAt)/1000,f.list[0].x)
  $('left').textContent=[data.time,data.distance,data.label?data.jumps+' '+data.label:''].filter(Boolean).join(' · '); $('share').style.width = f.share * 100 + '%'
  f.list.forEach((h, i) => { const r = $('over').querySelector(`.spot[data-n="${h.n}"]`); r.style.setProperty('--i', i); r.querySelector('.pos').textContent = i + 1 })
}

// ---- Winnings and standings share one board: the same rows first show the result, then climb or fall.
function board() {
  const [a, b, c] = g.last.order, R = runners(), rows = new Map(g.last.rows.map(r => [r.id, r])), list = people(), size = list.length
  const names = {in: '', pass: 'Sat out', late: 'No bet placed', away: 'Away'}
  return `<section class="board" style="--n:${Math.max(5, size)}"><header><div><small id="over-title">${raceLine(g)}</small><h2 id="board-title"></h2></div><div class="landed">${[a, b, c].map((n, i) => `<span>${nth(i)}</span>${cloth(runners()[n-1])}<b>${esc(R[n - 1].name)}</b>`).join('')}</div></header>
  <div class="heads"><span></span><span>Profit or loss</span><span>Balance</span></div><div class="lines">${list.map(({p}) => {
    const r = rows.get(p.id), bet = r?.st === 'in', star = r?.forecast ? 'Landed the forecast' : r?.winner ? `Backed ${esc(R[a - 1].name)}` : ''
    const sub = !r ? (E.worth(p) ? 'Joined late' : 'Out of credits') : !bet ? names[r.st] : r.cash ? `Cashed out for ${cr(r.cash)} · staked ${cr(r.stake)}` : r.net === 0 ? `Broke even · ${cr(r.stake)} staked and returned` : `Staked ${cr(r.stake)} · returned ${cr(r.gross)}`
    return `<div class="line${star ? ' star-line' : ''}" data-id="${esc(p.id)}"><span class="rank"></span>${pin(p)}<span class="who"><b>${named(p)}</b><small>${star ? `<em class="star">${star}</em> ` : ''}${sub}</small></span><span class="move"></span><b class="net ${bet ? r.net > 0 ? 'up' : r.net < 0 ? 'down' : '' : 'none'}">${bet ? '' : '—'}</b><b class="bal"></b></div>`
  }).join('')}</div></section>`
}
const lineOf = p => $('over').querySelector(`.line[data-id="${CSS.escape(p.id)}"]`)
const arrange = order => order.forEach((p, i) => lineOf(p)?.style.setProperty('--i', i))
function updateBoard(s, first) {
  const rows = new Map(g.last.rows.map(r => [r.id, r])), list = people(), net = p => rows.get(p.id)?.st === 'in' ? rows.get(p.id).net : -Infinity
  const before = list.map(({p, rank}) => ({p, rank: rows.get(p.id)?.was ?? rank})), old = [...before].sort((a, b) => a.rank - b.rank)
  const text = s === 'standings' ? 'Standings' : [...rows.values()].some(r => r.net > 0) ? 'Winnings' : 'Race result'
  if ($('board-title').textContent !== text) $('board-title').textContent = text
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
  if (!el.dataset.step) { el.dataset.step = 'old'; el.classList.add('table'); $('over-title').textContent = 'After race ' + g.round; arrange(old.map(x => x.p)) }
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
  return `<div class="curtain"></div><div class="finale"><div class="winner"><div class="crown">${crown}</div><small>${top.length > 1 ? 'Joint winners' : 'Winner'}</small><h2>${top.map(x => named(x.p)).join(' &amp; ')}</h2>
  <div class="podium">${order.map(({p, rank}) => `<div data-rank="${rank}" style="--k:${Math.min(3, rank)}">${pin(p)}<b>${named(p)}</b><strong style="--rise:${[0, 14, 10.5, 8][rank] ?? 5}"><span>${place(rank, list)}</span>${cr(E.worth(p))}</strong></div>`).join('')}</div></div>
  <div class="final"><h2>Final standings</h2>${list.map(({p, rank}) => seatRow(p, `<em class="${profit(p) > 0 ? 'up' : profit(p) < 0 ? 'down' : ''}">${signed(profit(p))}</em><b>${cr(E.worth(p))}</b>`, `<span class="rank">${place(rank, list)}</span>`)).join('')}</div>
  <div class="honours">${E.awards(g).map((a, i) => `<div style="--k:${i}"><small>${a.name}</small><b>${a.winners.length > 3 ? a.winners.length + ' players' : a.winners.map(named).join(' &amp; ') || '—'}</b><span>${a.value}</span></div>`).join('')}</div></div>`
}
function view(s) {
  const t = now()
  if (s === 'lobby') {
    if (qr[0] !== room) qr = [room, inviteQR(new URL('racing.html?room=' + room, location.href).href)]
    const n = g.players.length, here = g.players.filter(p => E.connected(p, t)).length, why = {loading: 'Bringing the runners into the paddock…', failed: 'This screen cannot show the 3D racecourse. Races will be shown as a running order.', ready: ''}[scene?.state]
    return `<div class="lobby"><div>${title}<small>Scan to join · Room code</small><div class="code">${room}</div>${qr[1]}<p>Open Game Night on your phone and choose Race Day.</p></div>
    <aside class="roster"><header><b>Players</b><span>${n} / 8</span></header><div class="cards" style="--n:${Math.max(n, 1)}">${g.players.map(p => { const st = status(g, p, t), fresh = joined && !joined.has(p.id); return `<div class="${fresh ? 'arrived' : ''}${st === 'Away' ? ' away' : ''}">${pin(p)}<strong>${named(p)}</strong><em class="${st === 'Host' ? 'host' : ''}">${st === 'Online' ? 'Ready' : st}</em></div>` }).join('') || '<div class="none"><strong>Waiting for players</strong><em>The first phone to join hosts</em></div>'}</div>
    <footer><b>${here < 2 ? n ? 'Waiting for 1 more player' : 'Scan the code to join' : `${here} ready · ${named(E.seatOf(g, g.host) ?? g.players[0])} can start`}</b><span>${summary(g)}</span>${why ? `<span class="why">${why}</span>` : ''}</footer></aside></div>`
  }
  if (s === 'intro') return `<div class="intro opener"><small>Live from Kingswood Park · Grade ${g.opts.grade} · ${fixture().going} going</small>${title}<h2 style="color:${fixture().colour}">${fixture().name}</h2><div class="programme94">${Array.from({length:g.opts.rounds},(_,i)=>`<span><b>${i+1}</b>${E.typeOf(g.opts,i+1).toUpperCase()}</span>`).join('')}</div><p>${cr(g.opts.start)} credits each · ${g.opts.rounds} races · Highest balance wins</p></div>`
  if (s === 'betting') return betting()
  if (s === 'locked') return `<div class="title-card closing"><small>${raceLine(g)}</small><h2>${raceType(g).kind==='flat'?'To the stalls':'To the start'}</h2><p>${cr(pot())} credits staked</p></div>`
  if (s === 'racing') return scene?.state === 'failed' ? plain() : t - g.race.startAt < 9000 ? backers() : tracker()
  if (s === 'skipped') return `<div class="banner pop"><small>${raceLine(g)}</small><h2>No bets on this race</h2><p>Nobody was charged</p></div>`
  // The scene shows its own result card. This is only for a screen without it.
  if (s === 'reveal') return scene?.state === 'ready' ? '<div class="cut914"></div>' : `<section class="plain"><header><b>Official result</b><span>${raceName(raceType(g))}</span></header><div class="order">${g.last.order.map((n, i) => `<div class="spot" style="--i:${i}"><b class="pos">${i + 1}</b>${cloth(runners()[n-1])}${silk(runners()[n-1])}<span class="who">${esc(runners()[n - 1].name)}</span><strong>${odds(runners()[n - 1].odds)}</strong></div>`).join('')}</div></section>`
  if (s === 'connections') return winnerCard(g)
  if (s === 'winnings') return board()
  if (s === 'hold') { const [h, p] = rejoin[g.hold]; return `<div class="banner pop"><small>${g.round < g.opts.rounds ? 'Next up: race ' + (g.round + 1) + ' of ' + g.opts.rounds : ''}</small><h2>${h}</h2><p>${p}</p></div>` }
  return ending()
}
function audioControls() {
  sound.sync()
  const state = sound.state(), button = $('sound'), text = {locked: 'Turn on sound', on: 'Mute', muted: 'Unmute'}[state]
  if (button.textContent !== text) button.textContent = text
  button.classList.toggle('wanted', state !== 'on'); button.classList.toggle('ask', state === 'locked')
}
// ---- Sound settings, kept on this device.
const SLIDERS = [['master', 'Overall volume'], ['voice', 'Commentator'], ['race', 'Horses and crowd'], ['effects', 'Tickets and clock']]
function mixer(open = $('mixer').hidden) {
  $('mixer').hidden = !open; $('levels').setAttribute('aria-expanded', String(open))
  if (!open) return
  const s = sound.settings(), row = ([k, name]) => `<label>${name}<input type="range" min="0" max="100" step="5" data-level="${k}" value="${Math.round(s[k] * 100)}"><output>${Math.round(s[k] * 100)}</output></label>`
  $('mixer').innerHTML = `<h3>Sound</h3>${SLIDERS.map(row).join('')}<button type="button" data-a="caller" aria-pressed="${s.caller}">${s.caller ? 'Commentator on' : 'Commentator off'}</button>`
}
$('mixer').addEventListener('input', e => { const k = e.target.dataset.level; if (!k) return; sound.unlock(); sound.change({[k]: e.target.value / 100}); e.target.nextElementSibling.textContent = e.target.value })
$('mixer').addEventListener('change', e => { const k = e.target.dataset.level; if (k === 'effects' || k === 'master') sound.play('ticket', {gain: .5}) })
const SCENE = {countdown: 'betting', standings: 'winnings'}
function picture(s) {
  if (!scene) return
  if (g.phase === 'race' || g.phase === 'results' && g.last.order) scene.show({race: g.race})
  else if (g.phase === 'betting') scene.show({parade: {id: E.raceId(g), type: E.typeOf(g.opts, g.round), number: g.round, since: opened()}})
  else if (s === 'lobby' || s === 'intro' || s === 'end') scene.show({})
}
function paint() {
  if (!g) return
  const s = E.stage(g, now()), at = s==='reveal' && now()-g.last.at>=E.TIME.official ? 'connections' : SCENE[s] ?? s
  picture(s); audioControls()
  scene?.api()?.winnerReturn?.(at==='connections' ? now()-g.last.at-E.TIME.official : null)
  const moment = [g.sid, g.round, s].join('/')
  if (moment !== heard) { if (heard !== null) for (const [name, o] of cues(g, s)) sound.play(name, o); heard = moment; if (at !== 'betting') { down = null; beat = 0 } }
  // Live scenes are updated in place. The rest are redrawn when the room changes.
  const steady = ['betting', 'winnings', 'locked', 'racing', 'end'].includes(at)
  const key = JSON.stringify([at, room, g.sid, g.round, steady ? 0 : g.rev, at === 'betting' || at === 'winnings' ? 0 : scene?.state, s === 'lobby' && g.players.map(p => status(g, p, now())), s === 'racing' && now() - g.race.startAt < 9000])
  const first = key !== drawn
  if (first) {
    const same = drawn && JSON.parse(drawn)[0] === at
    drawn = key; $('over').innerHTML = view(at)
    joined = at === 'lobby' ? new Set(g.players.map(p => p.id)) : null
    if (same) for (const el of $('over').querySelectorAll('.pop')) el.style.animation = 'none'
  }
  if ($('live').dataset.stage !== s) $('live').dataset.stage = s
  document.body.classList.toggle('no3d', scene?.state === 'failed'); $('fix').hidden = scene?.state !== 'failed'; $('bar').hidden = s === 'racing' || s === 'locked'
  if (at === 'racing') track()
  if (at === 'betting') updateBetting()
  if (at === 'winnings') updateBoard(s, first)
  if (s === 'racing' && scene?.state === 'failed') updatePlain()
  tally()
  const c = $('over').querySelector('.clock')
  if (c) { const left = Math.max(0, g.deadline - now()); c.textContent = Math.ceil(left / 1000); c.classList.toggle('hot', s === 'countdown') }
}
async function handle(a) {
  if (a === 'close') return $('sheet').close()
  if (a === 'rules') return rules()
  if (a === 'full') return fullscreen()
  if (a === 'sound') { sound.state() === 'locked' ? sound.unlock().then(() => { sound.play('ticket', {gain: .5}); audioControls() }) : sound.toggle(); audioControls(); return }
  if (a === 'levels') return mixer()
  if (a === 'caller') { sound.unlock(); sound.change({caller: !sound.settings().caller}); return mixer(true) }
  if (a === 'repair') return scene?.retry()
  if (a === 'exit') { if (practice) { leave(); return } return client.close() }
  if (busy) return
  busy = true
  try {
    if (a === 'demo') { practice = createPractice({bots: 4, opts: {rounds: 3, secs: 30, card: 'mixed'}, onRoom: accept}); return }
    E.need(live, 'Open the hosted website to create live rooms.')
    if (a === 'create') await client.create()
    if (a === 'join') await client.enter($('roomcode').value)
  } catch (e) { say(e.name === 'AbortError' || e instanceof TypeError ? 'Connection interrupted. Try again.' : e.message) }
  finally { busy = false }
}
// Browsers allow sound only after a tap or key press, so the first one anywhere on this page switches it on.
for (const type of ['pointerup', 'keydown', 'click']) addEventListener(type, e => { if (e.key !== 'Escape' && (sound.state() === 'locked' || scene?.api()?.audioState?.() === 'locked')) sound.unlock() }, true)
addEventListener('keydown', e => { if (!g || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'KeyM') handle('sound'); else if (e.code === 'KeyF') fullscreen(); else if (e.code === 'KeyC') { sound.change({caller: !sound.settings().caller}); if (!$('mixer').hidden) mixer(true) } else if (e.code === 'Escape') mixer(false) })
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); handle(b.dataset.a) } })
let idle
function stir() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (g && $('mixer').hidden) document.body.classList.add('idle') }, 4500) }
for (const type of ['pointermove', 'pointerdown', 'keydown']) addEventListener(type, stir)
document.addEventListener('visibilitychange', () => { sound.fresh(); sound.sync(); if (!document.hidden) paint() })
addEventListener('pagehide', e => { if (!e.persisted) { scene?.destroy(); sound.close() } })
setInterval(paint, 100)
entry(); client.resume()
