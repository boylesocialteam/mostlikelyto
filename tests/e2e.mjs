// Browser acceptance run at real speed. PLAYWRIGHT_FROM=<folder with playwright installed>/ node tests/e2e.mjs [name]
import assert from 'node:assert/strict'
import {world, until, sleep} from './harness.mjs'
const only = process.argv[2], out = []
async function check(name, fn) {
  if (only && !name.startsWith(only)) return
  const w = await world(), at = Date.now()
  try { await fn(w); assert.deepEqual(w.errors, []); out.push(['PASS', name]); console.log('PASS', name, Math.round((Date.now() - at) / 1000) + 's') }
  catch (e) { out.push(['FAIL', name]); console.log('FAIL', name, e.message.slice(0, 600)); for (const c of w.browser.contexts()) for (const p of c.pages()) await p.screenshot({path: `/tmp/fail-${name.slice(0, 2)}-${p.who}.png`}).catch(() => {}) }
  finally { await w.done() }
}
const lobby = async (w, names = ['Ann', 'Bob']) => {
  const tv = await w.openTV(); await tv.goto(w.site.url + 'roulette-tv.html'); await tv.click('[data-a=create]'); await tv.waitForSelector('.lobby .code')
  const code = await tv.textContent('.lobby .code'), phones = []
  for (const n of names) { const p = await w.phone(n); await p.addInitScript(()=>localStorage.setItem('rl90view','table')); await w.join(p, code, n); phones.push(p) }
  await until(() => w.db.room(code).players?.length === names.length)
  return {tv, code, phones, room: () => w.db.room(code), who: n => w.db.room(code).players.find(p => p.name === n)}
}
const start = async (r, n = 0) => { await r.phones[n].click('[data-a=start]'); await until(() => r.room().phase === 'betting', 15000, 'betting'); await Promise.all(r.phones.map(p => p.waitForSelector('#table'))) }
const confirm = p => p.click('[data-a=confirm]')
const phase = (r, x, ms = 60000) => until(() => r.room().phase === x, ms, x)
const results = (w, code) => new Set(w.db.log.filter(l => l.k.endsWith(code) && l.v.spin).map(l => l.v.spin.id + '=' + l.v.spin.result + '@' + l.v.spin.startAt))
const credited = (w, code, name) => { const s = []; for (const l of w.db.log) if (l.k.endsWith(code)) { const b = l.v.players?.find(p => p.name === name)?.wallet?.bal; if (b !== undefined && b !== s.at(-1)) s.push(b) } return s }
const frame = p => p.frames().find(f => f.url().includes('Game-Night-Roulette'))

