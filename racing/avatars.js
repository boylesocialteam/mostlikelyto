// The players' avatars: eight racing characters, drawn for Race Day in the inked style of the cover art.
export const symbols = ['Racehorse', 'Jockey', 'Grey', 'Bookie', 'Shetland', 'Racegoer', 'Trainer', 'Owner']
export const colour = ['#ffd166', '#8fd0ff', '#ff9aa8', '#9ff0b4', '#d9b8ff', '#ffe9a6', '#ffb27a', '#8ce8df']
const ink = '#121a3a', line = `stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`
const p = (d, f, more = line) => `<path d="${d}" fill="${f}" ${more}/>`, flat = (d, f) => p(d, f, ''), o = (x, y, a, b, f, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${more}/>`
const both = s => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`
const eye = (x, y, r = 2.6) => o(x, y, r, r * 1.2, ink) + o(x + .8, y - 1.1, .9, .9, '#fff')

// ---- horses, looking straight at you
function horse(coat, dark, {blaze = '', muzzle = dark, mane = ink, tack = '#f2b51d', extra = '', over = ''} = {}) {
  return p('M14 66Q15 47 23 40L41 40Q49 47 50 66Z', coat) + both(p('M22.5 21Q14.5 13 18 4.5Q26 7 29 16Z', coat) + flat('M21.3 16.5Q18.6 12 19.6 8.3Q23.6 10.6 25.4 15Z', dark)) +
    p('M20.5 19Q32 11.5 43.5 19Q47.5 28 43.2 38Q45 48 41.3 54Q32 60.5 22.7 54Q19 48 20.8 38Q16.5 28 20.5 19Z', coat) + extra + blaze + flat('M21.3 45Q32 40.5 42.7 45Q43.4 50 41 53.3Q32 59.3 23 53.3Q20.6 50 21.3 45Z', muzzle) +
    both(eye(23.4, 29.5) + o(28, 50, 1.7, 2.3, ink)) + p('M28.5 54.8Q32 56.6 35.5 54.8', 'none') + p('M19.3 24.5Q32 18.5 44.7 24.5M20.6 41.5Q32 36.5 43.4 41.5M20 25L21 41M44 25L43 41', 'none', `stroke="${tack}" stroke-width="2.6" stroke-linecap="round"`) +
    (over || p('M27 13.5Q32 9.5 37.5 13Q38 21 33.5 27Q33 22 31 20.5Q30.5 24 28 25.5Q26.5 19 27 13.5Z', mane))
}
// ---- people: shoulders, neck, ears and face, then whatever makes them who they are
const person = (skin, shade, coat, face, hair = '') => p('M5 66Q8 51 23 48.5L41 48.5Q56 51 59 66Z', coat) + hair + p('M26 44H38V51Q32 56 26 51Z', shade) + both(p('M18.6 31Q14 30.5 14.5 35Q15.5 39.5 19.5 38.5Z', skin)) + p('M18 26Q18 15 32 15Q46 15 46 26V35Q45 49 32 50.5Q19 49 18 35Z', skin) + face
const cheeks = c => both(o(22.5, 39, 2.8, 1.9, c))
const smile = (y = 41) => p(`M26 ${y}Q32 ${y + 6.5} 38 ${y}Z`, '#fff')

const draw = [
  // Racehorse: a bright chestnut with a white blaze
  horse('#c9622a', '#7d3414', {blaze: flat('M30 20H34Q36.5 33 37 46Q32 49 27 46Q27.5 33 30 20Z', '#fff'), muzzle: '#8d4120', mane: '#26315f'}),
  // Jockey: goggles down, silks on
  person('#f3b98c', '#dc9668', '#e0112f', p('M26.5 43.5Q32 46.5 37.5 43.5', 'none') + flat('M17 31.5Q32 27 47 31.5V34Q32 30 17 34Z', ink) + p('M20 29.5Q32 26 44 29.5Q45.5 38 38 38.5Q33.5 38 32 35Q30.5 38 26 38.5Q18.5 38 20 29.5Z', '#37c3ee') + flat('M23 31Q26 29.8 29 29.8L25.5 36Q22.5 35 23 31Z', '#ffffffa8') +
    p('M15.5 27Q14.5 6.5 32 6.5Q49.5 6.5 48.5 27Q32 20.5 15.5 27Z', '#e0112f') + flat('M32 7.7Q24.5 8.5 23 23.3Q27.5 22.2 32 22.2Z', '#fff') + flat('M32 7.7Q43 8 47.2 24.8Q44 23.4 41 23.2Q39.5 11 32 7.7Z', '#fff') + p('M14 27.5Q32 18.5 50 27.5Q51 30.5 48 30.8Q32 23.5 16 30.8Q13 30.5 14 27.5Z', '#a30c22') + p('M18 37Q20 48 32 51.5Q44 48 46 37', 'none')) + flat('M27 53L32 58L37 53L34.5 66H29.5Z', '#fff'),
  // Grey: dappled, in a blue hood
  horse('#d5dae4', '#8d96ab', {muzzle: '#767f95', tack: '#fff', mane: '#f7f9fc', extra: flat('M21.7 19.5Q32 13 42.3 19.5Q46 28 42.3 36Q38 33 36.5 27Q32 24 27.5 27Q26 33 21.7 36Q18 28 21.7 19.5Z', '#1f62e0') + both(o(27.5, 36.5, 1.5, 1.1, '#aeb6c6') + o(29.5, 32, 1.2, 1, '#aeb6c6') + o(20, 60, 2.3, 1.7, '#aeb6c6') + o(25, 62, 1.6, 1.2, '#aeb6c6'))}),
  // Bookie: brown trilby with a ticket in the band
  person('#e9a877', '#cc8452', '#7a4b2a', smile(41.5) + flat('M31 42.5H33.5V45.3H31Z', '#f5b81c') + both(o(25, 32.5, 5, 4.7, '#ffffffd9', line) + eye(25.5, 32.8, 1.9)) + p('M30 32H34', 'none') + p('M19 25Q18 9 26 7.5Q32 11 38 7.5Q46 9 45 25Z', '#8a5a33') + flat('M18.9 19.5Q32 15.5 45.1 19.5V25H18.9Z', '#e0112f') + p('M8.5 24.5Q32 14.5 55.5 24.5Q56 28 52 28Q32 21.5 12 28Q8 28 8.5 24.5Z', '#9c683d') + p('M38 21L43.5 9L50.5 12.2L45 24Z', '#fff7dc') + flat('M43.6 12.8L47.8 14.7L47.2 16L43 14.1ZM42.4 15.6L46.6 17.5L46 18.8L41.8 16.9Z', '#b88a2e')) + p('M24 50L32 62L40 50', '#fff') + p('M30 55H34L35.5 66H28.5Z', '#f5b81c'),
  // Shetland: all fringe
  horse('#8a5630', '#5b3519', {muzzle: '#e6c79b', tack: '#e0112f', extra: both(p('M22 17Q11 22 13 34Q9 41 14 50Q17 46 20 46Q17 33 24 22Z', '#f3d08a')), over: p('M19.5 17Q24 8.5 32 9.5Q41 8 44.8 17Q48.5 26 45 35Q42.5 33 41.5 29.5Q40.5 34.5 37 37.5Q35 34 34.5 30Q32.5 35.5 29 38.5Q26.8 34.5 26.5 30Q24.5 34 20 35.5Q16.5 26 19.5 17Z', '#f8dc9c') + p('M27 14Q25.5 21 26.5 29M35.5 14Q37 21 34.8 29', 'none', `stroke="#d3a552" stroke-width="1.6" stroke-linecap="round"`)}),
  // Racegoer: a hat for the best-dressed
  person('#8f5636', '#73422a', '#d81b72', p('M26.5 41.5Q29.5 39.8 32 41Q34.5 39.8 37.5 41.5Q32 47 26.5 41.5Z', '#e0112f') + cheeks('#b4623f') + both(eye(25, 32.5) + p('M21 30.5L18.9 28.8', 'none', `stroke="${ink}" stroke-width="1.8" stroke-linecap="round"`)) + both(o(17, 42.5, 2.2, 2.8, '#ffd24a', line)) +
    p('M4.5 21Q14 8 33 12Q53 13 59.5 27Q57 33 47 28.5Q32 20.5 14 26Q3.5 28 4.5 21Z', '#ff4f9a') + p('M19 17.5Q21 5 33.5 5.5Q46 7 46 20.5Q32 13.5 19 17.5Z', '#ff77b3') + p('M41 17Q44 3 57 3.5Q56.5 14 45 19.5Z', '#fff') + p('M44 16.5Q49 9.5 54 6.5', 'none', `stroke="#ff4f9a" stroke-width="1.7" stroke-linecap="round"`) + o(41.5, 17.5, 4.2, 4, '#ffd24a', line), p('M17.5 24Q8 40 17 53H47Q56 40 46.5 24Z', '#2a1712')),
  // Trainer: flat cap and a fine moustache
  person('#f6c7a0', '#dfa071', '#47633a', cheeks('#f09a78') + both(eye(25, 32.5, 2.2) + p('M21 28Q24.5 26 28 28', 'none', `stroke="#e8e9ee" stroke-width="2.6" stroke-linecap="round"`)) + p('M32 34.5V37.5', 'none') + p('M32 40Q26 36.5 18.5 43.5Q24 46.5 32 43.5Q40 46.5 45.5 43.5Q38 36.5 32 40Z', '#f4f5f8') +
    p('M14 24Q15 8 34 8.5Q50 9.5 50 22.5Q32 17.5 14 24Z', '#8b7a4e') + p('M24 10.5Q22.5 15 23 21M34 8.7Q34.5 14 34 19.3M43.5 11.5Q45 16 44.5 20.5M17 16.5Q32 10.5 49 16.5', 'none', `stroke="#c9b67a" stroke-width="1.5"`) + p('M12 25.5Q31 15.5 52 24.5Q53 28 49 28Q32 22 15.5 29Q11 28.5 12 25.5Z', '#6f6039')) + p('M24 50L32 60L40 50', '#fff4dc') + p('M29.7 55.5H34.3L35 66H29Z', '#b3202f'),
  // Owner: top hat, monocle and not a worry in the world
  person('#c98455', '#a9683c', '#20284d', smile(42) + both(p('M20.5 28.5Q24 26 28 28.2', 'none')) + eye(25, 33, 2.2) + o(39, 33, 5.4, 5.4, '#ffffffcc', `stroke="#d99a16" stroke-width="2.4"`) + eye(39, 33, 2.2) + p('M43.5 36.5Q47 44 44 53', 'none', `stroke="#d99a16" stroke-width="1.5"`) +
    p('M20 22.5L18.5 1H45.5L44 22.5Q32 18 20 22.5Z', ink) + flat('M19.9 16.5Q32 12.5 44.2 16.5L43.8 21.2Q32 17 20.2 21.2Z', '#8b3fd0') + flat('M23 3L24 12.5L27 11.8L26.5 3Z', '#ffffff40') + p('M10 23Q32 13 54 23Q55 27 50.5 27Q32 20 13.5 27Q9 27 10 23Z', '#27305c')) + p('M24 50L32 60L40 50', '#fff') + p('M32 56L25 52.5V60ZM32 56L39 52.5V60Z', '#8b3fd0')
]
export const portraits = draw.map((art, i) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M0 0H64V64H0Z" fill="${colour[i]}"/><path d="M0 64L64 0V64Z" fill="#fff" opacity=".2"/><g transform="translate(3.2 4.6) scale(.9)">${art}</g><circle cx="32" cy="32" r="30.4" fill="none" stroke="${ink}" stroke-width="3.2"/></svg>`)
