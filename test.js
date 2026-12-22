import {existsSync, mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {
  CATEGORIES,
  createAutocomplete,
  createMatcher,
  createVise,
  dailyMeta,
  decodeDuel,
  encodeDuel,
  getHint,
} from './public/vise.js'
import {POINTS, rankOf, tierOf} from './public/rarity.js'
import {DAILIES} from './public/dailies.js'

mkdirSync('scratch', {recursive: true})
const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const URL = process.env.VISE_URL || 'http://localhost:3000'

// 1. Validate datasets, aliases, release years & new country traits
for (const cat of CATEGORIES) {
  const match = createMatcher(cat.items)
  for (const item of cat.items) {
    for (const alias of [item.name, ...(item.aliases || [])]) {
      assert.equal(match(alias)?.name, item.name, `${cat.id}: "${alias}" mismatch`)
    }
  }
}
const countries = CATEGORIES.find(c => c.id === 'countries').items
assert.equal(countries.find(c => c.name === 'France').euro, true)
assert.ok(countries.find(c => c.name === 'France').langs.includes('French'))
assert.ok(countries.find(c => c.name === 'United States').langs.includes('English'))
assert.ok(countries.find(c => c.name === 'Spain').langs.includes('Spanish'))
assert.ok(countries.find(c => c.name === 'Egypt').langs.includes('Arabic'))
console.log('✓ Datasets, aliases, and country traits verified')

// 2. Autocomplete & Hint checks
const ac = createAutocomplete(countries)
assert.equal(ac('uni')[0].item.name, 'United States')
assert.equal(ac('usa')[0].item.name, 'United States')
assert.equal(ac('zzqzx').length, 0)
const sampleVise = createVise(0, 'D1')
const h = getHint(sampleVise, 5, new Map())
assert.ok(h && h.firstLetter && h.letterCount >= 3)
console.log('✓ Autocomplete & Hint helpers verified')

// 3. Validate 365 consecutive Daily Vises + 100 random Practice Vises per category (965 total)
function assertViseInvariants(v) {
  const cat = CATEGORIES[v.categoryIdx]
  assert.equal(v.jaws.length, 6)
  const share = i => v.jaws[i].poolCount / v.jaws[0].poolCount
  assert.ok(share(1) >= 0.42, `${cat.id} ${v.seed}: round 2 is too hard`)
  assert.ok(share(2) >= 0.15, `${cat.id} ${v.seed}: round 3 is too hard`)
  const groups = new Set()
  let thematic = 0
  let lexical = 0
  for (let i = 1; i < 6; i++) {
    const prev = v.jaws[i - 1]
    const cur = v.jaws[i]
    assert.ok(cur.poolCount < prev.poolCount, `Non-shrinking pool at R${i + 1} in ${cat.id}`)
    assert.ok(!groups.has(cur.rule.group), `Duplicate group ${cur.rule.group}`)
    groups.add(cur.rule.group)
    if (cur.rule.kind === 'thematic') thematic++
    else lexical++
  }
  const last = v.jaws[5]
  assert.ok(thematic >= 2 && lexical <= 3)
  assert.ok(last.poolCount >= cat.finalMin && last.poolCount <= cat.finalMax)
  assert.ok(last.survivors.filter(x => x.fame === 1).length >= 2)
}

const now = Date.now()
let sumThematic = 0
for (let d = 0; d < 365; d++) {
  const m = dailyMeta(now + (d + DAILIES.length) * 86400000)
  const v = createVise(m.categoryIdx, m.seed)
  assertViseInvariants(v)
  sumThematic += v.jaws.slice(1).filter(j => j.rule.kind === 'thematic').length
}
for (let c = 0; c < CATEGORIES.length; c++) {
  for (let s = 0; s < 100; s++) assertViseInvariants(createVise(c, 'P' + s))
}
console.log(`✓ 965 generated Vises passed (daily avg ${(sumThematic / 365).toFixed(2)} thematic/5)`)

// 4. Hand-picked dailies: gentle start, every rule bites, one spelling rule at most
DAILIES.forEach((d, i) => {
  const v = createVise(CATEGORIES.findIndex(c => c.id === d.category), 'D' + (i + 1))
  const label = `Day ${i + 1}`
  assert.equal(v.jaws.length, 6, label)
  assert.ok(v.jaws[1].poolCount >= v.jaws[0].poolCount * 0.45, `${label}: round 2 is too hard`)
  for (let r = 1; r < 6; r++) assert.ok(v.jaws[r].poolCount < v.jaws[r - 1].poolCount, `${label}: rule ${r} kills nothing`)
  assert.ok(v.jaws[5].poolCount >= 3 && v.jaws[5].poolCount <= 9, `${label}: ends on ${v.jaws[5].poolCount}`)
  assert.ok(v.jaws[5].survivors.filter(s => s.fame === 1).length >= 2, `${label}: ends too obscure`)
  assert.ok(v.jaws.filter(j => j.rule.kind === 'lexical').length <= 1, `${label}: too many spelling rules`)
  if (i) assert.notEqual(d.category, DAILIES[i - 1].category, `${label}: same category twice running`)
})
console.log(`✓ ${DAILIES.length} hand-picked dailies hold up`)

// 5. Variety after that, plus scoring and challenge codes
for (let c = 0; c < CATEGORIES.length; c++) {
  const seqs = new Set()
  const openers = new Set()
  for (let t = 3; t < 43; t++) {
    const ids = createVise(c, 'D' + (c + 1 + 8 * t)).jaws.slice(1).map(j => j.rule.id)
    openers.add(ids[0])
    seqs.add(ids.join())
  }
  console.log(`  ${CATEGORIES[c].id}: ${openers.size} openers, ${seqs.size} of 40 puzzles unique`)
  const wordy = [...Array(40).keys()].filter(t => createVise(c, 'D' + (c + 1 + 8 * (t + 3))).jaws.filter(j => j.rule.kind === 'lexical').length > 1)
  assert.equal(wordy.length, 0, `${CATEGORIES[c].id}: more than one spelling rule in a game`)
  const taken = new Map()
  for (const item of CATEGORIES[c].items) {
    for (const n of [item.name, ...item.aliases].map(n => n.toLowerCase())) {
      assert.ok(!taken.has(n) || taken.get(n) === item, `${CATEGORIES[c].id}: "${n}" means two things`)
      taken.set(n, item)
    }
  }
  assert.ok(openers.size >= 6 && seqs.size >= 34, `${CATEGORIES[c].id} dailies repeat too much`)
  assert.ok(CATEGORIES[c].items.some(i => tierOf(CATEGORIES[c].id, i) === 2), `${CATEGORIES[c].id} has no rare answers`)
}
assert.equal(POINTS.reduce((a, b) => a + b), 100)
assert.equal(rankOf({answered: 2, reached: 3, livesLeft: 0, hintsUsed: 0}), 2)
assert.equal(rankOf({answered: 5, reached: 6, livesLeft: 2, hintsUsed: 0}), 6)
assert.equal(rankOf({answered: 6, reached: 6, livesLeft: 3, hintsUsed: 1}), 7)
assert.equal(rankOf({answered: 6, reached: 6, livesLeft: 2, hintsUsed: 0}), 7)
assert.equal(rankOf({answered: 6, reached: 6, livesLeft: 3, hintsUsed: 0}), 8)
const duel = {categoryIdx: 2, seed: 'D1', score: 70, gems: 2, rank: 6, reached: 6, handle: 'Alex!'}
assert.deepEqual(decodeDuel(encodeDuel(duel)), {...duel, handle: 'ALEX'})
assert.deepEqual(decodeDuel(encodeDuel({...duel, score: 100, handle: ''}, true)), {...duel, score: 100, handle: ''})
assert.equal(decodeDuel('#duel=3-0-D1-6-3-0-60000'), null)
assert.equal(decodeDuel('#duel=4-0-D1-101-0-0-6'), null)
console.log('✓ Variety, scoring and challenge codes verified')

// 6. Real play, at desktop, phone and phone-with-keyboard sizes
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
const today = dailyMeta()
const vise = createVise(today.categoryIdx, today.seed)
const view = page => page.evaluate(() => document.getElementById('app').dataset.view)

async function open(size, path = '', options = {}) {
  const page = await (await browser.newContext({viewport: size, ...options})).newPage()
  page.errors = []
  page.on('pageerror', e => page.errors.push(e.message))
  await page.goto(URL + path)
  await page.waitForSelector('#start')
  return page
}
async function guess(page, name) {
  await page.fill('#answer', name)
  await page.click('#go')
}
async function fits(page, label) {
  const bad = await page.evaluate(() => {
    const h = document.getElementById('app').clientHeight
    const out = []
    for (const id of ['answer', 'go', 'rules', 'lives', 'score', 'hint', 'skip']) {
      const r = document.getElementById(id).getBoundingClientRect()
      if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > h + 1) out.push(id)
    }
    for (const id of ['hint', 'skip', 'score']) {
      const n = document.getElementById(id)
      if (n.scrollWidth > n.clientWidth + 1) out.push(id + ' text')
    }
    if (document.getElementById('gap').clientHeight < 66) out.push('gap')
    if (document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll')
    return out
  })
  assert.deepEqual(bad, [], `${label}: does not fit`)
}

for (const size of [{width: 1440, height: 900}, {width: 390, height: 844}, {width: 390, height: 470}, {width: 320, height: 420}]) {
  const label = `${size.width}x${size.height}`
  const page = await open(size)
  await page.click('#start')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'answer', 'Start must focus the input')
  await guess(page, 'zzqzx')
  assert.equal(await page.locator('#lives .lost').count(), 0, 'Typos are free')
  const used = new Set()
  for (let i = 0; i < 6; i++) {
    await page.waitForFunction(n => document.querySelectorAll('.rule').length === n && document.getElementById('num').textContent, i)
    await page.waitForFunction(n => document.getElementById('num').textContent === n, String(vise.jaws[i].poolCount))
    await page.waitForTimeout(700)
    await fits(page, `${label} round ${i + 1}`)
    // Spend answers the next rule would kill, so the last pool stays open.
    const next = vise.jaws[i + 1]?.survivors || []
    const free = vise.jaws[i].survivors.filter(s => !used.has(s.name))
    const pick = free.find(s => !next.includes(s)) || free[0]
    used.add(pick.name)
    await guess(page, pick.name)
  }
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.equal(await page.textContent('#r-rank'), 'Flawless diamond')
  assert.equal(await page.textContent('#score'), '100')
  await page.waitForTimeout(700)
  await page.screenshot({path: `scratch/won-${label}.png`})
  await page.reload()
  assert.equal(await view(page), 'results', 'A finished daily opens on its result')
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
console.log('✓ Full winning runs fit and finish at four sizes')

{
  const page = await open({width: 390, height: 844}, '/#duel=4-0-ABC123-85-1-7-6-MIA')
  assert.match(await page.textContent('#pitch'), /MIA/)
  await page.click('#start')
  const v = createVise(0, 'ABC123')
  const wrong = v.jaws[0].survivors.filter(s => !v.jaws[1].survivors.includes(s))
  await guess(page, wrong[3].name)
  await page.waitForFunction(n => document.getElementById('num').textContent === n, String(v.jaws[1].poolCount))
  await page.click('#hint')
  assert.match(await page.textContent('#hint'), /Starts with/)
  await fits(page, 'With the hint showing')
  assert.equal(await page.textContent('#score'), '0', 'Hint costs 5')
  for (let i = 0; i < 3; i++) {
    await guess(page, wrong[i].name)
    assert.equal(await page.locator('#lives .lost').count(), i + 1)
    assert.equal(await page.textContent('#score'), '0', 'Mistakes never touch the score')
  }
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.equal(await page.textContent('#r-rank'), 'Soot')
  assert.match(await page.textContent('#log'), /Used the hint−5/)
  assert.match(await page.textContent('#r-duel'), /MIA is .* harder/)
  assert.match(await page.textContent('#saved'), /Would have saved him/)
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
{
  const page = await open({width: 390, height: 844}, '', {reducedMotion: 'reduce'})
  await page.click('#start')
  await guess(page, vise.jaws[0].survivors[0].name)
  await page.waitForFunction(() => document.querySelectorAll('.rule').length === 1)
  assert.equal(await page.textContent('#score'), '5')
  // Skip twice, then finish the rest: every round should still be reachable.
  for (let i = 1; i < 6; i++) {
    await page.waitForFunction(n => document.getElementById('num').textContent === n, String(vise.jaws[i].poolCount))
    await page.waitForTimeout(150)
    if (i < 3) {
      await page.click('#skip')
      await page.click('#skip')
    } else {
      const free = vise.jaws[i].survivors.filter(s => !(vise.jaws[i + 1]?.survivors || []).includes(s))
      for (const s of [...free, ...vise.jaws[i].survivors]) {
        await guess(page, s.name)
        if (!/used that/.test(await page.textContent('#feedback'))) break
      }
      if (i === 3) assert.equal(await page.textContent('#skip'), 'Give up')
    }
  }
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.equal(await page.textContent('#r-rank'), 'Rough diamond')
  const listed = await page.$$eval('#log li > span:last-child', els => els.reduce((sum, e) => sum + (parseInt(e.textContent.replace('−', '-')) || 0), 0))
  assert.equal(listed, 75, 'The list must add up to the score')
  assert.equal(await page.textContent('#score'), '75')
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
{
  const page = await open({width: 390, height: 844})
  await page.click('#start')
  for (let i = 0; i < 3; i++) {
    await page.waitForFunction(n => document.getElementById('num').textContent === n, String(vise.jaws[i].poolCount))
    await page.waitForTimeout(800)
    await page.click('#skip')
    await page.click('#skip')
  }
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.equal(await page.textContent('#r-rank'), 'Dust')
  assert.match(await page.textContent('#r-roast'), /gave up on him/)
  assert.deepEqual(page.errors, [])
}
{
  // Two right, then three wrong: the points already earned must survive.
  const page = await open({width: 390, height: 844})
  await page.click('#start')
  for (let i = 0; i < 2; i++) {
    await page.waitForFunction(n => document.getElementById('num').textContent === n, String(vise.jaws[i].poolCount))
    await guess(page, vise.jaws[i].survivors.find(s => !vise.jaws[i + 1].survivors.includes(s)).name)
  }
  await page.waitForFunction(n => document.getElementById('num').textContent === n, String(vise.jaws[2].poolCount))
  for (const s of vise.jaws[0].survivors.filter(s => !vise.jaws[1].survivors.includes(s)).slice(1, 4)) await guess(page, s.name)
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  await page.waitForTimeout(1200)
  assert.equal(await page.textContent('#r-num'), '15')
  assert.deepEqual(page.errors, [])
}
console.log('✓ Losing, challenges, hints, skipping and reduced motion verified')
await browser.close()
