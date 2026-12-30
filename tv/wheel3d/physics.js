// Ball physics. A small rigid-body simulation of one ball in the bowl, run once per spin.
//
// How the result stays exact without steering the ball: the rotor has 37 identical pockets, so the
// ball's path does not depend on which number is painted where. The ball is simulated first. The
// rotor is then turned by a whole number of pockets so that the pocket it fell into carries the
// official number. Nothing is nudged, slowed or snapped at the end.
//
// Everything after the ball leaves the track depends only on the spin id, so every display agrees.
import {TAU, STEP, ORDER, BALL, BOWL, ROTOR, POCKET, DEFLECTORS} from './shape.js'
export const DURATION = 12.25
export const MEET = 5            // Until here the rotor may drift into its agreed position. The ball is still on the track.
const RATE = 960, KEEP = 4, DT = 1 / RATE, G = 106, IDLE = .085
const {sin, cos, sqrt, abs, min, max, hypot, atan2, PI, floor, round} = Math
const clamp = x => min(1, max(0, x)), S = x => { x = clamp(x); return x * x * (3 - 2 * x) }
const SI = x => x <= 0 ? 0 : x >= 1 ? x - .5 : x * x * x - x * x * x * x / 2 // integral of S
export const wrap = a => { a %= TAU; return a > PI ? a - TAU : a <= -PI ? a + TAU : a }

