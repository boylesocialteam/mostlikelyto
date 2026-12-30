// What the TV plays at each moment of a round. cues() is plain and testable; createSoundtrack() watches the room and plays them.
import {TIME, stage as stageOf, worth} from './engine.js'
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0 }
const LATE = 2500 // A TV that joins this long after a moment began stays quiet about it.

// The dealer never names a player, never talks about anyone's bets before they close, and never encourages staking.
export function cues(g, s, hour = 20) {
  const take = hash(g.sid) + g.round, evening = hour >= 17 || hour < 4, say = (key, delay = 0, more) => ({say: key, take, delay, ...more}), play = (name, delay = 0, more) => ({play: name, delay, ...more})
  const rows = g.last?.rows ?? [], bets = rows.filter(r => r.st === 'in'), last = g.round >= g.opts.rounds || g.endNext
  switch (s) {
    case 'intro': return [say(g.match > 1 ? 'again' : evening ? 'evening' : 'welcome', 700, {within: 4500})]
    case 'betting': return [say(!last ? 'bets' : evening ? 'finalevening' : 'final', 350)]
    case 'countdown': return [say('last', 0)]
    // Said once, as betting closes. The spin itself starts without another call.
    case 'locked': return [play('bell', 0, {gain: .12}), say('lock', 300, {cut: true})]
    case 'skipped': return [say('nobets', 300, {cut: true})]
    case 'winnings': {
      const single = bets.filter(r => r.single).length, paid = bets.filter(r => r.gross > 0).length, up = bets.some(r => r.net > 0), out = []
      if (paid) for (let i = 0; i < Math.min(3, paid); i++) out.push(play('payout', 1500 + i * 420, {gain: .5 - .1 * i, pan: [-.35, .1, -.1][i]}))
      if (single) out.push(play('straight', 250, {gain: .2}), play('applause', 700, {gain: .32}), say(single > 1 ? 'straights' : 'straight', 900))
      else if (bets.length && !paid) out.push(say('house', 600))
      else if (up && take % 2) out.push(say('pay', 800))
      return out
    }
    case 'standings': {
      const out = [play('slide', 1150, {gain: .22})], now = g.players.filter(p => p.rank === 1).map(p => p.id), was = rows.filter(r => r.was === 1).map(r => r.id)
      if (g.last.n > 1 && !last && was.length && now.some(id => !was.includes(id))) out.push(say(now.length > 1 ? 'level' : 'leader', 1500))
      return out
    }
    case 'end': { const top = g.players.filter(p => p.rank === 1).length; return [play('winner', 0, {gain: .24}), play('applause', 900, {gain: .5}), say(top > 1 ? 'joint' : 'winner', 1100, {within: 3000}), say('thanks', 6200, {within: 4000})] }
    case 'hold': return g.hold === 'paused' ? [say('pause', 300)] : []
  }
  return []
}
// How long ago the current stage began, by the room's own clock.
export function since(g, s, t) {
  const total = g.opts.secs * 1000
  return {intro: TIME.intro - (g.deadline - t), betting: total - (g.deadline - t), countdown: Math.min(total, TIME.countdown) - (g.deadline - t), locked: t - g.spin?.lockedAt, spinning: t - g.spin?.startAt,
    skipped: t - g.last?.at, reveal: t - g.last?.at, winnings: t - g.last?.at - TIME.reveal, standings: t - g.last?.at - TIME.reveal - TIME.winnings}[s] ?? 0
}
export function createSoundtrack({sound, now, hour = () => new Date().getHours()}) {
  let key = '', sid = null, called = '', beat = 0, chips = null, timers = new Set()
  const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); f() }, ms); timers.add(id) }
  const clear = () => { for (const id of timers) clearTimeout(id); timers.clear() }
  function run(list) { for (const c of list) c.say ? sound.say(c.say, c) : c.delay ? later(() => sound.play(c.play, c), c.delay) : sound.play(c.play, c) }
  // The number is called when the ball has settled in the picture, or with the official result if this TV missed the spin.
  function landed({id, result}) {
    if (called === id) return
    called = id; sound.play('reveal', {gain: .15}); sound.number(result, {take: hash(id), delay: 380})
  }
  return {
    landed,
    update(g) {
      const t = now(), s = stageOf(g, t), k = [g.sid, g.round, s, g.hold].join('/'), moved = k !== key, first = sid === null
      if (moved) {
        if (sid !== g.sid && !first) { sound.quiet(); called = '' }
        clear(); key = k; sid = g.sid
        // Arriving in the middle of a game, only speak about something that has just begun.
        if (since(g, s, t) < LATE && !(first && s === 'end')) run(cues(g, s, hour()))
        if (g.phase === 'spin') sound.prepare('n' + g.spin.result)
        if (s !== 'betting' && s !== 'countdown') { chips = null; beat = 0 }
      }
      if (s === 'reveal' && t - g.last.at > 250) landed(g.spin)
      if (g.phase === 'betting') {
        // Chips go down when a player confirms. The sound is the same whatever they staked.
        const down = Object.keys(g.bets).filter(id => g.bets[id].st === 'in')
        if (chips) for (const id of down) if (!chips.has(id)) sound.play('chip', {gain: .5, pan: -.5 + .14 * g.players.findIndex(p => p.id === id)})
        chips = new Set(down)
        const left = Math.ceil((g.deadline - t) / 1000)
        if (left !== beat) { if (left > 0 && left <= 5) sound.play(left === 1 ? 'tock' : 'tick', {gain: .34 + .03 * (5 - left)}); beat = left }
      }
      sound.room(true)
    },
    stop() { clear(); key = ''; sid = null; chips = null; called = ''; sound.quiet(); sound.room(false); sound.mix({on: false}) }
  }
}
