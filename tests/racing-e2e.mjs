// Horse Racing browser run at real speed, with the in-memory stand-in for Firebase. Nothing leaves this computer.
// PLAYWRIGHT_FROM=<folder with playwright installed>/ node tests/racing-e2e.mjs [test number]
import assert from 'node:assert/strict'
import {world, until, sleep} from './harness.mjs'
import * as E from '../racing/engine.js'
import {returned} from '../racing/bets.js'
const only = process.argv[2], out = [], shots = process.env.SHOTS
async function check(name, fn, {flat = true} = {}) {
  if (only && !name.startsWith(only)) return
  const w = await world(), at = Date.now(), room = c => w.db.rows.get('rooms/gn-racing-' + c)?.v
  w.flat = flat
  try { await fn(w, room); assert.deepEqual(w.errors, []); out.push(['PASS', name]); console.log('PASS', name, Math.round((Date.now() - at) / 1000) + 's') }
  catch (e) { out.push(['FAIL', name]); console.log('FAIL', name, e.stack.slice(0, 900), w.errors); for (const c of w.browser.contexts()) for (const p of c.pages()) await p.screenshot({path: `/tmp/fail-${name.slice(0, 2)}-${p.who}.png`}).catch(() => {}) }
  finally { await w.done() }
}
const snap = async (p, n) => { if (shots) await p.screenshot({path: `${shots}/${n}.png`, timeout: 120000}) }
const openTV = async w => { const tv = await w.openTV(); tv.setDefaultTimeout(120000); if (w.flat) await tv.route('**/tv/racing/index.html*', r => r.abort()); await tv.goto(w.site.url + 'racing-tv.html?quality=low'); return tv }
const join = async (w, code, name, size) => { const p = await w.phone(name, size); await p.goto(w.site.url + 'racing.html?room=' + code); await p.fill('#name', name); await p.click('[data-a=join]'); await p.waitForSelector('#phone:not([hidden])'); return p }
async function lobby(w, room, names) {
  const tv = await openTV(w); await tv.click('[data-a=create]'); await tv.waitForSelector('.lobby .code'); const code = await tv.textContent('.lobby .code'), phones = []
  for (const n of names) phones.push(await join(w, code, n))
  await until(() => room(code).players?.length === names.length)
  return {tv, code, phones, g: () => E.normal(structuredClone(room(code))), who: n => E.normal(structuredClone(room(code))).players.find(p => p.name === n)}
}
const phase = (r, x, ms = 90000) => until(() => r.g().phase === x, ms, x)
const quick = async (r, races = 3) => { const h = r.phones[0]; await h.click('[data-a=settings]'); await h.selectOption('#cardtype', 'quick'); await h.selectOption('#rounds', String(races)); await h.selectOption('#secs', '30'); await h.click('[data-a=save]'); await until(() => r.g().opts.card === 'quick') }
const start = async r => { await r.phones[0].click('[data-a=start]', {timeout: 120000}); await phase(r, 'betting'); await Promise.all(r.phones.map(p => p.waitForSelector('#card'))) }
const cashOK = r => { for (const p of r.g().players) assert.ok(Number.isSafeInteger(p.wallet.bal) && p.wallet.bal >= 0) }

