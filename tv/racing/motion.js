// How the horses and jockeys move. Added in v9.5. Walk, gallop, whip and more leaps in v9.10.
//
// The model carries one hurdle leap and one fence leap. This file turns those two into a different leap every time:
//   1. tidy()  smooths the recorded clips once, while the game loads, so nothing snaps at take-off, on landing or in the drive to the line.
//              It also rebuilds the walk and the gallop so that a hoof on the ground stays on its spot (see gait()).
//   2. plan()  decides, before the race, how each horse will meet each fence. It is worked out from the race, the fence and the
//              horse's name, so the live race, the replay and a refreshed TV all show exactly the same jumps.
//   3. leap()  reshapes the clip on every frame. Hooves that are on the ground stay planted; the legs are solved to reach them.
// whipping() plans each jockey's use of the whip from the horse's place on the track, so that matches in the replay too.
// None of this can change the result. The race engine sets where each horse is; this only sets how it looks getting there.

const {sin, cos, acos, abs, min, max, floor, round, sqrt, hypot, exp, PI} = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const rad = d => d * PI / 180
export const ease = x => { x = clamp(x); return x * x * x * (10 - 15 * x + 6 * x * x) }          // no sudden change in speed or acceleration
const bump = (w, a, p, c) => w <= p ? ease((w - a) / (p - a)) : 1 - ease((w - p) / (c - p))   // 0 at a, 1 at p, 0 at c

// ---- small vector and quaternion helpers, on plain arrays
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
const inv = q => [-q[0], -q[1], -q[2], q[3]]
const turn = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, mul(t, q[3])), cross(q, t)) }
const about = (n, a) => { const s = sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, cos(a / 2)] }
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], ONE = [0, 0, 0, 1]
const unit = q => { const k = 1 / (hypot(q[0], q[1], q[2], q[3]) || 1); return [q[0] * k, q[1] * k, q[2] * k, q[3] * k] }
const blend = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return unit([0, 1, 2, 3].map(i => a[i] + (b[i] * s - a[i]) * k)) }
const arc = (a, b) => { const c = cross(a, b), q = [c[0], c[1], c[2], dot(a, b) + len(a) * len(b)]; return unit(q) }

export function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0 }
export function rng(a) { a >>>= 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// ---- the leaps -------------------------------------------------------------------------------------------------------------
// D = metres covered by the recorded clip, F = where the fence stands in it.
export const CLIPS = {jumpH: {D: 12.6, F: 3.987}, jumpF: {D: 14.4, F: 4.719168}}
const AIR = [.25, .65]                                  // the part of the clip with no hoof on the ground
export const FADE = [.07, .90, .97]                     // the gallop melts into the leap by .07, and back between .90 and .97
const STRIDES = 1.34                                    // strides of the gallop cycle that one leap uses up

// Each style is a range for every setting. Angles are degrees, lengths are metres on the finished horse.
//  far: extra length in the air, as a share of the leap     off: takes off further away (+) or closer (-)
//  up: extra height   rise, fall: extra angle of the body going up and coming down
//  fold: how tightly the forelegs are tucked   reach: forelegs stretched out in front   tuck: hind legs drawn up   trail: hind legs left out behind
//  drop: one foreleg left hanging   lead: one foreleg reaches while the other folds   part: one hind leg tucked, the other left behind   kick: hind heels thrown up on the way down
//  roll, yaw: twist in the air   drift: moves across to one side (metres)   glance: turns its head to look   tail: tail thrown up
//  neck: head and neck stretched down (+) or held up (-)   arch: back rounded (+) or hollow (-)   late: folds up later (+) or sooner (-)
//  base: which of the two recorded leaps it is built on, where not the usual one   peck: nods and stumbles on landing   back: jockey leans back   low: jockey crouches along the neck   slip: lets the reins out   cab: one arm thrown up for balance
export const STYLES = {
  neat:   {far: [-.01, .04], off: [-.15, .15], up: [.02, .10], rise: [4, 8],   fall: [2, 5],  fold: [10, 20], tuck: [6, 14],  neck: [3, 9],    back: [4, 10]},
  big:    {far: [.08, .14],  off: [-.10, .25], up: [.32, .46], rise: [13, 18],  fall: [8, 12],  fold: [22, 36], trail: [14, 24], neck: [4, 10], back: [12, 20], slip: [.03, .07]},
  long:   {far: [.14, .21],  off: [.20, .44],  up: [.14, .24], rise: [2, 6],   fall: [-3, 0],  reach: [22, 32], fold: [0, 4], trail: [26, 38], neck: [1, 6], back: [2, 6], slip: [.02, .05], base: 'jumpH'},
  steep:  {far: [-.06, .0], off: [-.40, -.20], up: [.24, .36], rise: [19, 25], fall: [10, 15], fold: [28, 40], tuck: [16, 28], neck: [-8, 0],  back: [18, 28], slip: [.04, .09]},
  slick:  {far: [-.04, .01], off: [0, .22],    up: [-.03, .02], rise: [-4, 0],  fall: [-4, -1], fold: [4, 12],  tuck: [6, 14], neck: [2, 7],   back: [0, 4], low: [5, 9]},
  untidy: {far: [-.02, .05], off: [-.25, .10], up: [.02, .10],  rise: [7, 13],  fall: [4, 8],  fold: [2, 10], drop: [28, 40], trail: [8, 18], roll: [5, 9], yaw: [3, 7], neck: [-14, -6], back: [16, 24], slip: [.04, .08]},
  twist:  {far: [.0, .07],   off: [-.10, .20], up: [.14, .26], rise: [6, 11],  fall: [3, 7],  fold: [20, 34], tuck: [18, 30], roll: [13, 20], yaw: [10, 16], neck: [2, 9], back: [6, 14], slip: [.02, .05]},
  peck:   {far: [-.03, .04], off: [-.20, .15], up: [.04, .14], rise: [6, 11],  fall: [8, 13], fold: [6, 16], tuck: [4, 12], neck: [0, 6], peck: [.7, 1], back: [22, 32], slip: [.08, .14]},
  // added in v9.10
  bascule:{far: [.02, .08],  off: [-.12, .10], up: [.22, .34], rise: [11, 16],  fall: [8, 12], fold: [32, 42], tuck: [12, 22],  neck: [13, 19],  arch: [6, 9],  back: [5, 10], slip: [.07, .12]},       // round as a show jumper, head down, knees to its chin
  hollow: {far: [.0, .06],   off: [-.05, .20], up: [.12, .20], rise: [6, 10],   fall: [0, 3],  fold: [8, 16],  trail: [22, 34], neck: [-28, -18], arch: [-15, -9], back: [16, 26], slip: [.02, .05], tail: [16, 28]}, // head up and back dipped
  scissor:{far: [.04, .11],  off: [.05, .28],  up: [.10, .20], rise: [4, 8],   fall: [2, 5],  lead: [34, 46], fold: [4, 10],  part: [18, 28],  neck: [-3, 3],   back: [4, 10], late: [-.02, .02], base: 'jumpH'},   // one leg reaching, one folded, in front and behind
  kick:   {far: [.0, .06],   off: [-.10, .15], up: [.18, .28], rise: [7, 11],  fall: [15, 21], fold: [18, 28], kick: [46, 64],  neck: [3, 8],   back: [22, 32], slip: [.06, .11], tail: [28, 44]},  // throws its heels up behind
  dive:   {far: [.09, .16],  off: [.24, .48],  up: [.06, .14], rise: [0, 3],   fall: [11, 16], reach: [28, 40], tuck: [16, 28], neck: [5, 11],  back: [18, 28], slip: [.07, .12], late: [-.04, -.02], base: 'jumpH'},     // stands off and reaches for the ground
  pop:    {far: [-.07, -.02], off: [-.42, -.26], up: [.40, .52], rise: [8, 12], fall: [6, 10], fold: [36, 48], tuck: [28, 38], neck: [-2, 4],   arch: [5, 9],   back: [14, 22], slip: [.03, .07], tail: [10, 20]},     // in close, straight up, all four tucked, like a cat
  drift:  {far: [.02, .09],  off: [-.05, .22], up: [.10, .20], rise: [5, 9],   fall: [3, 6],  fold: [18, 30], tuck: [8, 16],  roll: [8, 13],   yaw: [-17, -11],  drift: [.24, .42], neck: [3, 9], back: [6, 12]},      // jumps across to one side
  gawk:   {far: [-.01, .05], off: [-.18, .08], up: [.30, .42], rise: [9, 13],  fall: [4, 8],  fold: [22, 36], drop: [0, 14],  tuck: [28, 42], glance: [28, 42], neck: [-18, -8], back: [8, 16], tail: [14, 26], late: [.02, .05]}, // gives it plenty of air and has a look round
  flyer:  {far: [.17, .23],  off: [.10, .34],  up: [.0, .07], rise: [-3, 1],   fall: [-4, 0], lead: [14, 24],  reach: [20, 30], trail: [30, 44], neck: [2, 7],   back: [-3, 0], low: [8, 13], slip: [.02, .05], base: 'jumpH'},         // flat out, barely breaking its stride
  lazy:   {far: [-.02, .03], off: [-.15, .12], up: [.04, .10],  rise: [4, 8],   fall: [3, 6],  fold: [0, 4],   drop: [14, 22], part: [16, 26],  trail: [16, 26],  neck: [0, 6],  back: [10, 16], late: [.03, .06]}           // leaves its legs behind
}
const KEYS = ['far', 'off', 'up', 'rise', 'fall', 'fold', 'reach', 'tuck', 'trail', 'drop', 'lead', 'part', 'kick', 'roll', 'yaw', 'drift', 'glance', 'tail', 'neck', 'arch', 'late', 'peck', 'back', 'low', 'slip']
// How often each style turns up: for a sure-footed horse, then for a clumsy one.
const SURE = {neat: 16, big: 13, long: 13, steep: 9, slick: 9, untidy: 3, twist: 9, peck: 1, bascule: 15, hollow: 4, scissor: 11, kick: 8, dive: 7, pop: 9, drift: 7, gawk: 6, flyer: 13, lazy: 3}
const RISKY = {neat: 9, big: 8, long: 8, steep: 13, slick: 4, untidy: 14, twist: 10, peck: 9, bascule: 5, hollow: 13, scissor: 9, kick: 11, dive: 11, pop: 11, drift: 11, gawk: 11, flyer: 7, lazy: 14}
const CARELESS = {untidy: .10, lazy: .08, slick: .05, flyer: .05}      // these brush through the top of the birch
const LIFT = {hurdle: .03, chase: .12, national: .24}   // the bigger fences need a bigger jump
const FENCE = {hurdle: [1.05, .10], chase: [1.30, .36], national: [1.42, .68]}   // height, and half the depth, of what has to be cleared

// The leap covers ground at an uneven rate: a longer jump spends longer in the air, but the hooves still take off and land at full speed.
const run = (w, far) => w + far * ease((w - AIR[0]) / (AIR[1] - AIR[0]))
export function warp(u, far) {
  const s = u * (1 + far); let a = 0, b = 1
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; run(m, far) < s ? a = m : b = m }
  return (a + b) / 2
}
export function shape(kind, style, r) {
  const S = {style}, L = STYLES[style]
  S.base = kind === 'hurdle' ? (['big', 'pop', 'bascule', 'kick', 'gawk'].includes(style) ? 'jumpF' : 'jumpH') : L.base || 'jumpF'
  for (const k of KEYS) S[k] = L[k] ? L[k][0] + (L[k][1] - L[k][0]) * r() : 0
  if (kind === 'hurdle') { S.up *= .55; S.rise *= .7; S.fall *= .7; S.far *= .8; S.off *= .8; S.back *= .7; S.kick *= .75; S.drift *= .7; S.arch *= .8 }   // hurdles are met faster and flatter
  S.up = min(.62, S.up + (LIFT[kind] ?? 0) + (kind !== 'hurdle' && L.base ? .22 : 0)); S.side = r() < .5 ? -1 : 1; S.leg = r() < .5 ? 0 : 1; S.even = (r() - .5) * 9; S.hind = r() < .5 ? 0 : 1        // which way it twists, which leg hangs, and one knee higher than the other
  S.cab = ['steep', 'peck', 'big', 'untidy', 'hollow', 'kick', 'dive', 'gawk', 'lazy'].includes(style) && kind !== 'hurdle' && r() < (style === 'peck' ? .75 : .34) ? 1 : 0
  S.arm = r() < .5 ? 0 : 1
  return S
}
const pick = (W, r) => { let k = r() * Object.values(W).reduce((a, b) => a + b); for (const n in W) if ((k -= W[n]) < 0) return n; return 'neat' }

