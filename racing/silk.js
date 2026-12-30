// Racing silks for the phone and TV pages, drawn from the same definitions as the 3D jockeys.
import {drawSilk} from './course/silks.js'
import {runners} from './course/runners.js'
const made = new Map()
function image(n, cap) {
  const k = n + '|' + cap
  if (!made.has(k)) { const c = document.createElement('canvas'), w = cap ? 248 : 198; c.width = w; c.height = 180; drawSilk(c.getContext('2d'), runners[n - 1], 0, 0, w, {cap, halo: true}); made.set(k, c.toDataURL()) }
  return made.get(k)
}
export const silk = (n, cap = true) => `<img class="silk" src="${image(n, cap)}" alt="">`
// Saddlecloth numbers use the main colour of the silk, so a number can be matched to a jockey at a glance.
const dark = new Set([4, 8]) // yellow and orange take dark figures
export const cloth = n => `<span class="cloth" style="--s:${runners[n - 1].silk};color:${dark.has(n) ? '#10182c' : '#fff'}">${n}</span>`