await check('01 rooms, hosting, settings, phone-made room pairs with a TV', async (w, room) => {
  const r = await lobby(w, room, ['Ann', 'Bob', 'Cat'])
  assert.equal(r.g().host, r.who('Ann').id); assert.equal(await r.phones[1].locator('[data-a=start]').count(), 0); assert.equal(await r.tv.locator('.lobby .qr').count(), 1)
  await snap(r.tv, 'lobby-tv'); await snap(r.phones[0], 'lobby-phone'); await quick(r)
  const a = await w.phone('Dan'); await a.goto(w.site.url + 'racing.html'); await snap(a, 'entry-phone'); await a.fill('#name', 'Dan'); await a.click('[data-a=create]')
  const code = await a.textContent('.hero .code'), b = await join(w, code, 'Eve'); await a.waitForSelector('text=Connect a TV to start'); assert.equal(await a.locator('[data-a=start]').count(), 0)
  const tv = await openTV(w); await tv.fill('#roomcode', code); await tv.click('[data-a=join]'); await a.waitForSelector('[data-a=start]'); assert.equal(room(code).players.length, 2)
})
await check('02 a whole match: bets, lost reply, TV refresh, phone drop, payouts, rematch', async (w, room) => {
  const r = await lobby(w, room, ['Ann', 'Bob', 'Cat']), [a, b, c] = r.phones; await quick(r); await start(r)
  // The racecard is the same on every phone and on the TV.
  const card = p => p.$$eval('.runner .who>b', l => l.map(x => x.textContent)), names = await card(a)
  assert.deepEqual(names, E.runnersOf(r.g()).map(x => x.name)); assert.deepEqual(await card(b), names); await r.tv.waitForSelector('.racecard'); assert.deepEqual(await r.tv.$$eval('.entryline>b', l => l.map(x => x.textContent)), names)
  // Win, place, each way and forecast from the screen. The reply to Ann's bet is lost, and she still pays once.
  await a.click('[data-chip="50"]'); await a.click('.runner[data-n="3"]'); await a.click('[data-mode=p]'); await a.click('.runner[data-n="3"]'); await a.click('[data-mode=f]'); await a.click('.runner[data-n="1"]'); await snap(a, 'forecast-phone'); await a.click('.runner[data-n="2"]'); await a.click('[data-mode=w]'); await snap(a, 'card-phone')
  await a.click('[data-a=slip]'); await snap(a, 'slip-phone'); await a.click('dialog>.primary')
  w.db.loseReply = (who, v) => who === 'Ann' && v.bets?.[v.players.find(p => p.name === 'Ann').id]?.st === 'in'
  await a.click('[data-a=confirm]'); await a.waitForSelector('text=Bets confirmed'); await snap(a, 'confirmed-phone')
  assert.deepEqual(r.g().bets[r.who('Ann').id].slip, [['w3', 50], ['p3', 50], ['f12', 50]]); assert.equal(r.who('Ann').wallet.bal, 850)
  await b.click('[data-mode=e]'); await b.click('[data-chip="25"]'); await b.click('.runner[data-n="5"]'); await b.click('[data-a=confirm]'); await b.waitForSelector('text=Bets confirmed'); assert.equal(r.who('Bob').wallet.bal, 950)
  await snap(r.tv, 'betting-tv'); await c.click('[data-a=pass]'); await phase(r, 'race')
  const race = structuredClone(r.g().race); await until(() => Date.now() > race.startAt + 6000); await a.waitForSelector('#follow'); await snap(a, 'race-phone')
  await r.tv.reload(); await until(async () => await r.tv.getAttribute('#live', 'data-stage').catch(() => '') === 'racing', 20000, 'TV back in the race'); assert.deepEqual(r.g().race, race)
  w.db.down.add('Bob'); await phase(r, 'results'); w.db.down.delete('Bob')
  assert.deepEqual(r.g().race, race); assert.deepEqual(r.g().last.order, race.order)
  const R = E.cardOf(r.g(), 1), o = race.order, due = (o[0] === 3 ? returned('w3', 50, R) : 0) + (o.indexOf(3) < 3 ? returned('p3', 50, R) : 0) + (o[0] === 1 && o[1] === 2 ? returned('f12', 50, R) : 0)
  assert.equal(r.who('Ann').wallet.bal, 850 + due); await a.waitForSelector('.hero .won'); await snap(a, 'result-phone')
  await phase(r, 'betting'); assert.equal(r.g().round, 2); await b.waitForSelector('#card', {timeout: 20000})
  // An unconfirmed slip survives a refresh of the phone.
  await b.click('.runner[data-n="2"]'); await b.reload(); await b.waitForSelector('.runner.backed'); await b.click('[data-a=confirm]'); await a.click('.runner[data-n="1"]'); await a.click('[data-a=confirm]'); await c.click('.runner[data-n="8"]'); await c.click('[data-a=confirm]'); await phase(r, 'race'); await phase(r, 'results'); cashOK(r)
  await phase(r, 'betting'); for (const p of r.phones) { await p.waitForSelector('#card'); await p.click('.runner[data-n="4"]'); await p.click('[data-a=confirm]') }
  await phase(r, 'race'); assert.equal(r.g().race.n, 3); await phase(r, 'end', 120000); await a.waitForSelector('text=Final standings'); await r.tv.waitForSelector('.finale'); await sleep(1500); await snap(r.tv, 'end-tv'); await snap(a, 'end-phone'); cashOK(r)
  const top = Math.max(...r.g().players.map(E.worth)); assert.ok((await r.tv.textContent('.winner h2')).includes(r.g().players.find(p => E.worth(p) === top).name))
  assert.equal(new Set(w.db.log.filter(l => l.v?.race).map(l => l.v.race.id + l.v.race.order.join() + l.v.race.startAt)).size, 3)
  const old = r.g().sid; await a.click('[data-a=start]'); await until(() => r.g().phase === 'intro'); assert.notEqual(r.g().sid, old); assert.ok(r.g().players.every(p => p.wallet.bal === 1000))
})
await check('03 the 3D TV runs the saved race and shows the saved result', async (w, room) => {
  const r = await lobby(w, room, ['Ann', 'Bob']), scene = f => r.tv.evaluate(f), api = "document.querySelector('#tv iframe').contentWindow.RacingTV"
  await until(async () => await scene(`${api}?.state === 'intro'`), 200000, 'the racecourse to load')
  await scene(`window.done=[];document.querySelector('#tv iframe').contentWindow.addEventListener('racing:complete',e=>window.done.push(e.detail))`)
  await quick(r); await start(r); await until(() => scene(`${api}.state === 'preview'`), 60000, 'the parade')
  const inside = await scene(`${api}.card('${E.raceId(r.g())}', 'sprint').map(h => h.name + h.odds)`); assert.deepEqual(inside, E.runnersOf(r.g()).map(h => h.name + h.odds))
  for (const p of r.phones) { await p.click('.runner[data-n="4"]'); await p.click('[data-a=confirm]') }
  await phase(r, 'race'); const race = r.g().race; await until(() => Date.now() > race.startAt + 4000); await snap(r.tv, 'race-tv'); await phase(r, 'results', 120000)
  await until(() => scene('window.done.length'), 60000, 'the finish'); const d = await scene('window.done[0]'); assert.equal(d.id, race.id); assert.deepEqual(d.order, race.order); assert.equal(d.sim, race.sim)
  assert.equal(await scene(`${api}.state`), 'results')
}, {flat: false})
console.log(out.map(x => x.join('  ')).join('\n')); process.exit(out.some(x => x[0] === 'FAIL') ? 1 : 0)
