// Live room connection. Same approach as Roulette: one Firebase record per room, read by
// polling and changed only with conditional (If-Match) writes, so no two devices can both win.
import {previousField,rememberField} from './recent.js?v=9140'
import * as E from './engine.js?v=991'
const DB = 'https://most-likely-to-6d930-default-rtdb.europe-west1.firebasedatabase.app/rooms/gn-racing-'
const wait = n => new Promise(r => setTimeout(r, n))

export function store(k, v) { try { v === null ? localStorage.removeItem('gr10' + k) : localStorage.setItem('gr10' + k, v) } catch {} }
export function load(k) { try { return localStorage.getItem('gr10' + k) || '' } catch { return '' } }
export function tabStore(k, v) { try { v === null ? sessionStorage.removeItem('gr10' + k) : sessionStorage.setItem('gr10' + k, JSON.stringify(v)) } catch {} }
export function tabLoad(k) { try { return JSON.parse(sessionStorage.getItem('gr10' + k)) } catch { return null } }
export const myId = load('id') || 'p' + E.uid()
store('id', myId)

export function createClient({tv, onRoom, onClosed, onNetwork}) {
  let offset = 0, code = '', born = 0, room = null, epoch = 0, job, polling = false, sending = 0, failures = 0, lockHeld = null, resumeTimer, resuming = false
  // Phones let the TV take each timed step first. They step in if it is slow or gone.
  const patience = tv ? 0 : 350 + E.randomBelow(650)
  const tabKey = tv ? 'display' : 'seat'
  const now = () => Date.now() + offset

  async function request(c, opt = {}) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 7500)
    try {
      const r = await fetch(DB + c + '.json', {cache: 'no-store', signal: ctrl.signal, ...opt})
      if (r.status === 412) return null
      E.need(r.ok, r.status === 401 || r.status === 403 ? 'Firebase denied this room. Check access for gn-racing rooms.' : 'Room unavailable. Check the connection.')
      const stamp = Date.parse(r.headers.get('date'))
      if (Number.isFinite(stamp) && Math.abs(stamp + 500 - now()) > 1200) offset = stamp + 500 - Date.now()
      return {data: E.normal(await r.json()), tag: r.headers.get('etag')}
    } finally { clearTimeout(timer) }
  }
  const read = c => request(c, {headers: {'X-Firebase-ETag': 'true'}})
  async function change(c, fn, first) {
    for (let j = 0; j < 12; j++) {
      const snap = j === 0 && first ? first : await read(c)
      E.need(snap?.tag, 'Missing room version. Try again.')
      const next = fn(snap.data)
      if (!next) return snap.data
      const saved = await request(c, {method: 'PUT', headers: {'If-Match': snap.tag, 'Content-Type': 'application/json'}, body: JSON.stringify(next)})
      if (saved) return saved.data
      await wait(40 + E.randomBelow(60 + 40 * j))
    }
    throw Error('Busy room. Try again.')
  }
  const usable = g => {
    E.need(g && !E.expired(E.normal(g), now()), 'Room not found or expired.')
    E.need(g.v === E.VERSION, 'Refresh both devices and start a new Racing room.')
  }
  function open(c, g) {
    epoch++; code = c; born = g.born; failures = 0
    tabStore(tabKey, [c, g.born]); store(tv ? 'tv' : 'room', c)
    try { history.replaceState(null, '', '?room=' + c) } catch {}
    onNetwork(''); take(g); awake(); plan(400)
  }
  function take(g) { if(g.sid && g.sid!==room?.sid) rememberField(g); room = g; onRoom(g, code) }

  async function create(name, token) {
    clearTimeout(resumeTimer)
    for (let j = 0; j < 8; j++) {
      const c = Array.from({length: 4}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[E.randomBelow(24)]).join('')
      const mine = E.uid()
      const g = await change(c, old => {
        if (old && !E.expired(E.normal(old), now())) return // Code in use. Leave it alone.
        const fresh = E.newRoom(now(), tv); fresh.by = mine
        if (!tv) E.join(fresh, myId, name, now(), token)
        return fresh
      })
      if (g.by === mine) return open(c, g)
    }
    throw Error('Could not find a free room code. Try again.')
  }
  async function enter(c, name, token) {
    clearTimeout(resumeTimer)
    c = c.trim().toUpperCase()
    E.need(/^[A-Z]{4}$/.test(c), 'Enter a four-letter room code.')
    const g = await change(c, g => {
      usable(g)
      if (tv) g.tv = now(); else E.join(g, myId, name, now(), token)
      E.maintain(g, now())
      return g
    })
    open(c, g)
  }
  function close(why = '') {
    epoch++; clearTimeout(job); clearTimeout(resumeTimer); room = null; code = ''
    tabStore(tabKey, null); lockHeld?.release().catch(() => {}); lockHeld = null
    try { history.replaceState(null, '', location.pathname) } catch {}
    onNetwork(''); onClosed(why)
  }
  const stale = (g, t) => {
    const me = E.seatOf(g, myId)
    return tv ? t - g.tv > 7000 : me && t - me.seen > 11000
  }
  const wants = (g, t) => stale(g, t) || E.due(g, t - (tv || !E.tvOn(g, t) && patience < 700 ? 0 : patience))
  const gone = g => !g || g.v !== E.VERSION || g.born !== born || !tv && !E.seatOf(g, myId)
  async function poll() {
    if (!room || document.hidden) return
    if (polling || sending) return plan(250)
    const e = epoch, c = code; polling = true
    try {
      const snap = await read(c)
      if (e !== epoch) return
      if (gone(snap.data)) return close('Room closed or your seat was released.')
      let g = snap.data
      if (wants(g, now())) g = await change(c, r => {
        if (e !== epoch || gone(r) || !wants(r, now())) return
        if (tv) r.tv = now(); else E.touch(r, myId, now())
        E.maintain(r, now())
        return r
      }, snap)
      if (e === epoch && !gone(g)) { failures = 0; onNetwork(''); take(g) }
    } catch { if (e === epoch) { failures++; onNetwork('Connection interrupted · Retrying…') } }
    finally { polling = false; if (e === epoch) plan(pace()) }
  }
  function pace() {
    if (failures) return Math.min(8000, 800 * 2 ** Math.min(4, failures))
    if (!room) return 2000
    const base = {lobby: 1300, end: 2200, hold: 1200, betting: tv ? 600 : 1100, race: 1500, results: 1000, intro: 1000}[room.phase]
    return room.deadline ? Math.min(base, Math.max(200, room.deadline - now() + 25 + (tv ? 0 : patience))) : base
  }
  function plan(ms) { clearTimeout(job); if (room && !document.hidden) job = setTimeout(poll, ms) }
  async function send(a, v) {
    const op = E.uid(), e = ++epoch, c = code; sending++
    try {
      const g = await change(c, r => {
        E.need(!gone(r), 'This room has changed.')
        if(a==='start' && !r.recent) r.recent=previousField()
        E.act(r, myId, a, v, now())
        const me = E.seatOf(r, myId); if (me) me.op = op
        return r
      })
      if (e === epoch && a !== 'leave') { failures = 0; onNetwork(''); take(g) }
      return true
    } catch (err) {
      // The write may have landed even though the reply was lost. Look before reporting a failure.
      if (e === epoch) try {
        const {data: g} = await read(c)
        if (e === epoch) {
          if (gone(g)) { close('Room closed or your seat was released.'); return a === 'leave' }
          onNetwork(''); take(g)
          if (E.seatOf(g, myId).op === op || a === 'bet' && g.sid === v.sid && g.bets[myId]?.op === v.op) return true
        }
      } catch { onNetwork('Connection interrupted · Checking…') }
      throw err.name === 'AbortError' || err instanceof TypeError ? Error('Connection lost. Nothing was confirmed. Try again.') : err
    } finally { sending--; if (e === epoch) plan(80) }
  }
  async function resume() {
    const saved = tabLoad(tabKey), c = new URLSearchParams(location.search).get('room')?.toUpperCase()
    if (!saved || saved[0] !== c || room || resuming || document.hidden) return
    resuming = true; const e = epoch; onNetwork('Reconnecting to ' + c + '…')
    try {
      const {data: g} = await read(c)
      if (room || e !== epoch) return
      if (!g || g.born !== saved[1] || g.v !== E.VERSION || !tv && !E.seatOf(g, myId) || E.expired(g, now())) { tabStore(tabKey, null); onNetwork(''); return onClosed('That session has ended or your seat was released.') }
      open(c, g); plan(10)
    } catch { if (e === epoch && !room) { onNetwork('Unable to reconnect · Retrying in 4s'); resumeTimer = setTimeout(resume, 4000) } }
    finally { resuming = false }
  }
  async function awake() {
    if (lockHeld || !room || document.hidden || !navigator.wakeLock) return
    try { const l = await navigator.wakeLock.request('screen'); if (!room) return void l.release(); lockHeld = l; l.addEventListener('release', () => { if (lockHeld === l) lockHeld = null }) } catch {}
  }
  function wake() { if (document.hidden) { clearTimeout(job); return } if (!room) return resume(); failures = 0; awake(); plan(10) }
  document.addEventListener('visibilitychange', wake)
  addEventListener('online', wake); addEventListener('pageshow', wake)
  addEventListener('offline', () => { if (room) onNetwork('Offline · Keeping your seat. Waiting for connection…') })
  return {create, enter, send, resume, close, now, get code() { return code }}
}