await check('01 TV room, one phone host, TV has no seat', async w => {
  const r = await lobby(w, ['Ann', 'Bob', 'Cat'])
  assert.equal(r.room().players.length, 3); assert.equal(r.room().host, r.who('Ann').id)
  await r.phones[0].waitForSelector('[data-a=start]'); assert.equal(await r.phones[1].locator('[data-a=start]').count(), 0)
  assert.equal(await r.tv.locator('iframe').count(), 1)
})
await check('02 phone-created room needs a TV, then pairs', async w => {
  const a = await w.phone('Ann'); await a.goto(w.site.url + 'roulette.html'); await a.fill('#name', 'Ann'); await a.click('[data-a=create]')
  const code = await a.textContent('.hero .code'), b = await w.phone('Bob'); await w.join(b, code, 'Bob')
  await a.waitForSelector('text=Connect a TV to start'); assert.equal(await a.locator('[data-a=start]').count(), 0)
  const tv = await w.openTV(); await tv.goto(w.site.url + 'roulette-tv.html'); await tv.fill('#roomcode', code); await tv.click('[data-a=join]')
  await a.waitForSelector('[data-a=start]'); assert.equal(w.db.room(code).players.length, 2); assert.equal(w.db.room(code).host, w.db.room(code).players[0].id)
})
await check('03 lost reply and double tap charge once; early lock; sums agree', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r)
  await a.click('[data-n="17"]'); await a.click('[data-spot=blk]'); await a.click('[data-spot=blk]')
  w.db.loseReply = (who, v) => who === 'Ann' && Object.values(v.bets).some(x => x.st === 'in')
  await a.evaluate(() => { const c = document.querySelector('[data-a=confirm]'); c.click(); c.click() })
  await a.waitForSelector('text=Bets confirmed'); assert.equal(r.who('Ann').wallet.bal, 970)
  await b.click('[data-a=pass]'); await phase(r, 'spin', 5000); const n = r.room().spin.result; await phase(r, 'results')
  const red = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), want = n === 17 ? 1370 : n && !red.has(n) ? 1010 : 970
  assert.equal(r.who('Ann').wallet.bal, want); await a.waitForSelector('.ball'); assert.equal(await a.textContent('.ball'), String(n)); assert.equal((await a.textContent('.sums div:nth-child(3) b')).replace(',', ''), String(want))
  await r.tv.waitForSelector('.board.table'); await until(async () => (await r.tv.textContent('.board')).includes(want.toLocaleString('en-GB')), 4000, 'balance on the TV')
  assert.equal(results(w, r.code).size, 1)
})
await check('04 change bets, repeat and double respect funds', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r)
  await a.click('[data-chip="500"]'); await a.click('[data-spot=red]'); await a.click('[data-a=double]'); assert.equal(await a.textContent('#stake'), '1,000')
  await a.click('[data-a=double]'); await a.waitForSelector('text=Doubling needs 2,000'); await a.click('[data-spot=blk]'); await a.waitForSelector('text=Every credit is on the table')
  await a.click('[data-a=undo]'); assert.equal(await a.textContent('#stake'), '500'); await a.click('[data-a=clear]'); assert.equal(await a.textContent('#stake'), '0'); await a.click('[data-a=undo]')
  await confirm(a); await a.waitForSelector('text=Bets confirmed'); assert.equal(r.who('Ann').wallet.bal, 500)
  await a.click('[data-a=cancel]'); await a.waitForSelector('#table'); assert.equal(r.who('Ann').wallet.bal, 1000); assert.equal(await a.textContent('#stake'), '500')
  await a.click('[data-a=clear]'); await a.click('[data-chip="100"]'); for (let i = 0; i < 6; i++) await a.click('[data-n="0"]')
  await confirm(a); await b.click('[data-a=pass]'); await phase(r, 'results')
  if (r.room().last.result !== 0) { await phase(r, 'betting'); await a.waitForSelector('#table'); await a.click('[data-a=repeat]'); await a.waitForSelector('text=Your last slip cost 600. You have 400.'); assert.equal(await a.textContent('#stake'), '0'); assert.equal(await a.locator('[data-chip="500"]').isDisabled(), true) }
})
await check('05 timeout passes unconfirmed chips; all-pass round skips the wheel', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r)
  await a.click('[data-n="5"]'); await phase(r, 'results', 40000); assert.equal(r.room().last.result, -1); assert.equal(r.who('Ann').wallet.bal, 1000)
  await r.tv.waitForSelector('text=No bets this round'); await phase(r, 'betting'); assert.equal(r.room().round, 2); assert.equal(await a.textContent('#stake'), '0')
})
await check('06 TV reload five seconds into a spin', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r); await a.click('[data-spot=red]'); await confirm(a); await b.click('[data-a=pass]'); await phase(r, 'spin')
  const spin = {...r.room().spin}; await until(() => Date.now() > spin.startAt + 5000); await r.tv.reload(); await until(() => frame(r.tv)?.evaluate(() => !!window.RouletteTV).catch(() => false), 6500, 'wheel after reload')
  assert.ok(Date.now() < spin.endAt); assert.doesNotMatch(await frame(r.tv).evaluate(() => document.body.innerText), /winner/i)
  await phase(r, 'results'); assert.ok(r.room().last.at - spin.endAt < 1500, 'lag ' + (r.room().last.at - spin.endAt)); await sleep(900)
  assert.match(await frame(r.tv).evaluate(() => document.body.innerText), new RegExp('\\b' + spin.result + '\\b')); assert.equal(await r.tv.locator('.official').count(), 0)
  assert.deepEqual([...results(w, r.code)], [spin.id + '=' + spin.result + '@' + spin.startAt]); assert.equal(credited(w, r.code, 'Ann').length, r.room().last.rows.find(x => x.id === r.who('Ann').id).gross ? 3 : 2)
})
await check('07 TV lost through a spin: phones settle, next round waits, late TV shows the result', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r); await a.click('[data-spot=red]'); await confirm(a); await b.click('[data-a=pass]'); await phase(r, 'spin'); const spin = {...r.room().spin}
  await sleep(1000); await r.tv.context().close(); await phase(r, 'results'); assert.ok(r.room().last.at - spin.endAt < 2500); assert.equal(r.room().last.result, spin.result)
  await phase(r, 'hold'); assert.equal(r.room().hold, 'tv'); await a.waitForSelector('text=Waiting for the TV'); assert.equal(r.room().round, 1)
  const tv = await w.openTV(); await tv.goto(w.site.url + 'roulette-tv.html'); await tv.fill('#roomcode', r.code); await tv.click('[data-a=join]'); await phase(r, 'betting'); assert.equal(r.room().round, 2)
  await until(() => frame(tv)?.locator('#history b').count().then(n => n === 1), 9000, 'saved history'); assert.equal(await frame(tv).textContent('#history b'), String(spin.result))
})
await check('08 phone refresh, closed tab and new player mid-round', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r)
  await a.click('[data-n="9"]'); await a.reload(); await a.waitForSelector('#table'); assert.equal(await a.textContent('#stake'), '10')
  await confirm(a); await a.waitForSelector('text=Bets confirmed'); const ctx = a.context(); await a.close(); await sleep(500)
  const c = await w.phone('Cat'); await w.join(c, r.code, 'Cat'); await c.waitForSelector('text=You’re in next round')
  const a2 = await ctx.newPage(); await a2.goto(w.site.url + 'roulette.html?room=' + r.code); await a2.click('[data-a=join]'); await a2.waitForSelector('text=Bets confirmed'); assert.equal(r.who('Ann').wallet.bal, 990); assert.equal(r.room().players.length, 3)
  await b.click('[data-a=pass]'); await phase(r, 'results'); await phase(r, 'betting'); await c.waitForSelector('#table')
})
await check('09 host loss, offline phone and Firebase outage', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r); await a.click('[data-spot=blk]'); await confirm(a); await a.waitForSelector('text=Bets confirmed')
  w.db.down.add('Ann'); const row = w.db.rows.get('rooms/gn-roulette-' + r.code); row.v.players.find(p => p.name === 'Ann').seen -= 60000; row.tag = 'aged'
  await until(() => r.room().host === r.who('Bob').id, 10000, 'handover'); await a.waitForSelector('text=Connection interrupted')
  await b.click('[data-a=pass]'); await phase(r, 'spin', 5000); await phase(r, 'results'); w.db.down.delete('Ann'); await a.waitForSelector('text=Winning number', {timeout: 15000})
  assert.equal(r.room().players.length, 2); assert.equal(results(w, r.code).size, 1)
})
await check('10 hidden TV tab catches up', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r); await a.click('[data-spot=odd]'); await confirm(a); await b.click('[data-a=pass]'); await phase(r, 'spin'); const spin = {...r.room().spin}
  const hide = v => r.tv.evaluate(v => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => v}); document.dispatchEvent(new Event('visibilitychange')) }, v)
  await sleep(600); await hide(true); await phase(r, 'results'); await sleep(1500); await hide(false); await r.tv.waitForSelector('.side'); assert.equal(r.room().last.result, spin.result); assert.equal(results(w, r.code).size, 1)
})
await check('11 broken wheel and missing completion callback never stall a round', async w => {
  const tv = await w.openTV(); await tv.context().route(/Game-Night-Roulette/, x => x.abort()); await tv.goto(w.site.url + 'roulette-tv.html'); await tv.click('[data-a=create]'); await tv.waitForSelector('.lobby .code')
  const code = await tv.textContent('.lobby .code'), phones = []; for (const n of ['Ann', 'Bob']) { const p = await w.phone(n); await p.addInitScript(()=>localStorage.setItem('rl90view','table')); await w.join(p, code, n); phones.push(p) }
  const r = {tv, code, phones, room: () => w.db.room(code), who: n => w.db.room(code).players.find(p => p.name === n)}; await start(r)
  const [a, b] = phones; await a.click('[data-spot=low]'); await confirm(a); await b.click('[data-a=pass]'); await phase(r, 'spin'); await tv.waitForSelector('[data-a=repair]', {timeout: 8000}); await phase(r, 'results')
  await tv.waitForSelector('.official .ball'); assert.equal(await tv.textContent('.official .ball'), String(r.room().last.result))
  await phase(r, 'betting'); await tv.context().unroute(/Game-Night-Roulette/)
  await a.waitForSelector('#table'); await a.click('[data-spot=low]'); await confirm(a); await b.waitForSelector('#table'); await b.click('[data-a=pass]'); await phase(r, 'spin')
  await until(() => frame(tv)?.evaluate(() => !!window.RouletteTV).catch(() => false), 9000, 'wheel recovery')
  await frame(tv).evaluate(() => { window.dispatchEvent = () => true }); await phase(r, 'results'); await phase(r, 'betting'); assert.equal(r.room().round, 3)
})
await check('12 pause, end, rematch, leave and cleanup', async w => {
  const r = await lobby(w), [a, b] = r.phones; await start(r); await a.click('[data-a=menu]:visible'); await a.click('[data-a=pause]'); await a.click('[data-spot=red]'); await confirm(a); await b.click('[data-a=pass]')
  await phase(r, 'results'); await phase(r, 'hold'); assert.equal(r.room().hold, 'paused'); await a.click('[data-a=resume]'); await phase(r, 'betting'); await a.waitForSelector('#table')
  const before = r.who('Ann').wallet.bal; await a.click('[data-spot=red]'); await confirm(a); await a.waitForSelector('text=Bets confirmed'); await a.click('[data-a=menu]:visible'); await a.click('[data-a=finish]'); await phase(r, 'end'); assert.equal(r.who('Ann').wallet.bal, before)
  await r.tv.waitForSelector('.podium'); const sid = r.room().sid; await a.waitForSelector('[data-a=start]'); await sleep(500); await start(r)
  assert.notEqual(r.room().sid, sid); assert.equal(r.room().round, 1); assert.equal(r.room().history, undefined); assert.equal(r.who('Ann').wallet.bal, 1000); assert.equal(await r.tv.locator('iframe').count(), 1); assert.doesNotMatch(await frame(r.tv).evaluate(() => document.body.innerText), /LAST SPINS/i)
  await r.tv.mouse.move(400, 300); await r.tv.click('[data-a=exit]'); assert.equal(await r.tv.locator('iframe').count(), 0); const seen = r.room().tv; await sleep(9000); assert.equal(r.room().tv, seen)
  await a.click('[data-a=menu]:visible'); await a.click('[data-a=leave]'); await a.waitForSelector('#join'); assert.equal(r.room().host, r.who('Bob').id)
})
await check('13 ten rounds, eight players, ties and ranks', async w => {
  const names = ['Ann', 'Bob', 'Cat', 'Dev', 'Eve', 'Fay', 'Gus', 'Wilhelmina Ros'], r = await lobby(w, names)
  await r.phones[0].click('[data-a=settings]'); await r.phones[0].selectOption('#secs', '20'); await r.phones[0].click('[data-a=save]'); await until(() => r.room().opts.secs === 20); await start(r)
  for (let n = 1; n <= 10; n++) {
    await until(() => r.room().phase === 'betting' && r.room().round === n, 60000, 'round ' + n)
    await Promise.all(r.phones.map(async (p, i) => { await p.waitForSelector('#table'); if (i > 5) return p.click('[data-a=pass]'); await p.click(['[data-spot=red]', '[data-spot=blk]', '[data-n="7"]', '[data-spot=d1]', '[data-spot=k2]', '[data-spot=evn]'][i]); await confirm(p) }))
    await phase(r, 'spin', 21000); if (n === 1) for (const [x, y] of [[1280, 720], [1920, 1080]]) { await r.tv.setViewportSize({width: x, height: y}) }
    await phase(r, 'results'); await sleep(6200); if (n === 2) await r.tv.screenshot({path: '/tmp/tv8.png'})
  }
  await phase(r, 'end'); await sleep(900); await r.tv.screenshot({path: '/tmp/tv8end.png'}); assert.equal(r.room().history.length, 10); assert.equal(results(w, r.code).size, 10)
  assert.equal(r.who('Gus').wallet.bal, 1000); assert.equal(r.who('Wilhelmina Ros').wallet.bal, 1000)
  const ps = r.room().players; for (const p of ps) { assert.equal(p.rank, 1 + ps.filter(q => q.wallet.bal > p.wallet.bal).length); assert.equal(p.wallet.bal, 1000 - p.wallet.staked + p.wallet.returned) }
  assert.equal(r.who('Gus').rank, r.who('Wilhelmina Ros').rank); console.log('   writes', w.db.puts, 'conflicts retried', w.db.conflicts)
})
await check('15 TV figures match the room, and selections stay private', async w => {
  const names = ['Ann', 'Bob', 'Cat', 'Dev'], r = await lobby(w, names), [a, b, c, d] = r.phones; await start(r)
  await a.click('[data-chip="100"]'); await a.click('[data-spot=red]'); await a.click('[data-spot=blk]'); await confirm(a) // breaks even, or loses on zero
  await b.click('[data-chip="50"]'); await b.click('[data-spot=d1]'); await confirm(b); await until(() => Object.values(r.room().bets).filter(x => x.st === 'in').length === 2)
  await until(async () => await r.tv.textContent('#pot') === '250', 5000, 'credits on the table')
  const shown = await r.tv.textContent('#over'); assert.ok(/2 of 4 ready/.test(shown)); assert.doesNotMatch(shown, /Red|Black|dozen|Ann.{0,12}\d{3}/i, 'no selections or individual stakes')
  await c.click('[data-n="7"]'); await confirm(c); await d.click('[data-a=pass]'); await phase(r, 'spin'); await r.tv.waitForSelector('text=No more bets'); assert.match(await r.tv.textContent('.title-card'), /260 credits/)
  const {result: n, startAt, endAt} = r.room().spin
  // The lock lasts 4200 ms. Anchor to the official start and verify the UI actually changed.
  await until(() => Date.now() >= startAt, 7000, 'official spin start')
  await r.tv.waitForSelector('#live[data-stage="spinning"]', {timeout: 2500})
  assert.ok(Date.now() < endAt, 'checked before settlement')
  assert.match(await r.tv.textContent('.picks'), /Ann.*Red.*Black/); assert.equal(await r.tv.locator('.picks .hit').count(), 0, 'no result before the ball lands'); await phase(r, 'results'); await r.tv.waitForSelector('.board')
  const fmt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-GB'), rows = Object.fromEntries(r.room().last.rows.map(x => [x.id, x])), num = v => v.toLocaleString('en-GB')
  const read = () => r.tv.$$eval('.line', l => l.map(e => ({id: e.dataset.id, i: +e.style.getPropertyValue('--i'), rank: e.querySelector('.rank').textContent, net: e.querySelector('.net').textContent, bal: e.querySelector('.bal').textContent, sub: e.querySelector('.who').textContent})))
  await until(async () => (await read()).every(l => l.bal === num(rows[l.id].bal) && (rows[l.id].st !== 'in' || l.net === fmt(rows[l.id].net))), 5000, 'figures'); let lines = await read(); assert.equal(lines.length, 4)
  assert.equal(await r.tv.textContent('.landed .ball'), String(n)); assert.match(lines.find(l => l.id === r.who('Dev').id).sub, /Sat out/); if (n) assert.match(lines.find(l => l.id === r.who('Ann').id).sub, /Broke even/)
  await r.tv.waitForSelector('.board.table .leader'); await sleep(300); lines = (await read()).sort((x, y) => x.i - y.i); const ps = r.room().players
  lines.forEach((l, i) => { const p = ps.find(p => p.id === l.id), rank = 1 + ps.filter(q => q.wallet.bal > p.wallet.bal).length, tied = ps.filter(q => q.wallet.bal === p.wallet.bal).length > 1; assert.equal(l.rank, rank + (tied ? '=' : '')); if (i) assert.ok(p.wallet.bal <= ps.find(q => q.id === lines[i - 1].id).wallet.bal) })
  assert.equal(await r.tv.locator('.leader').count(), ps.filter(p => p.rank === 1).length)
  // Joint winners at the end.
  await phase(r, 'betting'); await a.click('[data-a=menu]:visible'); await a.click('[data-a=finish]'); await phase(r, 'end'); await r.tv.waitForSelector('.podium'); const top = r.room().players.filter(p => p.rank === 1)
  assert.match(await r.tv.textContent('.winner'), top.length > 1 ? /Joint winners/ : /Winner/); for (const p of top) assert.ok((await r.tv.textContent('.winner h2')).includes(p.name)); assert.equal(await r.tv.locator('.honours>div').count(), 6)
})
await check('14 existing games and homepage still work', async w => {
  const h = await w.device('home', {width: 1280, height: 800}); await h.goto(w.site.url + 'index.html'); assert.equal(await h.locator('article').count(), 8)
  await h.click('#quick'); await h.click('#quickForm .gold'); await h.waitForSelector('dialog .art'); await h.click('#close'); await h.click('[data-how="6"]'); await h.waitForSelector('dialog >> text=European roulette'); await h.click('#close')
  await h.click('#join'); await h.selectOption('#game', '6'); await h.fill('#room', 'abcd'); await h.click('#joinForm .gold'); await h.waitForURL(/roulette\.html\?room=ABCD/); assert.equal(await h.inputValue('#roomcode'), 'ABCD')
  await h.goto(w.site.url + 'index.html?display=tv'); await h.click('article:nth-child(7)>a'); await h.waitForURL(/roulette-tv\.html/); await h.goBack(); assert.ok((await h.textContent('#recent')).includes('Roulette'))
  for (const p of ['most-likely', 'most-likely-tv', 'punchline', 'tv', 'the-hot-seat', 'the-hot-seat-tv', 'higher-or-lower', 'higher-or-lower-tv', 'last-one-standing', 'last-one-standing-tv', 'property-wars', 'property-wars-tv', 'questions']) { await h.goto(w.site.url + p + '.html'); await sleep(250) }
  const tv = await w.openTV(); await tv.goto(w.site.url + 'property-wars-tv.html'); await tv.click('[data-a=create]'); await tv.waitForSelector('.lobby .code'); const code = await tv.textContent('.lobby .code')
  const ps = []; for (const n of ['Ann', 'Bob']) { const p = await w.phone(n); await p.goto(w.site.url + 'property-wars.html?room=' + code); await p.fill('#name80', n); await p.click('[data-a=join]'); await p.waitForSelector('#live:not([hidden])'); ps.push(p) }
  await ps[0].click('[data-a=start]'); await until(()=>w.db.rows.get('rooms/gn-wars-'+code).v.phase==='roll')
  const active=w.db.rows.get('rooms/gn-wars-'+code).v.players[0].name
  await ps[active==='Ann'?0:1].click('[data-a=roll]', {timeout: 15000}); await until(() => w.db.rows.get('rooms/gn-wars-' + code).v.phase !== 'roll')
  const t2 = await w.device('hol', {width: 1280, height: 720}); await t2.goto(w.site.url + 'higher-or-lower-tv.html'); await t2.click('#create89'); await until(() => [...w.db.rows.keys()].some(k => k.includes('gn-high'))); const hc = [...w.db.rows.keys()].find(k => k.includes('gn-high')).slice(-4)
  const q = await w.phone('Cat'); await q.goto(w.site.url + 'higher-or-lower.html?room=' + hc); await q.fill('#name', 'Cat'); await q.click('button:has-text("Join")'); await until(() => w.db.rows.get('rooms/gn-high-' + hc).v.players, 8000, 'HoL join')
})
console.log(out.filter(x => x[0] === 'PASS').length + ' passed, ' + out.filter(x => x[0] === 'FAIL').length + ' failed'); process.exit(out.some(x => x[0] === 'FAIL') ? 1 : 0)
