// The running order in numbers. Works out where every runner is from the saved race, exactly as the 3D picture does.
// Phones use it to follow a race, and a TV that cannot draw 3D uses it as its picture.
import {race, prepare, position, furlongs, distance, arrive} from './course/engine.js'
let ready = '', serial = 0
export function open(r) { const k = [r.id,r.startAt,r.type,r.sim,...r.order].join('|'); if (ready !== k || race.serial !== serial) { prepare(r.id, r.order, r.type, {sim: r.sim}); ready = k; serial = race.serial } }
export function running(r, t) {
  open(r)
  const s = Math.max(0, (t - r.startAt) / 1000), list = race.field.map(h => ({n: h.i + 1, name: h.name, x: position(h, s)})), over = s >= race.base
  // Past the post the order is the official one.
  if (over) list.sort((a, b) => r.order.indexOf(a.n) - r.order.indexOf(b.n)); else list.sort((a, b) => b.x - a.x)
  const left = Math.max(0, 800 - Math.max(...list.map(h => h.x)))
  return {list, over, share: 1 - left / race.type.run, left: over ? 'Finished' : s ? distance(furlongs(left)) + ' to go' : 'Under starter’s orders'}
}
const place = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
export const nth = i => place[i]
