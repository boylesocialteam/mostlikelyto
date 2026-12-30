// Game Night Roulette rules. One plain JSON room, changed only by the functions below.
// Every device runs the same code. The room write is conditional (ETag), so for each step
// exactly one device's version is saved and everybody else reads it.
import {openWallet, normalWallet, hold, release, settle, netWorth, held} from '../credits.js'
import {checkSlip, payout} from './table.js'

export const VERSION = 90
export const TIME = {intro: 7000, lead: 4200, spin: 12250, reveal: 1800, winnings: 5200, table: 5000, skip: 3600, countdown: 10000}
export const RESULTS = TIME.reveal + TIME.winnings + TIME.table
export const AWAY = 35000, HOST_AWAY = 45000, TV_AWAY = 18000, EXPIRES = 21600000
export const CHOICES = {start: [500, 1000, 2500, 5000, 10000], rounds: [5, 10, 15, 20, 30], secs: [20, 30, 45, 60]}
export const DEFAULTS = {start: 1000, rounds: 10, secs: 30}

export const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('')
// Uniform 0 to n-1 from the platform's secure generator. Rejection sampling removes modulo bias.
export function randomBelow(n, fill = a => crypto.getRandomValues(a)) {
  const a = new Uint32Array(1), limit = 4294967296 - 4294967296 % n
  do fill(a); while (a[0] >= limit)
  return a[0] % n
}
const live = {draw: () => randomBelow(37), uid}

export function need(ok, why = 'That moment has passed.') { if (!ok) throw Error(why) }
export function newRoom(t, tv) {
  return {v: VERSION, born: t, tv: tv ? t : 0, phase: 'lobby', players: [], host: '', opts: {...DEFAULTS}, sid: '', round: 0, rev: 0, match: 0,
    deadline: 0, bets: {}, history: [], settled: '', hold: '', paused: false, endNext: false}
}
// Firebase removes empty arrays, empty objects and nulls.
export function normal(g) {
  if (!g || g.v !== VERSION) return g
  g.players ??= []; g.bets ??= {}; g.history ??= []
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
export const playing = g => ['intro', 'betting', 'spin', 'results', 'hold'].includes(g.phase)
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
function stats(p) { p.hits = 0; p.best = 0; p.rank = 0; p.run = 0; p.streak = 0; p.straight = 0; p.low = p.wallet.start }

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
  if (g.phase === 'spin') return t < g.spin.startAt ? 'locked' : 'spinning'
  if (g.phase === 'results') {
    if (g.last.result < 0) return 'skipped'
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
  if (!total) { // Nobody staked. The round is used up, so this can never loop forever.
    g.last = {n: g.round, result: -1, at: t, rows: []}
    g.phase = 'results'; g.deadline = t + TIME.skip
    return
  }
  // The only draw in the game. Saved with the lock, before any wheel moves.
  const startAt = t + TIME.lead
  g.spin = {id: g.sid + '/' + g.round, n: g.round, result: sys.draw(), lockedAt: t, startAt, endAt: startAt + TIME.spin}
  g.phase = 'spin'; g.deadline = g.spin.endAt
}
function pay(g, t) {
  if (g.settled === g.spin.id) return
  const {result} = g.spin, was = new Map(contenders(g).map(p => [p.id, p.rank || 0])), rows = []
  for (const p of g.players) {
    const b = g.bets[p.id]
    if (!b) continue
    const gross = b.st === 'in' ? payout(b.slip, result) : 0
    if (b.st === 'in') need(settle(p.wallet, key(g), gross), 'Settlement mismatch.')
    const net = gross - b.stake
    if (net > 0) { p.hits++; p.best = Math.max(p.best, net) }
    // Match statistics for the awards. Sitting out neither extends nor ends a winning streak.
    if (b.st === 'in') { p.run = net > 0 ? (p.run || 0) + 1 : 0; p.streak = Math.max(p.streak || 0, p.run) }
    const single = b.st === 'in' ? (b.slip.find(([id]) => id === 'n' + result)?.[1] ?? 0) * 35 : 0
    p.straight = Math.max(p.straight || 0, single); p.low = Math.min(p.low ?? p.wallet.start, worth(p))
    const row = {id: p.id, st: b.st, stake: b.stake, gross, net, bal: worth(p)}
    if (single) row.single = single
    rows.push(row)
  }
  for (const {p, rank} of ranking(g)) { p.rank = rank; const r = rows.find(r => r.id === p.id); if (r) { r.rank = rank; r.was = was.get(p.id) || rank } }
  g.settled = g.spin.id
  g.history = [...g.history, [g.round, result]]
  g.last = {n: g.round, result, at: t, rows}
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
  else if (g.phase === 'spin') pay(g, t)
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
      need(CHOICES.start.includes(v?.start) && CHOICES.rounds.includes(v?.rounds) && CHOICES.secs.includes(v?.secs), 'Choose one of the listed settings.')
      g.opts = {start: v.start, rounds: v.rounds, secs: v.secs}
    }
    if (a === 'start') {
      need(g.phase === 'lobby' || g.phase === 'end', 'The game has already started.')
      need(tvOn(g, t), 'Open this room on a TV first. Roulette is played on the big screen.')
      need(g.players.filter(p => connected(p, t)).length >= 2, 'Two connected players are needed.')
      Object.assign(g, {sid: sys.uid(), match: g.match + 1, round: 0, bets: {}, history: [], settled: '', hold: '', paused: false, endNext: false, phase: 'intro', deadline: t + TIME.intro})
      delete g.spin; delete g.last
      for (const p of g.players) { p.wallet = openWallet(g.opts.start); p.from = 1; stats(p) }
    }
    if (a === 'lobby') {
      need(g.phase === 'end')
      Object.assign(g, {phase: 'lobby', round: 0, bets: {}, history: [], settled: '', sid: '', deadline: 0})
      delete g.spin; delete g.last
      g.players = g.players.filter(p => connected(p, t))
      for (const p of g.players) { delete p.wallet; p.from = 1 }
    }
    if (a === 'pause') { need(playing(g)); g.paused = true }
    if (a === 'resume') { need(playing(g)); g.paused = false; if (g.phase === 'hold') maintain(g, t, sys) }
    if (a === 'finish') {
      need(playing(g), 'The game is already over.')
      if (g.phase === 'spin') g.endNext = true // A locked round is always finished and paid first.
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
  } else if (['bet', 'cancel', 'pass', 'unpass'].includes(a)) {
    const b = g.bets[id]
    if (a === 'bet' && b?.st === 'in' && v?.sid === g.sid && v?.n === g.round && b.op === v?.op) return // Same slip sent twice.
    need(v?.sid === g.sid && v?.n === g.round, 'That round has finished.')
    need(g.phase === 'betting' && t < g.deadline, 'Betting is closed for this round.')
    need(b, worth(me) ? 'You join from the next round.' : 'You are out of credits.')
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
  const spins = v => v + (v === 1 ? ' winning round' : ' winning rounds'), climb = p => p.low < p.wallet.start ? Math.max(0, worth(p) - p.low) : 0
  return [top('Biggest win', p => p.best, v => '+' + n(v) + ' in one spin'), top('Biggest comeback', climb, v => 'Up ' + n(v) + ' from their lowest'), top('Most wins', p => p.hits, spins),
    top('Longest streak', p => p.streak || 0, v => v + ' in a row'), top('Best straight up', p => p.straight || 0, v => '+' + n(v) + ' on one number'), top('High roller', p => p.wallet.staked, v => n(v) + ' staked')]
}
export {held, key as roundKey}
