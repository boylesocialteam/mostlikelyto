// Offline practice. The same rules engine with computer players, no network.
import * as E from './engine.js'
import {SPOTS} from './table.js'
const NAMES = ['Sam', 'Alex', 'Kit', 'Fran', 'Lou', 'Jo', 'Nina', 'Omar']
const pickOf = a => a[E.randomBelow(a.length)]
const popular = [...SPOTS.values()].filter(s => s.type === 'even' || s.type === 'dozen' || s.type === 'straight' || s.type === 'split' || s.type === 'corner').map(s => s.id)
function botSlip(bal) {
  const slip = new Map(), unit = Math.max(5, Math.round(bal * .02 / 5) * 5)
  let left = bal
  for (let i = 1 + E.randomBelow(4); i > 0; i--) { const a = Math.min(left, unit * (1 + E.randomBelow(3))); if (a < 1) break; const id = pickOf(popular); slip.set(id, (slip.get(id) || 0) + a); left -= a }
  return [...slip]
}
export function createPractice({me, name, bots = 3, opts = {}, onRoom, linger = false}) {
  const now = () => Date.now()
  let g = E.newRoom(now(), true), stopped = false, plan = {}
  if (me) E.join(g, me, name || 'You', now())
  for (let i = 0; i < bots; i++) E.join(g, 'bot' + i, NAMES[i], now()).bot = true
  g.opts = {...g.opts, ...opts}
  E.act(g, g.host, 'start', null, now())
  const show = () => onRoom(g, 'DEMO')
  function step() {
    if (stopped) return
    const t = now(), rev = g.rev
    g = structuredClone(g); g.tv = t
    if (me) E.touch(g, me, t)
    if (g.phase === 'betting') for (const p of g.players) {
      const k = g.sid + g.round + p.id
      if (!p.bot || g.phase !== 'betting' || g.bets[p.id]?.st !== 'open') continue
      // The TV preview lets one player run the clock down in round two, to show the final countdown.
      if (linger && g.round === 2 && p.id === 'bot0') plan[k] ??= g.deadline - 700
      plan[k] ??= t + 2500 + E.randomBelow(me ? 6000 : 9000)
      if (t < plan[k] || t >= g.deadline) continue
      const v = {sid: g.sid, n: g.round, op: E.uid(), slip: botSlip(p.wallet.bal)}
      v.slip.length ? E.act(g, p.id, 'bet', v, t) : E.act(g, p.id, 'pass', v, t)
    }
    E.maintain(g, t)
    if (g.rev !== rev) show()
  }
  const job = setInterval(step, 200)
  queueMicrotask(show)
  return {now, code: 'DEMO', async send(a, v) { const c = structuredClone(g); E.act(c, me || g.host, a, v, now()); g = c; show(); return true }, close() { stopped = true; clearInterval(job) }}
}