function random(id, n) {
  let h = 2166136261 ^ n * 2654435761
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
// Rotor: idles, is spun up by the dealer, slows on its bearing, returns to idle.
export function rotorSpeed(p, t) { return IDLE + p.fast * S(t / 1.3) - p.fade * S((t - 1.8) / 7.4) - (p.fast - p.fade) * S((t - 9.15) / 3.1) }
export function rotorTurn(p, t) { return IDLE * t + p.fast * 1.3 * SI(t / 1.3) - p.fade * 7.4 * SI((t - 1.8) / 7.4) - (p.fast - p.fade) * 3.1 * SI((t - 9.15) / 3.1) }

// Track phase in closed form: drag grows with speed. Angle runs backwards, against the rotor.
const trackSpeed = (p, t) => { const k = p.k, c = sqrt(p.a / k); return c * Math.tan(max(0, p.phi - sqrt(p.a * k) * t)) }
const trackAngle = (p, t) => p.start - (Math.log(cos(max(0, p.phi - sqrt(p.a * p.k) * t))) - Math.log(cos(p.phi))) / p.k

const segs = (pts, spin) => pts.slice(1).map((b, i) => [...pts[i], b[0] - pts[i][0], b[1] - pts[i][1], spin])
const SURFACE = [...segs(BOWL, 0), ...segs(ROTOR, 1)]

function simulate(id, n) {
  const R = random(id, n)
  const p = {fast: 1.75 + .45 * R(), fade: .75 + .25 * R(), a: .22 + .06 * R(), launch: 10.6 + 2.2 * R(), drop: 6.05 + .85 * R(), start: 0}
  p.fade = min(p.fade, p.fast - .7)
  // Choose the drag so the ball reaches its falling speed (2.75 rad/s) at the chosen moment.
  let lo = 1e-4, hi = 1
  for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2, c = sqrt(p.a / k); (Math.atan(p.launch / c) - Math.atan(2.75 / c)) / sqrt(p.a * k) > p.drop ? lo = k : hi = k }
  p.k = hi; p.phi = Math.atan(p.launch / sqrt(p.a / p.k))
  p.start = TAU * R()
  const t0 = p.drop, ra = trackAngle(p, t0), w = trackSpeed(p, t0), r0 = 4.56 - BALL
  let x = r0 * cos(ra), z = r0 * sin(ra), y = .62, vx = r0 * w * sin(ra), vz = -r0 * w * cos(ra), vy = 0
  let ox = 0, oy = 0, oz = 0 // spin, picked up from the track within a few milliseconds
  const path = [], hits = [], drag = .035
  let t = t0, still = 0, inRing = 0, hop = 0, settle = 0, lateHop = 0, frets = 0, lastHit = -1, lastKnock = -1, deflect = 0
  const touch = (nx, ny, nz, depth, sx, sz, e, mu, kind) => {
    x += nx * depth; y += ny * depth; z += nz * depth
    const rx = -nx * BALL, ry = -ny * BALL, rz = -nz * BALL
    let ux = vx - sx + oy * rz - oz * ry, uy = vy + oz * rx - ox * rz, uz = vz - sz + ox * ry - oy * rx
    const vn = ux * nx + uy * ny + uz * nz
    if (vn >= 0) return
    const j = -(1 + (vn < -.55 ? e : 0)) * vn
    ux -= vn * nx; uy -= vn * ny; uz -= vn * nz
    const slip = hypot(ux, uy, uz), f = slip > 1e-9 ? min(mu * j, slip / 3.5) / slip : 0
    const jx = j * nx - f * ux, jy = j * ny - f * uy, jz = j * nz - f * uz
    vx += jx; vy += jy; vz += jz
    const q = 2.5 / (BALL * BALL) // sphere inertia, 2/5 m r²
    ox += q * (ry * jz - rz * jy); oy += q * (rz * jx - rx * jz); oz += q * (rx * jy - ry * jx)
    if (-vn > .3 && t - lastKnock > .011) { hits.push({t, power: min(1, -vn / 11), kind}); lastKnock = t } // Heard, down to the last small rattle.
    if (-vn > .9 && t - lastHit > .012) { lastHit = t; if (kind === 'fret') frets++; if (kind === 'deflector') deflect++ }
  }
  for (let i = 0; i < 6 * RATE; i++) {
    if (i % KEEP === 0) path.push(hypot(x, z), atan2(z, x), y)
    const spin = rotorSpeed(p, t), turn = rotorTurn(p, t)
    vy -= G * DT
    const v = hypot(vx, vy, vz), air = 1 - drag * DT * (1 + .02 * v)
    vx *= air; vy *= air; vz *= air
    x += vx * DT; y += vy * DT; z += vz * DT; t += DT
    const r = hypot(x, z), cx = x / r, cz = z / r
    // Bowl, number ring, pocket floor and walls: the closest point of each straight part of the profile.
    let grounded = false
    for (const [ar, ay, dr, dy, on] of SURFACE) {
      const u = clamp(((r - ar) * dr + (y - ay) * dy) / (dr * dr + dy * dy)), er = r - ar - u * dr, ey = y - ay - u * dy, d = hypot(er, ey)
      if (d >= BALL || d < 1e-9) continue
      const sx = on ? -spin * z : 0, sz = on ? spin * x : 0, low = on && r < POCKET.outer
      touch(er / d * cx, ey / d, er / d * cz, BALL - d, sx, sz, low ? .36 : .3, low ? .2 : .2, on ? 'pocket' : 'bowl')
      grounded = true
      // Rolling resistance towards the surface it is lying on.
      const roll = low ? 2.6 * DT : on ? .9 * DT : .12 * DT
      vx -= (vx - sx) * roll; vz -= (vz - sz) * roll; ox *= 1 - roll; oy *= 1 - roll * 2; oz *= 1 - roll
    }
    // Pocket separators: thin rounded metal walls that turn with the rotor.
    if (r > POCKET.inner - .1 && r < POCKET.outer + .12 && y < POCKET.top + BALL + .03) {
      const a = atan2(z, x) - turn, near = turn + (round(a / STEP - .5) + .5) * STEP, tx = -sin(near), tz = cos(near)
      const side = x * tx + z * tz, along = x * cos(near) + z * sin(near)
      if (along < POCKET.outer + .03 && along > POCKET.inner - .03) {
        const up = y - min(y, POCKET.top - POCKET.fret), d = hypot(side, up), reach = BALL + POCKET.fret
        if (d < reach && d > 1e-9) { touch(tx * side / d, up / d, tz * side / d, reach - d, -spin * z, spin * x, .52, .12, 'fret'); grounded = true }
      }
    }
    if (r > 3.5 && r < 4.3) for (const q of DEFLECTORS) {
      const qx = q.r * cos(q.a), qz = q.r * sin(q.a), dx = x - qx, dz = z - qz
      if (abs(dx) > .5 || abs(dz) > .5) continue
      const out = dx * cos(q.a) + dz * sin(q.a), across = -dx * sin(q.a) + dz * cos(q.a), base = .16 + (r - 3.57) * .398
      const A = (q.along ? q.long : q.wide) + BALL * .8, B = (q.along ? q.wide : q.long) + BALL * .8, H = q.tall + BALL
      const h = y - base, f = hypot(out / A, across / B, h / H)
      if (f >= 1) continue
      let no = out / (A * A), na = across / (B * B), nh = max(.004, h / (H * H)); const l = hypot(no, na, nh); no /= l; na /= l; nh /= l
      touch(no * cos(q.a) - na * sin(q.a), nh, no * sin(q.a) + na * cos(q.a), min(.02, (1 - f) * min(A, B, H)), 0, 0, .42, .12, 'deflector')
    }
    if (!(r < 4.8 && y < 2 && y > -.4)) return null
    if (r < POCKET.outer + .05) { inRing ||= t; hop = max(hop, y) }
    // At rest in the pocket: moving with the rotor and low.
    const rel = hypot(vx + spin * z, vy, vz - spin * x)
    if (r < POCKET.outer && y < POCKET.floor + BALL + .03 && rel < .14 && grounded) still += DT; else { still = 0; settle = t }
    if (still > .22) break
  }
  if (still <= .2) return null
  const turn = rotorTurn(p, t), slot = floor((atan2(z, x) - turn) / STEP + .5)
  const rest = {r: hypot(x, z), a: wrap(atan2(z, x) - turn - slot * STEP), y: POCKET.floor + BALL + .003}
  for (let i = 0, t1 = settle - .75; i < path.length; i += 3) if (t0 + i / 3 * KEEP * DT > t1 && t0 + i / 3 * KEEP * DT > inRing + .1) lateHop = max(lateHop, path[i + 2])
  // Unwrap the stored angles so they can be interpolated, and carry on from the lap count on the track.
  path[1] += round((ra - path[1]) / TAU) * TAU
  for (let i = 4, last = path[1]; i < path.length; i += 3) last = path[i] = last + wrap(path[i] - last)
  return {p, t0, path, hits, settle, inRing, hop, lateHop, frets, deflect, slot, rest, end: t, face: atan2(z, x)}
}

