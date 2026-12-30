// Game Night virtual credits. Shared by any game that lets players stake play credits.
// Pure functions over a plain JSON wallet, so a wallet can live inside a room record.
// Fictional credits only: no purchases, cash value, transfers or withdrawals.
//
//   const w = openWallet(1000)      a fresh wallet for one match
//   hold(w, 'r1', 30)               reserve a stake. Balance falls once per key
//   release(w, 'r1')                cancel before the outcome. Returned once
//   settle(w, 'r1', 60)             close the stake and add the gross return, once
//
// Each key (a round, race or hand) can be held and settled once. Repeats return false
// and change nothing, so a retried network write can never charge or pay twice.
export const MAX_CREDITS = 1e12
const whole = n => Number.isSafeInteger(n) && n >= 0

export function openWallet(amount) {
  if (!whole(amount) || amount > MAX_CREDITS) throw Error('Choose a whole number of credits.')
  return {start: amount, bal: amount, holds: [], done: [], staked: 0, returned: 0}
}
// Firebase drops empty arrays. Restore them after every read.
export function normalWallet(w) {
  w.holds ??= []; w.done ??= []; w.staked ??= 0; w.returned ??= 0
  return w
}
export const held = (w, key) => w.holds.find(h => h.k === key)?.a ?? 0
export const heldTotal = w => w.holds.reduce((n, h) => n + h.a, 0)
export const netWorth = w => w.bal + heldTotal(w)

export function hold(w, key, amount) {
  if (w.done.includes(key)) throw Error('This round is already settled.')
  const open = w.holds.find(h => h.k === key)
  if (open) {
    if (open.a !== amount) throw Error('A stake is already placed for this round.')
    return false
  }
  if (!whole(amount) || amount < 1) throw Error('Stakes must be whole credits.')
  if (amount > w.bal) throw Error('Not enough credits.')
  w.bal -= amount
  w.holds.push({k: key, a: amount})
  return true
}
export function release(w, key) {
  const i = w.holds.findIndex(h => h.k === key)
  if (i < 0) return false
  w.bal += w.holds[i].a
  w.holds.splice(i, 1)
  return true
}
export function settle(w, key, gross) {
  if (w.done.includes(key)) return false
  const i = w.holds.findIndex(h => h.k === key)
  if (i < 0) return false
  if (!whole(gross)) throw Error('Invalid return.')
  const [{a}] = w.holds.splice(i, 1)
  w.bal = Math.min(MAX_CREDITS, w.bal + gross)
  w.staked += a
  w.returned += gross
  w.done.push(key)
  return true
}