// Deal the styles before the race. At any one fence every horse gets a different one, no horse has the same one twice running,
// and each horse has a few favourites that it comes back to, so its way of jumping can be recognised.
const deals = new WeakMap()
function deal(race) {
  const key = race.id + '/' + race.sim + '/' + race.type.jumps.length + '/' + race.field.map(h => h.name).join(), old = deals.get(race); if (old?.key === key) return old.styles
  const names = Object.keys(STYLES), want = race.field.map(h => { const skill = clamp(h.jumping ?? .5), r = rng(hash('habit/' + h.name)); return Object.fromEntries(names.map(n => { const f = r(); return [n, (RISKY[n] + (SURE[n] - RISKY[n]) * skill) * (f > .8 ? 2.6 : f < .3 ? .45 : 1)] })) })
  const styles = race.field.map(() => [])
  race.type.jumps.forEach((_, n) => {
    const r = rng(hash(key + '/deal/' + n)), left = new Set(names), order = race.field.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
    for (const i of order) {
      const was = styles[i], w = {}
      for (const k of left) if (k !== was[n - 1] && !(was[n - 1] === 'peck' && k === 'untidy')) w[k] = want[i][k] * (was[n - 2] === k ? .3 : 1) * (was.includes(k) ? .55 : 1)
      const s = pick(w, r); was.push(s); left.delete(s)
    }
  })
  deals.set(race, {key, styles}); return styles
}

// Every leap of one horse's race, and the gallop between them. stride = its stride in metres, size = its stride against the model's.
export function plan(h, race, {stride: L, size, nose}) {
  const Y = race.type, key = race.id + '/' + race.sim + '/' + h.i + '/' + h.name
  const styles = deal(race)[race.field.findIndex(o => o.i === h.i)], leaps = [], segs = []
  let phase = null, end = null
  Y.jumps.forEach((fence, n) => {
    const r = rng(hash(key + '/' + n))
    let best = null
    for (let tries = 0; tries < 5; tries++) {                       // "seeing a stride": of a few ways to meet the fence, take the one that suits the stride
      const S = shape(Y.kind, styles[n], r), C = CLIPS[S.base], D = C.D * (1 + S.far), x0 = fence - (C.D * run(.45, S.far) - C.D * .45 + C.F + S.off) * size
      const m = end === null ? 0 : (x0 - end) / L, miss = end === null ? 0 : abs(m - .66 - round(m - .66))
      if (!best || miss < best.miss) best = {S, D, x0, miss}
      if (end === null) break
    }
    const {S, D, x0} = best
    if (phase === null) { phase = .66; segs.push({x0: -1e9, x1: x0, p1: phase, slope: 1 / L, first: true}) }
    else { const k = max(1, round((x0 - end) / L - .66)) + .66; segs.push({x0: end, x1: x0, p0: phase, slope: k / (x0 - end)}); phase += k }
    leaps.push({n, clip: S.base, S, kind: Y.kind, size, x0, x1: x0 + D * size, p0: phase, F: fence}); phase += STRIDES; end = x0 + D * size
  })
  if (leaps.length) { const k = round((800 - end) / L - nose) + nose; segs.push({x0: end, x1: 1e9, p0: phase, slope: k / (800 - end)}) }
  leaps.forEach((l, i) => { l.a = segs[i].slope; l.b = segs[i + 1].slope })
  return {serial: race.serial, L, kb: size, leaps, segs}
}
// Where a horse is within a leap. u runs through the recorded clip, g is the gallop it melts out of and back into.
export function jumping(l, x) {
  const s = (x - l.x0) / (l.x1 - l.x0), u = warp(s, l.S.far)
  return {phase: l.p0 + STRIDES * s, jump: {clip: l.clip, u, n: l.n, S: l.S, d: x - l.F, size: l.size, kind: l.kind, g: u < .5 ? l.p0 + (x - l.x0) * l.a : l.p0 + STRIDES + (x - l.x1) * l.b}}
}