// Pick the first natural-looking run for this id. Never looks at bets, or at the number.
const FRONT = PI / 2
export function plan(id) {
  let best = null, score = 1e9
  for (let n = 0; n < 160; n++) {
    const s = simulate(id, n)
    if (!s) continue
    // The bowl repeats every quarter turn, so the whole run may be viewed from the best quarter.
    const quarter = round((FRONT - s.face) / (PI / 2)) * PI / 2, off = abs(wrap(s.face + quarter - FRONT))
    const fault = max(0, s.settle - 10) * 4 + max(0, 8.7 - s.settle) * 4 + max(0, s.hop - .62) * 6 + max(0, s.lateHop - .13) * 25 + max(0, s.frets - 12) * .5 + max(0, 3 - s.frets) * .5 + max(0, off - .55) * 3 + (s.settle - s.inRing > 2.3 ? 1 : 0)
    if (fault < score) { score = fault; best = {...s, quarter, tries: n + 1, fault} }
    if (!fault) break
  }
  return best
}

// from: where this display's rotor happens to be when the spin starts.
export function prepare(id, result, from = 0) {
  const s = plan(id), index = ORDER.indexOf(result)
  // Turn the painted numbers so the landing pocket is the official one.
  const shift = s.quarter + (s.slot - index) * STEP
  let drift = wrap(shift - from)
  if (drift < -1.6) drift += TAU
  return {...s, id, result, index, shift, drift}
}
export const rotorAt = (s, t) => rotorTurn(s.p, t) + s.shift - s.drift * (1 - S(t / MEET))
// Ball position at any moment, with no memory of earlier frames.
export function ballAt(s, t) {
  if (t < s.t0) { const f = S((s.t0 - t) / .5); return {r: 4.56 - BALL, a: trackAngle(s.p, t) + s.quarter, y: .62 + .02 * f} }
  const rotor = rotorAt(s, t)
  const home = () => ({r: s.rest.r, a: rotor + s.index * STEP + s.rest.a, y: s.rest.y})
  if (t >= s.end) return home()
  const f = (t - s.t0) * RATE / KEEP, i = min(floor(f), s.path.length / 3 - 2), u = min(1, f - i), P = s.path, k = i * 3
  const mix = j => P[k + j] + (P[k + 3 + j] - P[k + j]) * u, b = {r: mix(0), a: mix(1) + s.quarter, y: mix(2)}
  const w = S((t - s.settle) / (s.end - s.settle)) // hand over from the recording to the turning pocket, already at rest there
  if (w > 0) { const h = home(); b.r += (h.r - b.r) * w; b.y += (h.y - b.y) * w; b.a += wrap(h.a - b.a) * w }
  return b
}
export const ballSpeed = (s, t) => t < s.t0 ? trackSpeed(s.p, t) : abs((ballAt(s, t + .004).a - ballAt(s, t - .004).a) / .008)
