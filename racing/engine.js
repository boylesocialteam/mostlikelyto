// Game Night Racing rules. Built on the Roulette room engine. One plain JSON room, changed only by the functions below.
// Every device runs the same code. The room write is conditional (ETag), so for each step
// exactly one device's version is saved and everybody else reads it.
import {openWallet, normalWallet, hold, release, settle, netWorth, held} from '../credits.js'
import {checkSlip, payout, drawOrder, hits} from './bets.js'
import {TYPES, SIMS, dealMeeting, card, length, price} from './course/engine.js'
import {fairOffer, cashWindowOpen} from './live.js?v=991'

export const VERSION = 110
export const TIME = {intro: 7000, lead: 5000, official: 6500, reveal: 12500, winnings: 6500, table: 5000, skip: 3600, countdown: 10000}
export const RESULTS = TIME.reveal + TIME.winnings + TIME.table
export const AWAY = 35000, HOST_AWAY = 45000, TV_AWAY = 18000, EXPIRES = 21600000
export const CHOICES = {start: [500, 1000, 2500, 5000, 10000], rounds: [3, 4, 6, 8, 10], secs: [30, 45, 60, 90], card: ['mixed', 'flat', 'jumps', 'quick'], grade: [1, 2, 3, 4, 5]}
export const DEFAULTS = {start: 1000, rounds: 6, secs: 45, card: 'mixed', grade: 3, cash: true}
export const CARDS = {mixed: 'Mixed card', flat: 'Flat racing', jumps: 'Jump racing', quick: 'Short races'}
// The race programme. Every meeting builds to a feature race.
const PLAN = {mixed: [['sprint', 'hurdles', 'mile', 'chase', 'stayers'], 'national'], flat: [['sprint', 'mile'], 'stayers'], jumps: [['hurdles', 'chase'], 'national'], quick: [['sprint', 'mile'], 'mile']}
export const typeOf = (opts, n) => n >= opts.rounds ? PLAN[opts.card][1] : PLAN[opts.card][0][(Math.max(1, n) - 1) % PLAN[opts.card][0].length]
export const minutes = opts => { let s = 7; for (let n = 1; n <= opts.rounds; n++) s += TYPES[typeOf(opts, n)].sec + opts.secs * .8 + 38; return Math.round(s / 60) }
// The race on now, or the next one up. The runners come from the id, so every device deals the same card.
// The race's grade is part of its id, so it reaches the 3D course too.
export const raceId = (g, n = g.round) => g.sid + '/' + Math.max(1, n) + (g.draws ? '/D'+g.draws[Math.max(1,n)-1] : '') + '/G' + (g.opts.grade || 3)
export const cardOf = (g, n) => card(raceId(g, n), typeOf(g.opts, n))
export const runnersOf = g => cardOf(g, g.round)
// "Flat Sprint, Hurdles, Flat Mile and National."
export const programme = opts => { const l = Array.from({length: opts.rounds}, (_, i) => TYPES[typeOf(opts, i + 1)].label); return l.length > 5 ? 'Finishes with the ' + l.at(-1) + '.' : l.slice(0, -1).join(', ') + ' and ' + l.at(-1) + '.' }

export const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('')
// Uniform 0 to n-1 from the platform's secure generator. Rejection sampling removes modulo bias.
export function randomBelow(n, fill = a => crypto.getRandomValues(a)) {
  const a = new Uint32Array(1), limit = 4294967296 - 4294967296 % n
  do fill(a); while (a[0] >= limit)
  return a[0] % n
}
const live = {draw: runners => drawOrder(runners, () => (randomBelow(4294967296 / 2) + .5) / (4294967296 / 2)), sim: () => 1 + randomBelow(SIMS), uid}

