// Game Night Roulette 9.2: real-time 3D wheel. Same window.RouletteTV interface as 9.1.2.
// It presents a result it is given. It never chooses one and never touches credits.
import {WebGLRenderer, PerspectiveCamera, ACESFilmicToneMapping, PCFShadowMap, Object3D, Vector3} from '../vendor/three.js'
import {TAU, STEP, ORDER, BALL, POCKET} from './shape.js'
import {DURATION, prepare, rotorAt, rotorSpeed, ballAt, ballSpeed, wrap} from './physics.js'
import {FOV, resting, direct, sequenceOf, eye, project} from './camera.js'
import {buildWheel, live} from './model.js'
import {createSound} from '../audio/engine.js'

const $ = id => document.getElementById(id), {sin, cos, min, max, abs, PI} = Math
const clamp = x => min(1, max(0, x)), S = x => { x = clamp(x); return x * x * (3 - 2 * x) }, lerp = (a, b, k) => a + (b - a) * k
const query = new URLSearchParams(window.ROULETTE_QUERY ?? location.search), embedded = query.has('tv'), managed = embedded && query.get('controls') === '0'
const reduced = matchMedia?.('(prefers-reduced-motion: reduce)').matches
const colourOf = i => i === 0 ? 'GREEN' : i % 2 ? 'RED' : 'BLACK', paint = i => i === 0 ? '#00804f' : i % 2 ? '#b81524' : '#0f1114'
const IDLE = .085
// On its own the wheel has its own sound desk. On the TV page it reports to the page's desk instead, which outlives this frame.
let sound = createSound(), host = null

// ---- Renderer and quality. Starts sharp, then steps down only if this device cannot keep up.
const canvas = $('scene')
const renderer = new WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false})
renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
const LEVELS = [{px: 2, w: 2560}, {px: 1.5, w: 1920}, {px: 1, w: 1600}, {px: .8, w: 1280}]
let level = clamp(+(query.get('quality') ?? 0) / 3) * 3 | 0
const wheel = buildWheel(renderer, {size: level > 1 ? 512 : 1024, shadow: level > 1 ? 1024 : 2048})
const {scene, rotor, halo, ball, trail, GHOSTS, ivory} = wheel
const camera = new PerspectiveCamera(FOV, 1, .5, 80)
let aspect = 1
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, q = LEVELS[level]
  renderer.setPixelRatio(min(devicePixelRatio || 1, q.px, max(.5, q.w / w))); renderer.setSize(w, h, false)
  aspect = camera.aspect = w / h; camera.updateProjectionMatrix()
}
resize(); addEventListener('resize', resize)

