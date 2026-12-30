// The phone page at real sizes, offline. PLAYWRIGHT_FROM=/path/ node tests/phone.browser.mjs [folder for screenshots]
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync, existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright'), out = process.argv[2]
const TYPES = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.mp3': 'audio/mpeg'}
const server = createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!existsSync(f)) { r.statusCode = 404; return r.end() } r.setHeader('content-type', TYPES[path.extname(f)] ?? 'text/plain'); r.end(readFileSync(f)) }).listen(0)
const url = 'http://127.0.0.1:' + server.address().port + '/roulette.html', browser = await chromium.launch(); let bad = 0
async function open(w, h, view) {
  const c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: 2}), p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message))
  await p.addInitScript(v => { if (v && !localStorage.getItem('rl90view')) localStorage.setItem('rl90view', v); window.buzzed = 0; navigator.vibrate = () => { window.buzzed++; return true } }, view); await p.goto(url); await p.click('[data-a=practice]'); await p.waitForSelector('#table', {timeout: 15000}); await p.waitForTimeout(350); return p
}
async function check(name, f) { try { const m = await f(); console.log('PASS ' + name + (m ? ' · ' + m : '')) } catch (e) { bad++; console.log('FAIL ' + name + ' ' + e.message.slice(0, 300)) } }
const SIZES = [[320, 568], [375, 553], [375, 667], [390, 664], [390, 844], [393, 852], [430, 740], [430, 932], [568, 320], [667, 331], [667, 375], [844, 390], [932, 430], [768, 1024], [1024, 768], [820, 1180]]
const jobs = SIZES.flatMap(([w, h]) => ['table', 'quick'].map(view => [w, h, view]))
while (jobs.length) await Promise.all(jobs.splice(0, 8).map(([w, h, view]) => check(`${w}x${h} ${view}`, async () => {
  const p = await open(w, h, view)
  await p.click(view === 'table' ? '[data-spot=k3]' : '[data-spot=red]'); await p.click('[data-spot=d1]')
  const m = await p.evaluate(() => {
    const box = e => e.getBoundingClientRect(), P = document.querySelector('#panel'), A = box(document.querySelector('#actions')), D = box(document.querySelector('#dock')), pane = box(P), hits = []
    // Every bet can be brought fully into view and is then the thing under the finger.
    for (const b of document.querySelectorAll('#table button')) { b.scrollIntoView({block: 'nearest'}); const r = box(b), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (e?.closest('button') !== b || r.bottom > pane.bottom + 1 || r.top < pane.top - 1) hits.push(b.textContent) }
    const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, all = [...document.querySelectorAll('#table button')].map(b => box(b)), tap = [...document.querySelectorAll('#actions button,#dock button')].map(b => [b.textContent.trim().slice(0, 12), box(b)])
    return {hits, apart: !over(pane, A) && !over(pane, D) && !over(A, D), minW: Math.min(...all.map(r => r.width)), minH: Math.min(...all.map(r => r.height)), page: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight], out: tap.filter(([, r]) => r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1).map(x => x[0]), small: tap.filter(([, r]) => r.height < 33 || r.width < 33).map(x => x[0]), scroll: P.scrollHeight - P.clientHeight}
  })
  if (out) { await p.evaluate(() => document.querySelector('#panel').scrollTo(0, 0)); await p.screenshot({path: path.join(out, `${w}x${h}-${view}.png`)}) }
  assert.deepEqual(m.hits, [], 'covered or cut off'); assert.ok(m.apart, 'panels overlap'); assert.ok(m.page[0] <= 0 && m.page[1] <= 0, 'page scrolls ' + m.page); assert.deepEqual(m.out, [], 'off screen'); assert.deepEqual(m.small, [], 'too small'); assert.ok(m.minH >= 29 && m.minW >= 19, `cells ${m.minW}x${m.minH}`); assert.deepEqual(p.errors, []); await p.context().close()
  return `smallest bet ${Math.round(m.minW)}×${Math.round(m.minH)}${m.scroll > 4 ? ', scrolls in its own frame' : ''}`
})))
for (const [w, h] of [[390, 844], [844, 390]]) await check(`${w}x${h} drag a chip with a finger`, async () => {
  const p = await open(w, h, 'table'), cdp = await p.context().newCDPSession(p), chip = await p.locator('[data-chip="25"]').boundingBox(), n = await p.locator('.nums').boundingBox(), side = w > h
  const to = (u, v) => side ? [n.x + n.width * v / 14, n.y + n.height * (1 - u / 3)] : [n.x + n.width * u / 3, n.y + n.height * v / 14]
  const drag = async ([x, y]) => { const send = (type, a, b) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: a, y: b}]}), sx = chip.x + chip.width / 2, sy = chip.y + chip.height / 2; await send('touchStart', sx, sy); for (let i = 1; i <= 6; i++) await send('touchMove', sx + (x - sx) * i / 6, sy + (y + 44 - sy) * i / 6); await send('touchEnd'); await p.waitForTimeout(450) }
  const slip = () => p.evaluate(() => JSON.parse(sessionStorage.getItem('rl90draft')).slip)
  await drag(to(1, 3)); assert.deepEqual(await slip(), [['c4', 25]]); await drag(to(1.5, 6.5)); assert.deepEqual((await slip())[1], ['n17', 25]); await drag(to(0, 6.5)); assert.deepEqual((await slip())[2], ['t16', 25]); await drag([2, h - 2]); assert.equal((await slip()).length, 3, 'dropped off the table')
  assert.equal(await p.locator('.ghost').count(), 0); assert.deepEqual(p.errors, []); await p.context().close()
})
await check('Table and Quick share one slip, and the choice is remembered', async () => {
  const p = await open(390, 844, "table"); await p.click('[data-mode=corner]'); await p.click('[data-n="5"]'); await p.click('[data-n="9"]'); await p.click('[data-mode=straight]'); await p.click('[data-n="17"]'); await p.click('[data-view=quick]'); await p.click('[data-spot=red]'); await p.click('[data-a=numbers]'); await p.click('#sheet [data-n="0"]')
  assert.equal(await p.textContent('#stake'), '40'); assert.match(await p.textContent('#picked'), /17.*0.*1 on the table/); await p.click('[data-view=table]'); assert.equal(await p.locator('#table .chip').count(), 4); await p.click('[data-view=quick]')
  await p.click('[data-a=slip]'); assert.equal(await p.locator('.drawer .row').count(), 4); await p.locator('[data-a="less-red"]').click(); assert.equal(await p.textContent('#stake'), '30'); await p.locator('[data-a="more-n17"]').click(); assert.equal(await p.textContent('#stake'), '40'); assert.equal(await p.textContent('#bal'), '960')
  await p.click('#panel', {position: {x: 20, y: 5}}); assert.equal(await p.locator('.drawer').count(), 0, 'tap outside closes the slip'); assert.equal(await p.textContent('#stake'), '40', 'and does not place a bet')
  assert.ok(await p.evaluate(() => window.buzzed) >= 5); await p.reload(); await p.click('[data-a=practice]'); await p.waitForSelector('.quick', {timeout: 15000}); await p.click('[data-a=menu]:visible'); await p.click('[data-a=buzz]'); await p.click('#sheet [data-a=close]'); const n = await p.evaluate(() => window.buzzed); await p.click('[data-spot=odd]'); assert.equal(await p.evaluate(() => window.buzzed), n, 'vibration off'); assert.deepEqual(p.errors, []); await p.context().close()
})
await check('confirm, spin, result and looking back agree', async () => {
  const p = await open(390, 844, "table"); await p.click('[data-chip="100"]'); await p.click('[data-spot=blk]'); await p.click('[data-n="17"]'); await p.click('[data-a=confirm]'); await p.waitForSelector('text=Bets confirmed'); assert.match(await p.textContent('.sums'), /200.*3,800.*\+3,600/s); assert.equal(await p.locator('.map .win').count(), 1); assert.equal(await p.locator('.map .even').count(), 17)
  await p.click('[data-a=cancel]'); await p.waitForSelector('#table'); assert.equal(await p.textContent('#stake'), '200'); await p.click('[data-a=confirm]'); await p.waitForSelector('text=Winning number', {timeout: 60000})
  const n = +await p.textContent('.ball'), black = n && ![1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n), net = n === 17 ? '+3,600' : black ? '0' : '−200'; assert.equal(await p.textContent('.big'), net); assert.equal(await p.textContent('.map .hit'), String(n))
  await p.waitForSelector('#table', {timeout: 30000}); await p.click('[data-a=history]'); assert.match(await p.textContent('[data-a=round-1]'), new RegExp(net.replace(/[+]/, '\\+'))); await p.click('[data-a=round-1]'); assert.match(await p.textContent('#body'), /Round 1/); assert.equal(await p.locator('#body .row').count(), 2); assert.deepEqual(p.errors, []); await p.context().close()
})
await browser.close(); server.close(); process.exit(bad ? 1 : 0)
