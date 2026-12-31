// The camera director. Run from the site root: node --test tests/*.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare, ballAt, rotorAt, wrap, DURATION} from '../tv/wheel3d/physics.js'
import {direct, resting, sequenceOf, project, eye, SEQUENCES} from '../tv/wheel3d/camera.js'
import {BALL, STEP, TAU} from '../tv/wheel3d/shape.js'
const film = (id, n, aspect, from = 0) => { const r = prepare(id, n, from); r.sequence = sequenceOf(id); return {r, at: t => direct(r, t, 0, aspect, resting('bets', from, aspect, null))} }
const point = (b, up = 0) => [b.r * Math.cos(b.a), b.y + up, b.r * Math.sin(b.a)]

test('the ball is always in shot and never hidden by the rail', () => {
  for (const aspect of [16 / 9, 1.6, 1.44]) for (let k = 0; k < 40; k++) {
    const {r, at} = film('shoot/' + k, k % 37, aspect, k % 6)
    for (let t = .35; t <= DURATION; t += 1 / 20) {
      const s = at(t), top = point(ballAt(r, t), BALL * .7), [x, y] = project(s, aspect, top), e = eye(s)
      assert.ok(Math.abs(x) < .95 && Math.abs(y) < .95, `${SEQUENCES[r.sequence]} loses the ball at ${t.toFixed(1)}s`)
      for (let u = .002; u < .3; u += .003) { const X = top[0] + (e[0] - top[0]) * u, Y = top[1] + (e[1] - top[1]) * u, Z = top[2] + (e[2] - top[2]) * u, R = Math.hypot(X, Z); assert.ok(!(R > 4.56 && R < 5 && Y < .87), `${SEQUENCES[r.sequence]}: rail hides the ball at ${t.toFixed(1)}s`) }
    }
  }
})
test('moves are smooth: no cuts and no whirling', () => {
  for (let k = 0; k < 24; k++) { const {at} = film('smooth/' + k, 5, 16 / 9, k % 6); let p = at(0); for (let t = 1 / 60; t <= DURATION; t += 1 / 60) { const s = at(t); assert.ok(Math.abs(s.az - p.az) * 60 < 1.75, `turning ${(Math.abs(s.az - p.az) * 60).toFixed(2)} rad/s at ${t.toFixed(1)}`); assert.ok(Math.abs(s.dist - p.dist) * 60 / p.dist < .9); assert.ok(Math.abs(s.el - p.el) * 60 < .6); p = s } }
})
test('the winning number is large, upright and central in the close-up and the winner shot', () => {
  for (let n = 0; n < 37; n++) { const {r, at} = film('win/' + n, n, 16 / 9); for (const t of [10.5, DURATION]) { const s = at(t), a = rotorAt(r, t) + r.index * STEP, [x, y] = project(s, 16 / 9, [3.21 * Math.cos(a), .09, 3.21 * Math.sin(a)]); assert.ok(Math.abs(x) < .3 && y < .1 && y > -.8, `${n} at ${x.toFixed(2)}, ${y.toFixed(2)}`); assert.ok(Math.abs(wrap(Math.PI / 2 - a - s.az)) < .1) } }
})
test('sequences rotate, and depend only on the spin', () => {
  const ids = Array.from({length: 12}, (_, i) => sequenceOf('abc/' + (i + 1))); ids.forEach((q, i) => i && assert.notEqual(q, ids[i - 1])); assert.equal(new Set(ids).size, SEQUENCES.length)
  assert.equal(sequenceOf('abc/3'), sequenceOf('abc/3')); const a = film('same/2', 9, 16 / 9), b = film('same/2', 9, 16 / 9); assert.deepEqual(a.at(8), b.at(8))
})
test('resting shots leave room for the standings on the right and keep the winning pocket beside them', () => {
  for (const pocket of [0, 1, 2.5, 4, 6]) { const s = resting('board', 3, 16 / 9, pocket), [x] = project(s, 16 / 9, [2.6 * Math.cos(pocket), 0, 2.6 * Math.sin(pocket)]); assert.ok(x > -.95 && x < .27, 'pocket at ' + x.toFixed(2)) }
  const s = resting('bets', 0, 16 / 9, null); let left = 1, high = -1, low = 1; for (let a = 0; a < TAU; a += .05) { const [x, y] = project(s, 16 / 9, [5.03 * Math.cos(a), .45, 5.03 * Math.sin(a)]); left = Math.min(left, x); high = Math.max(high, y); low = Math.min(low, y) }
  assert.ok(left > -.62, 'clear of the player list: ' + left.toFixed(2)); assert.ok((high - low) / 2 > .8 && (high - low) / 2 < .95, 'wheel height ' + ((high - low) / 2).toFixed(2))
})
