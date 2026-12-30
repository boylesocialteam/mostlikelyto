// Renders the real sound desk to memory, faster than real time, and measures it. Needs Playwright.
//   PLAYWRIGHT_FROM=/path/ node tests/sound.browser.mjs [folder for WAV files]
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright')
const TYPES = {'.js': 'text/javascript', '.html': 'text/html', '.mp3': 'audio/mpeg'}
const server = createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/blank') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html>') } if (!existsSync(f)) { r.statusCode = 404; return r.end() } r.setHeader('content-type', TYPES[path.extname(f)] ?? 'text/plain'); r.end(readFileSync(f)) }).listen(0)
const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(), page = await browser.newPage(), out = process.argv[2]
const render = (name, secs, body) => page.evaluate(async ([secs, body]) => {
  const {createSound} = await import('/tv/audio/engine.js'), P = await import('/tv/wheel3d/physics.js'), rate = 48000, ctx = new OfflineAudioContext(2, secs * rate, rate), s = createSound({context: ctx})
  s.change({master: .8, effects: .8, dealer: .9, room: .5}); s.unlock()
  const marks = await new Function('s', 'P', 'ctx', 'every', 'return (async () => {' + body + '})()')(s, P, ctx, f => { for (let k = 1; k < secs * 50 - 1; k++) ctx.suspend(k / 50).then(() => { f(k / 50); ctx.resume() }) })
  const b = await ctx.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), env = []; let peak = 0
  for (let i = 0; i < L.length; i += rate / 20) { let e = 0; for (let j = i; j < i + rate / 20; j++) { e += (L[j] ** 2 + R[j] ** 2) / 2; peak = Math.max(peak, Math.abs(L[j]), Math.abs(R[j])) } env.push(10 * Math.log10(e / (rate / 20) + 1e-12)) }
  const pcm = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767 }
  let str = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode(...u.subarray(i, i + 32768))
  return {peak, env, marks, pcm: btoa(str)}
}, [secs, body]).then(r => { if (out) { const d = Buffer.from(r.pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF'); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(path.join(out, name + '.wav'), Buffer.concat([h, d])) } return r })
const mean = (r, a, b) => { const e = r.env.slice(a * 20 | 0, Math.max((a * 20 | 0) + 1, b * 20 | 0)); return 10 * Math.log10(e.reduce((n, x) => n + 10 ** (x / 10), 0) / e.length) }
let bad = 0
async function check(name, f) { try { const m = await f(); console.log('PASS ' + name + (m ? ' · ' + m : '')) } catch (e) { bad++; console.log('FAIL ' + name + ' ' + e.message) } }
await page.goto(base + '/blank')
const SPIN = `const r = P.prepare('lab/' + ID, 17, 0); let last = -1
  every(t => { if (t >= P.DURATION) return s.mix({on: false}); for (const h of r.hits) if (h.t > last && h.t <= t + .09) s.contact(h, {delay: h.t - t}); last = t + .09; const b = P.ballAt(r, t); s.mix({on: true, t, rotor: P.rotorSpeed(r.p, t), ball: P.ballSpeed(r, t), pan: Math.cos(b.a), near: .5 + .5 * Math.sin(b.a), track: t < r.inRing ? 1 : 0}) })
  return {inRing: r.inRing, settle: r.settle, drop: r.t0, hits: r.hits.map(h => [h.t, h.power, h.kind])}`
await check('a whole spin follows the ball', async () => {
  const r = await render('spin', 14, SPIN.replace('ID', '3')), {drop, inRing, settle, hits} = r.marks
  const fast = mean(r, 1, 2.5), slow = mean(r, drop - 1.2, drop - .2), fall = mean(r, inRing, settle), rest = mean(r, 13.2, 13.9)
  assert.ok(r.peak < .99, 'peak ' + r.peak); assert.ok(fast > -36 && fast < -22, 'rolling ' + fast.toFixed(1)); assert.ok(fast - slow > 3, 'the roll dies down'); assert.ok(rest < -55, 'silent afterwards ' + rest.toFixed(1))
  const big = hits.filter(h => h[1] > .25), near = big.filter(([t]) => Math.max(...r.env.slice(t * 20 - 1 | 0, t * 20 + 2 | 0)) > mean(r, drop - .6, drop - .1) + 1); assert.ok(near.length >= big.length * .8, near.length + ' of ' + big.length + ' knocks heard')
  return `rolling ${fast.toFixed(0)} dB, slowing ${slow.toFixed(0)}, falling ${fall.toFixed(0)}, after ${rest.toFixed(0)}, peak ${r.peak.toFixed(2)}, ${hits.length} knocks`
})
await check('every other effect is audible and never clips', async () => {
  const r = await render('effects', 26, `const L = ['chip', 'payout', 'tick', 'tock', 'bell', 'reveal', 'straight', 'slide', 'applause', 'winner'], G = [.5, .5, .34, .34, .12, .15, .2, .22, .5, .24]; L.forEach((n, i) => s.play(n, {delay: .5 + i * 2.5 - 0, gain: G[i]})); return L`)
  assert.ok(r.peak < .99); const levels = r.marks.map((n, i) => { const v = Math.max(...r.env.slice((.5 + i * 2.5) * 20, (1.4 + i * 2.5) * 20)); assert.ok(v > -40 && v < -15, n + ' ' + v.toFixed(1)); return n + ' ' + v.toFixed(0) }); return levels.join(', ')
})
await check('the dealer is clearly above the wheel', async () => {
  const r = await render('dealer', 6, `const b = await ctx.decodeAudioData(await (await fetch('/tv/audio/dealer-c/n17-1.mp3')).arrayBuffer()), q = ctx.createBufferSource(); q.buffer = b; const g = ctx.createGain(); g.gain.value = (.9 ** 1.7); q.connect(g).connect(s.output); q.start(.5); return b.duration`), v = mean(r, .5, .5 + r.marks)
  assert.ok(v > -27 && v < -16, v.toFixed(1)); return v.toFixed(1) + ' dB'
})
await check('everything at once stays clean', async () => { const r = await render('crowded', 6, `for (let i = 0; i < 40; i++) { s.play('applause', {gain: .5, delay: .2 + i * .05}); s.play('winner', {gain: .55, delay: .2 + i * .1}); s.contact({kind: 'deflector', power: 1}, {delay: .3 + i * .06}) } return 0`); assert.ok(r.peak < 1); return 'peak ' + r.peak.toFixed(2) })
await check('every dealer recording decodes and matches its script length', async () => {
  const r = await page.evaluate(async () => { const {LINES, VOICE} = await import('/tv/audio/lines.js'), c = new OfflineAudioContext(1, 48000, 48000), out = []; for (const [k, takes] of Object.entries(LINES)) for (const [i, [text, secs]] of takes.entries()) { const b = await c.decodeAudioData(await (await fetch(`/tv/audio/${VOICE}/${k}-${i + 1}.mp3`)).arrayBuffer()), d = b.getChannelData(0); let e = 0, m = 0, p = 0; for (const x of d) { p = Math.max(p, Math.abs(x)); if (Math.abs(x) > .02) { e += x * x; m++ } } out.push([k, text, secs, b.duration, 10 * Math.log10(e / m), p]) } return out })
  for (const [k, text, secs, got, db, p] of r) { assert.ok(Math.abs(secs - got) < .2, `${text} ${secs} ${got}`); assert.ok(db > -20 && db < -11, text + ' ' + db.toFixed(1)); assert.ok(p < .99) }
  const db = r.map(x => x[4]); for (let n = 0; n < 37; n++) assert.ok(r.filter(x => x[0] === 'n' + n).length >= 2, 'number ' + n); return `${r.length} lines, loudness ${Math.min(...db).toFixed(1)} to ${Math.max(...db).toFixed(1)} dB`
})
await check('the 3D wheel sends its real knocks and settles before the number is called', async () => {
  const b2 = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), w = await b2.newPage({viewport: {width: 480, height: 270}}); await w.goto(base + '/tv/Game-Night-Roulette-v9.2.html?tv&controls=0&pin&quality=3'); await w.waitForFunction(() => window.RouletteTV)
  const r = await w.evaluate(async () => { const {prepare} = await import('/tv/wheel3d/physics.js'), got = [], start = Date.now() + 400; let mixes = 0, off = 0, last = 0; const p = new Promise(done => { RouletteTV.useSound({contact: (h, o) => got.push([h.t, h.kind, (Date.now() - start) / 1000 + o.delay, o.pan]), mix: m => { m.on ? mixes++ : off++ }, play() {}, say() {}, prepare() {}, state: () => 'on', dealer: () => true, unlock() {}, quiet() {}}, s => { last ||= (Date.now() - start) / 1000; got.landed = [...(got.landed ?? []), s.result] }); addEventListener('roulette:complete', done) }); RouletteTV.spin({id: 'link/1', result: 17, startAt: start}); await p; const plan = prepare('link/1', 17, 0); return {got: [...got], landed: got.landed, mixes, off, last, settle: plan.settle, hits: plan.hits.length} })
  await b2.close(); assert.deepEqual(r.landed, [17]); assert.ok(r.last >= r.settle + .5, 'called at ' + r.last); assert.ok(r.mixes > 5 && r.off >= 1); assert.ok(r.got.length > 0, 'no knocks'); for (const [t, , heard, pan] of r.got) { assert.ok(Math.abs(t - heard) < .06, `knock at ${t} sent for ${heard}`); assert.ok(Math.abs(pan) <= 1) }
  return `${r.got.length} of ${r.hits} knocks at this machine's slow frame rate, settled ${r.settle.toFixed(1)}s, called ${r.last.toFixed(1)}s`
})
await browser.close(); server.close(); process.exit(bad ? 1 : 0)