// ---- Camera. The moves live in camera.js. Between spins the picture drifts towards the current composition.
let view = null, drift = null, stageName = null
function aim(s) {
  view = s; const [x, y, z] = eye(s); camera.position.set(x, y, z); camera.lookAt(s.x, s.y, s.z)
  camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = -2 * s.side; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
// A critically damped glide: starts and stops softly from wherever the picture is.
function glide(goal, dt) {
  if (!view || !dt) return aim(view ?? goal)
  goal = {...goal, az: view.az + wrap(goal.az - view.az)}; drift ??= {}
  const w = 1.55, next = {}, n = max(1, Math.ceil(dt / .02)), h = dt / n
  for (const k in goal) { let p = view[k], v = drift[k] ?? 0; for (let i = 0; i < n; i++) { v += (w * w * (goal[k] - p) - 2 * w * v) * h; p += v * h } next[k] = p; drift[k] = v }
  aim(next)
}

// ---- State
const recent = [], seen = new Set()
let round = null, settled = false, base = 0, epoch = performance.now(), pocketNow = 0, held = 1, heldGoal = 1, last = -1, fade
const idleAt = now => base + IDLE * max(0, (now - epoch) / 1000)

const crown = i => { halo.visible = live.lit.value > .01 && i >= 0; halo.rotation.y = -i * STEP }
const probe = new Object3D(), place = new Vector3()
function setBall(b, alpha = 1) { ball.position.set(b.r * cos(b.a), b.y, b.r * sin(b.a)); ball.visible = alpha > .01; ivory.opacity = alpha; ivory.depthWrite = alpha > .6; ball.castShadow = alpha > .5; alpha > .35 ? live.ball.value.copy(ball.position) : live.ball.value.set(0, -9, 0) }
function setTrail(r, t, amount) {
  // A film-style half-frame exposure: the ball is averaged along the arc it covers.
  trail.visible = amount > .01; if (!trail.visible) return
  const open = .85 / 60, arc = ballSpeed(r, t) * 4.41 * open, cover = max(1, GHOSTS * 2 * BALL / (2 * BALL + arc))
  trail.material.opacity = (1 - (1 - .82) ** (1 / cover)) * amount
  for (let i = 0; i < GHOSTS; i++) { const b = ballAt(r, max(0, t - open * i / (GHOSTS - 1))); probe.position.set(b.r * cos(b.a), b.y, b.r * sin(b.a)); probe.updateMatrix(); trail.setMatrixAt(i, probe.matrix) }
  trail.instanceMatrix.needsUpdate = true
}
function drawRound(r, t, sec) {
  rotor.rotation.y = -rotorAt(r, t)
  const b = ballAt(r, t), speed = ballSpeed(r, t), smear = speed * b.r / 60 / (2 * BALL), blur = reduced ? 0 : S((smear - .32) / .5), arrive = S(t / .35)
  setBall(b, (1 - blur) * arrive); setTrail(r, t, blur * arrive); if (blur > .5 && arrive > .5) live.ball.value.set(b.r * cos(b.a), b.y + .06, b.r * sin(b.a))
  live.hot.value = r.index; live.lit.value = S((t - r.settle - .12) / .55) * .92
  crown(r.index); drift = null; aim(direct(r, t, sec, aspect, r.camera))
}
function drawIdle(now, sec) {
  const turn = idleAt(now); rotor.rotation.y = -turn; pocketNow = turn + (recent[0] ?? 0) * STEP
  const dt = min(.1, max(0, (now - idleLast) / 1000)), ease = k => 1 - Math.exp(-dt * k); idleLast = now
  held += (heldGoal - held) * ease(5.6); if (abs(heldGoal - held) < .004) held = heldGoal
  const rest = lastRest ?? {r: 2.6, a: 0, y: POCKET.floor + BALL + .003}
  setBall({r: rest.r, a: pocketNow + rest.a, y: rest.y + 1.5 * (1 - held) ** 2}, held); trail.visible = false
  live.hot.value = recent[0] ?? -1; const age = (now - epoch) / 1000
  const goal = settled ? .92 - .3 * S((age - 3) / 3) : 0; live.lit.value += (goal - live.lit.value) * ease(3.7); crown(live.hot.value)
  const name = settled ? (stageName === 'bets' || stageName === null ? (age < 2.2 ? 'reveal' : 'board') : stageName) : stageName ?? 'bets'
  glide(resting(name, sec, aspect, settled ? pocketNow : null), dt)
}
let lastRest = null, idleLast = 0

// ---- Overlay: identical wording and layout to 9.1.2
function badge(value) {
  const label = String(value), g = $('digits').getContext('2d'); $('number').setAttribute('aria-label', label)
  g.clearRect(0, 0, 640, 640); g.font = '400px "Times New Roman", Times, serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  const m = g.measureText(label), l = m.actualBoundingBoxLeft ?? 0, r = m.actualBoundingBoxRight ?? m.width, a = m.actualBoundingBoxAscent ?? 234, d = m.actualBoundingBoxDescent ?? 0
  const k = min(1, 478 / (l + r), 332 / (a + d)); g.save(); g.translate(320, 320); g.scale(k, k); g.fillStyle = '#fff4d6'; g.fillText(label, (l - r) / 2, (a - d) / 2); g.restore()
}
function renderHistory() {
  $('history').replaceChildren(...recent.map(i => { const b = document.createElement('b'); b.style.background = paint(i); b.textContent = ORDER[i]; return b })); $('past').hidden = !recent.length
}
function cancelFade() { clearTimeout(fade); $('win').classList.remove('leaving') }

function spin({id, result, startAt = Date.now()} = {}) {
  if (!Number.isInteger(result) || result < 0 || result > 36 || typeof id !== 'string' || !id || seen.has(id) || round || !Number.isFinite(startAt)) return false
  const now = performance.now(), start = now + startAt - Date.now()
  seen.add(id); round = {...prepare(id, result, idleAt(start)), start, camera: view ?? resting('bets', 0, aspect, null), sequence: sequenceOf(id)}
  if (!host && now - start < 500) sound.say('lock', {take: seen.size})
  sound.prepare('n' + result); cancelFade(); last = (now - start) / 1000 - .05; settled = false
  $('win').hidden = $('spin').hidden = true; $('status').hidden = managed; document.body.classList.add('active'); return true
}
// The number appears over the close-up, once the ball has visibly come to rest.
function reveal(r) {
  r.shown = true; badge(r.result); $('number').style.background = paint(r.index); $('colour').textContent = colourOf(r.index)
  $('facts').textContent = r.result ? (r.result % 2 ? 'ODD' : 'EVEN') + '  ·  ' + (r.result <= 18 ? 'LOW' : 'HIGH') : ''
  $('win').dataset.colour = colourOf(r.index).toLowerCase(); $('win').hidden = false; $('status').hidden = true
  const late = performance.now() - r.start > DURATION * 1000 + 800
  if (host) host({id: r.id, result: r.result}); else if (!late) { sound.play('reveal', {gain: .15}); sound.number(r.result, {take: seen.size, delay: 380}) }
}
function finish(r, now) {
  base = rotorAt(r, DURATION); epoch = r.start + DURATION * 1000; round = null; lastRest = r.rest; held = heldGoal = 1; settled = true
  recent.unshift(r.index); recent.length = min(recent.length, 6); renderHistory()
  if (!r.shown) reveal(r)
  $('past').hidden = false; $('spin').hidden = embedded; $('status').hidden = true; document.body.classList.remove('active')
  window.dispatchEvent(new CustomEvent('roulette:complete', {detail: {id: r.id, result: r.result}}))
}
function setHistory(values) {
  if (round || !Array.isArray(values) || !values.every(n => Number.isInteger(n) && n >= 0 && n <= 36)) return false
  const next = values.slice(0, 6).map(n => ORDER.indexOf(n))
  recent.splice(0, recent.length, ...next); renderHistory(); return true
}
function clearResult() {
  if (round) return false
  settled = false
  heldGoal = 0 // The dealer collects the ball while bets are placed.
  if (!$('win').hidden && !$('win').classList.contains('leaving')) { $('win').classList.add('leaving'); fade = setTimeout(() => { $('win').hidden = true; cancelFade() }, 300) }
  return true
}
function reset() {
  cancelFade(); round = null; settled = false; seen.clear(); base = 0; epoch = performance.now(); last = -1; stageName = null; held = heldGoal = 1; lastRest = null
  setHistory([]); $('win').hidden = $('status').hidden = true; $('spin').hidden = embedded; document.body.classList.remove('active'); sound.mix({on: false}); sound.quiet()
}
function announce(cue) { const key = {'place-bets': 'bets', 'last-call': 'last', 'no-more-bets': 'lock'}[cue]; return !!key && sound.say(key) }
// Hands the wheel's sounds to the page. landed is called once, when the ball has settled in the picture.
function useSound(desk, landed) { sound = desk; host = landed }

// ---- Frame loop with a gentle quality governor
let lost = false, slow = 0, count = 0, clock = 0, mark = 0, warm = 1, average = 16
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; setTimeout(() => { if (lost) give('context lost') }, 2500) })
canvas.addEventListener('webglcontextrestored', () => { lost = false })
function give(reason) { window.RouletteUnsupported = reason; window.dispatchEvent(new CustomEvent('roulette:unsupported', {detail: reason})) }
const pinned = query.has('pin')
// Every second and a half: sharp enough? If not, lower the resolution. If still not, hand over to the classic wheel.
function govern(now) {
  const dt = now - clock; clock = now
  if (pinned || document.hidden || dt > 2000 || dt <= 0) { mark = now; count = 0; return }
  if (++count < 3 || now - mark < 1500) return
  average = (now - mark) / count; mark = now; count = 0
  if (warm-- > 0) return // Ignore start-up, when shaders are still compiling.
  if (settled || round && now - round.start > 5000) return // Never change anything during the fall or the result.
  if (average > 140) return give('too slow')
  slow = average > 21 ? slow + 1 : max(0, slow - 1)
  if (slow < 2) return
  slow = 0
  if (level < LEVELS.length - 1) { level++; resize() }
  else if (average > 60) give('too slow')
}
function frame(now) {
  requestAnimationFrame(frame); if (lost) return
  govern(now); const sec = now / 1000
  if (round) {
    const r = round, t = (now - r.start) / 1000
    if (t >= DURATION) { sound.mix({on: false}); finish(r, now); drawIdle(now, sec) }
    else if (t >= 0) {
      drawRound(r, t, sec)
      // Knocks are sent a moment ahead with their exact time, so they land with the picture on any screen.
      const ahead = t + .09, b = ballAt(r, t), side = p => project(view, aspect, [p.r * cos(p.a), p.y, p.r * sin(p.a)])
      for (const h of r.hits) if (h.t > last && h.t <= ahead && t - h.t < .14) sound.contact(h, {delay: h.t - t, pan: .6 * side(ballAt(r, h.t))[0]})
      if (!r.shown && t > r.settle + .55) reveal(r)
      const [x, , far] = side(b); sound.mix({on: true, t, rotor: rotorSpeed(r.p, t), ball: ballSpeed(r, t), pan: x, near: clamp(.5 + (view.dist - far) / 10), track: t < r.inRing ? 1 : 0}); last = ahead
    } else drawIdle(now, sec)
  } else drawIdle(now, sec)
  renderer.render(scene, camera)
}
addEventListener('visibilitychange', () => { if (document.hidden) { sound.mix({on: false}); sound.quiet() } })