export function need(ok, why = 'That moment has passed.') { if (!ok) throw Error(why) }
export function newRoom(t, tv) {
  return {v: VERSION, born: t, tv: tv ? t : 0, phase: 'lobby', players: [], host: '', opts: {...DEFAULTS}, sid: '', round: 0, rev: 0, match: 0,
    deadline: 0, bets: {}, history: [], sims: [], settled: '', hold: '', paused: false, endNext: false}
}
// Firebase removes empty arrays, empty objects and nulls.
export function normal(g) {
  if (!g || g.v !== VERSION) return g
  g.opts.cash ??= true; g.opts.grade ??= 3; g.players ??= []; g.bets ??= {}; g.history ??= []; g.sims ??= []
  for (const p of g.players) if (p.wallet) normalWallet(p.wallet)
  for (const b of Object.values(g.bets)) b.slip ??= []
  if (g.last) g.last.rows ??= []
  return g
}
export const seatOf = (g, id) => g.players.find(p => p.id === id)
export const connected = (p, t) => !!p && (p.bot || t - p.seen <= AWAY)
export const tvOn = (g, t) => t - g.tv < TV_AWAY
export const lastSeen = g => Math.max(g.tv || 0, g.born || 0, ...(g.players || []).map(p => p.seen || 0))
export const expired = (g, t) => !g || t - lastSeen(g) >= EXPIRES
export const worth = p => p.wallet ? netWorth(p.wallet) : 0
export const playing = g => ['intro', 'betting', 'race', 'results', 'hold'].includes(g.phase)
export const inMatch = (g, p) => !!p.wallet && p.from <= Math.max(1, g.round)
const key = g => 'r' + g.round

export function join(g, id, name, t, token = 0) {
  const old = seatOf(g, id)
  if (old) { touch(g, id, t); return old }
  need(g.players.length < 8, 'All eight seats are taken.')
  name = String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, 14)
  need(name, 'Enter a name.')
  need(!g.players.some(p => p.name.toLowerCase() === name.toLowerCase()), 'That name is taken.')
  const free = [...Array(8).keys()].filter(i => !g.players.some(p => p.token === i))
  const p = {id, name, token: free.includes(token) ? token : free[0], seen: t, from: 1}
  // A new player during a match starts at the next betting window with the opening credits.
  if (g.phase !== 'lobby') { p.from = g.phase === 'intro' ? 1 : g.round + 1; p.wallet = openWallet(g.opts.start); stats(p) }
  g.players.push(p)
  if (!g.host) g.host = id
  g.rev++
  return p
}
function stats(p) { p.hits = 0; p.best = 0; p.rank = 0; p.run = 0; p.streak = 0; p.price = 0; p.low = p.wallet.start }

export function touch(g, id, t) {
  const p = seatOf(g, id)
  if (!p) return
  p.seen = t
  if (g.phase === 'betting' && g.bets[id]?.st === 'away' && t < g.deadline) { g.bets[id].st = 'open'; g.rev++ }
}

export const contenders = g => g.players.filter(p => inMatch(g, p))
export function ranking(g) {
  const all = contenders(g).sort((a, b) => worth(b) - worth(a))
  return all.map(p => ({p, rank: 1 + all.filter(q => worth(q) > worth(p)).length}))
}
// What the audience should see now. Derived from the saved deadlines, never from an animation.
export function stage(g, t) {
  if (g.phase === 'betting') return g.deadline - t <= TIME.countdown ? 'countdown' : 'betting'
  if (g.phase === 'race') return t < g.race.startAt ? 'locked' : 'racing'
  if (g.phase === 'results') {
    if (!g.last.order) return 'skipped'
    const d = t - g.last.at
    return d < TIME.reveal ? 'reveal' : d < TIME.reveal + TIME.winnings ? 'winnings' : 'standings'
  }
  return g.phase
}
export const ready = g => { const all = Object.values(g.bets); return all.length > 0 && all.every(b => b.st !== 'open') }
export const readyCount = g => { const all = Object.values(g.bets).filter(b => b.st !== 'away'); return [all.filter(b => b.st !== 'open').length, all.length] }

