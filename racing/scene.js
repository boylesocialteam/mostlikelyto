// Keeps the 3D racecourse mounted behind the TV page and tells it which race to show. It never decides anything.
// ?quality=low, medium, high or ultra on the TV page's address fixes the picture quality. Otherwise it adjusts itself.
const quality = new URLSearchParams(globalThis.location?.search ?? '').get('quality')
export const FILE = 'tv/racing/index.html?embed&v=9130' + (/^(low|medium|high|ultra)$/.test(quality) ? '&quality=' + quality : '')
export function createScene(host, {now, onState = () => {}}) {
  let frame, state = 'loading', want = '', tries = 0, watch, dead = false
  const set = s => { if (state !== s) { state = s; onState(s) } }
  const api = () => { try { return frame?.contentWindow?.RacingTV ?? null } catch { return null } }
  function mount() {
    clearTimeout(watch); want = ''; tries++; set('loading')
    const mine = frame = document.createElement('iframe')
    frame.title = 'Kingswood Park racecourse'; frame.allow = 'autoplay; fullscreen'; frame.src = FILE; frame.tabIndex = -1
    frame.addEventListener('load', async () => {
      if (dead || mine !== frame) return
      const ok = await api()?.ready
      if (dead || mine !== frame) return
      clearTimeout(watch); if (!ok) return fail('no 3D')
      tries = 0; want = ''; set('ready')
    })
    watch = setTimeout(() => fail('timed out'), 90000)
    host.replaceChildren(frame)
  }
  // Without 3D the page shows a simple running order instead, so play never waits for the picture.
  function fail(why) { if (dead || state === 'ready') return; console.warn('Racecourse:', why); clearTimeout(watch); set('failed') }
  mount()
  return {
    api, get state() { return state },
    retry() { mount() },
    // spec: {race} to run the saved race, {parade} to walk the runners round, or {} for the empty paddock.
    show({race, parade}) {
      const tv = api(); if (state !== 'ready' || !tv) return
      const key = race ? 'race/' + [race.id,race.startAt,race.sim,...race.order].join('/') : parade ? 'parade/' + parade.id : 'idle'
      if (key === want) return
      const shift = Date.now() - now() // The room's clock, in this computer's time.
      if (tv.state === 'race') { tv.reset(); return } // An abandoned race. Clear it, then carry on at the next paint.
      const ok = race ? tv.start({id: race.id, order: race.order, type: race.type, sim: race.sim, number: race.n, startAt: race.startAt + shift})
        : parade ? tv.preview({...parade, since: parade.since + shift}) : (tv.reset(), true)
      if (ok) want = key
    },
    destroy() { dead = true; clearTimeout(watch); host.replaceChildren(); frame = null }
  }
}
