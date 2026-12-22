// Pick your poison: after each round the player chooses which of two rules drops.
// The offers depend only on the seed and the choices so far, so a friend who
// opens the same challenge and makes the same picks sees the same rules.
import {CATEGORIES, conflictsRule, EASY, hashSeed, mulberry32} from './vise.js'
import {POINTS} from './rarity.js'

// The nasty road adds up to 100. The gentle one tops out at 62.
export const GENTLE = [5, 6, 9, 12, 15, 15]

// Fewest answers a rule may leave after each round, for big and small categories.
const FLOOR = size => (size >= 80 ? [0, 30, 18, 11, 6, 3] : size >= 45 ? [0, 22, 14, 9, 5, 3] : [0, 16, 11, 7, 5, 3])

export function createPoison(categoryIdx, seed) {
  const category = CATEGORIES[categoryIdx]
  const rule = {id: 'base', group: 'base', kind: 'thematic', label: category.baseLabel, test: () => true, failReason: () => ''}
  return {
    categoryIdx, category, seed: String(seed), poison: true,
    jaws: [{number: 1, rule, poolCount: category.items.length, survivors: category.items, points: POINTS[0]}],
  }
}

// Even the gentle road closes in towards the end.
const KEEP = [0, 0.8, 0.74, 0.68, 0.62, 0.6]
const canPair = options => options.length >= 3 && new Set(options.map(o => o.next.length)).size > 1

export function offer(vise, used = new Map()) {
  const {category, jaws} = vise
  const round = jaws.length // index of the round being chosen, 1 to 5
  const pool = jaws.at(-1).survivors
  const chosen = jaws.slice(1).map(j => j.rule)
  const passed = new Set(jaws.map(j => j.passed))
  const rng = mulberry32(hashSeed(`${category.id}:${vise.seed}:${chosen.map(r => r.id).join('>')}`))
  const spelling = chosen.filter(r => r.kind === 'lexical').length

  // Look ahead: after this rule there must still be plenty of rules left to offer.
  const roomAfter = (rule, next) => category.rules.filter(r => {
    if (conflictsRule(r, [...chosen, rule])) return false
    const left = next.filter(r.test).length
    return left < next.length && left >= 2
  }).length

  const collect = (floor, room) => category.rules.flatMap(rule => {
    if (conflictsRule(rule, chosen)) return []
    const next = pool.filter(rule.test)
    const open = next.filter(s => !used.has(s.name))
    const famous = open.filter(s => s.fame === 1).length
    if (next.length >= pool.length || next.length < floor || open.length < 7 - round || !famous) return []
    if (round < 5 && roomAfter(rule, next) < room) return []
    return [{rule, next, famous}]
  })
  let options = []
  const start = FLOOR(category.items.length)[round]
  for (let floor = start; floor >= 2 && !canPair(options); floor--) options = collect(floor, floor > start / 2 ? 12 : 5)

  let best = null
  for (const a of options) {
    for (const b of options) {
      if (b.next.length >= a.next.length || b.famous > a.famous) continue
      const gentle = a.next.length / pool.length
      const nasty = b.next.length / pool.length
      let cost = Math.abs(gentle - KEEP[round]) + Math.abs(nasty - 0.45) + Math.max(0, nasty / gentle - 0.7) * 2 + rng() * 0.45
      if (a.rule.group === b.rule.group) cost += 0.5
      if (gentle > 0.9) cost += 0.5 // a rule that crushes next to nothing is no fun
      if (passed.has(a.rule.label) || passed.has(b.rule.label)) cost += 0.45 // fresh choices each round
      for (const {rule} of [a, b]) {
        if (rule.kind !== 'lexical') continue
        cost += 0.32 + spelling * 0.12
        if (round <= 2 && !EASY.includes(rule.id)) cost += 0.4
      }
      if (!best || cost < best.cost) best = {cost, a, b}
    }
  }
  if (!best) {
    // Tight corner: any two rules that bite and leave something unused will do.
    const spare = category.rules.filter(rule => !chosen.includes(rule)).map(rule => ({rule, next: pool.filter(rule.test)}))
      .filter(({next}) => next.length < pool.length && next.some(s => !used.has(s.name)))
      .sort((x, y) => y.next.length - x.next.length)
    if (spare.length < 2) return null
    best = {a: spare[0], b: spare.find(o => o.next.length < spare[0].next.length) || spare[1]}
  }
  const jaw = ({rule, next}, nasty, other) => ({
    number: round + 1, rule, poolCount: next.length, survivors: next,
    nasty, points: (nasty ? POINTS : GENTLE)[round], passed: other.rule.label,
  })
  return [jaw(best.a, false, best.b), jaw(best.b, true, best.a)]
}