function blocker(g, t) {
  if (g.paused) return 'paused'
  if (!tvOn(g, t)) return 'tv'
  if (!g.players.some(p => worth(p) > 0 && connected(p, t))) return 'away'
  return ''
}
function advance(g, t) {
  if (g.endNext || g.round >= g.opts.rounds || !g.players.some(p => worth(p) > 0)) return finish(g)
  const why = blocker(g, t)
  if (why) { g.phase = 'hold'; g.hold = why; g.deadline = 0; g.rev++; return }
  g.round++
  g.phase = 'betting'; g.hold = ''; g.bets = {}
  for (const p of g.players) if (p.from <= g.round && worth(p) > 0) g.bets[p.id] = {st: connected(p, t) ? 'open' : 'away', slip: [], stake: 0}
  g.deadline = t + g.opts.secs * 1000
  g.rev++
}
function finish(g) { g.phase = 'end'; g.deadline = 0; g.hold = ''; g.paused = g.endNext = false; g.bets = {}; g.rev++ }

function lock(g, t, sys) {
  let total = 0
  for (const b of Object.values(g.bets)) { if (b.st === 'open') b.st = 'late'; total += b.stake }
  g.rev++
  if (!total) { // Nobody staked. The race is used up, so this can never loop forever.
    g.last = {n: g.round, at: t, rows: []}
    g.phase = 'results'; g.deadline = t + TIME.skip
    return
  }
  // The only draw in the game: the finishing order, weighted by price, and which simulation shows it. Saved with the lock, before any horse moves.
  const type = typeOf(g.opts, g.round), startAt = t + TIME.lead
  let sim = sys.sim(); for (let i = 0; i < 20 && g.sims.includes(type + sim); i++) sim = sys.sim()
  g.sims = [...g.sims, type + sim]
  g.race = {id: raceId(g), n: g.round, type, sim, order: sys.draw(runnersOf(g)), lockedAt: t, startAt, endAt: startAt + Math.round(length(type, sim) * 1000)}
  g.phase = 'race'; g.deadline = g.race.endAt
}
function pay(g, t) {
  if (g.settled === g.race.id) return
  const {order, type} = g.race, runners = runnersOf(g), was = new Map(contenders(g).map(p => [p.id, p.rank || 0])), rows = []
  for (const p of g.players) {
    const b = g.bets[p.id]
    if (!b) continue
    const cash = b.cash?.v ?? 0, gross = cash || (b.st === 'in' ? payout(b.slip, order, runners) : 0)   // a cashed-out slip is closed: it pays the agreed amount and nothing else
    if (b.st === 'in') need(settle(p.wallet, key(g), gross), 'Settlement mismatch.')
    const net = gross - b.stake
    if (net > 0) { p.hits++; p.best = Math.max(p.best, net) }
    // Match statistics for the awards. Sitting out neither extends nor ends a winning streak.
    if (b.st === 'in') { p.run = net > 0 ? (p.run || 0) + 1 : 0; p.streak = Math.max(p.streak || 0, p.run) }
    const won = b.st === 'in' && !cash ? hits(b.slip, order) : []
    if (won.some(([id]) => id === 'w' + order[0])) p.price = Math.max(p.price || 0, Math.round(price(runners[order[0] - 1].odds) * 100))
    p.low = Math.min(p.low ?? p.wallet.start, worth(p))
    const row = {id: p.id, st: b.st, stake: b.stake, gross, net, bal: worth(p)}
    if (cash) row.cash = cash
    if (won.some(([id]) => id[0] === 'w')) row.winner = true
    if (won.some(([id]) => id[0] === 'f')) row.forecast = true
    rows.push(row)
  }
  for (const {p, rank} of ranking(g)) { p.rank = rank; const r = rows.find(r => r.id === p.id); if (r) { r.rank = rank; r.was = was.get(p.id) || rank } }
  g.settled = g.race.id
  g.history = [...g.history, [g.round, type, ...order.slice(0, 3)]]
  g.last = {n: g.round, order, at: t, rows}
  g.phase = 'results'; g.deadline = t + RESULTS; g.rev++
}
function hostCheck(g, t) {
  const h = seatOf(g, g.host)
  if (h && t - h.seen <= HOST_AWAY) return null
  return g.players.find(p => !p.bot && p.id !== g.host && t - p.seen < 30000) ?? null
}
// Is a timed step overdue? Cheap to ask on every poll.
export function due(g, t) {
  if (hostCheck(g, t)) return true
  if (g.phase === 'hold') return blocker(g, t) !== g.hold
  return g.phase !== 'lobby' && g.phase !== 'end' && (t >= g.deadline || g.phase === 'betting' && ready(g))
}
// Moves the room on by one step if it is due. Safe to call from any device, any number of times.
export function maintain(g, t, sys = live) {
  const host = hostCheck(g, t)
  if (host) { g.host = host.id; g.rev++ }
  if (!due(g, t)) return
  if (g.phase === 'betting') lock(g, t, sys)
  else if (g.phase === 'race') pay(g, t)
  else if (g.phase === 'intro' || g.phase === 'results') advance(g, t)
  else if (g.phase === 'hold') { blocker(g, t) ? (g.hold = blocker(g, t), g.rev++) : advance(g, t) }
}

