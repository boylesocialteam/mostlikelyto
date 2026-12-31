// How the horses and jockeys move. Added in v9.5.
//
// The model carries one hurdle leap and one fence leap. This file turns those two into a different leap every time:
//   1. tidy()  smooths the recorded clips once, while the game loads, so nothing snaps at take-off, on landing or in the drive to the line.
//   2. plan()  decides, before the race, how each horse will meet each fence. It is worked out from the race, the fence and the
//              horse's name, so the live race, the replay and a refreshed TV all show exactly the same jumps.
//   3. leap()  reshapes the clip on every frame. Hooves that are on the ground stay planted; the legs are solved to reach them.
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
//  drop: one foreleg left hanging   roll, yaw: twist in the air   neck: head and neck stretched down (+) or held up (-)
//  peck: nods and stumbles on landing   back: jockey leans back   slip: lets the reins out   cab: one arm thrown up for balance
export const STYLES = {
  neat:  {far: [-.01, .04], off: [-.15, .15], up: [.02, .10], rise: [4, 8],   fall: [2, 5],  fold: [10, 20], tuck: [6, 14],  neck: [3, 9],    back: [4, 10]},
  big:   {far: [.07, .13],  off: [-.10, .25], up: [.24, .38], rise: [9, 14],  fall: [5, 9],  fold: [20, 34], trail: [8, 16], tuck: [4, 10], neck: [8, 15], back: [10, 18], slip: [.03, .07]},
  long:  {far: [.12, .19],  off: [.18, .42],  up: [.14, .24], rise: [3, 7],   fall: [0, 3],  reach: [14, 24], fold: [0, 6], trail: [14, 24], neck: [5, 10], back: [3, 8], slip: [.02, .05]},
  steep: {far: [-.05, .01], off: [-.38, -.18], up: [.20, .30], rise: [13, 17], fall: [7, 12], fold: [26, 38], tuck: [16, 28], neck: [-6, 2],  back: [16, 26], slip: [.04, .09]},
  slick: {far: [-.03, .02], off: [0, .22],    up: [-.02, .03], rise: [0, 3],  fall: [-2, 1], fold: [4, 12],  tuck: [12, 22], neck: [5, 11],   back: [0, 4]},
  untidy:{far: [-.02, .05], off: [-.25, .10], up: [.0, .08],  rise: [6, 11],  fall: [4, 8],  fold: [4, 14], drop: [22, 38], trail: [4, 12], roll: [3, 6], yaw: [2, 5], neck: [-8, 0], back: [12, 20], slip: [.04, .08]},
  twist: {far: [.0, .07],   off: [-.10, .20], up: [.10, .22], rise: [6, 11],  fall: [3, 7],  fold: [14, 26], tuck: [12, 22], roll: [7, 12], yaw: [6, 11], neck: [2, 9], back: [6, 14], slip: [.02, .05]},
  peck:  {far: [-.03, .04], off: [-.20, .15], up: [.04, .14], rise: [6, 11],  fall: [8, 13], fold: [6, 16], tuck: [4, 12], neck: [0, 6], peck: [.7, 1], back: [22, 32], slip: [.08, .14]}
}
const KEYS = ['far', 'off', 'up', 'rise', 'fall', 'fold', 'reach', 'tuck', 'trail', 'drop', 'roll', 'yaw', 'neck', 'peck', 'back', 'slip']
// How often each style turns up: for a sure-footed horse, then for a clumsy one.
const SURE = {neat: 24, big: 19, long: 19, steep: 12, slick: 9, untidy: 3, twist: 11, peck: 1}
const RISKY = {neat: 14, big: 11, long: 12, steep: 18, slick: 5, untidy: 18, twist: 12, peck: 10}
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
  for (const k of KEYS) S[k] = L[k] ? L[k][0] + (L[k][1] - L[k][0]) * r() : 0
  if (kind === 'hurdle') { S.up *= .55; S.rise *= .7; S.fall *= .7; S.far *= .8; S.off *= .8; S.back *= .7 }   // hurdles are met faster and flatter
  S.up = min(.50, S.up + (LIFT[kind] ?? 0)); S.side = r() < .5 ? -1 : 1; S.leg = r() < .5 ? 0 : 1; S.even = (r() - .5) * 9        // which way it twists, which leg hangs, and one knee higher than the other
  S.cab = (style === 'steep' || style === 'peck' || style === 'big' || style === 'untidy') && kind !== 'hurdle' && r() < (style === 'peck' ? .75 : .34) ? 1 : 0
  S.arm = r() < .5 ? 0 : 1
  return S
}
const pick = (W, r) => { let k = r() * Object.values(W).reduce((a, b) => a + b); for (const n in W) if ((k -= W[n]) < 0) return n; return 'neat' }

