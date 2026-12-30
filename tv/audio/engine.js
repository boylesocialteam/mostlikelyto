// One sound desk for the TV page: wheel, chips, dealer and room. It plays what it is told and decides nothing.
// The browser only allows sound after a tap or key press, so nothing starts until unlock() runs inside one.
import {make, echo, TAKES, NAMES} from './foley.js'
import {LINES, VOICE} from './lines.js'
const {min, max} = Math, clamp = x => min(1, max(0, x)), KEY = 'rl915sound'
export const DEFAULTS = {master: .8, effects: .8, dealer: .9, room: .5, voice: true}
const stored = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}, out = {...DEFAULTS}; for (const k in out) if (typeof s[k] === typeof out[k]) out[k] = k === 'voice' ? s[k] : clamp(s[k]); return out } catch { return {...DEFAULTS} } }
const curve = v => v ** 1.7 // Slider position to loudness, so the middle of the slider sounds like half.

export function createSound({context, load = file} = {}) {
  let ctx = null, muted = false, set = stored(), out, bus = {}, duck = {}, layers = {}, made = new Map(), clips = new Map(), mixed = 0, walla = null, roomOn = false
  let speaking = null, queue = [], pump = 0, watch = 0
  const speech = globalThis.speechSynthesis, wall = () => performance.now()
  const state = () => muted ? 'muted' : ctx?.state === 'running' ? 'on' : 'locked'
  const at = (param, value, secs = .03) => param.setTargetAtTime(value, ctx.currentTime, secs)
  function levels(quick) {
    if (!ctx) return
    at(out.gain, muted || hidden() ? 0 : curve(set.master), quick ?? .02)
    for (const k of ['effects', 'dealer', 'room']) at(bus[k].gain, curve(set[k]), .03)
  }
  const hidden = () => !context && globalThis.document?.hidden
  const buffer = data => { const b = ctx.createBuffer(1, data.length, ctx.sampleRate); b.copyToChannel(data, 0); return b }
  const sample = name => { let s = made.get(name); if (!s) { s = buffer(make(name, ctx.sampleRate).data); made.set(name, s) } return s }

  function build() {
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
    // Everything passes one gentle limiter, so overlapping sounds can never crackle.
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 10; limit.attack.value = .003; limit.release.value = .18; limit.connect(gain(.72, ctx.destination)) // Browsers raise the level after limiting. This puts it back.
    out = gain(curve(set.master), limit)
    const space = ctx.createConvolver(), ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .85), ctx.sampleRate); echo(ctx.sampleRate).forEach((d, i) => ir.copyToChannel(d, i)); space.normalize = false; space.buffer = ir; space.connect(out)
    for (const [k, wet] of [['effects', .5], ['dealer', .16], ['room', 0]]) { bus[k] = gain(curve(set[k]), out); if (wet) bus[k].connect(gain(wet, space)) }
    duck.wheel = gain(1, bus.effects); duck.room = gain(1, bus.room)
    for (const name of ['roll', 'rotor']) {
      const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), g = gain(0, duck.wheel)
      src.buffer = sample(name); src.loop = true; tone.type = 'lowpass'; tone.frequency.value = 900; src.connect(tone).connect(pan).connect(g); src.start(); layers[name] = {src, tone, pan, g}
    }
    // The longer sounds are prepared one at a time so the picture never stutters.
    if (!context) { const rest = NAMES.filter(n => !made.has(n)), next = () => { const n = rest.shift(); if (n) { sample(n); setTimeout(next, 30) } }; setTimeout(next, 60) }
  }
  function unlock() {
    try {
      if (!ctx) {
        ctx = context ?? new (globalThis.AudioContext || globalThis.webkitAudioContext)({latencyHint: 'interactive'}); build()
        ctx.addEventListener?.('statechange', () => changed())
        if (!context) { watch = setInterval(guard, 200); for (const k in LINES) if (!/^n\d/.test(k)) LINES[k].forEach((_, i) => clip(k, i)); if (roomOn) startRoom() }
      }
      const p = ctx.state === 'running' || context ? null : ctx.resume(); levels(); return Promise.resolve(p).catch(() => {})
    } catch (e) { console.warn('Sound is not available:', e?.message); return Promise.resolve() }
  }
  let changed = () => {}
  // If the wheel stops reporting, for example while it reloads, its rolling sound fades instead of sticking.
  function guard() { if (mixed && wall() - mixed > 500) quietWheel(); }
  function quietWheel() { mixed = 0; for (const k in layers) at(layers[k].g.gain, 0, .08) }

  // ---- Effects
  function play(name, {gain = 1, pan = 0, rate = 1, delay = 0, tone = 0, to = 'effects'} = {}) {
    if (!ctx || state() !== 'on' && !context || hidden() || gain <= 0) return false
    if (TAKES[name]) name += Math.floor(Math.random() * TAKES[name])
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = sample(name); s.playbackRate.value = rate; g.gain.value = gain; p.pan.value = max(-1, min(1, pan))
    let last = s; if (tone) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; s.connect(f); last = f }
    last.connect(p).connect(g).connect(to === 'wheel' ? duck.wheel : bus[to]); s.start(ctx.currentTime + max(0, delay)); return true
  }
  // A real collision from the simulation. Sent slightly early, so it is heard exactly when it is seen.
  function contact({kind, power}, {pan = 0, delay = 0} = {}) {
    const p = clamp(power), lag = ctx?.outputLatency || ctx?.baseLatency || 0
    play(kind, {to: 'wheel', pan, delay: delay - min(.2, lag), gain: (.07 + 1.9 * p ** .8) * ({deflector: 1, fret: .85, bowl: .6, pocket: .7}[kind] ?? .6), rate: .96 + .08 * Math.random(), tone: 2600 + 15000 * p ** .6})
  }
  // Rotor and ball in radians a second. track: the ball is on the wood. near: how close it is to the viewer, 0 to 1.
  function mix({on, t = 0, rotor = 0, ball = 0, pan = 0, track = 0, near = .5}) {
    if (!ctx || !layers.roll) return
    if (!on) return quietWheel()
    mixed = wall()
    const up = clamp(t / .35), v = clamp(ball / 12), {roll, rotor: hum} = layers
    at(roll.g.gain, up * track * (.025 + .235 * v ** 1.1) * (.72 + .5 * near), .05); at(roll.pan.pan, .55 * pan, .04); at(roll.tone.frequency, 700 + 6800 * v * (.6 + .4 * near), .06); at(roll.src.playbackRate, .62 + .62 * v, .06)
    at(hum.g.gain, clamp(t / 1.2) * .085 * clamp(rotor / 2), .15); at(hum.src.playbackRate, .75 + .2 * rotor, .2)
  }

  // ---- Room tone: a quiet crowd, overlapped with itself so there is no join.
  function room(on) { if (on === roomOn) return; roomOn = on; if (ctx) on ? startRoom() : stopRoom() }
  async function startRoom() {
    if (walla) return
    const mine = walla = {}, buf = await fetchClip('room').catch(() => null)
    if (!buf || walla !== mine) return
    const lap = 2.5, len = buf.duration - .15; let next = ctx.currentTime + .05
    const layer = () => { if (walla !== mine) return
      if (next < ctx.currentTime) next = ctx.currentTime + .05
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.setValueAtTime(0, next); g.gain.linearRampToValueAtTime(1, next + lap); g.gain.setValueAtTime(1, next + len - lap); g.gain.linearRampToValueAtTime(0, next + len); s.connect(g).connect(duck.room); s.start(next); s.stop(next + len); mine.last = g
      next += len - lap; mine.timer = setTimeout(layer, max(500, (next - ctx.currentTime - 1.5) * 1000)) }
    layer()
  }
  function stopRoom() { const w = walla; walla = null; if (!w) return; clearTimeout(w.timer); w.last?.gain.cancelScheduledValues(ctx.currentTime); w.last && at(w.last.gain, 0, .4) }

  // ---- Dealer. One line at a time. A line waits its turn, and is dropped if its moment has passed.
  const id = (key, take) => key + '-' + (take + 1)
  async function fetchClip(name) { return ctx.decodeAudioData(await load(name)) }
  function clip(key, take) { const n = id(key, take); let c = clips.get(n); if (!c) { c = fetchClip(VOICE + '/' + n).catch(() => { setTimeout(() => clips.delete(n), 15000); return null }); clips.set(n, c) } return c }
  function prepare(key) { if (ctx) LINES[key]?.forEach((_, i) => clip(key, i)) }
  // delay: ms from now. within: still worth saying if up to this late. cut: more important than whatever is being said.
  function say(key, {take = 0, delay = 0, within = 1500, cut = false} = {}) {
    if (!LINES[key] || !set.voice || !ctx || muted || hidden()) return false
    take %= LINES[key].length; const due = wall() + delay
    if (cut) queue = queue.filter(q => q.cut)
    clip(key, take); queue.push({key, take, due, until: due + within, cut}); queue.sort((a, b) => a.due - b.due); clearTimeout(pump); next(); return true
  }
  async function next() {
    const now = wall(), q = queue[0]; queue = queue.filter(x => x.until >= now)
    if (!q) return
    if (queue[0] !== q) return next()
    if (q.due > now) { pump = setTimeout(next, q.due - now); return }
    if (speaking) { if (!q.cut || speaking.cut) { pump = setTimeout(next, 80); return } hush(.05) }
    queue.shift(); const mine = speaking = {key: q.key, cut: q.cut}, buf = await clip(q.key, q.take)
    if (speaking !== mine) return
    if (!set.voice || state() !== 'on' && !context) { speaking = null; return }
    const done = () => { if (speaking === mine) { speaking = null; duckTo(1); clearTimeout(pump); pump = setTimeout(next, 220) } }
    duckTo(.42)
    if (buf) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g).connect(bus.dealer); s.start(); mine.stop = f => { at(g.gain, 0, f); s.stop(ctx.currentTime + f * 6) }; mine.timer = setTimeout(done, buf.duration * 1000) }
    else spoken(q, mine, done)
    log?.(LINES[q.key][q.take][0], buf ? 'recording' : 'speech')
  }
  // If a recording cannot be loaded, the browser's own British voice reads the same words.
  function spoken(q, mine, done) {
    if (!speech) return done()
    const u = new SpeechSynthesisUtterance(LINES[q.key][q.take][0]), gb = speech.getVoices().filter(v => /^en[-_]GB/i.test(v.lang))
    u.voice = gb.find(v => /female|serena|stephanie|kate|martha|sonia|libby|hazel/i.test(v.name)) ?? gb[0] ?? null; u.lang = 'en-GB'; u.rate = .96; u.volume = clamp(curve(set.dealer) * curve(set.master) * 1.3)
    u.onend = u.onerror = done; mine.stop = () => speech.cancel(); mine.timer = setTimeout(done, 6000); speech.speak(u)
  }
  const duckTo = v => { if (ctx) { at(duck.room.gain, v, .12); at(duck.wheel.gain, .5 + .5 * v, .12) } }
  function hush(f = .05) { const s = speaking; speaking = null; if (s) { clearTimeout(s.timer); s.stop?.(f); duckTo(1) } }
  function quiet() { queue = []; clearTimeout(pump); hush() }
  let log = null

  function change(values) { set = {...set, ...values}; if (!set.voice) quiet(); try { localStorage.setItem(KEY, JSON.stringify(set)) } catch {} levels(); return set }
  globalThis.document?.addEventListener?.('visibilitychange', () => { if (!ctx || context) return; if (hidden()) { quiet(); quietWheel() } else if (ctx.state !== 'running') ctx.resume().catch(() => {}); levels(.1) })
  return {
    state, unlock, play, contact, mix, room, say, prepare, quiet, change, settings: () => ({...set}), dealer: () => set.voice, speaking: () => speaking?.key ?? null,
    toggle() { unlock(); muted = !muted; if (muted) quiet(); levels(); return muted },
    toggleDealer() { change({voice: !set.voice}); if (set.voice) { unlock(); say('hello') } return set.voice },
    number(n, options) { prepare('n' + n); return say('n' + n, {within: 1200, cut: true, ...options}) },
    onChange(f) { changed = f }, onLine(f) { log = f }, get context() { return ctx }, get output() { return out },
    close() { quiet(); clearInterval(watch); stopRoom(); if (!context) ctx?.close?.().catch?.(() => {}) }
  }
}
// The website loads audio as files. Standalone previews carry them inside the page.
async function file(name) {
  const packed = globalThis.ROULETTE_AUDIO?.[name]
  if (packed) return Uint8Array.from(atob(packed), c => c.charCodeAt(0)).buffer
  const r = await fetch(new URL(name + '.mp3', import.meta.url)); if (!r.ok) throw Error(name + ' ' + r.status)
  return r.arrayBuffer()
}
