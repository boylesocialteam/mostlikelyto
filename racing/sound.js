// The TV's sound settings, and the few sounds made by the page itself. The race, crowd and commentator belong to the 3D scene.
// Browsers only allow sound after a tap or key press, so nothing starts until unlock() runs inside one.
import {make} from './foley.js'
const KEY = 'gr10sound', clamp = x => Math.min(1, Math.max(0, x)), curve = v => v ** 1.7
export const DEFAULTS = {master: .8, race: .8, voice: 1, effects: .7, caller: true}
const stored = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}, out = {...DEFAULTS}; for (const k in out) if (typeof s[k] === typeof out[k]) out[k] = k === 'caller' ? s[k] : clamp(s[k]); return out } catch { return {...DEFAULTS} } }
export function createSound({scene = () => null} = {}) {
  let ctx = null, muted = false, set = stored(), out, made = new Map(), sent = ''
  const state = () => muted ? 'muted' : ctx?.state === 'running' ? 'on' : 'locked'
  // The scene is told the same levels, whenever it is ready to listen.
  function sync() {
    if (out) out.gain.setTargetAtTime(muted || document.hidden ? 0 : curve(set.master) * curve(set.effects), ctx.currentTime, .02)
    const tv = scene(); if (!tv?.mix) return
    const key = JSON.stringify([set, muted, state()]) + tv.audioState()
    if (key === sent) return
    if (ctx && tv.audioState() === 'locked') tv.unlockAudio()
    tv.mix({master: curve(set.master), race: curve(set.race), voice: curve(set.voice), muted, comment: set.caller}); sent = key
  }
  return {
    state, sync, settings: () => ({...set}),
    async unlock() { try { ctx ??= new AudioContext(); if (!out) { out = ctx.createGain(); out.connect(ctx.destination) } scene()?.unlockAudio?.(); await ctx.resume() } catch {} sent = ''; sync() },
    toggle() { muted = !muted; sync() },
    change(v) { set = {...set, ...v}; try { localStorage.setItem(KEY, JSON.stringify(set)) } catch {} sync() },
    fresh() { sent = '' },
    play(name, {gain = .5, pan = 0, delay = 0} = {}) {
      if (state() !== 'on') return
      if (name === 'ticket') name += Math.floor(Math.random() * 2)
      let b = made.get(name); if (!b) { const d = make(name, ctx.sampleRate).data; b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); made.set(name, b) }
      const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = b; g.gain.value = gain; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(ctx.currentTime + delay / 1000)
    },
    close() { ctx?.close().catch(() => {}); ctx = null; out = null }
  }
}
// What the page plays as the room moves on. The same ticket sound is used whatever anyone stakes.
export function cues(g, s) {
  const rows = g.last?.rows ?? [], paid = rows.filter(r => r.gross > 0).length
  if (s === 'locked') return [['bell', {gain: .16}]]
  if (s === 'winnings') return Array.from({length: Math.min(3, paid)}, (_, i) => ['payout', {gain: .5 - .1 * i, pan: [-.35, .1, -.1][i], delay: 1500 + i * 420}])
  if (s === 'standings') return [['slide', {gain: .22, delay: 1150}]]
  if (s === 'end') return [['winner', {gain: .24}], ['applause', {gain: .5, delay: 900}]]
  return []
}
