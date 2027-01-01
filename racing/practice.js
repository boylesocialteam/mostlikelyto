// Offline practice. The same rules engine with computer players, no network.
import {previousField,rememberField} from './recent.js?v=9140'
import * as E from './engine.js?v=991'
import {price} from './course/engine.js'
import {cashValue, LAG, cashWindowOpen} from './live.js?v=991'
const NAMES = ['Sam', 'Alex', 'Kit', 'Fran', 'Lou', 'Jo', 'Nina', 'Omar']
// Computer players spread their bets much as people do: a fancied runner, the odd outsider, an occasional forecast.
function botSlip(g, bal) {
  const slip = new Map(), unit = Math.max(5, Math.round(bal * .02 / 5) * 5), field = E.runnersOf(g), short = [...field].sort((a, b) => price(a.odds) - price(b.odds)).map(r => r.number)
  let left = bal
  const add = (id, a) => { a = Math.min(left, a); if (a > 0) { slip.set(id, (slip.get(id) || 0) + a); left -= a } }
  for (let i = 1 + E.randomBelow(2); i > 0; i--) { const n = short[Math.min(E.randomBelow(8), E.randomBelow(8))], a = unit * (1 + E.randomBelow(3)), kind = E.randomBelow(5); if (kind !== 1) add('w' + n, a); if (kind < 3) add('p' + n, a) }
  if (!E.randomBelow(4)) { const a = E.randomBelow(4), b = (a + 1 + E.randomBelow(3)) % 4; add('f' + short[a] + short[b], unit) }
  return [...slip]
}
export function createPractice({me, name, bots = 3, opts = {}, onRoom}) {
  const now = () => Date.now()
  let g = E.newRoom(now(), true), stopped = false, plan = {}
  if (me) E.join(g, me, name || 'You', now())
  for (let i = 0; i < bots; i++) E.join(g, 'bot' + i, NAMES[i], now()).bot = true
  g.opts = {...g.opts, ...opts}
  g.recent=previousField()
  E.act(g, g.host, 'start', null, now())
  rememberField(g)
  const show = () => onRoom(g, 'DEMO')
  function step() {
    if (stopped) return
    const t = now(), rev = g.rev
    g = structuredClone(g); g.tv = t
    if (me) E.touch(g, me, t)
    if (g.phase === 'betting') for (const p of g.players) {
      const k = g.sid + g.round + p.id
      if (!p.bot || g.phase !== 'betting' || g.bets[p.id]?.st !== 'open') continue
      plan[k] ??= t + 4000 + E.randomBelow(me ? 8000 : 16000)
      if (t < plan[k] || t >= g.deadline) continue
      const v = {sid: g.sid, n: g.round, op: E.uid(), slip: botSlip(g, p.wallet.bal)}
      v.slip.length ? E.act(g, p.id, 'bet', v, t) : E.act(g, p.id, 'pass', v, t)
    }
    // Now and then a computer player loses its nerve and cashes out.
    if (g.phase === 'race' && g.opts.cash && cashWindowOpen(g.race, t)) for (const p of g.players) {
      const b = g.bets[p.id], k = g.sid + g.round + p.id + 'c'
      if (!p.bot || b?.st !== 'in' || b.cash) continue
      plan[k] ??= E.randomBelow(3) ? Infinity : g.race.startAt + (g.race.endAt - g.race.startAt) * (.3 + E.randomBelow(45) / 100)
      const offer = t < plan[k] ? 0 : cashValue(b.slip, g.race, E.runnersOf(g), t - LAG)
      if (offer > b.stake * .6) try { E.act(g, p.id, 'cashout', {sid: g.sid, n: g.round, offer}, t) } catch {}
    }
    E.maintain(g, t)
    if (g.rev !== rev) show()
  }
  const job = setInterval(step, 200)
  queueMicrotask(show)
  return {now, code: 'DEMO', async send(a, v) { const c = structuredClone(g); E.act(c, me || g.host, a, v, now()); g = c; show(); return true }, close() { stopped = true; clearInterval(job) }}
}
