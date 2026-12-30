// The 3D wheel in a real browser. PLAYWRIGHT_FROM=<folder>/ node tests/wheel3d.browser.mjs
// Works with software graphics (slowly), so speed is not judged here.
import assert from 'node:assert/strict'
import {world, until, sleep} from './harness.mjs'
const w = await world(), url = w.site.url + 'tv/Game-Night-Roulette-v9.2.html'
const page = await w.device('wheel', {width: 960, height: 540})
await page.goto(url + '?tv&inspect'); await page.waitForFunction(() => window.wheelInspect, null, {timeout: 60000})
const seen = await page.evaluate(() => {
  const {renderer, camera, wheel, still, prepare, rotorAt} = wheelInspect, gl = renderer.getContext(), out = []
  for (let n = 0; n < 37; n++) {
    still('pixels/' + n, n, 10.4)
    const r = prepare('pixels/' + n, n, 0), a = rotorAt(r, 10.4) + r.index * Math.PI * 2 / 37, at = (radius, angle, y) => { const v = wheel.ball.position.clone().set(radius * Math.cos(angle), y, radius * Math.sin(angle)).project(camera); return [(v.x + 1) / 2 * gl.drawingBufferWidth, (v.y + 1) / 2 * gl.drawingBufferHeight] }
    const [x, y] = at(3.45, a + .06, .12), px = new Uint8Array(4); gl.readPixels(x | 0, y | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    const ball = wheel.ball.position.clone().project(camera)
    out.push({n, px: [...px].slice(0, 3), ball: [ball.x, ball.y], visible: wheel.ball.visible, lit: wheelInspect.live.lit.value, hot: wheelInspect.live.hot.value, index: r.index})
  }
  return out
})
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
for (const s of seen) {
  const [r, g, b] = s.px, colour = g > r * 1.3 ? 'green' : r > g * 2 && r > 60 ? 'red' : 'black'
  assert.equal(colour, s.n === 0 ? 'green' : RED.has(s.n) ? 'red' : 'black', `${s.n} drew ${s.px}`)
  assert.ok(s.visible && Math.abs(s.ball[0]) < .25 && Math.abs(s.ball[1]) < .6, 'ball in the middle of the close-up'); assert.equal(s.hot, s.index); assert.ok(s.lit > .5)
}
console.log('PASS 37 numbers: right colour, ball in frame, right pocket lit')

await page.goto(url + '?tv&controls=0&pin'); await page.waitForFunction(() => window.RouletteTV)
const api = f => page.evaluate(f)
assert.equal(await api(() => window.RouletteUnsupported), ''); await api(() => { window.done = []; addEventListener('roulette:complete', e => done.push(e.detail)) })
assert.deepEqual(await api(() => [RouletteTV.spin({id: 'x', result: 37}), RouletteTV.spin({id: '', result: 1}), RouletteTV.setHistory([40]), RouletteTV.setHistory([5, 5, 0])]), [false, false, false, true])
assert.deepEqual(await api(() => [RouletteTV.spin({id: 'a/1', result: 5, startAt: Date.now() - 9000}), RouletteTV.spin({id: 'a/1', result: 5}), RouletteTV.spin({id: 'a/2', result: 6})]), [true, false, false])
await until(() => api(() => done.length === 1), 20000, 'catch-up spin'); assert.deepEqual(await api(() => done[0]), {id: 'a/1', result: 5})
assert.equal(await page.getAttribute('#number', 'aria-label'), '5'); assert.equal(await page.textContent('#colour'), 'RED'); assert.deepEqual(await page.$$eval('#history b', b => b.map(x => x.textContent)), ['5', '5', '5', '0'])
// Repeated number, then zero: no odd/even or high/low.
for (const [id, n] of [['a/3', 5], ['a/4', 0]]) { await api(() => RouletteTV.clearResult()); await sleep(500); assert.ok(await page.evaluate(([id, result]) => RouletteTV.spin({id, result, startAt: Date.now() - 11000}), [id, n])); await until(() => page.evaluate(id => done.at(-1).id === id, id), 15000, id) }
assert.equal(await page.textContent('#colour'), 'GREEN'); assert.equal(await page.textContent('#facts'), '')
// The ink of every badge sits in the middle of its circle.
await api(() => RouletteTV.reset()); assert.deepEqual(await api(() => [document.getElementById('win').hidden, document.getElementById('past').hidden, RouletteTV.spin({id: 'a/1', result: 5, startAt: Date.now() - 11500})]), [true, true, true])
await until(() => api(() => done.length === 4), 15000, 'replay after reset')
const off = await api(() => { const c = document.getElementById('digits'), d = c.getContext('2d').getImageData(0, 0, 640, 640).data; let l = 640, r = 0, t = 640, b = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const p = (i - 3) / 4, x = p % 640, y = p / 640 | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) } return [(l + r) / 2 - 320, (t + b) / 2 - 320] })
assert.ok(Math.abs(off[0]) < 3 && Math.abs(off[1]) < 3, 'badge centre ' + off); console.log('PASS interface, catch-up, repeats, zero, reset, centred badge')

// No WebGL: the TV must move to the classic wheel by itself and still show the spin.
const tv = await w.openTV(); await tv.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : get.call(this, k, ...a) } })
await tv.goto(w.site.url + 'roulette-tv.html'); await tv.click('[data-a=demo]')
await until(() => tv.frames().some(f => f.url().includes('9.1.2')), 15000, 'classic wheel'); await until(() => tv.evaluate(() => document.getElementById('look').textContent === '3D wheel'), 8000, 'switch label'); assert.equal(await tv.locator('iframe').count(), 1)
await until(() => tv.evaluate(() => document.getElementById('live').dataset.stage === 'winnings'), 60000, 'round'); assert.equal(await tv.locator('.official').count(), 0); console.log('PASS no WebGL falls back to the classic wheel')
assert.deepEqual(w.errors.filter(e => !/WebGL/.test(e)), []); await w.done(); process.exit()