// ---- the whip --------------------------------------------------------------------------------------------------------------------
// Over about the last furlong and a half, each jockey uses the whip in ones, twos and threes, in time with the stride, and never after the line.
// British rules allow six strokes on the Flat and seven over jumps, so nobody goes over that. Nobody uses it before landing over the last.
const STROKE = 1.5                                      // strides from letting go of the rein to taking it again
export const HIT = .56                                  // where in the stroke the whip lands
export function whipping(h, race, from = -1e9) {
  const flat = !race.type.jumps.length, r = rng(hash(race.id + '/' + race.sim + '/' + h.i + '/' + h.name + '/whip')), most = flat ? 6 : 7, n = min(most, 3 + floor(r() * (most - 1.6))), L = 7.24, out = []
  // planned back from the line, so that it builds to the finish
  const free = from + L * (1.3 + r() * 1.8); let x = 784 - r() * 20, run = 2 + floor(r() * 2)
  while (out.length < n && x > free) { out.unshift(x); x -= L * (--run > 0 ? 1.75 + r() * .3 : 3 + r() * 1.8); if (run < 1) run = 1 + floor(r() * 3) }
  return {at: out}
}
const cards = new WeakMap()
export function stroke(h, race, x) {
  if (x < 540 || x > 800) return null
  const key = race.id + '/' + race.sim + '/' + race.serial + '/' + h.name; let c = cards.get(h)
  if (c?.key !== key) { const l = h.plan?.serial === race.serial ? h.plan.leaps : null; if (race.type.jumps.length && !l) return null; cards.set(h, c = {key, w: whipping(h, race, l?.length ? l[l.length - 1].x1 : -1e9)}) }
  for (const a of c.w.at) if (x >= a && x < a + 7.24 * STROKE) return {u: (x - a) / 7.24 / STROKE}
  return null
}

// ---- tidying the recorded clips ------------------------------------------------------------------------------------------------
function smooth(v, size, sigma, loop) {
  const n = v.length / size, R = Math.ceil(sigma * 3), K = []; let t = 0
  for (let i = -R; i <= R; i++) t += K[i + R] = exp(-i * i / 2 / sigma / sigma)
  if (size === 4) for (let i = 1; i < n; i++) { let d = 0; for (let c = 0; c < 4; c++) d += v[i * 4 + c] * v[i * 4 - 4 + c]; if (d < 0) for (let c = 0; c < 4; c++) v[i * 4 + c] *= -1 }
  const o = new Float32Array(v.length), m = loop ? n - 1 : n, flip = size === 4 && loop && [0, 1, 2, 3].reduce((a, c) => a + v[c] * v[(n - 1) * 4 + c], 0) < 0 ? -1 : 1
  for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) {
    let s = 0
    for (let j = -R; j <= R; j++) {
      let k = i + j, x
      if (loop) { const w = floor(k / m); x = v[(k - w * m) * size + c] * (w ? flip : 1) }
      else x = k < 0 ? 2 * v[c] - v[min(n - 1, -k) * size + c] : k >= n ? 2 * v[(n - 1) * size + c] - v[max(0, 2 * n - 2 - k) * size + c] : v[k * size + c]   // keeps both ends and their speed
      s += x * K[j + R]
    }
    o[i * size + c] = s / t
  }
  if (size === 4) for (let i = 0; i < n; i++) { const q = unit(o.subarray(i * 4, i * 4 + 4)); for (let c = 0; c < 4; c++) o[i * 4 + c] = q[c] }
  return o
}

const LEGS = ['F.L', 'F.R', 'H.L', 'H.R'].map(s => {
  const fore = s[0] === 'F', e = s.slice(1)
  return {fore, side: e === '.L' ? 0 : 1, up: (fore ? 'humerus' : 'femur') + e, mid: (fore ? 'radius' : 'tibia') + e, low: (fore ? 'cannonF' : 'cannonH') + e, end: (fore ? 'pasternF' : 'pasternH') + e, hoof: (fore ? 'hoofF' : 'hoofH') + e}
})
const PARENT = {lumbar: 'pelvis', thorax: 'lumbar', neck1: 'thorax', neck2: 'neck1', head: 'neck2', tl0: 'pelvis'}
for (const s of ['.L', '.R']) Object.assign(PARENT, {['scapula' + s]: 'thorax', ['humerus' + s]: 'scapula' + s, ['radius' + s]: 'humerus' + s, ['cannonF' + s]: 'radius' + s, ['pasternF' + s]: 'cannonF' + s, ['hoofF' + s]: 'pasternF' + s,
  ['femur' + s]: 'pelvis', ['tibia' + s]: 'femur' + s, ['cannonH' + s]: 'tibia' + s, ['pasternH' + s]: 'cannonH' + s, ['hoofH' + s]: 'pasternH' + s})
const HORSE = ['pelvis', ...Object.keys(PARENT)]
const TOP = ['j_spine1', 'j_spine2', 'j_chest', 'j_neck', 'j_head', 'j_clav.L', 'j_clav.R', 'j_uarm.L', 'j_uarm.R', 'j_larm.L', 'j_larm.R', 'j_hand.L', 'j_hand.R']
const RIDER = ['j_pelvis', ...TOP, 'j_thigh.L', 'j_thigh.R', 'j_shin.L', 'j_shin.R', 'j_foot.L', 'j_foot.R']
const plain = n => n.replace(/[.\s]/g, '')              // three.js drops the dots from bone names

