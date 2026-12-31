// Small helpers shared by the phone and TV pages.
import {esc, pin, symbols, colour} from './shared.js'
import {colourOf} from './table.js'
import * as E from './engine.js'
export const $ = id => document.getElementById(id)
export const cr = n => n.toLocaleString('en-GB')
export const signed = n => n > 0 ? '+' + cr(n) : n < 0 ? '−' + cr(-n) : '0'
export const brief = n => n < 1000 ? String(n) : n < 1e6 ? +(n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'k' : +(n / 1e6).toFixed(1) + 'm'
export const num = n => `<span class="num ${colourOf(n)}">${n}</span>`
export const ball = n => `<div class="ball ${colourOf(n)}">${n}</div>`
export const describe = n => n === 0 ? 'Green' : (colourOf(n) === 'red' ? 'Red' : 'Black') + ' · ' + (n % 2 ? 'Odd' : 'Even') + ' · ' + (n < 19 ? 'Low' : 'High')
export const btn = (a, label, cl = '', more = '') => `<button type="button" data-a="${a}" class="${cl}" ${more}>${label}</button>`
export const title = '<h1>Rou<i>lette</i></h1>'
export const named = p => esc(p.name)
export const status = (g, p, t) => p.bot ? 'Computer' : !E.connected(p, t) ? 'Away' : p.id === g.host ? 'Host' : 'Online'
export const summary = g => `${cr(g.opts.start)} credits · ${g.opts.rounds} rounds · ${g.opts.secs}s to bet`
export const roundLine = g => g.round >= g.opts.rounds ? 'Final round' : `Round ${Math.max(1, g.round)} of ${g.opts.rounds}`
export const rejoin = {paused: ['Game paused', 'The host can resume on their phone.'], tv: ['Waiting for the TV', 'Reopen this room on the big screen to continue.'], away: ['Waiting for players', 'The next round opens when a player with credits is back.']}
let timer
export function say(text) { const el = $('sheet')?.open ? $('alerts') : $('note'); el.textContent = text; el.hidden = false; clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; el.textContent = '' }, 4200) }
export function network(text = '') { const el = $('network'); if (el.textContent !== text) el.textContent = text; el.hidden = !text }
export function modal(html) { $('body').innerHTML = html; $('alerts').textContent = ''; if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0 }
export function rules() {
  modal(`<h2>How to play</h2><p>Bet on your phone. Watch the wheel on the TV. The most credits after the last round wins, and equal leaders share the win.</p>
  <p>Pick a chip, then tap the table or drag the chip on. Tap a line between two numbers for a split, where four meet for a corner, or the outside edge of a row for a street or six line. Hold to see what a spot covers, slide to change it and lift to place your chip. Quick shows the simple bets as big buttons and uses the same slip. Tap Confirm before the clock runs out. Unconfirmed chips are not played.</p>
  <h3>Total returned on a winning credit</h3>
  ${[['Straight up, including 0', 36], ['Split', 18], ['Street or trio', 12], ['Corner or first four', 9], ['Six line', 6], ['Dozen or column', 3], ['Red, black, odd, even, low, high', 2]].map(([a, b]) => `<div class="row"><span class="grow">${a}</span><b>${b}</b></div>`).join('')}
  <p>Returns include your stake. Zero loses every outside bet. You can change confirmed bets until betting closes.</p>
  <p>If you disconnect, confirmed bets still play and your credits are kept. Rejoin with the same phone, browser and code.</p>
  <p>Credits are fictional, last for one match and have no cash value.</p>`)
}
export async function fullscreen() {
  const d = document, el = d.documentElement
  if (d.fullscreenElement || d.webkitFullscreenElement) return (d.exitFullscreen || d.webkitExitFullscreen).call(d)
  const go = el.requestFullscreen || el.webkitRequestFullscreen
  if (go) await go.call(el); else say('Use your browser’s full-screen control.')
}
export {esc, pin, symbols, colour}
