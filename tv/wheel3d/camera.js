// The director. Pure functions of the spin and the time, so every display films the same spin the
// same way and a refreshed TV rejoins mid-shot. No cuts: each move eases out of the one before.
import {TAU} from './shape.js'
import {ballAt, wrap, DURATION} from './physics.js'
const {sin, cos, min, max, abs, PI, tanh, hypot, atan2} = Math, deg = PI / 180
const clamp = x => min(1, max(0, x)), S = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }
export const FOV = 26
// az 0 looks from the front. el is height above the table. r/a aim at a point on the wheel.
// side slides the picture: +0.1 moves the wheel right by a tenth of the screen.
export const shot = (az, el, dist, r = 0, y = 0, a = 0, side = 0) => ({az, el: el * deg, dist, x: r * cos(a), y, z: r * sin(a), side})
export const blend = (p, q, k) => { const o = {}; for (const i in p) o[i] = p[i] + (q[i] - p[i]) * k; return o }
export const SEQUENCES = ['Master to pocket', 'Low across the rail', 'Overhead', 'Slow orbit']

const roomy = aspect => aspect < 1.5 ? 1.5 / aspect : 1
export function master(sec, aspect, side = 0) { return shot(.05 * sin(sec * .21), 51 + .7 * sin(sec * .33), 19.7 * roomy(aspect), 0, -.22, 0, aspect < 1.25 ? 0 : side) }
// Resting compositions between spins. pocket is the winning pocket's angle, or null.
export function resting(name, sec, aspect, pocket) {
  const wide = aspect >= 1.25, front = pocket === null ? 0 : wrap(PI / 2 - pocket)
  if (name === 'lobby' || name === 'intro') return shot(.5 * sin(sec * .05), 27 + 2 * sin(sec * .11), 14.5 * roomy(aspect), .6, .35, PI / 2, wide && name === 'lobby' ? .1 : 0)
  if (name === 'reveal' && pocket !== null) return winner(pocket, aspect)
  if (name === 'board' && wide) return shot(front - .42, 46, 18.4, .5, -.1, pocket ?? 0, -.12) // the whole wheel and the winning pocket stay in view beside the standings
  if (name === 'end') return shot(front + .12 * sin(sec * .09), 38, 19.5 * roomy(aspect), 0, .3)
  const m = master(sec, aspect, .034); return {...m, az: m.az + (name === 'board' ? front : 0)}
}
export const winner = (pocket, aspect) => shot(wrap(PI / 2 - pocket), 46, 11.6 * (aspect < 1 ? 1.4 : 1), 1.75, -.05, pocket, aspect >= 1.25 ? -.1 : 0)

// Consecutive rounds never repeat a sequence.
export function sequenceOf(id) {
  let h = 0; const cut = id.lastIndexOf('/'), n = +id.slice(cut + 1), base = cut > 0 && Number.isInteger(n) ? id.slice(0, cut) : id
  for (let i = 0; i < base.length; i++) h = h * 31 + base.charCodeAt(i) >>> 0
  return (h + (base === id ? 0 : n)) % SEQUENCES.length
}
// Ball position averaged over about a second, so the camera glides instead of copying its rattle.
function follow(r, t) {
  let x = 0, z = 0, n = 0, az = 0
  const end = ballAt(r, r.settle).a, front = wrap(PI / 2 - end)
  for (let i = -4; i <= 4; i++) {
    const k = 5 - abs(i), u = clamp((t + i * .1) / DURATION) * DURATION, b = ballAt(r, u); x += k * b.r * cos(b.a); z += k * b.r * sin(b.a); n += k
    // Before landing, lag behind a ball that may still have laps to run. The turn is limited, so the room never whirls.
    az += k * (u >= r.settle ? front - wrap(b.a - end) : front - .5 * tanh((b.a - end) * .5))
  }
  return {r: hypot(x, z) / n, a: atan2(z, x), x: x / n, z: z / n, az: az / n}
}
export function direct(r, t, sec, aspect, start) {
  const tall = roomy(aspect), side = r.sequence % 2 ? 1 : -1
  const openings = [
    shot(.10 * sin(t * .5), 60, 20.7 * tall, 0, -.3),
    shot(side * (.42 - .085 * t), 33 + .5 * t, 16.6 * tall, 0, .05),
    shot(-.10 + .03 * t, 79, 24.6 * tall, 0, 0),
    shot(side * (-.12 - .10 * t), 46 + 5 * S(t / 5), 18.8 * tall, 0, -.12)
  ]
  let s = blend(start, openings[r.sequence], S(t / 3.1))
  const f = follow(r, t), narrow = aspect < 1 ? 1.35 : 1, at = (k, az, el, dist, y) => ({az, el: el * deg, dist: dist * narrow, x: f.x * k, y, z: f.z * k, side: 0})
  // Ball tracking: come closer as it drops, keeping the wheel around it for orientation.
  s = blend(s, at(.42, f.az * .75, 50, 13.2, -.05), S((t - r.t0 + .5) / (r.inRing - r.t0 + 1.05)))
  // Pocket: hold while it settles.
  s = blend(s, at(1.03, f.az, 45, 6.9, -.02), S((t - r.inRing - .2) / 1.75))
  return blend(s, winner(f.a, aspect), S((t - 10.75) / 1.5))
}
export function eye(s) { const a = PI / 2 - s.az, c = cos(s.el); return [s.x + s.dist * c * cos(a), s.y + s.dist * sin(s.el), s.z + s.dist * c * sin(a)] }
// Screen position of a point, -1 to 1 in both directions. Used by the tests.
export function project(s, aspect, [px, py, pz]) {
  const [ex, ey, ez] = eye(s), f = [s.x - ex, s.y - ey, s.z - ez], l = hypot(...f), F = f.map(v => v / l), rl = hypot(F[2], F[0]), R = [-F[2] / rl, 0, F[0] / rl]
  const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], d = [px - ex, py - ey, pz - ez], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], w = dot(d, F), k = 1 / Math.tan(FOV * deg / 2)
  return [dot(d, R) / w * k / aspect + 2 * s.side, dot(d, U) / w * k, w]
}