// A pose held as local transforms, with world transforms worked out when asked for.
class Pose {
  constructor(at) { this.l = {}; this.w = {}; for (const n of HORSE) this.l[n] = at(n) }
  world(n) {
    let w = this.w[n]; if (w) return w
    const l = this.l[n], up = PARENT[n]; if (!up) return this.w[n] = l
    const p = this.world(up); return this.w[n] = {p: add(p.p, turn(p.q, l.p)), q: qm(p.q, l.q)}
  }
  fresh() { this.w = {} }
  // turn a bone, and everything below it, about its own joint. d is a rotation in the horse's own space.
  bend(n, d) { const up = PARENT[n], l = this.l[n]; if (!up) { this.l[n] = {p: l.p, q: qm(d, l.q)} } else { const P = this.world(up).q; this.l[n] = {p: l.p, q: qm(inv(P), qm(d, qm(P, l.q)))} } this.w = {} }
  face(n, q) { const up = PARENT[n]; this.l[n] = {p: this.l[n].p, q: up ? qm(inv(this.world(up).q), q) : q}; this.w = {} }
  // bring a fetlock to a point by flexing the stifle and hock (or the elbow) and swinging the whole leg from the top
  reach(g, T, q, hold, wide) {
    const A = this.world(g.up), B = this.world(g.mid), C = this.world(g.low), E = this.world(g.end), a = sub(B.p, A.p), to = sub(T, A.p)
    const b = sub(C.p, B.p), c = sub(E.p, C.p), k = g.fore ? 1.9 * hold - .9 : -.6                // a planted knee stays straight, a lifted one folds
    const at = x => add(add(a, turn(about(Z, x), b)), turn(about(Z, x * k), c)), long = x => len(at(x)), flex = g.fore ? 1 : -1
    // a leg never locks dead straight: it runs out of length gently, so the joints cannot snap
    let lo = wide && flex > 0 ? -2.3 : -.9, hi = wide && flex < 0 ? 2.3 : .9; for (let i = 0; i < 26; i++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; long(p) < long(q) ? lo = p : hi = q }
    const open = (lo + hi) / 2, far = long(open), soft = max(far * (wide ? .98 : .955), long(0)), room = max(far * (wide ? .998 : .985) - soft, .003)
    let want = len(to); if (want > soft) want = soft + room * (1 - exp((soft - want) / room))
    lo = open; hi = open + flex * 1.9; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; long(m) > want ? lo = m : hi = m }
    const x = (lo + hi) / 2
    const S = arc(at(x), to), low = qm(S, about(Z, x * k))
    this.face(g.up, qm(S, A.q)); this.face(g.mid, qm(S, qm(about(Z, x), B.q))); this.face(g.low, qm(low, C.q)); this.face(g.end, blend(qm(low, E.q), q, hold))
  }
}
// shoulder, elbow, hand (or hip, knee, foot) held as separate points: move the end to T and let the joint between them follow
function limb(J, U, M, E, T) {
  const u = J[U], m = J[M], e = J[E], a = sub(m.p, u.p), b = sub(e.p, m.p), la = len(a), lb = len(b); let to = sub(T, u.p), d = len(to); const most = (la + lb) * .998
  if (d > most) { to = mul(to, most / d); d = most }
  let n = cross(a, b); const l = len(n); n = l < 1e-6 ? Z : mul(n, 1 / l)
  const now = acos(clamp(dot(a, b) / la / lb, -1, 1)), then = acos(clamp((d * d - la * la - lb * lb) / 2 / la / lb, -1, 1)), R = about(n, then - now), S = arc(add(a, turn(R, b)), to), SR = qm(S, R)
  m.p = add(u.p, turn(S, a)); u.q = qm(S, u.q); m.q = qm(SR, m.q); e.q = qm(SR, e.q); e.p = add(u.p, to)
}

// ---- the walk and the gallop, rebuilt from the recordings
export const STEP = {walk: 1.778240695036693, gallop: 7.24, gallopR: 7.24}     // metres covered by one turn of each clip
const other = n => n.endsWith('.L') ? n.slice(0, -1) + 'R' : n.endsWith('.R') ? n.slice(0, -1) + 'L' : n
const log = q => { const s = q[3] < 0 ? -1 : 1, v = [q[0] * s, q[1] * s, q[2] * s], l = len(v); return l < 1e-9 ? [0, 0, 0] : mul(v, 2 * Math.atan2(l, q[3] * s) / l) }
const spin = v => { const l = len(v); return l < 1e-9 ? ONE : about(mul(v, 1 / l), l) }
// How much of the recorded swing of the body is kept at the walk: [roll, yaw, pitch]. The recording see-saws and rolls far more than a walking horse does.
const CALM = {pelvis: [.95, .40, .42], lumbar: [.32, .55, .28], thorax: [.27, .33, .26]}

