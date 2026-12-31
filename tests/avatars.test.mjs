// Eight roulette avatars, each complete and different, in every token slot the room can give out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {symbols, colour, portraits, pin} from '../roulette/shared.js'
test('eight different avatars', () => {
  for (const list of [symbols, colour, portraits]) { assert.equal(list.length, 8); assert.equal(new Set(list).size, 8) }
  for (let token = 0; token < 8; token++) { const art = pin({token}); assert.ok(art.includes(`aria-label="${symbols[token]}"`)); assert.doesNotMatch(art, /undefined|NaN/); assert.equal((art.match(/<g /g) || []).length, (art.match(/<\/g>/g) || []).length) }
})
