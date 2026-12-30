// The 3D wheel's ball physics. Run from the site root: node --test tests/*.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {ORDER, STEP, TAU, BALL, POCKET, BOWL} from '../tv/wheel3d/shape.js'
import {prepare, ballAt, rotorAt, rotorSpeed, ballSpeed, plan, wrap, DURATION, MEET} from '../tv/wheel3d/physics.js'
import {RED} from '../roulette/table.js'
import {TIME} from '../roulette/engine.js'
const under = (s, t) => { const b = ballAt(s, t); return ORDER[((Math.round((b.a - rotorAt(s, t)) / STEP) % 37) + 37) % 37] }

test('European order and colours match the betting table', () => {
  assert.deepEqual(ORDER, [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26])
  ORDER.forEach((n, i) => assert.equal(n > 0 && i % 2 === 1, RED.has(n), 'colour of ' + n))
  assert.equal(DURATION * 1000, TIME.spin)
})
test('every number, on ten different spins each, ends in its own pocket', () => {
  for (let n = 0; n < 37; n++) for (let k = 0; k < 10; k++) {
    const s = prepare(`match${k}/${n}`, n, k * .7)
    assert.ok(s, 'a run was found')
    for (const t of [s.settle, 10.5, DURATION - .001, DURATION]) assert.equal(under(s, t), n)
    const b = ballAt(s, DURATION); assert.ok(Math.abs(wrap(b.a - rotorAt(s, DURATION) - s.index * STEP)) < STEP * .2); assert.ok(b.r > POCKET.inner + BALL * .8 && b.r < POCKET.outer - BALL * .8)
  }
})
test('the same spin looks the same on every display once the ball leaves the track', () => {
  for (let k = 0; k < 12; k++) {
    const a = prepare('shared/' + k, 17, 0), b = prepare('shared/' + k, 17, 2.9)
    for (let t = MEET; t <= DURATION; t += .13) { assert.deepEqual(ballAt(a, t), ballAt(b, t)); assert.ok(Math.abs(wrap(rotorAt(a, t) - rotorAt(b, t))) < 1e-9) }
    assert.ok(Math.abs(wrap(rotorAt(b, 0) - 2.9)) < 1e-9, 'rotor starts where it already was')
  }
})
test('no teleporting, reversing, hopping late or passing through metal', () => {
  const looks = new Set()
  for (let k = 0; k < 150; k++) {
    const s = prepare('natural/' + k, k % 37, k % 6), dt = 1 / 240
    assert.equal(s.fault, 0, 'natural run ' + k); assert.ok(s.tries < 160)
    assert.ok(s.t0 > MEET, 'rotor is in place before the ball falls'); assert.ok(s.settle < 10.01)
    let p = ballAt(s, 0), top = 0
    for (let t = dt; t <= DURATION; t += dt) {
      const b = ballAt(s, t), step = Math.hypot(b.r * Math.cos(b.a) - p.r * Math.cos(p.a), b.y - p.y, b.r * Math.sin(b.a) - p.r * Math.sin(p.a))
      assert.ok(step < 14 * 4.42 * dt * 1.05, `jump of ${step.toFixed(3)} at ${t.toFixed(2)}s`)
      if (t < s.t0) assert.ok(b.a < p.a, 'ball runs against the rotor')
      assert.ok(rotorSpeed(s.p, t) > 0); assert.ok(rotorAt(s, t) > rotorAt(s, t - dt), 'rotor never reverses')
      assert.ok(b.y > POCKET.floor + BALL - .02, 'above the pocket floor'); assert.ok(b.r < BOWL[0][0] - BALL + .02, 'inside the bowl')
      // Down in the pocket ring, the centre must keep clear of the separators.
      if (b.r < POCKET.outer - .02 && b.y < POCKET.top) { const u = ((b.a - rotorAt(s, t)) / STEP % 1 + 1) % 1, side = Math.abs(u - .5) * STEP * b.r; assert.ok(side > BALL + POCKET.fret - .03, `through a separator at ${t.toFixed(2)}s`) }
      if (t > s.settle - .6) top = Math.max(top, b.y)
      p = b
    }
    assert.ok(top < POCKET.top + .09, 'no hop near the end'); assert.ok(ballSpeed(s, .5) > ballSpeed(s, 4), 'ball slows down')
    looks.add([s.t0.toFixed(1), s.settle.toFixed(1), s.frets, s.deflect].join())
  }
  assert.ok(looks.size > 100, 'spins vary: ' + looks.size)
})
test('planning never looks at the result', () => {
  const a = prepare('blind', 0), b = prepare('blind', 32)
  assert.deepEqual([a.settle, a.t0, a.hits], [b.settle, b.t0, b.hits]); assert.equal(plan('blind').settle, a.settle)
})