function gait(clip, rest, rider) {
  const S = STEP[clip.name], walk = clip.name === 'walk', T = {}; for (const t of clip.tracks) { const i = t.name.lastIndexOf('.'); T[plain(t.name.slice(0, i)) + '/' + t.name.slice(i + 1)] = t }
  const N = clip.tracks[0].times.length, M = N - 1, at = k => n => { const p = T[plain(n) + '/position'], q = T[plain(n) + '/quaternion'], o = rest[plain(n)]; return {p: p ? [...p.values.subarray(k * 3, k * 3 + 3)] : o.position.toArray(), q: q ? [...q.values.subarray(k * 4, k * 4 + 4)] : o.quaternion.toArray()} }
  const names = [...HORSE], was = [], local = []
  for (let k = 0; k < M; k++) { const P = new Pose(at(k)); local.push(P.l); was.push(Object.fromEntries(names.map(n => [n, P.world(n)]))) }
  const flip = w => ({p: [w.p[0], w.p[1], -w.p[2]], q: [-w.q[0], -w.q[1], w.q[2], w.q[3]]})
  // 1. the two halves of a walk are the same steps on opposite legs
  const now = was.map((w, k) => { if (!walk) return w; const b = was[(k + M / 2) % M]; return Object.fromEntries(names.map(n => { const m = flip(b[other(n)]); return [n, {p: mix(w[n].p, m.p, .44), q: blend(w[n].q, m.q, .44)}] })) })
  const poses = now.map((w, k) => new Pose(n => local[k][n]))
  // 2. a quieter body, and a neck that does the nodding
  if (walk) {
    const mean = (f, n) => { const s = Array(n).fill(0); for (let k = 0; k < M; k++) { const v = f(k); for (let c = 0; c < n; c++) s[c] += v[c] / M } return s }
    const mid = mean(k => now[k].pelvis.p, 3), avg = {}; for (const n of ['pelvis', 'lumbar', 'thorax', 'neck1', 'neck2', 'head']) avg[n] = mean(k => log(now[k][n].q), 3)
    const hang = {}; for (const n of names) if (T[plain(n) + '/position'] && n !== 'pelvis') hang[n] = mean(k => local[k][n].p, 3)
    poses.forEach((P, k) => {
      const c = 2 * PI * k / M, wave = (h, top) => cos(h * (c - 2 * PI * top / M)), w = now[k]
      for (const n in hang) P.l[n] = {p: hang[n], q: P.l[n].q}
      P.l.pelvis = {p: [mid[0] + (w.pelvis.p[0] - mid[0]) * .6, mid[1] - .018 + (w.pelvis.p[1] - mid[1]) * .62, (w.pelvis.p[2] - mid[2]) * 1.2], q: ONE}; P.fresh()
      for (const n of ['pelvis', 'lumbar', 'thorax']) { const d = sub(log(w[n].q), avg[n]), g = CALM[n]; P.face(n, spin([d[0] * g[0], d[1] * g[1], avg[n][2] + d[2] * g[2]])) }
      // the head is highest just after each foreleg passes upright, and swings a little towards the leg that is reaching
      const nod = rad(3.3 * wave(2, 9)), sway = rad(1.5 * wave(1, 66))
      P.face('neck1', spin([0, sway * .6, avg.neck1[2] + nod])); P.face('neck2', spin([0, sway, avg.neck2[2] + nod * .75 + rad(.9 * wave(2, 14))])); P.face('head', spin([0, sway * .5, avg.head[2] - nod * .5 + rad(1.3 * wave(2, 17))]))
      for (const g of LEGS) { for (const n of g.fore ? ['scapula' + g.up.slice(-2), g.up, g.mid, g.low, g.end, g.hoof] : [g.up, g.mid, g.low, g.end, g.hoof]) P.face(n, w[n].q) }
      // the shoulder blade glides on the ribs, so the shoulder drops as a foreleg stretches back
      for (const e of ['.L', '.R']) { const n = 'scapula' + e, d = sub(w['humerus' + e].p, P.world('humerus' + e).p); P.l[n] = {p: add(P.l[n].p, turn(inv(P.world('thorax').q), [d[0] * .7, min(0, d[1]) * .95 + max(0, d[1]) * .25, 0])), q: P.l[n].q}; P.fresh() }
    })
  }
  // 3. hooves: while one is down it goes back at exactly the speed the ground does, and in between it swings through to its next spot
  const plan = LEGS.map(g => {
    const p = now.map(w => w[g.hoof].p), low = min(...p.map(v => v[1])), v = k => (p[(k + 1) % M][0] - p[(k + M - 1) % M][0]) * M / 2
    const on = p.map((q, k) => q[1] < low + (walk ? .022 : .035) && v(k) < -S * .45 && v(k) > -S * 1.7); let best = [0, 0]
    for (let k = 0; k < M; k++) if (on[k] && !on[(k + M - 1) % M]) { let e = k; while (on[(e + 1) % M] && e - k < M) e++; if (e - k > best[1] - best[0]) best = [k, e] }
    const [a, b] = best, m = (a + b) / 2, n = b - a + 1; let x = 0, z = 0; for (let k = a; k <= b; k++) { x += (p[k % M][0] + S / M * (k - m)) / n; z += p[k % M][2] / n }
    const fix = k => sub([x - S / M * (k - m), 0, z], [p[k % M][0], 0, p[k % M][2]])
    const c0 = fix(b), c1 = fix(a), s0 = sub(fix(b), fix(b - 1)), s1 = sub(fix(a + 1), fix(a)), gap = a + M - b
    const move = Array(M), hold = Array(M)
    for (let j = 0; j < M; j++) { const k = a + j, u = (k - b) / gap
      if (k <= b) { move[k % M] = fix(k); hold[k % M] = 1 }
      else { const near = d => 3 * (1 - exp(-d / 3)); move[k % M] = mix(add(c0, mul(s0, near(k - b))), sub(c1, mul(s1, near(a + M - k))), ease(u)); hold[k % M] = max(1 - ease(u * gap / 9), 1 - ease((1 - u) * gap / 9)) } }
    return {move, hold, off: b / M, swing: gap / M, floor: low}
  })
  poses.forEach((P, k) => LEGS.forEach((g, j) => {
    const w = now[k], q = w[g.end].q, h = add(w[g.hoof].p, plan[j].move[k]); P.fresh()
    const want = sub(h, turn(q, P.l[g.hoof].p)); P.reach(g, want, q, plan[j].hold[k], true); P.face(g.end, q)
  }))
  // 4. write it back, and carry the jockey with the saddle
  poses.forEach((P, k) => { for (const f of k ? [k] : [0, M]) for (const n of names) { T[plain(n) + '/quaternion']?.values.set(P.l[n].q, f * 4); T[plain(n) + '/position']?.values.set(P.l[n].p, f * 3) } })
  if (walk && rider) {
    const J = {}; for (const t of rider.tracks) { const i = t.name.lastIndexOf('.'); (J[t.name.slice(0, i)] ??= {})[t.name.slice(i + 1)] = t }
    // He sits still and upright. His seat goes with the saddle and his legs hang against the horse, but his back stays level, so he does not
    // rock from side to side. The recording's own sway is averaged out first.
    const back = Array.from({length: M}, (_, k) => poses[k].world('thorax')), names = Object.keys(J).filter(n => J[n].position && J[n].quaternion), level = {p: [0, 1, 2].map(c => back.reduce((s, b) => s + b.p[c] / M, 0)), q: unit([0, 1, 2, 3].map(c => back.reduce((s, b) => s + b.q[c] / M, 0)))}
    const seat = {}; for (const n of names) { const p = [0, 0, 0], q = [0, 0, 0, 0]; let q0
      for (let k = 0; k < M; k++) { const a = was[k].thorax, i = inv(a.q), v = turn(i, sub([...J[n].position.values.subarray(k * 3, k * 3 + 3)], a.p)), r = qm(i, [...J[n].quaternion.values.subarray(k * 4, k * 4 + 4)]); q0 ??= r; const s = r[0] * q0[0] + r[1] * q0[1] + r[2] * q0[2] + r[3] * q0[3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) { q[c] += r[c] * s; if (c < 3) p[c] += v[c] / M } }
      seat[n] = {p, q: unit(q)} }
    // the same on both sides, so that he sits square
    const bone = n => n.replace(/([LR])$/, m => m === 'L' ? 'R' : 'L'), mid = seat.j_pelvis.p[2], over = .040, square = {}      // over: puts him above the middle of the barrel, now that the back is level
    for (const n of names) { const o = seat[bone(n)] || seat[n], q = [-o.q[0], -o.q[1], o.q[2], o.q[3]]; square[n] = {p: add(mix(seat[n].p, [o.p[0], o.p[1], 2 * mid - o.p[2]], .5), [0, 0, over]), q: blend(seat[n].q, q, .5)} }
    const reins = (seat.j_handL.p[2] + seat.j_handR.p[2]) / 2 - mid - over          // the withers are not quite in line with the saddle on this model, and his hands belong over them
    for (let k = 0; k < N; k++) {
      const b = back[k % M], on = n => ({p: add(b.p, turn(b.q, square[n].p)), q: qm(b.q, square[n].q)}), hip = on('j_pelvis'), flat = {p: add(level.p, turn(level.q, square.j_pelvis.p)), q: level.q}
      const d = sub(hip.p, flat.p), calm = [d[0] * .8, d[1] * .9, d[2] * .55], tilt = log(qm(b.q, inv(level.q))), lean = spin([tilt[0] * .10, tilt[1] * .15, tilt[2] * .35]), F = {}
      const hub = add(flat.p, calm)
      for (const n of names) { const s = {p: add(level.p, turn(level.q, square[n].p)), q: qm(level.q, square[n].q)}; F[n] = {p: add(hub, turn(lean, sub(s.p, flat.p))), q: qm(lean, s.q)} }
      for (const e of ['L', 'R']) {                                               // feet stay in the irons, and the hands give a little with the nod
        const foot = on('j_foot' + e); foot.p = add(foot.p, turn(b.q, [0, 0, e === 'R' ? .005 : -.022])); limb(F, 'j_thigh' + e, 'j_shin' + e, 'j_foot' + e, foot.p); F['j_foot' + e].q = foot.q
        const q = F['j_hand' + e].q, give = cos(2 * (2 * PI * k / M - 2 * PI * 15 / M)); limb(F, 'j_uarm' + e, 'j_larm' + e, 'j_hand' + e, add(F['j_hand' + e].p, [-.010 * give - .015, .006 * give + .025, reins + (e === 'R' ? .035 : -.035)])); F['j_hand' + e].q = q
      }
      for (const n of names) { J[n].position.values.set(F[n].p, k * 3); J[n].quaternion.values.set(unit(F[n].q), k * 4) }
    }
  }
  for (const t of clip.tracks) if (t.name.endsWith('.quaternion')) { const v = t.values; for (let i = 1; i < N; i++) { let d = 0; for (let c = 0; c < 4; c++) d += v[i * 4 + c] * v[i * 4 - 4 + c]; if (d < 0) for (let c = 0; c < 4; c++) v[i * 4 + c] *= -1 } }
  return {N, legs: plan.map(({off, swing, floor, hold}) => ({off, swing, floor, hold}))}
}

