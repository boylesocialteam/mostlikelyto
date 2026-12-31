// The players' avatars: eight casino characters, drawn for Roulette in the inked style of the cover art.
export const symbols = ['Croupier', 'High Roller', 'Lady Luck', 'Pit Boss', 'Chip', 'Ball', 'Clover', 'Wheel']
export const colour = ['#ff9f8f', '#ffd878', '#8fe6b4', '#a9c8ff', '#fff0c9', '#e7a7ff', '#ffc27a', '#7fe0dc']
const ink = '#1d0f0a', line = `stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`
const p = (d, f, more = line) => `<path d="${d}" fill="${f}" ${more}/>`, flat = (d, f) => p(d, f, ''), o = (x, y, a, b, f, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${more}/>`
const both = s => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`
const thin = (c, w = 1.8) => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
const eye = (x, y, r = 2.6) => o(x, y, r, r * 1.2, ink) + o(x + .8, y - 1.1, .9, .9, '#fff')
const cheeks = (c, x = 22.5, y = 39) => both(o(x, y, 2.8, 1.9, c))
const smile = (y = 41) => p(`M26 ${y}Q32 ${y + 6.5} 38 ${y}Z`, '#fff')
const bow = (c, y = 55) => p(`M32 ${y}L24.5 ${y - 4}V${y + 4}ZM32 ${y}L39.5 ${y - 4}V${y + 4}Z`, c) + o(32, y, 2, 2.2, c, line)
// ---- people: shoulders, neck, ears and face, then whatever makes them who they are
const person = (skin, shade, coat, face, hair = '') => p('M5 66Q8 51 23 48.5L41 48.5Q56 51 59 66Z', coat) + hair + p('M26 44H38V51Q32 56 26 51Z', shade) + both(p('M18.6 31Q14 30.5 14.5 35Q15.5 39.5 19.5 38.5Z', skin)) + p('M18 26Q18 15 32 15Q46 15 46 26V35Q45 49 32 50.5Q19 49 18 35Z', skin) + face
// A ring of n equal blocks between two radii.
const at = (r, a) => `${(32 + r * Math.sin(a)).toFixed(2)} ${(32 - r * Math.cos(a)).toFixed(2)}`
const blocks = (n, inner, outer, fill, share = 1) => Array.from({length: n}, (_, i) => { const a = (i - share / 2) * Math.PI * 2 / n, b = (i + share / 2) * Math.PI * 2 / n; return fill(i) ? flat(`M${at(inner, a)}L${at(outer, a)}A${outer} ${outer} 0 0 1 ${at(outer, b)}L${at(inner, b)}A${inner} ${inner} 0 0 0 ${at(inner, a)}Z`, fill(i)) : '' }).join('')

const draw = [
  // Croupier: hair up, waistcoat pressed, ready to spin
  person('#f6c7a0', '#dfa071', '#fffaf0', cheeks('#f09a78') + both(eye(25, 33) + p('M21.5 28Q24.5 26 27.5 27.4', 'none', thin('#4a2314', 2)) + p('M21 31.2L18.8 29.8', 'none', thin(ink))) + p('M26.5 41.5Q32 47 37.500 41.5Q32 43 26.5 41.5Z', '#d5283c') +
    p('M17 29Q15 12 32 11.5Q49 12 47 29Q44 21 35 19.5Q24 20 17 29Z', '#5b2a17') + p('M24 16.5Q29 14 35 14.5', 'none', thin('#a4552c')), o(32, 8.500, 8, 6.5, '#5b2a17', line) + p('M28 6.5Q31 4.500 35 6', 'none', thin('#a4552c'))) +
    both(p('M5 66Q7 54 20 49.5L31 66Z', '#1b1b22')) + bow('#d5283c'),
  // High Roller: gold shades and a gold chain
  person('#c98455', '#a9683c', '#6d35a3', p('M27 42.5Q33.500 46.5 38 41', 'none') + p('M18 30H46', 'none') + both(p('M20.5 29H30.5Q30.5 37.5 25.500 37.5Q20 37.5 20.5 29Z', '#f0b43c')) + both(flat('M22.8 31H26L24 35.4Q22.6 34 22.8 31Z', '#fff3c4')) +
    p('M17 27Q13 9 30 8Q50 4.5 47.5 27Q45.5 19 38.5 18.5Q27 21.5 21 18.5Q18 21.5 17 27Z', '#1b1b22') + p('M23 13.5Q31 9.5 41 12.5', 'none', thin('#5d5d70', 2))) +
    p('M23 49.5L32 64L41 49.5', '#fff6de') + p('M24.5 51.5Q32 65 39.5 51.5', 'none', thin(ink, 5)) + p('M24.5 51.5Q32 65 39.5 51.5', 'none', thin('#ffd34d', 2.6)) + o(32, 59.6, 3.6, 3.6, '#ffd34d', line),
  // Lady Luck: red waves, emerald band, a feather for good measure
  person('#8f5636', '#73422a', '#0f7a4d', cheeks('#b4623f') + both(eye(25, 33) + p('M21 31L18.9 29.3', 'none', thin(ink))) + p('M26.5 41.5Q29.5 39.8 32 41Q34.5 39.8 37.5 41.5Q32 47 26.5 41.5Z', '#f2394f') + both(o(16.8, 43, 2.2, 3, '#ffd34d', line)) +
    p('M41 15Q43 2 55 .8Q57 11 45.5 20Z', '#fff') + p('M44.5 16Q48 8 53 4', 'none', thin('#0f7a4d')) + p('M17 28Q13 11 32 10.500Q51 11 47 28Q44 19 32 21.5Q21 23 17 28Z', '#e0482f') + p('M15.8 23.5Q31 11.500 48.2 23.5L47.8 28Q32 16.500 16.2 28Z', '#23b873') + p('M42 15.500L46.5 20L42 24.5L37.5 20Z', '#ffd34d'),
    p('M17 22Q5 34 11 45Q8 52 16 56H48Q56 52 53 45Q59 34 47 22Z', '#c93a24') + both(p('M13 34Q11.500 40 14.500 45', 'none', thin('#ff8a62'))) ),
  // Pit Boss: sees everything
  person('#e9a877', '#cc8452', '#26262f', both(eye(25, 33.500, 2.1) + p('M20 27.5L28.5 30', 'none', thin(ink, 3))) + p('M18.6 35Q19 49 32 51.5Q45 49 45.4 35Q43 40.500 38.5 39Q32 36.500 25.5 39Q21 40.500 18.6 35Z', '#4b2a1c') + p('M27.5 44Q32 42 36.5 44', 'none', thin('#f3c49a', 2)) + p('M23.500 19.500Q27 17.5 31 17.8', 'none', thin('#ffe0bd', 2.4)) +
    p('M47.5 37Q53 41 50 48Q48.500 52 51.500 55', 'none', thin(ink, 3.8)) + p('M47.500 37Q53 41 50 48Q48.500 52 51.500 55', 'none', thin('#fff6de', 1.6)) + o(47.4, 35.4, 2.6, 3, '#fff6de', line)) + p('M23.5 50L32 65L40.5 50', '#fff') + p('M29.800 55H34.2L35.8 66H28.2Z', '#c4263a'),
  // Chip: fresh from the rack
  o(32, 35.5, 26, 26, '#7d1226', line) + o(32, 32, 26, 26, '#d5283c', line) + blocks(8, 18.500, 24.8, () => '#fff6de', .42) + o(32, 32, 18, 18, '#fff6de', line) + o(32, 32, 14.900, 14.900, 'none', `stroke="#d5283c" stroke-width="1.5" stroke-dasharray="2.600 2.200"`) + cheeks('#ffaf9d', 22.8, 35.5) + both(eye(26, 30, 2.900)) + smile(35.5),
  // Ball: ivory, polished and very pleased with where it landed
  p('M-4 50Q32 70 68 50V70H-4Z', '#a4552c') + p('M-2 56Q32 74 66 56', 'none', thin('#ffd34d', 2.4)) + both(p('M4 22H9.500M2 31H7M4.500 40H9', 'none', thin('#fff', 2.6))) + o(32, 32, 22.5, 22.5, '#fffaf0', line) + flat('M13 40Q22 52 37 49Q49 45 51.5 32Q55 47 43 51.8Q23 58 13 40Z', '#dccba9') + p('M17.500 25Q21 17 29 14.800', 'none', thin('#fff', 3.6)) + cheeks('#ffb09b', 20.500, 38) + both(eye(25, 31.500, 3.2)) + p('M24.500 39Q32 49 39.500 39Z', '#c4263a') + flat('M29 43.500Q32 41.500 35 43.500Q32 45.800 29 43.500Z', '#ff9a8a'),
  // Clover: four leaves, no worries
  p('M33 42Q35 56 45 62', 'none', thin(ink, 7)) + p('M33 42Q35 56 45 62', 'none', thin('#1f9a57', 3)) + [0, 90, 180, 270].map(a => `<g transform="rotate(${a + 45} 32 30)">${p('M32 31Q17 21 20.500 9Q25 .5 32 7Q39 .5 43.500 9Q47 21 32 31Z', '#2fbf6d')}${p('M32 26V13', 'none', thin('#8ff0b0', 2))}</g>`).join('') + o(32, 30, 13.500, 13, '#2fbf6d', line) + flat('M21.500 24.500Q32 15.500 42.500 24.500Q32 20.500 21.500 24.500Z', '#8ff0b0') + cheeks('#ff9f7a', 23.500, 33.500) + both(eye(27, 29, 2.500)) + smile(33.500),
  // Wheel: round and round, never dizzy
  o(32, 32, 27.5, 27.5, '#a4552c', line) + p('M10.500 24Q14.500 13 25 9', 'none', thin('#e39a5f', 2.4)) + o(32, 32, 22.500, 22.500, '#ffd34d', line) + blocks(16, 14.500, 21.200, i => i === 2 ? '#1fa463' : i % 2 ? '#1b1b22' : '#d5283c') + Array.from({length: 16}, (_, i) => p(`M${at(14, (i + .5) * Math.PI / 8)}L${at(21.300, (i + .5) * Math.PI / 8)}`, 'none', thin('#ffe9ae', .9))).join('') + o(32, 32, 14.500, 14.500, '#0f7a4d', line) + cheeks('#ff9f7a', 24, 35.500) + both(eye(27, 30, 2.600)) + smile(35) + o(44.800, 17.800, 4, 4, '#fffaf0', line) + o(43.700, 16.600, 1.2, 1.2, '#fff')
]
export const portraits = draw.map((art, i) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M0 0H64V64H0Z" fill="${colour[i]}"/><path d="M0 64L64 0V64Z" fill="#fff" opacity=".2"/><g transform="translate(3.2 4.4) scale(.9)">${art}</g><circle cx="32" cy="32" r="30.4" fill="none" stroke="${ink}" stroke-width="3.2"/></svg>`)
