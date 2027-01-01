// Small helpers shared by the phone and TV pages.
import {esc, pin, symbols, colour} from './shared.js'
import {silk, cloth} from './silk.js?v=9120'
import {FRACTION, PLACES} from './bets.js'
import {TYPES} from './course/engine.js'
import * as E from './engine.js?v=991'
export const $ = id => document.getElementById(id)
export const cr = n => n.toLocaleString('en-GB')
export const signed = n => n > 0 ? '+' + cr(n) : n < 0 ? '−' + cr(-n) : '0'
export const brief = n => n < 1000 ? String(n) : n < 1e6 ? +(n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'k' : +(n / 1e6).toFixed(1) + 'm'
export const odds = o => o === 'EVS' ? 'Evens' : o
const hcf = (a, b) => b ? hcf(b, a % b) : a
export const placeOdds = o => { const [a, b] = o === 'EVS' ? [1, 1] : o.split('/').map(Number), d = b * FRACTION, k = hcf(a, d); return a === d ? 'Evens' : a / k + '/' + d / k }
export const btn = (a, label, cl = '', more = '') => `<button type="button" data-a="${a}" class="${cl}" ${more}>${label}</button>`
export const title = '<h1>Race <i>Day</i></h1>'
export const named = p => esc(p.name)
export const status = (g, p, t) => p.bot ? 'Computer' : !E.connected(p, t) ? 'Away' : p.id === g.host ? 'Host' : 'Online'
export const summary = g => `${cr(g.opts.start)} credits · ${g.opts.rounds} races · Grade ${g.opts.grade} · ${E.CARDS[g.opts.card]} · about ${E.minutes(g.opts)} min`
export const raceType = g => TYPES[E.typeOf(g.opts, g.round)]
const cap = s => s.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase())
export const raceName = Y => cap(Y.name)
export const kindOf = Y => Y.label + ' · ' + Y.dist + (Y.jumps.length ? ` · ${Y.jumps.length} ${Y.kind === 'hurdle' ? 'hurdles' : 'fences'}` : '')
export const raceLine = g => g.round >= g.opts.rounds ? 'Final race' : `Race ${Math.max(1, g.round)} of ${g.opts.rounds}`
export const rejoin = {paused: ['Game paused', 'The host can resume on their phone.'], tv: ['Waiting for the TV', 'Reopen this room on the big screen to continue.'], away: ['Waiting for players', 'The next race opens when a player with credits is back.']}
let timer
export function say(text) { const el = $('sheet')?.open ? $('alerts') : $('note'); el.textContent = text; el.hidden = false; clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; el.textContent = '' }, 4200) }
export function network(text = '') { const el = $('network'); if (el.textContent !== text) el.textContent = text; el.hidden = !text }
export function modal(html, look = '') { $('sheet').className = look; $('body').innerHTML = html; $('alerts').textContent = ''; if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0 }
export function rules() {
  modal(`<h2>How to play</h2><p>Bet on your phone. Watch the race on the TV. The most credits after the last race wins, and equal leaders share the win.</p>
  <p>Eight runners, a new racecard every time. Tap a horse or its price, choose the bet and set your stake. Then tap Place bet before the clock runs out. Bets that aren’t placed don’t count.</p>
  ${[['Win', 'Your horse finishes first. Paid at its full odds.'], ['Place', `Your horse finishes in the first ${PLACES === 3 ? 'three' : PLACES}. Paid at a fifth of its odds.`], ['Each way', 'Two equal bets: one to win and one to be placed. A stake of 10 costs 20.'], ['Forecast', 'Name the first two in the right order. Hard to land, so it pays the most.'], ['Cash out', 'Tap twice to close your whole slip for the amount shown. Confirm before the final 8% of the race. Pending offers expire at that point. The offer follows where the horses are, how far is left and their prices, and is a little under fair value. It closes near the finish. The host can switch it off.'], ['Grades', 'The host picks the quality of the racing. Grade 1 is full of winners, Grade 5 is full of also-rans. The odds still decide each horse’s chance.']].map(([a, b]) => `<div class="row"><span class="grow">${a}<span>${b}</span></span></div>`).join('')}
  <p>Odds of 5/1 mean 10 credits win 50, and your 10 come back too. Shorter odds mean a better chance. Winnings are rounded down to a whole credit.</p>
  <p>The finishing order is drawn when betting closes. A horse’s chance follows its odds, so any runner can win. Prices reflect the last five simulated runs (latest on the right), distance, going and jumping ability. 1 is a win, P pulled up, F fell and U unseated. A short price is no guarantee. The smaller prices show how the market moved earlier, for interest only.</p>
  <p>If you disconnect, confirmed bets still run and your credits are kept. Rejoin with the same phone, browser and code.</p>
  <p>Credits are fictional, last for one match and have no cash value. Horses, jockeys and trainers are real names, matched where possible. The races, form, prices and results are made up, and nobody named has any link to this game.</p>`)
}
export async function fullscreen() {
  const d = document, el = d.documentElement
  if (d.fullscreenElement || d.webkitFullscreenElement) return (d.exitFullscreen || d.webkitExitFullscreen).call(d)
  const go = el.requestFullscreen || el.webkitRequestFullscreen
  if (go) await go.call(el); else say('Use your browser’s full-screen control.')
}
export {esc, pin, symbols, colour, silk, cloth}
