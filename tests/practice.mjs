// Offline modes: phone practice and the TV preview. No database request may be made.
import assert from 'node:assert/strict'
import {world, sleep} from './harness.mjs'
const w = await world(), a = await w.phone('Ann'), tv = await w.openTV()
await a.goto(w.site.url + 'roulette.html'); await a.click('[data-a=practice]'); await tv.goto(w.site.url + 'roulette-tv.html'); await tv.click('[data-a=demo]')
await a.waitForSelector('#table', {timeout: 15000}); await a.click('[data-spot=blk]'); await a.click('[data-spot=d1]'); await a.screenshot({path: '/tmp/pr1.png'}); await a.click('[data-a=confirm]')
await a.waitForSelector('#wheel iframe', {timeout: 40000}); await sleep(7000); await a.screenshot({path: '/tmp/pr2.png'}); await a.waitForSelector('text=Winning number', {timeout: 20000}); await a.screenshot({path: '/tmp/pr3.png'})
await tv.waitForSelector('.board.table', {timeout: 60000}); await a.click('[data-a=menu]:visible').catch(() => {}); await a.click('[data-a=leave]'); await a.waitForSelector('#join'); assert.equal(await a.locator('iframe').count(), 0)
assert.equal(w.db.puts, 0); assert.deepEqual(w.errors, []); console.log('PASS practice and TV preview'); await w.done(); process.exit()
