// The small print on a racecard: age, weight, earlier prices and a line of comment about the horse.
// All of it is worked out from the race and the horse's name, so every phone shows the same card. Jockeys and trainers are real and come from course/connections.js.
// It is there for atmosphere. The only thing that decides a horse's chance is its price.
import {hash, rng} from './course/sims.js'
import {LADDER} from './live.js?v=991'
const stones = lb => Math.floor(lb / 14) + '-' + lb % 14
const five = v => 1 + Math.min(4, Math.floor(v * 5))
let last = '', saved = []
export function details(id, type, runners, going) {
  const key = id + type.name
  if (key === last) return saved
  const r = rng(hash(key + '|form')), jump = type.kind !== 'flat'
  const byRating = [...runners].sort((a, b) => b.rating - a.rating || a.number - b.number)
  saved = runners.map(h => {
    const own = rng(hash('horse|' + h.name)), top = byRating.indexOf(h), at = LADDER.indexOf(h.odds)
    const moves = [0, 1, 1, 2][Math.floor(r() * 4)], drift = h.note && r() < .7 ? 1 : r() < .5 ? 1 : -1, was = []
    for (let k = 0, w = at; k < moves; k++) { w = Math.max(20, Math.min(LADDER.length - 6, w + drift * (1 + Math.floor(r() * 2)))); if (LADDER[w] !== h.odds) was.unshift(LADDER[w]) }
    const one = l => l[Math.floor(own() * l.length)]
    const placed = [...h.form].filter(x => '123'.includes(x)).length, wins = [...h.form].filter(x => x === '1').length, fell = /[PFU]/.test(h.form)
    const badge = h.form.includes('1') ? ['', 'C', 'D', 'CD'][Math.floor(own() * 4)] : ''
    const say = one(wins >= 3 ? ['In the form of its life.', 'Winning is becoming a habit.', 'The one they all have to beat.'] : h.form.at(-1) === '1' ? ['Won last time out and comes here in good heart.', 'Off the mark last time and could follow up.'] : placed >= 4 ? ['Rarely far away. Hard to leave out.', 'As solid as they come.'] : fell && jump ? ['Has the ability, but the jumping can let it down.', 'Getting round would be a start.'] : placed === 0 ? ['Out of sorts lately and has plenty to prove.', 'Hard to fancy on recent runs.', 'Needs a big step forward.'] : placed === 1 ? ['Has shown only glimpses. Needs to step up.', 'One good run in five. Is another due?'] : ['Capable on its day and could reach the frame.', 'In and out, but has claims at its best.'])
    const also = {'Jumps well': 'A slick, accurate jumper.', Stayer: 'Should be staying on when others tire.', Speed: 'Has the pace to lie handy.', 'Ground suits': `${going} ground is ideal.`, Consistent: 'Usually runs its race.'}[h.note] ?? ''
    return {jockey: h.jockey, trainer: h.trainer, age: jump ? 5 + Math.floor(own() * 6) : 3 + Math.floor(own() * 4),
      weight: stones((jump ? 166 : 136) - Math.round(top * (1.6 + r()) )), was, badge, text: (say + ' ' + also).trim(),
      bars: [['Speed', five(h.speed)], ['Stamina', five(h.stamina)], jump ? ['Jumping', five(h.jumping)] : ['Consistency', five(h.consistency)]]}
  })
  last = key
  return saved
}