// ---- once, while loading: smooth the clips and note when each hoof is on the ground
export function tidy(gltf) {
  const rest = {}; gltf.scene.traverse(o => { rest[plain(o.name)] = o })
  const ground = {}
  for (const clip of gltf.animations) {
    const T = {}; for (const t of clip.tracks) { const i = t.name.lastIndexOf('.'); T[plain(t.name.slice(0, i)) + '/' + t.name.slice(i + 1)] = t }
    const jump = /^jump/.test(clip.name), loop = /^(ride|push)/.test(clip.name)
    const at = k => n => { const p = T[plain(n) + '/position'], q = T[plain(n) + '/quaternion'], o = rest[plain(n)]; return {p: p ? [...p.values.subarray(k * 3, k * 3 + 3)] : o.position.toArray(), q: q ? [...q.values.subarray(k * 4, k * 4 + 4)] : o.quaternion.toArray()} }
    if (jump) {
      const D = CLIPS[clip.name.slice(0, 5)].D, N = clip.tracks[0].times.length, was = [], on = LEGS.map(() => new Float32Array(N))
      for (let k = 0; k < N; k++) { const P = new Pose(at(k)); was.push(LEGS.map(g => ({...P.world(g.end), h: P.world(g.hoof).p}))) }
      LEGS.forEach((g, j) => {
        const low = min(...was.map(r => r[j].h[1])), flat = []
        for (let k = 0; k < N; k++) { const a = max(0, k - 1), b = min(N - 1, k + 1), v = abs(was[b][j].h[0] - was[a][j].h[0] + D * (b - a) / (N - 1)) / (D * (b - a) / (N - 1)); if (v < .3 && was[k][j].h[1] < low + .05) flat.push(k) }
        for (let k = 0; k < N; k++) on[j][k] = 1 - ease(min(...flat.map(f => abs(f - k)), 99) / 9.5)
      })
      for (const t of clip.tracks) if (!/morph/.test(t.name)) t.values = smooth(t.values, t.name.endsWith('.quaternion') ? 4 : 3, /pelvis|lumbar|thorax|neck|head/.test(t.name) ? 4.2 : 2.2)
      for (let k = 0; k < N; k++) {
        const P = new Pose(at(k))
        LEGS.forEach((g, j) => { if (on[j][k] > .001) { const o = P.world(g.end); P.reach(g, mix(o.p, was[k][j].p, on[j][k]), was[k][j].q, on[j][k]) } })
        for (const g of LEGS) for (const n of [g.up, g.mid, g.low, g.end]) T[plain(n) + '/quaternion']?.values.set(P.l[n].q, k * 4)
      }
      ground[clip.name] = {N, on, floor: LEGS.map((g, j) => min(...was.map(r => r[j].p[1])))}
    } else if (STEP[clip.name]) ground[clip.name] = gait(clip, rest, gltf.animations.find(c => c.name === 'sit'))
    else if (loop || /^over/.test(clip.name)) for (const t of clip.tracks) t.values = smooth(t.values, t.name.endsWith('.quaternion') ? 4 : 3, loop ? 3 : 4.2, loop)

  }
  return ground
}

