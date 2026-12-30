// The one description of the wheel's cross-section. The visible model and the ball physics both
// use it, so the ball always touches exactly what you see. 1 unit is about 9 cm.
export const TAU = Math.PI * 2
export const ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
export const STEP = TAU / 37
export const BALL = .15
export const POCKET = {inner: 2.27, outer: 2.87, floor: -.17, top: .045, fret: .021}
export const NUMBER = {inner: 2.9, outer: 3.52, low: .05, high: .13}
// [radius, height], outside to inside. What the ball can touch on the fixed bowl.
const curve = Array.from({length: 7}, (_, i) => { const a = i / 6 * 1.32; return [4.39 + .17 * Math.cos(a), .63 - .17 * Math.sin(a)] })
export const BOWL = [[4.56, .82], ...curve, [4.21, .415], [3.57, .16], [3.57, .02]]
// The turning part: number ring, pocket and the foot of the cone.
export const ROTOR = [[3.54, .02], [NUMBER.outer, NUMBER.high], [NUMBER.inner, NUMBER.low], [POCKET.outer, POCKET.top], [2.86, POCKET.floor + .02], [2.6, POCKET.floor], [2.31, POCKET.floor + .02], [2.26, .07], [2.12, .125]]
// Eight brass deflectors on the slope, alternately along and across the ball's path.
export const DEFLECTORS = Array.from({length: 8}, (_, i) => ({a: (i + .5) * TAU / 8, r: 3.88, along: i % 2 === 1, long: .27, wide: .085, tall: .105}))
