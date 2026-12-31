// Two interchangeable wheels. The 3D one is used unless this device cannot run it well.
export const WHEELS = {real: 'Game-Night-Roulette-v9.2.html', classic: 'Game-Night-Roulette-v9.1.2.html'}
const KEY = 'rl90look'
export function chosenWheel() {
  const asked = new URLSearchParams(globalThis.location?.search ?? '').get('wheel')
  if (WHEELS[asked]) return asked
  try { const saved = localStorage.getItem(KEY); if (WHEELS[saved]) return saved } catch {}
  return 'real'
}
// Keeps the supplied wheel mounted and feeds it the one saved result. Never decides anything.
import {mountRoulette} from '../tv/roulette-bridge.js'
export function createWheel(host, {now, managed = true, look = chosenWheel(), sound: desk = null, onLanded = () => {}, onState = () => {}}) {
  let display, frame, state = 'loading', watch, tries = 0, given = null, seen = new Set(), sounded = false, dead = false
  const set = s => { if (state !== s) { state = s; onState(s) } }
  const api = () => { try { return frame?.contentWindow?.RouletteTV } catch { return null } }
  function fail(err) {
    if (dead) return
    console.warn('Roulette wheel:', err?.message || err)
    clearTimeout(watch)
    if (look === 'real' && tries > 1) return classic(err?.message)
    set('failed')
    watch = setTimeout(mount, Math.min(15000, 1500 * tries)) // Keep trying quietly. Play never waits for it.
  }
  // The classic wheel picks up the same saved spin from its start time, so nothing is lost in a swap.
  function classic(why) {
    if (dead || look === 'classic') return
    console.warn('Using the classic wheel:', why); look = 'classic'; tries = 0; mount()
  }
  function mount() {
    clearTimeout(watch); display?.destroy(); display = null; desk?.mix({on: false})
    if (dead) return
    historyKey = undefined; tries++; seen = new Set(); given = null; set('loading')
    frame = document.createElement('iframe')
    frame.title = 'Roulette wheel'; frame.allow = 'autoplay; fullscreen'; frame.allowFullscreen = true
    // A broken frame shows official results in the parent, on schedule, while it reloads.
    const current = frame
    frame.addEventListener('load', () => {
      if (dead || current !== frame) return
      if (!api()?.spin) {
        let why // A frame that failed to load is an error page, and reading it throws.
        try { why = frame.contentWindow.RouletteUnsupported } catch {}
        if (why) classic(why)
        return
      }
      frame.contentWindow.addEventListener?.('roulette:unsupported', e => { if (current === frame) classic(e.detail) })
      clearTimeout(watch); tries = 0
      queueMicrotask(() => {
        if (dead || current !== frame || !api()?.spin) return
        // The 3D wheel plays through the page's sound desk. The classic wheel only has its own, so that is kept in step.
        if (desk && api().useSound) api().useSound(desk, onLanded)
        else if (sounded) unlock()
        set('ready'); follow()
        sync()
      })
    })
    watch = setTimeout(() => { if (state === 'loading') fail(Error('Timed out')) }, 12000)
    display = mountRoulette(frame, {now, managed, file: WHEELS[look], onStart: id => { given = id }, onComplete: ({id, result}) => { seen.add(id); onLanded({id, result}) }, onError: fail})
    host.replaceChildren(frame)
  }
  let want = null, historyKey, stageKey
  function sync() {
    if (!display || state !== 'ready') return
    try {
      display.update(want ? {id: want.id, result: want.result, startAt: want.startAt} : null)
    } catch (err) { fail(err) }
  }
  function unlock() { try { display?.unlockAudio() } catch {} }
  // The classic wheel can only be on or off: silent when the page is muted or its wheel volume is at zero.
  function follow() {
    const tv = api(); if (!desk || !tv || tv.useSound || state !== 'ready') return
    const wanted = desk.state() === 'on' && desk.settings().effects > 0 && desk.settings().master > 0
    if (tv.audioState() === 'locked') { if (wanted) unlock() } else if ((tv.audioState() === 'on') !== wanted) tv.toggleSound()
  }
  mount()
  return {
    show(spin) { if (spin?.id !== want?.id) { want = spin; sync() } },
    // True when this frame itself animated the spin, so the parent need not show the number as well.
    drew: id => state === 'ready' && (given === id || seen.has(id)),
    // Keeps the winning number clear of the picks in the top right corner. below is in hundredths of the picture's width.
    leave(below) { try { frame.contentDocument.documentElement.style.setProperty('--below', below) } catch {} },
    present(g, stage) {
      const tv = api()
      if (!tv || state !== 'ready') return
      // Only settled numbers belong in history. Reconcile after the last animation frame.
      const list = g.history.slice(-6).reverse().map(([, n]) => n)
      const key = JSON.stringify(list)
      if (key !== historyKey && tv.setHistory(list)) historyKey = key
      // Tells the 3D wheel what the TV is showing, so its camera can leave room. The classic wheel only hides its number while the standings show.
      const scene = {winnings: 'board', standings: 'board', reveal: 'reveal', lobby: 'lobby', intro: 'intro', end: 'end'}[stage] ?? 'bets'
      if (tv.stage) tv.stage(scene); else frame.contentDocument?.body?.setAttribute('data-stage', scene)
      const phase = [g.sid, g.round, stage].join('/')
      if (phase === stageKey) return
      const cue = {betting:'place-bets', countdown:'last-call', locked:'no-more-bets'}[stage]
      if (stage === 'betting' || stage === 'countdown') {
        if (!tv.clearResult()) return
      }
      stageKey = phase
      if (!desk && cue && (stage === 'locked' ? g.spin.startAt : g.deadline) - now() > 900) tv.announce(cue)
    },
    audioState: () => api()?.audioState() ?? 'locked',
    dealerState: () => api()?.dealerState() ?? null,
    sound() { sounded = true; const tv = api(); if (!tv) return
      if (tv.audioState() === 'locked') unlock()
      else tv.toggleSound()
    },
    dealer() { sounded = true; api()?.toggleDealer() },
    follow,
    retry() { tries = 0; mount() },
    look: () => look,
    swap() { look = look === 'real' ? 'classic' : 'real'; try { localStorage.setItem(KEY, look) } catch {} tries = 0; mount() },
    reset() {
      want = given = null; historyKey = stageKey = undefined; seen.clear()
      display?.reset()
    },
    unlock() { sounded = true; unlock() },
    get state() { return state },
    destroy() { dead = true; clearTimeout(watch); desk?.mix({on: false}); display?.destroy(); display = null; host.replaceChildren() }
  }
}