// ---- one horse and its jockey ----------------------------------------------------------------------------------------------------
export function createMotion(bones, ground, i) {
  const B = {}; for (const n of [...HORSE, ...RIDER]) B[n] = bones[plain(n)] || bones[n]
  const all = Object.values(B), kept = all.map(b => [b.position.clone(), b.quaternion.clone()])
  const read = n => ({p: B[n].position.toArray(), q: B[n].quaternion.toArray()}), write = (n, v) => { B[n].position.fromArray(v.p); B[n].quaternion.fromArray(v.q) }
  const r = rng(hash('mover' + i)), own = {nod: r() * 2 - 1, beat: r() * 6.28, rock: r() * 2 - 1, a: r() * 6.28, b: r() * 6.28, knee: r() * 18 - 7, reach: r() * 9 - 2, hock: r() * 14 - 5, carry: r() * 7 - 3, tail: r() * 12 - 3}
  const M = {
    free: 0, arm: 0, whip: null, air: 0,
    // three.js only writes a bone when its clip changes, so our changes are taken off before the clips are read again
    before() { all.forEach((b, k) => { b.position.copy(kept[k][0]); b.quaternion.copy(kept[k][1]) }); M.free = 0; M.whip = null; M.air = 0 },
    after() { all.forEach((b, k) => { kept[k][0].copy(b.position); kept[k][1].copy(b.quaternion) }) },

    // the walk: relaxed, each horse carrying its head its own way, the jockey sitting quietly
    walk(phase, x) {
      const c = phase * 2 * PI, slow = .6 * sin(x * .19 + own.a) + .4 * sin(x * .43 + own.b), P = new Pose(read), J = rider()
      const nod = rad(own.carry * .7 + 1.6 * slow + .8 * own.nod * sin(2 * c + own.beat))
      P.bend('neck1', about(Z, -nod)); P.bend('neck2', about(Y, rad(1.6 * sin(x * .27 + own.b)))); P.bend('head', about(Z, nod * .6 + rad(1.2 * sin(x * .61 + own.a))))
      P.bend('tl0', qm(about(Y, rad(5 * sin(c + own.beat) + 6 * max(0, sin(x * .5 + own.a)) ** 6 * sin(x * 5))), about(Z, rad(-own.tail * .3))))
      for (const n of ['neck1', 'neck2', 'head', 'tl0']) write(n, P.l[n])
      lean(J, rad(.5 * sin(2 * c + .6) + .5 * slow), 0, 0); fist(J)
      for (const n of RIDER) write(n, J[n])
    },

    // the gallop: no two horses nod, stretch, pick up their knees or carry their jockey quite alike, and no two strides are quite the same
    gallop(phase, x, k, look, lead = '', drive = 0, hit = null) {
      if (hit) hit = {u: hit.u, side: M.side}                                                          // the hand that carries it is the hand that uses it
      const c = phase * 2 * PI, slow = .6 * sin(x * .021 + own.a) + .4 * sin(x * .047 + own.b), J = rider(), G = ground['gallop' + lead], f = (phase % 1 + 1) % 1
      const nod = rad(k * (2.1 * own.nod * sin(c + own.beat) + 2.4 * slow - own.carry * (1 - .5 * drive) - 3.2 * drive * (.6 + .4 * sin(c + own.beat))) + 5.5 * look), P = new Pose(read)
      P.bend('neck1', about(Z, nod)); P.bend('head', about(Z, -nod * .45 + rad(k * 1.5 * sin(c + own.beat + 1.1))))
      const flick = hit ? bump(hit.u, HIT - .02, HIT + .10, 1) : 0
      P.bend('tl0', about(Z, rad(-k * (own.tail + 2.5 * sin(c + own.b)) - 14 * flick)))
      if (k > .01) G.legs.forEach((l, j) => {                                                          // only a leg in the air is changed, so the hooves still land where they should
        const g = LEGS[j], u = ((f - l.off) % 1 + 1) % 1 / l.swing; if (u >= 1) return
        const z = v => about(Z, rad(v * k)), vary = 1 + .25 * sin(x * .11 + own.a + j)
        if (g.fore) { const v = own.knee * vary * bump(u, .06, .42, .80), o = (own.reach + 4 * drive) * vary * bump(u, .45, .74, .97); P.bend(g.up, z(v * .45 + o * .6)); P.bend(g.mid, z(v * .7 + o * .4)); P.bend(g.low, z(-v * 1.35)); P.bend(g.end, z(-v * .5)) }
        else { const v = (own.hock + 3 * drive) * vary * bump(u, .10, .48, .88); P.bend(g.up, z(v * .55)); P.bend(g.mid, z(-v * .9)); P.bend(g.low, z(v * 1.1)); P.bend(g.end, z(-v * .5)) }
      })
      for (const n of HORSE) write(n, P.l[n])
      const w = hit ? bump(hit.u, 0, .45, 1) : 0, out = hit?.side ? 1 : -1
      lean(J, rad(k * (1.7 * own.rock + 1.3 * slow + (1.1 + .5 * own.nod) * sin(c + own.beat - .7)) + 10 * w), 0, 0, hit ? swing(hit, P) : null, hit ? qm(about(Y, rad(-17 * out * w)), about(X, rad(5 * out * w))) : null)
      if (!hit) fist(J, k); else fist(J, k * (1 - min(1, w * 6)))
      for (const n of RIDER) write(n, J[n])
    },

    leap({clip, u: w, S, d: gap, size, kind}, lead) {
      const G = ground[clip + lead], P = new Pose(read), J = rider(), f = w * (G.N - 1), a = floor(f), t = f - a, hold = LEGS.map((_, j) => G.on[j][a] + ((G.on[j][a + 1] ?? G.on[j][a]) - G.on[j][a]) * t)
      const was = LEGS.map(g => P.world(g.end)), seat = P.world('thorax')
      // ---- the body: up off the hocks, over, and down onto the forelegs
      const T0 = S.late, go = bump(w, .10, .27, .47), come = bump(w, .43, .645, .87), air = bump(w, .19, .45, .71), hit = S.peck * bump(w, .655, .765, .95)
      const pitch = rad(S.rise * go - S.fall * come), back = rad(5.5 * bump(w, .30, .45, .62) * clamp((S.neck + 6) / 14) + 2)
      const body = P.l.pelvis, hub = mix([body.p[0], body.p[1], 0], [body.p[0] + 1.15, body.p[1], 0], ease((w - .36) / .2))      // hips lead going up, shoulders coming down
      let R = about(Z, pitch - rad(4 * hit)); if (S.roll || S.yaw) R = qm(qm(about(Y, rad(S.side * S.yaw * bump(w, .26, .50, .74))), about(X, rad(S.side * S.roll * bump(w, .25, .47, .72)))), R)
      P.l.pelvis = {p: add(add(hub, turn(R, sub(body.p, hub))), [0, S.up * air - .085 * hit, S.side * S.drift * bump(w, .22, .50, .80)]), q: qm(R, body.q)}; P.fresh()
      const round = back * bump(w, .24, .46, .68) + rad(S.arch * bump(w, .22, .44, .69)); P.bend('lumbar', about(Z, -round)); P.bend('thorax', about(Z, -round * .5))   // back rounds over the top
      // ---- head and neck: the balancing pole
      const nk = rad(-S.neck * bump(w, .24, .46, .70) - 17 * hit + 5 * bump(w, .60, .70, .84) * (1 - S.peck) + 6 * bump(w, .74, .86, .985) * S.peck) - pitch * .35
      const eye = rad(S.side * S.glance * bump(w, .24, .47, .72)); P.bend('neck1', qm(about(Y, eye * .35), about(Z, nk))); P.bend('neck2', qm(about(Y, eye * .4), about(Z, nk * .25))); P.bend('head', qm(about(Y, eye * .5), about(Z, -nk * .5 - rad(5) * hit)))
      P.bend('tl0', about(Z, rad(-(7 + S.up * 22) * bump(w, .22, .36, .60) - S.tail * bump(w, .30, .56, .84))))
      // ---- the legs in the air
      const tuckF = bump(w, .15 + T0, .375 + T0, .60 + T0 * .4), reachF = bump(w, .36, .545 + T0 * .5, .665), tuckH = bump(w, .29 + T0, .52 + T0, .79), trailH = bump(w, .24, .37 + T0, .57 + T0), twist = bump(w, .32, .53, .77), kick = bump(w, .40, .60, .80)
      LEGS.forEach((g, j) => {
        const z = v => about(Z, rad(v)), free = 1 - hold[j]
        if (g.fore) {
          const first = S.leg === g.side, limp = first ? S.drop : 0, v = (S.fold + S.even * (g.side ? 1 : -1) * .5 + S.lead * (first ? -.5 : .8)) * tuckF * free, h = limp * bump(w, .20, .43, .64) * free, o = (S.reach * reachF + (first ? S.lead * bump(w, .22, .45, .655) : 0)) * free
          P.bend(g.up, z(v * .55 - h * .45 + o * .5)); P.bend(g.mid, z(v * .75 - h * 1.05 + o * .55)); P.bend(g.low, z(-v * 1.5 + h * 1.5 + o * .25)); P.bend(g.end, z(-v * .6 + h * .4))
        } else {
          const last = S.hind === g.side, v = (S.tuck - S.even * (g.side ? 1 : -1) * .4 + S.part * (last ? -.4 : 1)) * tuckH * free, o = ((S.trail + (last ? S.part : 0)) * trailH + S.kick * kick) * free, y = rad(S.side * S.yaw * 1.5 * twist * free)
          P.bend(g.up, qm(about(X, y * .8), z(v * .6 - o * .8))); P.bend(g.mid, z(-v * 1.25 + o * .15)); P.bend(g.low, z(v * 1.35 - o * .55)); P.bend(g.end, z(-v * .5 - o * .5))
        }
      })
      // ---- hooves on the ground stay where they were, and none may sink into it
      const [top, half] = FENCE[kind], brush = CARELESS[S.style] || 0              // a careless one takes some birch with it
      LEGS.forEach((g, j) => {
        const e = P.world(g.end), foot = P.world(g.hoof).p; let T = mix(e.p, was[j].p, hold[j]), up = 0
        const need = (top + .08 - brush) * (1 - ease((abs(gap + foot[0] * size) - half) / 1.9)), short = need - foot[1]
        if (short > -.4) up = .07 * Math.log1p(exp(short / .07)) * (1 - hold[j])                                      // pick the feet up over the fence
        const low = G.floor[j] + .02 * (1 - hold[j]); T = [T[0], max(low, T[1] + up), T[2]]
        if (hold[j] > .001 || T[1] - e.p[1] > .002) P.reach(g, T, was[j].q, hold[j])
      })
      for (const n of HORSE) write(n, P.l[n])
      // ---- the jockey goes with the saddle, then sits against the drop
      const now = P.world('thorax'), d = qm(now.q, inv(seat.q))
      for (const n of RIDER) { const j = J[n]; j.p = add(now.p, turn(d, sub(j.p, seat.p))); j.q = qm(d, j.q) }
      const rest = bump(w, .36, .62, .90), fwd = bump(w, .14, .27, .44)
      lean(J, rad(S.back) * rest - rad(5 + S.low) * fwd - rad(S.low * .7) * bump(w, .30, .48, .72) - pitch * .55, S.back / 26 * rest, S.slip * rest, S.cab ? {side: S.arm, k: bump(w, .42, .66, .95)} : null)
      M.air = ease((w - .07) / .11) * ease((.97 - w) / .13); fist(J)
      for (const n of RIDER) write(n, J[n])
    }
  }
  const rider = () => Object.fromEntries(RIDER.map(n => [n, read(n)]))
  // tip the upper body about the hips (+ is back), slide the seat back, let the reins out, throw an arm up. Feet stay in the irons and hands on the reins.
  function lean(J, angle, seat, slip, cab, also) {
    const hip = J.j_pelvis.p, feet = ['.L', '.R'].map(s => J['j_foot' + s].p), toes = ['.L', '.R'].map(s => J['j_foot' + s].q), hands = ['.L', '.R'].map(s => J['j_hand' + s].p), wrist = ['.L', '.R'].map(s => J['j_hand' + s].q)
    const q = also ? qm(also, about(Z, angle)) : about(Z, angle), move = [-.10 * seat, .012 * seat, 0]
    for (const n of TOP) { const j = J[n]; j.p = add(add(hip, turn(q, sub(j.p, hip))), move); j.q = qm(q, j.q) }
    J.j_head.q = qm(also ? qm(blend(ONE, inv(also), .8), about(Z, -angle * .6)) : about(Z, -angle * .6), J.j_head.q)
    J.j_pelvis.p = add(hip, move); J.j_pelvis.q = qm(about(Z, angle * .35), J.j_pelvis.q);
    ['.L', '.R'].forEach((s, k) => {
      const t = J['j_thigh' + s]; t.p = add(add(hip, turn(about(Z, angle * .35), sub(t.p, hip))), move)
      limb(J, 'j_thigh' + s, 'j_shin' + s, 'j_foot' + s, feet[k]); J['j_foot' + s].q = toes[k]
      let to = add(hands[k], [slip, slip * .25, 0]), w = 0
      if (cab && cab.side === k && cab.k > 0) { w = cab.k; const sh = J['j_uarm' + s].p; if (cab.to) { M.free = min(1, w * 1.4); M.arm = k ? 0 : 1; limb(J, 'j_uarm' + s, 'j_larm' + s, 'j_hand' + s, cab.to(sh, to)); cab.grip(J['j_hand' + s], wrist[k], w); return }
        const L = len(sub(J['j_larm' + s].p, sh)) + len(sub(J['j_hand' + s].p, J['j_larm' + s].p)), out = k ? 1 : -1, up = add(sh, mul([-.30, .72, .58 * out], L * .93)), via = add(sh, mul([.25, .15, .85 * out], L * .9))
        to = mix(mix(to, via, w), mix(via, up, w), w); M.free = w; M.arm = k ? 0 : 1 }                         // out to the side, then up
      limb(J, 'j_uarm' + s, 'j_larm' + s, 'j_hand' + s, to); J['j_hand' + s].q = blend(wrist[k], J['j_hand' + s].q, max(w, .35))
    })
  }
  // one stroke: let go of the rein, draw the whip up beside the shoulder, bring it down on the quarter, and take the rein again
  function swing(hit, P) {
    const u = hit.u, side = hit.side, out = side ? 1 : -1, hip = P.world('pelvis'), spot = add(hip.p, turn(hip.q, [-.10, .02, -.075 + .215 * out])), skin = add(hip.p, turn(hip.q, [-.12, -.10, -.075 + (side ? .262 : .235) * out])), k = min(ease(u / .16), ease((1 - u) / .20))
    const up = [.20, .93, .30 * out], arcs = v => {                                                     // the way the whip points at any moment of the stroke
      const a = ease((v - .02) / .34), b = ease((v - .38) / (HIT - .38) * .5 + .0) * 2; return {a, b: min(1, b), c: ease((v - HIT - .09) / .26)}
    }
    return {side, k,
      to(sh, rein) {
        const t = arcs(u), high = add(sh, [-.12, .34, .40 * out]), low = add(add(spot, mul(unit3([.82, .38, .34 * out]), .585)), [0, .03, .07 * out]), past = add(sh, [-.05, -.12, .42 * out])
        let p = mix(rein, high, t.a); p = add(p, [0, 0, .10 * out * sin(PI * t.a)]); p = mix(p, low, t.b); p = add(p, [0, .06 * sin(PI * t.b), .24 * out * sin(PI * t.b)])
        return mix(p, mix(past, rein, t.c), t.c)
      },
      grip(h, wrist, w) {
        const rest = M.carry(side), aim = v => { const t = arcs(v), g = add(h.p, [0, 0, 0]), off = ease((v - HIT - .07) / .13), hitting = unit3(add(sub(skin, g), [0, .16 * off, .12 * out * off])); let d = slip3(rest, up, t.a); d = slip3(d, hitting, t.b); return slip3(d, rest, t.c) }
        const d = aim(u), lag = aim(max(0, u - .045)); h.q = blend(wrist, qm(arc(rest, d), h.q), .85 * w); M.whip = {side, d, lag, land: bump(u, HIT - .03, HIT + .02, HIT + .13)}
      }}
  }
  // At rest the whip hangs down the outside of the shoulder, and swings out a little further in the air. The angles were checked against the
  // horse's skin through every stride and every kind of leap, on both sides, so it never passes through the horse or the jockey's leg.
  M.carry = side => { let t = ONE; for (const n of ['pelvis', 'lumbar', 'thorax']) t = qm(t, read(n).q); const out = side ? 1 : -1; return unit3(turn(t, mix([-.20, -.56, (side ? .68 : .84) * out], [-.20, -.30, .60 * out], M.air))) }
  // the hand turns to hold it at that angle
  const fist = (J, k = 1) => { const n = M.side ? 'j_hand.R' : 'j_hand.L', q = J[n].q; J[n].q = blend(q, qm(arc(unit3(turn(q, GRIP(M.side))), M.carry(M.side)), q), .6 * k) }
  // where the whip is now: the middle line of it, as points in the horse's own space
  M.stick = side => {
    const n = side ? 'j_hand.R' : 'j_hand.L', h = read(n), free = M.whip?.side === side ? M.whip : null, d = free ? free.d : M.carry(side), bow = free ? sub(free.lag, free.d) : [0, 0, 0]
    const fist = add(h.p, turn(h.q, [.083, -.056, side ? .062 : -.074]))
    return t => { const s = -.15 + .74 * t, b = max(0, s) / .59; return add(add(fist, mul(d, s)), mul(bow, .42 * b * b * .59)) }
  }
  M.side = r() < .7 ? 1 : 0                             // 1 is the right hand
  return M
}
const unit3 = v => mul(v, 1 / (len(v) || 1)), GRIP = side => [-.833, -.421, .359 * (side ? 1 : -1)]
const slip3 = (a, b, k) => k <= 0 ? a : k >= 1 ? b : unit3(turn(blend(ONE, arc(a, b), k), a))

