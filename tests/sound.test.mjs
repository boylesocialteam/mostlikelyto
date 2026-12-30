// Dealer timing and wording. Run from the site root: node --test tests/*.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import * as E from '../roulette/engine.js'
import {cues, since, createSoundtrack} from '../roulette/dealer.js'
import {createPractice} from '../roulette/practice.js'
import {LINES, VOICE} from '../tv/audio/lines.js'
import {ORDER} from '../tv/wheel3d/shape.js'
const row = (id, more) => ({id, st: 'in', stake: 10, gross: 0, net: -10, was: 1, ...more})
const game = (more = {}) => ({sid: 'abc', match: 1, round: 2, opts: {rounds: 5, secs: 30}, players: [{id: 'a', rank: 1}, {id: 'b', rank: 2}], bets: {}, last: {n: 2, rows: []}, ...more})
const said = list => list.filter(c => c.say).map(c => c.say)

test('every line has a recording, and every number is described correctly', () => {
  for (const [k, takes] of Object.entries(LINES)) { assert.ok(takes.length >= 2, k + ' has variations'); takes.forEach((_, i) => assert.ok(existsSync(new URL(`../tv/audio/${VOICE}/${k}-${i + 1}.mp3`, import.meta.url)))) }
  for (let n = 1; n < 37; n++) for (const [text] of LINES['n' + n]) { const t = text.toLowerCase(); assert.equal(/\bred\b/.test(t), ORDER.indexOf(n) % 2 === 1, text); assert.equal(/\bblack\b/.test(t), ORDER.indexOf(n) % 2 === 0); assert.equal(/\bodd\b/.test(t), n % 2 === 1); assert.equal(/\beven\b/.test(t), n % 2 === 0); assert.equal(/\blow\b/.test(t), n < 19); assert.equal(/\bhigh\b/.test(t), n > 18) }
  for (const [text] of LINES.n0) { assert.match(text, /Zero/i); assert.match(text, /green/i); assert.doesNotMatch(text, /odd|even|high|low|red|black/i) }
})
test('nothing encourages staking more or chasing losses', () => {
  for (const [k, takes] of Object.entries(LINES)) for (const [text] of takes) assert.doesNotMatch(text, /win (it )?back|luck next time|double|bigger|more credits|raise|increase|don.t miss|lucky|hurry|quick|chance|try again/i, k + ': ' + text)
})
test('bets are closed once: at the lock, never again as the spin starts', () => { assert.deepEqual(said(cues(game(), 'locked')), ['lock']); assert.deepEqual(cues(game(), 'spinning'), []); assert.deepEqual(cues(game(), 'reveal'), []) })
test('the right words for each result', () => {
  const w = rows => said(cues(game({last: {n: 2, rows}}), 'winnings'))
  assert.deepEqual(w([row('a'), row('b')]), ['house']); assert.deepEqual(w([row('a', {gross: 360, net: 350, single: 350}), row('b')]), ['straight']); assert.deepEqual(w([row('a', {gross: 360, net: 350, single: 350}), row('b', {gross: 36, net: 35, single: 35})]), ['straights'])
  assert.deepEqual(w([row('a', {gross: 10, net: 0})]), [], 'breaking even is not called a win'); assert.deepEqual(w([]), [])
  const s = (players, rows, more) => said(cues(game({players, last: {n: 2, rows}, ...more}), 'standings')), was = [row('a', {was: 1}), row('b', {was: 2})]
  assert.deepEqual(s([{id: 'a', rank: 2}, {id: 'b', rank: 1}], was), ['leader']); assert.deepEqual(s([{id: 'a', rank: 1}, {id: 'b', rank: 1}], was), ['level']); assert.deepEqual(s([{id: 'a', rank: 1}, {id: 'b', rank: 2}], was), [])
  assert.deepEqual(said(cues(game({players: [{id: 'a', rank: 1}, {id: 'b', rank: 1}]}), 'end')), ['joint', 'thanks']); assert.deepEqual(said(cues(game(), 'end')), ['winner', 'thanks'])
})
test('greeting and final spin suit the hour and the match', () => {
  assert.deepEqual([20, 14].map(h => said(cues(game(), 'intro', h))[0]), ['evening', 'welcome']); assert.deepEqual(said(cues(game({match: 2}), 'intro', 20)), ['again'])
  assert.deepEqual([20, 14].map(h => said(cues(game({round: 5}), 'betting', h))[0]), ['finalevening', 'final']); assert.deepEqual(said(cues(game({endNext: true}), 'betting', 14)), ['final'])
  const a = said(cues(game(), 'betting')), take = r => cues(game({round: r}), 'betting')[0].take % LINES.bets.length; assert.deepEqual(a, ['bets']); for (let r = 1; r < 5; r++) assert.notEqual(take(r), take(r + 1), 'never the same take twice running')
})
test('a whole practice match: each moment once, in order, with the number called after the wheel settles', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'setInterval', 'Date']}); const log = [], sound = {say: (k, o) => log.push(['say', k, Date.now() + (o?.delay ?? 0)]), play: n => log.push(['play', n, Date.now()]), number: n => log.push(['number', n, Date.now()]), prepare() {}, quiet() {}, room() {}, mix() {}}
  let g = null; const p = createPractice({bots: 4, opts: {rounds: 3, secs: 20}, linger: true, onRoom: r => { g = r }}), track = createSoundtrack({sound, now: () => p.now(), hour: () => 20}), seen = new Map(); await null
  for (let i = 0; i < 4000 && g?.phase !== 'end'; i++) { t.mock.timers.tick(100); if (g) { track.update(g); if (g.phase === 'spin' && !seen.has(g.spin.id)) seen.set(g.spin.id, {result: g.spin.result, end: Date.now() + g.spin.endAt - p.now()}) } }
  t.mock.timers.tick(100); track.update(g); p.close(); const words = log.filter(x => x[0] !== 'play'), of = k => words.filter(x => x[1] === k).length

  assert.equal(g.phase, 'end'); assert.equal(of('evening'), 1); assert.equal(of('lock'), 3); assert.equal(of('bets'), 2); assert.equal(of('finalevening'), 1); assert.equal(of('winner') + of('joint'), 1); assert.equal(of('thanks'), 1)
  const calls = log.filter(x => x[0] === 'number'); assert.deepEqual(calls.map(x => x[1]), [...seen.values()].map(x => x.result)); calls.forEach((c, i) => assert.ok(c[2] >= [...seen.values()][i].end, 'not before the official end when the picture gave no signal'))
  assert.ok(log.filter(x => x[1] === 'chip').length >= 4); const ticks = log.filter(x => x[1] === 'tick' || x[1] === 'tock').length; assert.ok(ticks >= 5, ticks + ' countdown ticks'); assert.equal(log.filter(x => x[1] === 'reveal').length, 3)
})
test('a TV that arrives late says nothing about moments it missed', () => {
  const log = [], sound = {say: k => log.push(k), play: k => log.push(k), number: n => log.push(n), prepare() {}, quiet() {}, room() {}, mix() {}}, g = E.newRoom(0, true)
  Object.assign(g, {sid: 's', round: 2, phase: 'betting', deadline: 40000, opts: {start: 1000, rounds: 5, secs: 30}, players: [{id: 'a', name: 'A', seen: 0, rank: 1}], bets: {a: {st: 'in', slip: [], stake: 5}}}); let t = 20000
  const track = createSoundtrack({sound, now: () => t}); track.update(g); assert.deepEqual(log, [], 'joined ten seconds in'); assert.equal(since(g, 'betting', t), 10000); t = 30001; track.update(g); assert.deepEqual(log, ['last'])
  g.phase = 'spin'; g.spin = {id: 's/2', result: 7, lockedAt: 30100, startAt: 34300, endAt: 46550}; t = 40000; track.update(g); track.landed(g.spin); track.landed(g.spin); assert.deepEqual(log.slice(1), ['reveal', 7], 'called once however many times it is reported')
})
