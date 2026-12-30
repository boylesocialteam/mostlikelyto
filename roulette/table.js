// European roulette table: every legal selection, its numbers and its return.
// A bet is only valid if its id is in SPOTS, so impossible splits or corners cannot exist.
export const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])
export const colourOf = n => n === 0 ? 'green' : RED.has(n) ? 'red' : 'black'
const seq = (n, f = 0) => Array.from({length: n}, (_, i) => i + f)
export const SPOTS = new Map()
const add = (id, type, nums, pays, label) => SPOTS.set(id, {id, type, nums, pays, label})
const list = nums => nums.join(' · ')

for (const n of seq(37)) add('n' + n, 'straight', [n], 36, 'Number ' + n)
const split = (a, b) => add(`s${a}_${b}`, 'split', [a, b], 18, `Split ${a} / ${b}`)
for (const b of [1, 2, 3]) split(0, b)
for (const a of seq(36, 1)) {
  if (a % 3) split(a, a + 1)
  if (a <= 33) split(a, a + 3)
}
for (const a of seq(12).map(r => r * 3 + 1)) add('t' + a, 'street', [a, a + 1, a + 2], 12, `Street ${a}–${a + 2}`)
add('t0a', 'street', [0, 1, 2], 12, 'Trio ' + list([0, 1, 2]))
add('t0b', 'street', [0, 2, 3], 12, 'Trio ' + list([0, 2, 3]))
for (const a of seq(32, 1)) if (a % 3) add('c' + a, 'corner', [a, a + 1, a + 3, a + 4], 9, 'Corner ' + list([a, a + 1, a + 3, a + 4]))
add('c0', 'corner', [0, 1, 2, 3], 9, 'First four ' + list([0, 1, 2, 3]))
for (const a of seq(11).map(r => r * 3 + 1)) add('l' + a, 'line', seq(6, a), 6, `Six line ${a}–${a + 5}`)
for (const d of [1, 2, 3]) add('d' + d, 'dozen', seq(12, d * 12 - 11), 3, ['1st', '2nd', '3rd'][d - 1] + ' dozen')
for (const c of [1, 2, 3]) add('k' + c, 'column', seq(12).map(r => r * 3 + c), 3, `Column ${c}`)
const even = (id, label, ok) => add(id, 'even', seq(36, 1).filter(ok), 2, label)
even('low', 'Low 1–18', n => n <= 18); even('high', 'High 19–36', n => n >= 19)
even('evn', 'Even', n => n % 2 === 0); even('odd', 'Odd', n => n % 2 === 1)
even('red', 'Red', n => RED.has(n)); even('blk', 'Black', n => !RED.has(n))

export const spotFor = nums => {
  const key = [...nums].sort((a, b) => a - b).join()
  return [...SPOTS.values()].find(s => s.nums.join() === key) ?? null
}
export const stakeOf = slip => slip.reduce((n, [, a]) => n + a, 0)
// Gross credits returned, including the winning stakes.
export const payout = (slip, result) => slip.reduce((n, [id, a]) => n + (SPOTS.get(id).nums.includes(result) ? a * SPOTS.get(id).pays : 0), 0)
export const bestReturn = slip => slip.length ? Math.max(...seq(37).map(n => payout(slip, n))) : 0
export function checkSlip(slip) {
  if (!Array.isArray(slip) || !slip.length || slip.length > SPOTS.size) throw Error('Place a bet first.')
  const used = new Set()
  for (const row of slip) {
    if (!Array.isArray(row) || row.length !== 2) throw Error('That bet is not valid.')
    const [id, stake] = row
    if (!SPOTS.has(id) || used.has(id)) throw Error('That bet is not on the table.')
    if (!Number.isSafeInteger(stake) || stake < 1) throw Error('Stakes must be whole credits.')
    used.add(id)
  }
  return stakeOf(slip)
}