// The model's own stiff whip is part of the hand, so it is taken off: its flap is hidden and its handle is cut out of the strap mesh.
export function unwhip(scene) {
  scene.traverse(o => {
    if (o.name === 'j_whip') o.visible = false
    if (o.name !== 'j_strap' || !o.isSkinnedMesh || o.geometry.userData.cut) return
    const g = o.geometry, J = g.attributes.skinIndex, hand = o.skeleton.bones.findIndex(b => plain(b.name) === 'j_handR'), old = g.index, keep = []
    for (let i = 0; i < old.count; i += 3) if (J.getX(old.getX(i)) !== hand) keep.push(old.getX(i), old.getX(i + 1), old.getX(i + 2))
    g.setIndex(keep); g.userData.cut = true
  })
}

// The whip itself: a tapered stick that can bend, with a padded flap at the end.
export function createWhip({Geometry, Attribute, Mesh}, material) {
  const R = 14, K = 6, v = new Float32Array(R * K * 3), n = new Float32Array(R * K * 3), ix = [], g = new Geometry()
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; ix.push(a, a + K, b + K, a, b + K, b) }
  g.addGroup(0, 3 * K * 6, 1); g.addGroup(3 * K * 6, (R - 7) * K * 6, 0); g.addGroup((R - 4) * K * 6, 3 * K * 6, 1)       // grip and flap in white, so they show on a TV
  g.setAttribute('position', new Attribute(v, 3)); g.setAttribute('normal', new Attribute(n, 3)); g.setIndex(ix)
  const mesh = new Mesh(g, material); mesh.frustumCulled = false; mesh.castShadow = true; mesh.name = 'whip'
  return {mesh, set(line) {
    for (let i = 0; i < R; i++) {
      const t = i / (R - 1), p = line(t), d = unit3(sub(line(min(1, t + .02)), line(max(0, t - .02)))), a = unit3(cross(d, abs(d[1]) > .9 ? X : Y)), b = cross(d, a), flap = t > .80
      const w = i === 0 || i === R - 1 ? .003 : flap ? .036 : t < .24 ? .015 : .0135 - .0045 * t, h = flap ? .009 : w
      for (let j = 0; j < K; j++) { const q = j / K * 2 * PI, e = add(mul(a, cos(q) * h), mul(b, sin(q) * w)), o = (i * K + j) * 3; v.set(add(p, e), o); n.set(unit3(add(mul(a, cos(q) * w), mul(b, sin(q) * h))), o) }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
  }}
}