const HOST = ['setup', 'start', 'lobby', 'pause', 'resume', 'finish', 'remove', 'handover']
export function act(g, id, a, v, t, sys = live) {
  const me = seatOf(g, id)
  need(me, 'Rejoin this room.')
  maintain(g, t, sys)
  touch(g, id, t)
  if (HOST.includes(a)) {
    need(g.host === id, 'Only the host can do that.')
    if (a === 'setup') {
      need(g.phase === 'lobby', 'Change settings before the game starts.')
      need(CHOICES.start.includes(v?.start) && CHOICES.rounds.includes(v?.rounds) && CHOICES.secs.includes(v?.secs) && CHOICES.card.includes(v?.card), 'Choose one of the listed settings.')
      g.opts = {start: v.start, rounds: v.rounds, secs: v.secs, card: v.card, grade: CHOICES.grade.includes(v.grade) ? v.grade : DEFAULTS.grade, cash: v.cash !== false}
    }
    if (a === 'start') {
      need(g.phase === 'lobby' || g.phase === 'end', 'The game has already started.')
      need(tvOn(g, t), 'Open this room on a TV first. The races are run on the big screen.')
      need(g.players.filter(p => connected(p, t)).length >= 2, 'Two connected players are needed.')
      Object.assign(g, {sid: sys.uid(), match: g.match + 1, round: 0, bets: {}, history: [], sims: [], settled: '', hold: '', paused: false, endNext: false, phase: 'intro', deadline: t + TIME.intro})
      const types=Array.from({length:g.opts.rounds},(_,i)=>typeOf(g.opts,i+1))
      Object.assign(g,dealMeeting(g.sid,types,g.opts.grade||3,g.recent||[]))
      delete g.race; delete g.last
      for (const p of g.players) { p.wallet = openWallet(g.opts.start); p.from = 1; stats(p) }
    }
    if (a === 'lobby') {
      need(g.phase === 'end')
      Object.assign(g, {phase: 'lobby', round: 0, bets: {}, history: [], settled: '', sid: '', deadline: 0})
      delete g.race; delete g.last
      g.players = g.players.filter(p => connected(p, t))
      for (const p of g.players) { delete p.wallet; p.from = 1 }
    }
    if (a === 'pause') { need(playing(g)); g.paused = true }
    if (a === 'resume') { need(playing(g)); g.paused = false; if (g.phase === 'hold') maintain(g, t, sys) }
    if (a === 'finish') {
      need(playing(g), 'The game is already over.')
      if (g.phase === 'race') g.endNext = true // A locked race is always run and paid first.
      else {
        // The current window never happened: stakes go back once.
        if (g.phase === 'betting') { for (const p of g.players) if (p.wallet) release(p.wallet, key(g)); g.round-- }
        finish(g)
      }
    }
    if (a === 'remove') {
      const p = seatOf(g, v)
      need(g.phase === 'lobby' && p && v !== id, 'Players can only be removed in the lobby.')
      g.players = g.players.filter(q => q !== p)
    }
    if (a === 'handover') {
      const p = seatOf(g, v)
      need(p && v !== id && !p.bot && connected(p, t), 'Choose a connected player.')
      g.host = v
    }
  } else if (a === 'leave') {
    if (g.phase === 'lobby') g.players = g.players.filter(p => p.id !== id)
    else me.seen = 0 // The seat, balance and any locked bet are kept for a return.
    if (g.host === id) g.host = (g.players.find(p => p.id !== id && !p.bot && connected(p, t)) ?? g.players.find(p => !p.bot))?.id ?? ''
  } else if (a === 'cashout') {
    // Closes a whole slip during the race for an agreed amount. It is paid with everyone else's, when the race is settled.
    const b = g.bets[id]
    if (b?.cash) return
    need(g.opts.cash, 'Cash out is switched off for this game.')
    need(v?.sid === g.sid && v?.n === g.round && g.phase === 'race', 'That race has gone.')
    need(b?.st === 'in', 'You have no bets on this race.')
    need(cashWindowOpen(g.race, t), 'Cash out has closed for this race.')
    need(Number.isSafeInteger(v.offer) && v.offer > 0 && v.offer <= fairOffer(b.slip, g.race, runnersOf(g), t), 'That offer has gone. Try the new one.')
    b.cash = {v: v.offer, at: t}
  } else if (['bet', 'cancel', 'pass', 'unpass'].includes(a)) {
    const b = g.bets[id]
    if (a === 'bet' && b?.st === 'in' && v?.sid === g.sid && v?.n === g.round && b.op === v?.op) return // Same slip sent twice.
    need(v?.sid === g.sid && v?.n === g.round, 'That race has gone.')
    need(g.phase === 'betting' && t < g.deadline, 'Betting is closed for this race.')
    need(b, worth(me) ? 'You join from the next race.' : 'You are out of credits.')
    if (a === 'bet') {
      need(b.st !== 'in', 'Your bets are already in.')
      const stake = checkSlip(v.slip)
      need(typeof v.op === 'string' && v.op, 'That bet is not valid.')
      need(stake <= me.wallet.bal, 'Not enough credits for that slip.')
      hold(me.wallet, key(g), stake)
      Object.assign(b, {st: 'in', slip: v.slip.map(r => [...r]), stake, op: v.op})
    }
    if (a === 'cancel') { need(b.st === 'in', 'No confirmed bets to change.'); release(me.wallet, key(g)); Object.assign(b, {st: 'open', slip: [], stake: 0, op: ''}) }
    if (a === 'pass') { need(b.st === 'open', 'Your bets are already in.'); b.st = 'pass' }
    if (a === 'unpass') { need(b.st === 'pass'); b.st = 'open' }
    if (ready(g)) lock(g, t, sys)
  } else throw Error('Unknown action.')
  g.rev++
}
export function awards(g) {
  const all = contenders(g)
  const top = (name, f, show) => { const m = Math.max(0, ...all.map(f)); return {name, winners: m > 0 ? all.filter(p => f(p) === m) : [], value: m > 0 ? show(m) : 'None this time'} }
  const n = v => v.toLocaleString('en-GB')
  const races = v => v + (v === 1 ? ' winning race' : ' winning races'), climb = p => p.low < p.wallet.start ? Math.max(0, worth(p) - p.low) : 0
  const odds = v => runnersPrice(v)
  return [top('Biggest win', p => p.best, v => '+' + n(v) + ' in one race'), top('Biggest comeback', climb, v => 'Up ' + n(v) + ' from their lowest'), top('Most wins', p => p.hits, races),
    top('Longest streak', p => p.streak || 0, v => v + ' in a row'), top('Longest-priced winner', p => p.price || 0, odds), top('High roller', p => p.wallet.staked, v => n(v) + ' staked')]
}
const ODDS = ['5/4', '6/4', '7/4', '2/1', '5/2', '11/4', '3/1', '10/3', '7/2', '4/1', '9/2', '5/1', '11/2', '6/1', '13/2', '7/1', '8/1', '9/1', '10/1', '11/1', '12/1', '14/1', '16/1', '18/1', '20/1', '25/1', '28/1', '33/1', '40/1', '50/1']
const runnersPrice = v => v === 100 ? 'Evens winner' : (ODDS.find(o => Math.round(price(o) * 100) === v) ?? (v / 100).toFixed(1) + '/1') + ' winner'
export {held, key as roundKey}