// Every leap of one horse's race, and the gallop between them. stride = its stride in metres, size = its stride against the model's.
export function plan(h, race, {stride: L, size, nose}) {
  const Y = race.type, clip = Y.kind === 'hurdle' ? 'jumpH' : 'jumpF', C = CLIPS[clip], key = race.id + '/' + race.sim + '/' + h.i + '/' + h.name
  const skill = clamp(h.jumping ?? .5), W = Object.fromEntries(Object.keys(SURE).map(k => [k, RISKY[k] + (SURE[k] - RISKY[k]) * skill])), leaps = [], segs = []
  let phase = null, end = null, last = '', before = ''
  Y.jumps.forEach((fence, n) => {
    const r = rng(hash(key + '/' + n)), w = {...W}; if (last) w[last] = 0; if (before) w[before] *= .35      // never the same jump twice running
    if (last === 'peck') w.untidy = 0
    let best = null
    for (let tries = 0; tries < 5; tries++) {                       // "seeing a stride": of a few ways to meet the fence, take the one that suits the stride
      const S = shape(Y.kind, best ? best.S.style : pick(w, r), r), D = C.D * (1 + S.far), x0 = fence - (C.D * run(.45, S.far) - C.D * .45 + C.F + S.off) * size
      const m = end === null ? 0 : (x0 - end) / L, miss = end === null ? 0 : abs(m - .66 - round(m - .66))
      if (!best || miss < best.miss) best = {S, D, x0, miss}
      if (end === null) break
    }
    const {S, D, x0} = best
    if (phase === null) { phase = .66; segs.push({x0: -1e9, x1: x0, p1: phase, slope: 1 / L, first: true}) }
    else { const k = max(1, round((x0 - end) / L - .66)) + .66; segs.push({x0: end, x1: x0, p0: phase, slope: k / (x0 - end)}); phase += k }
    leaps.push({n, clip, S, kind: Y.kind, size, x0, x1: x0 + D * size, p0: phase, F: fence}); phase += STRIDES; end = x0 + D * size
    before = last; last = S.style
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
  reach(g, T, q, hold) {
    const A = this.world(g.up), B = this.world(g.mid), C = this.world(g.low), E = this.world(g.end), a = sub(B.p, A.p), to = sub(T, A.p)
    const b = sub(C.p, B.p), c = sub(E.p, C.p), k = g.fore ? 1.9 * hold - .9 : -.6                // a planted knee stays straight, a lifted one folds
    const at = x => add(add(a, turn(about(Z, x), b)), turn(about(Z, x * k), c)), long = x => len(at(x)), flex = g.fore ? 1 : -1
    // a leg never locks dead straight: it runs out of length gently, so the joints cannot snap
    let lo = -.9, hi = .9; for (let i = 0; i < 26; i++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; long(p) < long(q) ? lo = p : hi = q }
    const open = (lo + hi) / 2, far = long(open), soft = max(far * .955, long(0)), room = max(far * .985 - soft, .003)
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
    } else if (loop || /^over/.test(clip.name)) for (const t of clip.tracks) t.values = smooth(t.values, t.name.endsWith('.quaternion') ? 4 : 3, loop ? 3 : 4.2, loop)

  }
  return ground
}

// ---- one horse and its jockey ----------------------------------------------------------------------------------------------------
export function createMotion(bones, ground, i) {
  const B = {}; for (const n of [...HORSE, ...RIDER]) B[n] = bones[plain(n)] || bones[n]
  const all = Object.values(B), kept = all.map(b => [b.position.clone(), b.quaternion.clone()])
  const read = n => ({p: B[n].position.toArray(), q: B[n].quaternion.toArray()}), write = (n, v) => { B[n].position.fromArray(v.p); B[n].quaternion.fromArray(v.q) }
  const r = rng(hash('mover' + i)), own = {nod: r() * 2 - 1, beat: r() * 6.28, rock: r() * 2 - 1, a: r() * 6.28, b: r() * 6.28}
  const M = {
    free: 0, arm: 0,
    // three.js only writes a bone when its clip changes, so our changes are taken off before the clips are read again
    before() { all.forEach((b, k) => { b.position.copy(kept[k][0]); b.quaternion.copy(kept[k][1]) }); M.free = 0 },
    after() { all.forEach((b, k) => { kept[k][0].copy(b.position); kept[k][1].copy(b.quaternion) }) },

    // the gallop: no two horses nod, stretch or carry their jockey quite alike, and no two strides are quite the same
    gallop(phase, x, k, look) {
      const c = phase * 2 * PI, slow = .6 * sin(x * .021 + own.a) + .4 * sin(x * .047 + own.b), J = rider()
      const nod = rad(k * (2.1 * own.nod * sin(c + own.beat) + 2.4 * slow) + 5.5 * look), P = new Pose(read)
      P.bend('neck1', about(Z, nod)); P.bend('head', about(Z, -nod * .45 + rad(k * 1.5 * sin(c + own.beat + 1.1))))
      write('neck1', P.l.neck1); write('head', P.l.head)
      lean(J, rad(k * (1.7 * own.rock + 1.3 * slow + (1.1 + .5 * own.nod) * sin(c + own.beat - .7))), 0, 0)
      for (const n of RIDER) write(n, J[n])
    },

    leap({clip, u: w, S, d: gap, size, kind}, lead) {
      const G = ground[clip + lead], P = new Pose(read), J = rider(), f = w * (G.N - 1), a = floor(f), t = f - a, hold = LEGS.map((_, j) => G.on[j][a] + ((G.on[j][a + 1] ?? G.on[j][a]) - G.on[j][a]) * t)
      const was = LEGS.map(g => P.world(g.end)), seat = P.world('thorax')
      // ---- the body: up off the hocks, over, and down onto the forelegs
      const go = bump(w, .10, .27, .47), come = bump(w, .43, .645, .87), air = bump(w, .19, .45, .71), hit = S.peck * bump(w, .655, .765, .95)
      const pitch = rad(S.rise * go - S.fall * come), back = rad(5.5 * bump(w, .30, .45, .62) * clamp((S.neck + 6) / 14) + 2)
      const body = P.l.pelvis, hub = mix([body.p[0], body.p[1], 0], [body.p[0] + 1.15, body.p[1], 0], ease((w - .36) / .2))      // hips lead going up, shoulders coming down
      let R = about(Z, pitch - rad(4 * hit)); if (S.roll || S.yaw) R = qm(qm(about(Y, rad(S.side * S.yaw * bump(w, .26, .50, .74))), about(X, rad(S.side * S.roll * bump(w, .25, .47, .72)))), R)
      P.l.pelvis = {p: add(add(hub, turn(R, sub(body.p, hub))), [0, S.up * air - .085 * hit, 0]), q: qm(R, body.q)}; P.fresh()
      const round = back * bump(w, .24, .46, .68); P.bend('lumbar', about(Z, -round)); P.bend('thorax', about(Z, -round * .5))   // back rounds over the top
      // ---- head and neck: the balancing pole
      const nk = rad(-S.neck * bump(w, .24, .46, .70) - 17 * hit + 5 * bump(w, .60, .70, .84) * (1 - S.peck) + 6 * bump(w, .74, .86, .985) * S.peck) - pitch * .35
      P.bend('neck1', about(Z, nk)); P.bend('neck2', about(Z, nk * .25)); P.bend('head', about(Z, -nk * .5 - rad(5) * hit))
      P.bend('tl0', about(Z, rad(-(7 + S.up * 22) * bump(w, .22, .36, .60))))
      // ---- the legs in the air
      const tuckF = bump(w, .15, .375, .60), reachF = bump(w, .36, .545, .665), tuckH = bump(w, .29, .52, .79), trailH = bump(w, .24, .37, .57), swing = bump(w, .32, .53, .77)
      LEGS.forEach((g, j) => {
        const z = v => about(Z, rad(v)), free = 1 - hold[j]
        if (g.fore) {
          const limp = S.leg === g.side ? S.drop : 0, v = (S.fold + S.even * (g.side ? 1 : -1) * .5) * tuckF * free, h = limp * bump(w, .20, .43, .64) * free, o = S.reach * reachF * free
          P.bend(g.up, z(v * .55 - h * .45 + o * .5)); P.bend(g.mid, z(v * .75 - h * 1.05 + o * .55)); P.bend(g.low, z(-v * 1.5 + h * 1.5 + o * .25)); P.bend(g.end, z(-v * .6 + h * .4))
        } else {
          const v = (S.tuck - S.even * (g.side ? 1 : -1) * .4) * tuckH * free, o = S.trail * trailH * free, y = rad(S.side * S.yaw * 1.5 * swing * free)
          P.bend(g.up, qm(about(X, y * .8), z(v * .6 - o * .8))); P.bend(g.mid, z(-v * 1.25 + o * .15)); P.bend(g.low, z(v * 1.35 - o * .55)); P.bend(g.end, z(-v * .5 - o * .5))
        }
      })
      // ---- hooves on the ground stay where they were, and none may sink into it
      const [top, half] = FENCE[kind], brush = S.style === 'untidy' ? .10 : S.style === 'slick' ? .05 : 0              // a careless one takes some birch with it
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
      lean(J, rad(S.back) * rest - rad(5) * fwd - pitch * .55, S.back / 26 * rest, S.slip * rest, S.cab ? {side: S.arm, k: bump(w, .42, .66, .95)} : null)
      for (const n of RIDER) write(n, J[n])
    }
  }
  const rider = () => Object.fromEntries(RIDER.map(n => [n, read(n)]))
  // tip the upper body about the hips (+ is back), slide the seat back, let the reins out, throw an arm up. Feet stay in the irons and hands on the reins.
  function lean(J, angle, seat, slip, cab) {
    const hip = J.j_pelvis.p, feet = ['.L', '.R'].map(s => J['j_foot' + s].p), toes = ['.L', '.R'].map(s => J['j_foot' + s].q), hands = ['.L', '.R'].map(s => J['j_hand' + s].p), wrist = ['.L', '.R'].map(s => J['j_hand' + s].q)
    const q = about(Z, angle), move = [-.10 * seat, .012 * seat, 0]
    for (const n of TOP) { const j = J[n]; j.p = add(add(hip, turn(q, sub(j.p, hip))), move); j.q = qm(q, j.q) }
    J.j_head.q = qm(about(Z, -angle * .6), J.j_head.q)
    J.j_pelvis.p = add(hip, move); J.j_pelvis.q = qm(about(Z, angle * .35), J.j_pelvis.q);
    ['.L', '.R'].forEach((s, k) => {
      const t = J['j_thigh' + s]; t.p = add(add(hip, turn(about(Z, angle * .35), sub(t.p, hip))), move)
      limb(J, 'j_thigh' + s, 'j_shin' + s, 'j_foot' + s, feet[k]); J['j_foot' + s].q = toes[k]
      let to = add(hands[k], [slip, slip * .25, 0]), w = 0
      if (cab && cab.side === k && cab.k > 0) { w = cab.k; const sh = J['j_uarm' + s].p, L = len(sub(J['j_larm' + s].p, sh)) + len(sub(J['j_hand' + s].p, J['j_larm' + s].p)), out = k ? 1 : -1, up = add(sh, mul([-.30, .72, .58 * out], L * .93)), via = add(sh, mul([.25, .15, .85 * out], L * .9))
        to = mix(mix(to, via, w), mix(via, up, w), w); M.free = w; M.arm = k ? 0 : 1 }                         // out to the side, then up
      limb(J, 'j_uarm' + s, 'j_larm' + s, 'j_hand' + s, to); J['j_hand' + s].q = blend(wrist[k], J['j_hand' + s].q, max(w, .35))
    })
  }
  return M
}
