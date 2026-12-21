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
import {maxPressure, rankOf, tierOf} from './public/rarity.js'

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
const films = CATEGORIES.find(c => c.id === 'films').items
assert.equal(films.find(f => f.name === 'Titanic').year, 1997)
assert.equal(films.find(f => f.name === 'Oppenheimer').year, 2023)
assert.equal(films.find(f => f.name === 'Wings').year, 1927)
const countries = CATEGORIES.find(c => c.id === 'countries').items
assert.equal(countries.find(c => c.name === 'France').euro, true)
assert.ok(countries.find(c => c.name === 'France').langs.includes('French'))
assert.ok(countries.find(c => c.name === 'United States').langs.includes('English'))
assert.ok(countries.find(c => c.name === 'Spain').langs.includes('Spanish'))
assert.ok(countries.find(c => c.name === 'Egypt').langs.includes('Arabic'))
console.log('✓ Datasets, aliases, film release years & country traits verified')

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
  const m = dailyMeta(now + d * 86400000)
  const v = createVise(m.categoryIdx, m.seed)
  assertViseInvariants(v)
  sumThematic += v.jaws.slice(1).filter(j => j.rule.kind === 'thematic').length
}
for (let c = 0; c < CATEGORIES.length; c++) {
  for (let s = 0; s < 100; s++) assertViseInvariants(createVise(c, 'P' + s))
}
console.log(`✓ 965 generated Vises passed (daily avg ${(sumThematic / 365).toFixed(2)} thematic/5)`)

// 4. Variety: a year of dailies must not lean on the same few rules
for (let c = 0; c < CATEGORIES.length; c++) {
  const openers = {}
  const seen = {}
  for (let t = 0; t < 60; t++) {
    const rules = createVise(c, 'D' + (c + 1 + 6 * t)).jaws.slice(1).map(j => j.rule.id)
    openers[rules[0]] = (openers[rules[0]] || 0) + 1
    for (const id of rules) seen[id] = (seen[id] || 0) + 1
  }
  assert.ok(Object.keys(openers).length >= 20, `${CATEGORIES[c].id}: only ${Object.keys(openers).length} openers in 60 dailies`)
  assert.ok(Math.max(...Object.values(openers)) <= 6, `${CATEGORIES[c].id}: an opener repeats too often`)
  assert.ok(Math.max(...Object.values(seen)) <= 40, `${CATEGORIES[c].id}: a rule appears in too many dailies`)
}
console.log('✓ Dailies stay varied in every category')

// 5. Rarity, scoring and challenge codes
for (const cat of CATEGORIES) {
  const tiers = new Set(cat.items.map(i => tierOf(cat.id, i)))
  assert.equal(tiers.size, 3, `${cat.id} needs all three rarity tiers`)
}
assert.ok(maxPressure(sampleVise) > 40000 && maxPressure(sampleVise) <= 69000)
assert.equal(rankOf({cleared: 2, livesLeft: 0, hintsUsed: 0, pressure: 9000, best: 69000}), 2)
assert.equal(rankOf({cleared: 6, livesLeft: 3, hintsUsed: 0, pressure: 69000, best: 69000}), 8)
assert.equal(rankOf({cleared: 6, livesLeft: 3, hintsUsed: 1, pressure: 69000, best: 69000}), 7)
const duel = {categoryIdx: 2, seed: 'D1', cleared: 5, livesLeft: 2, hintsUsed: 1, pressure: 31000, handle: 'Alex!'}
assert.deepEqual(decodeDuel(encodeDuel(duel)), {...duel, handle: 'ALEX'})
assert.deepEqual(decodeDuel(encodeDuel({...duel, handle: ''}, true)), {...duel, handle: ''})
assert.equal(decodeDuel('#duel=2-0-D1-6-3-0'), null)
console.log('✓ Rarity, ranks and challenge codes verified')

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
    for (const id of ['answer', 'go', 'rules']) {
      const r = document.getElementById(id).getBoundingClientRect()
      if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > h + 1) out.push(id)
    }
    if (document.getElementById('gap').clientHeight < 84) out.push('gap')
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
  assert.match(await page.textContent('#r-rank'), /diamond/i)
  await page.waitForTimeout(700)
  await page.screenshot({path: `scratch/won-${label}.png`})
  await page.reload()
  assert.equal(await view(page), 'results', 'A finished daily opens on its result')
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
console.log('✓ Full winning runs fit and finish at four sizes')

{
  const page = await open({width: 390, height: 844}, '/#duel=3-0-ABC123-6-3-0-60000-MIA')
  assert.match(await page.textContent('#pitch'), /MIA/)
  await page.click('#start')
  const v = createVise(0, 'ABC123')
  const wrong = v.jaws[0].survivors.filter(s => !v.jaws[1].survivors.includes(s))
  await guess(page, wrong[3].name)
  await page.waitForFunction(n => document.getElementById('num').textContent === n, String(v.jaws[1].poolCount))
  await page.click('#hint')
  assert.match(await page.textContent('#hint'), /Starts with/)
  for (let i = 0; i < 3; i++) {
    await guess(page, wrong[i].name)
    assert.equal(await page.locator('#lives .lost').count(), i + 1)
  }
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.equal(await page.textContent('#r-rank'), 'Soot')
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
  await page.click('#quit')
  await page.click('#quit')
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'results')
  assert.deepEqual(page.errors, [])
}
console.log('✓ Losing, challenges, hints, giving up and reduced motion verified')
await browser.close()
