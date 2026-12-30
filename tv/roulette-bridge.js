// Optional ES module. Call once per mounted TV. No backend or player dependencies.
// The parent supplies canonical round state. Keep the iframe mounted between spins.
export function mountRoulette(frame, {now = Date.now, managed = true, file = 'Game-Night-Roulette-v9.2.html', onStart = () => {}, onComplete = () => {}, onError = console.error} = {}) {
  let tv, intent, timer, issued, closed = false
  function complete({detail}) {
    if (closed || !intent || detail.id !== issued || detail.id !== intent.id) return
    if (detail.result !== intent.result) return onError(new Error('TV result mismatch'))
    onComplete({...detail}) // Presentation only. Never credit a player here.
  }
  function detach() {
    clearTimeout(timer)
    tv?.removeEventListener('roulette:complete', complete)
    tv = undefined
  }
  function sync() {
    clearTimeout(timer)
    if (!tv || !intent || issued === intent.id || closed) return
    const {id,result,startAt} = intent
    const wait = startAt - now()
    if (wait > 0) {
      timer = setTimeout(sync, Math.min(wait, 30000))
      return
    }
    const api = tv.RouletteTV
    if (-wait >= api.durationMs) return // Parent shows canonical results on late join.
    try {
      if (api.spin({id,result,startAt:Date.now()+wait})) { issued = id; onStart(id) }
      else timer = setTimeout(sync, 150) // e.g. previous animation finishing after tab wake
    } catch (err) { onError(err) }
  }
  function loaded() {
    detach()
    if (closed) return
    try {
      const child = frame.contentWindow
      if (!child?.RouletteTV?.spin) throw new Error('Check same-origin TV asset path and iframe permissions')
      tv = child
      issued = undefined
      tv.addEventListener('roulette:complete', complete)
      sync()
    } catch (err) { onError(err) }
  }
  frame.addEventListener('load', loaded)
  // Standalone previews carry the wheel inside the page. The website loads it as a file.
  const packed = globalThis.ROULETTE_FRAMES?.[file]
  if (packed) frame.srcdoc = packed
  else frame.src = new URL('./' + file + '?tv' + (managed ? '&controls=0' : ''), import.meta.url).href
  return {
    // Only send the current locked spin. Pass null on exit or phase change.
    update(next) {
      if (closed) return
      if (next && (typeof next.id !== 'string' || !next.id || !Number.isInteger(next.result) ||
          next.result < 0 || next.result > 36 || !Number.isFinite(next.startAt))) {
        throw new TypeError('Expected {id: string, result: 0..36, startAt: epoch milliseconds}')
      }
      if (next && intent?.id === next.id && (next.result !== intent.result || next.startAt !== intent.startAt)) {
        throw new Error('Locked spin changed')
      }
      intent = next ? {...next} : null
      sync()
    },
    reset() { clearTimeout(timer); intent = issued = undefined; tv?.RouletteTV.reset() },
    unlockAudio() { return tv?.RouletteTV.unlockAudio() },
    destroy() {
      closed = true
      frame.removeEventListener('load', loaded)
      detach()
      frame.remove() // Stop any audio and drawing.
    }
  }
}
