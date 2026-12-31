// Every effect is modelled here from scratch, so there are no recordings to license.
// Pure functions: make(name, sampleRate) returns {data, loop}. Objects are struck and ring in their own modes.
const {sin, cos, exp, sqrt, max, min, floor, PI} = Math, TAU = 2 * PI
function random(seed) { let a = seed * 2654435761 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const seedOf = s => [...s].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0) | 0, 7)

// Adds decaying partials [hertz, level, seconds to fall 60 dB] at a moment. wrap: write round the end of a loop.
function ring(d, sr, at, modes, level = 1, wrap = false, attack = .0004) {
  const s = floor(at * sr)
  for (const [f, a, t60] of modes) {
    if (f > sr * .46) continue
    const n = floor(min(t60 * 1.1, 8) * sr), k = exp(-6.9 / (t60 * sr)), w = TAU * f / sr, c = 2 * cos(w) * k, k2 = k * k, rise = max(1, attack * sr)
    let y1 = sin(-w) / k, y2 = sin(-2 * w) / k2
    for (let i = 0; i < n; i++) { const y = c * y1 - k2 * y2; y2 = y1; y1 = y; let j = s + i; if (j >= d.length) { if (!wrap) break; j %= d.length } d[j] += y * a * level * (i < rise ? i / rise : 1) }
  }
}
// The contact itself: a very short burst of noise, brighter for harder materials.
function snap(d, sr, at, R, level, secs, bright) {
  const s = floor(at * sr), n = floor(secs * 6 * sr); let low = 0
  for (let i = 0; i < n && s + i < d.length; i++) { const x = R() * 2 - 1; low += (x - low) * bright; d[s + i] += low * level * exp(-i / (secs * sr)) }
}
function band(d, sr, hz, q) { // constant-gain band-pass, run twice round so loops join
  const w = TAU * hz / sr, al = sin(w) / (2 * q), a0 = 1 + al, b = al / a0, a1 = -2 * cos(w) / a0, a2 = (1 - al) / a0, out = new Float32Array(d.length)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < d.length; i++) { const x = d[i], y = b * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y }
  return out
}
const level = (d, peak) => { let m = 1e-9; for (const x of d) m = max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d }
const loud = (d, rms) => { let e = 0; for (const x of d) e += x * x; const k = rms / sqrt(e / d.length + 1e-12); for (let i = 0; i < d.length; i++) d[i] *= k; return d }
const fade = (d, sr, secs) => { const n = min(d.length, floor(secs * sr)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d }
const detune = (modes, R, by = .06) => { const k = 1 + (R() - .5) * by; return modes.map(([f, a, t]) => [f * k * (1 + (R() - .5) * .03), a * (.7 + .6 * R()), t * (.85 + .3 * R())]) }

// Materials. The wooden bowl is one large body, so every knock on the wheel excites it a little.
const BODY = [[172, .5, .16], [286, .42, .12], [431, .3, .09], [655, .2, .06]]
const BALL = [[3950, .35, .016], [6400, .22, .011]]
const BRASS = [[2140, .3, .14], [3310, .34, .11], [5120, .26, .08], [7460, .14, .05]]
const FRET = [[2780, .42, .045], [4370, .34, .034], [6900, .2, .022]]
const WOOD = [[780, .5, .05], [1240, .42, .036], [2050, .25, .022]]
const POCKET = [[410, .5, .06], [690, .4, .045], [1330, .3, .025]]
// A soft mallet on a metal bar over a resonator: a warm, slightly shimmering note.
const vibe = f => [[f, .8, 3.4], [f * 1.003, .25, 3.1], [f * 4, .16, .8], [f * 10.1, .04, .12]]
const note = n => 440 * 2 ** ((n - 69) / 12)

const MAKE = {
  deflector(sr, R) { const d = new Float32Array(sr * .3); snap(d, sr, 0, R, .9, .0007, .85); ring(d, sr, 0, detune(BRASS, R), 1); ring(d, sr, 0, detune(BALL, R), .9); ring(d, sr, 0, detune(BODY, R), .8); return level(d, .9) },
  fret(sr, R) { const d = new Float32Array(sr * .18); snap(d, sr, 0, R, .9, .0005, .9); ring(d, sr, 0, detune(FRET, R, .14), 1); ring(d, sr, 0, detune(BALL, R), .8); ring(d, sr, 0, detune(BODY, R), .55); return level(d, .9) },
  bowl(sr, R) { const d = new Float32Array(sr * .22); snap(d, sr, 0, R, .5, .0009, .4); ring(d, sr, 0, detune(WOOD, R, .12), 1); ring(d, sr, 0, detune(BODY, R), 1); return level(d, .9) },
  pocket(sr, R) { const d = new Float32Array(sr * .18); snap(d, sr, 0, R, .45, .0008, .45); ring(d, sr, 0, detune(POCKET, R, .12), 1); ring(d, sr, 0, detune(BALL, R), .35); ring(d, sr, 0, detune(BODY, R), .6); return level(d, .9) },
  // The ball on polished wood: a dense stream of tiny contacts over a soft hollow rumble.
  roll(sr, R) {
    const n = floor(sr * 3), grit = new Float32Array(n), air = new Float32Array(n), d = new Float32Array(n)
    for (let i = 0; i < 3 * 1500; i++) ring(grit, sr, R() * 3, [[900 + 2300 * R() ** 1.6, 1, .006 + .008 * R()]], .3 + R() ** 3, true, .0002)
    for (let i = 0; i < n; i++) air[i] = R() * 2 - 1
    const low = loud(band(air, sr, 255, 1.1), 1), mid = loud(band(air, sr, 980, .8), 1); loud(grit, 1)
    for (let i = 0; i < n; i++) d[i] = grit[i] * .55 + mid[i] * .5 + low[i] * .6
    return loud(d, .2)
  },
  // The rotor on its bearing: mostly felt rather than heard.
  rotor(sr, R) { const n = floor(sr * 4), air = new Float32Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) air[i] = R() * 2 - 1; const a = loud(band(air, sr, 118, 1.4), 1), b = loud(band(air, sr, 540, .7), 1); for (let i = 0; i < n; i++) d[i] = a[i] * (.8 + .2 * sin(TAU * i / n * 2)) + b[i] * .16; return loud(d, .2) },
  // A betting ticket: the printer's quick zip, then the tear.
  ticket(sr, R) {
    const n = floor(sr * .62), a = new Float32Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1
    const zip = loud(band(a, sr, 2100, 1.1), 1), rip = loud(band(a, sr, 4300, .7), 1), body = loud(band(a, sr, 520, 1.2), 1)
    for (let i = 0; i < n; i++) { const t = i / sr, line = (t * 34) % 1, p = t < .36 ? min(1, t * 60) * min(1, (.36 - t) * 60) : 0, q = t > .42 && t < .56 ? sin(PI * (t - .42) / .14) ** .7 : 0; d[i] = (zip[i] * .5 + body[i] * .45) * p * (line < .55 ? 1 : .18) + rip[i] * q * .8 * (.6 + .4 * R()) }
    return fade(level(d, .75), sr, .04)
  },
  // Winnings: a bookmaker counting out notes.
  payout(sr, R) {
    const n = floor(sr * 1.4), a = new Float32Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1
    const hi = loud(band(a, sr, 3200, .7), 1), lo = loud(band(a, sr, 900, .9), 1); let t = .02
    for (let k = 0; k < 12; k++) { const s = floor(t * sr), m = floor(sr * .06), g = .55 + .45 * R(); for (let i = 0; i < m && s + i < n; i++) { const u = i / m, e = u < .12 ? u / .12 : exp(-(u - .12) * 6); d[s + i] += (hi[s + i] * .7 + lo[s + i] * .5) * e * g } t += .092 + .02 * R() }
    return fade(level(d, .7), sr, .1)
  },
  tick(sr, R) { const d = new Float32Array(sr * .2); snap(d, sr, 0, R, .25, .0008, .4); ring(d, sr, 0, [[890, .8, .07], [1430, .35, .04], [2700, .12, .02]], 1); return level(d, .8) },
  tock(sr, R) { const d = new Float32Array(sr * .3); snap(d, sr, 0, R, .25, .0008, .4); ring(d, sr, 0, [[1187, .8, .13], [1905, .35, .06], [3600, .12, .03]], 1); return level(d, .8) },
  bell(sr) { const d = new Float32Array(sr * 2.4); ring(d, sr, 0, [[1318, .6, 2.1], [1322, .3, 1.9], [2650, .28, 1.2], [3960, .14, .7], [5480, .08, .4]], 1, false, .0015); return fade(level(d, .8), sr, .3) },
  reveal(sr) { const d = new Float32Array(sr * 3.4); [[62, 0, .5], [69, .015, .7], [74, .16, .9], [78, .3, .6]].forEach(([n, t, a]) => ring(d, sr, t, vibe(note(n)), a, false, .002)); return fade(level(d, .8), sr, .6) },
  straight(sr) { const d = new Float32Array(sr * 3.6); [62, 66, 69, 74, 78, 81].forEach((n, i) => ring(d, sr, i * .085, vibe(note(n)), .55 + .06 * i, false, .002)); return fade(level(d, .8), sr, .6) },
  slide(sr, R) { const n = floor(sr * .55), d = new Float32Array(n), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = R() * 2 - 1; const x = band(a, sr, 700, .6), y = band(a, sr, 2300, .8); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (x[i] * (1 - t) + y[i] * t) * sin(PI * t) ** 2 } return level(d, .6) },
  winner(sr) {
    const d = new Float32Array(sr * 6.5), chord = [50, 57, 62, 66, 69]
    for (const n of chord) for (const [k, a] of [[1, .5], [2, .16], [3, .07]]) { const f = note(n) * k, len = d.length; for (let i = 0; i < len; i++) { const t = i / sr, e = min(1, t / 1.1) * exp(-max(0, t - 2.2) / 1.5); d[i] += (sin(TAU * f * t) + sin(TAU * f * 1.004 * t + 1)) * a * e * .1 } }
    ;[62, 66, 69, 74, 69, 74, 78, 81, 86].forEach((n, i) => ring(d, sr, .1 + i * .15, vibe(note(n)), .5, false, .002))
    return fade(level(d, .8), sr, 1.2)
  },
  // A small room of people clapping. Each has their own pace, hands and distance.
  applause(sr, R) {
    const len = 5.2, d = new Float32Array(sr * len)
    for (let p = 0; p < 22; p++) {
      const pace = .19 + .09 * R(), hands = 850 + 1100 * R(), far = .25 + .75 * R(), stop = 2.6 + 2.2 * R(); let t = .05 + .5 * R()
      while (t < stop) { const a = far * (.7 + .5 * R()) * min(1, (stop - t) / .9); snap(d, sr, t, R, a * .5, .0035, .5); ring(d, sr, t, [[hands * (.94 + .12 * R()), .8, .03], [hands * 1.9, .35, .018]], a, false, .0006); t += pace * (.9 + .2 * R()) }
    }
    return fade(level(d, .8), sr, .5)
  }
}
export const LOOPS = ['roll', 'rotor'], TAKES = {deflector: 3, fret: 6, bowl: 4, pocket: 4, ticket: 2}
export const NAMES = Object.keys(MAKE).flatMap(n => Array.from({length: TAKES[n] ?? 1}, (_, i) => n + (TAKES[n] ? i : '')))
export function make(name, sr) { const kind = name.replace(/\d+$/, ''); return {data: MAKE[kind](sr, random(seedOf(name))), loop: LOOPS.includes(kind)} }
// The room: a short, soft echo shared by every sound so they sit in one place. Two channels.
export function echo(sr) {
  const n = floor(sr * .85), out = [0, 1].map(c => { const R = random(91 + c), d = new Float32Array(n); let low = 0; for (let i = 0; i < n; i++) { const t = i / sr; low += ((R() * 2 - 1) - low) * (.5 * exp(-t * 3) + .06); d[i] = low * exp(-t * 7.5) * min(1, t / .006) } return d })
  return out.map(d => loud(d, .02))
}