// ---- Controls, for standalone use and phone practice
if (managed) document.querySelector('nav').hidden = true
$('dealer').setAttribute('aria-pressed', String(sound.dealer()))
const mute = () => $('waves').setAttribute('d', sound.toggle() ? 'M16 9L22 15M22 9L16 15' : 'M16 8Q20 12 16 16M19 5Q26 12 19 19')
const dealer = () => { sound.unlock(); sound.toggleDealer(); $('dealer').setAttribute('aria-pressed', String(sound.dealer())) }
$('audio').onclick = mute; $('dealer').onclick = dealer
$('full').onclick = async () => { sound.unlock(); try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen() } catch {} }
function manual() { if (embedded || round) return; sound.unlock(); const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 222); heldGoal = held = 0; spin({id: 'local-' + Date.now(), result: b[0] % 37}) }
$('spin').onclick = manual; $('spin').hidden = embedded
addEventListener('keydown', e => { if (managed || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyD') dealer(); else if (e.code === 'Space') { e.preventDefault(); manual() } else if (e.code === 'KeyF') $('full').click(); else if (e.code === 'KeyM') mute() })

if (query.has('inspect')) window.wheelInspect = {prepare, ballAt, rotorAt, renderer, scene, camera, wheel, live,
  // Draws one moment of a spin without running it. For screenshots and geometry tests.
  still(id, result, t) { const r = {...prepare(id, result, 0), camera: resting('bets', 0, aspect, null), sequence: sequenceOf(id)}; drawRound(r, t, 0); renderer.render(scene, camera); return {settle: r.settle, inRing: r.inRing, t0: r.t0} },
  view(az, el, dist, x = 0, y = 0, z = 0) { trail.visible = false; aim({az: az * PI / 180, el: el * PI / 180, dist, x, y, z, side: 0}); renderer.render(scene, camera) }}
// The TV page says what it is showing, so the camera can make room for it.
function stage(name) { if (stageName === name) return; stageName = name; document.body.dataset.stage = name }
window.RouletteTV = {spin, stage, unlockAudio: () => sound.unlock(), durationMs: DURATION * 1000, reset, clearResult, setHistory, audioState: () => sound.state(), announce, useSound,
  toggleSound: mute, toggleDealer: dealer, dealerState: () => sound.dealer(), version: '9.2', health: () => ({frame: average, level, size: [canvas.width, canvas.height], calls: renderer.info.render.calls, triangles: renderer.info.render.triangles})}
window.RouletteUnsupported = ''
if (!query.has('inspect')) requestAnimationFrame(frame)
