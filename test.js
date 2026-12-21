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
  assert.ok(last.survivors.some(x => x.fame === 1))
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

// 4. v2 Duel codec
const hash = encodeDuel({categoryIdx: 2, seed: 'D1', cleared: 5, livesLeft: 2, hintsUsed: 1, handle: 'Alex!'}, false)
assert.deepEqual(decodeDuel(hash), {categoryIdx: 2, seed: 'D1', cleared: 5, livesLeft: 2, hintsUsed: 1, handle: 'ALEX'})
const offCode = encodeDuel({categoryIdx: 0, seed: 'ABC123', cleared: 6, livesLeft: 3, hintsUsed: 0, handle: 'Mia'}, true)
assert.match(offCode, /^VISE-2-0-ABC123-6-3-0-MIA$/)
console.log('✓ v2 Duel codec verified')

// 5. Desktop Playwright E2E flow
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
try {
  const page = await browser.newPage({
    viewport: {width: 1280, height: 800},
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => {
    if (m.type() === 'error') errors.push('console: ' + m.text())
  })

  await page.goto(URL)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.waitForSelector('#answer-input')

  // Lands straight inside Round 1 (zero start wall!) with passive guide and 3 lives
  assert.equal(await page.locator('#passive-guide').isVisible(), true)
  assert.equal(await page.locator('#rules .rule-plate').count(), 0)
  assert.match(await page.locator('#lives').getAttribute('aria-label'), /3 lives/)
  await page.screenshot({path: 'scratch/desktop-round1.png'})

  const meta = dailyMeta()
  const dailyVise = createVise(meta.categoryIdx, meta.seed)

  const meter = async r => {
    const current = dailyVise.jaws[r].poolCount
    await page.waitForFunction(count => document.querySelector('#pool-readout').textContent === String(count), current)
    if (r) {
      const diff = dailyVise.jaws[r - 1].poolCount - current
      assert.equal(await page.textContent('#pool-delta'), `−${diff} this round`)
    }
    return page.locator('.jaw-left').evaluate(async jaw => {
      await Promise.all(jaw.getAnimations().map(a => a.finished))
      return jaw.offsetWidth
    })
  }
  let lastWidth = await meter(0)

  // Live autocomplete fills input safely without burning a life
  const acQuery = dailyVise.jaws[0].survivors[0].name.slice(0, 3)
  await page.fill('#answer-input', acQuery)
  await page.waitForSelector('#ac-list:not([hidden]) .ac-item')
  const hintBox = await page.locator('#hint-btn').boundingBox()
  const giveupBox = await page.locator('#giveup-btn').boundingBox()
  const inputBox = await page.locator('#answer-input').boundingBox()
  const acBox = await page.locator('#ac-list').boundingBox()
  assert.ok(acBox && inputBox && acBox.y + acBox.height <= inputBox.y + 4, 'Autocomplete tray should sit above input')
  assert.ok(hintBox && acBox && acBox.y + acBox.height <= hintBox.y, 'Autocomplete tray must not overlap Hint button')
  assert.ok(giveupBox && acBox && acBox.y + acBox.height <= giveupBox.y, 'Autocomplete tray must not overlap Give up button')
  await page.screenshot({path: 'scratch/desktop-autocomplete.png'})
  await page.locator('#ac-list .ac-item').first().click()
  assert.match(await page.locator('#lives').getAttribute('aria-label'), /3 lives/)

  // Highlighting a suggestion fills the field on Enter or Tab, never spending a guess.
  for (const key of ['Enter', 'Tab']) {
    await page.fill('#answer-input', 'a')
    await page.keyboard.press('ArrowUp')
    const selected = page.locator('.ac-item[aria-selected=true]')
    assert.equal(await selected.getAttribute('id'), await page.getAttribute('#answer-input', 'aria-activedescendant'))
    const name = await selected.locator('.ac-name > span:last-child').textContent()
    await page.keyboard.press(key)
    assert.equal(await page.inputValue('#answer-input'), name)
    assert.equal(await page.getAttribute('#answer-input', 'aria-expanded'), 'false')
    assert.equal(await page.getAttribute('#answer-input', 'aria-activedescendant'), null)
  }
  await page.fill('#answer-input', 'a')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  assert.equal(await page.inputValue('#answer-input'), 'a')
  assert.ok(await page.locator('#ac-list').isHidden())

  // Unknown string preserves text and costs 0 lives
  await page.fill('#answer-input', 'zzqzx')
  await page.click('#enter')
  assert.equal(await page.inputValue('#answer-input'), 'zzqzx')
  assert.match(await page.textContent('#feedback.warn'), /not recognized.*no life lost/i)
  assert.match(await page.locator('#lives').getAttribute('aria-label'), /3 lives/)

  // Observe the actual jaw animation, even if it completes between test steps.
  await page.evaluate(() => {
    window.jawTransitions = 0
    document.querySelector('.jaw-left').addEventListener('transitionrun', e => {
      if (e.propertyName === 'width') window.jawTransitions++
    })
  })

  // Clear Round 1
  const used = new Set()
  const pickValid = rIdx => {
    const pick = dailyVise.jaws[rIdx].survivors.find(x => !used.has(x.name))
    assert.ok(pick, `Need unused survivor for R${rIdx + 1}`)
    used.add(pick.name)
    return pick.name
  }
  const ans1 = pickValid(0)
  await page.fill('#answer-input', ans1)
  await page.click('#enter')
  await page.waitForSelector('#cleared-panel:not([hidden])')
  assert.match(await page.textContent('#feedback.ok'), /accepted/i)
  await page.screenshot({path: 'scratch/desktop-cleared.png'})
  await page.click('#next-round-btn')

  // Passive guide disappears on Round 2; filter plate #01 appears
  assert.equal(await page.locator('#passive-guide').isHidden(), true)
  assert.equal(await page.locator('#rules .rule-plate').count(), 1)

  // Repeat costs 0 lives
  await page.fill('#answer-input', ans1)
  await page.click('#enter')
  assert.match(await page.textContent('#feedback.warn'), /already used.*no life lost/i)
  assert.match(await page.locator('#lives').getAttribute('aria-label'), /3 lives/)

  // Rule violation costs 1 life (3 -> 2) & highlights failed plate
  const r2Fail = dailyVise.jaws[0].survivors.find(
    x => !used.has(x.name) && !dailyVise.jaws[1].rule.test(x),
  )
  await page.fill('#answer-input', r2Fail.name)
  await page.click('#enter')
  await page.waitForSelector('.rule-plate.fail')
  assert.match(await page.textContent('#feedback.bad'), /Rule broken.*−1 life.*2 left/i)
  assert.match(await page.locator('#lives').getAttribute('aria-label'), /2 lives/)
  await page.screenshot({path: 'scratch/desktop-fail.png'})

  // Clear Rounds 2..6
  for (let r = 1; r < 6; r++) {
    const width = await meter(r)
    assert.ok(width > lastWidth, 'Jaws should close further in round ' + (r + 1))
    lastWidth = width
    const ans = pickValid(r)
    await page.fill('#answer-input', ans)
    await page.click('#enter')
    if (r < 5) {
      await page.waitForSelector('#cleared-panel:not([hidden])')
      await page.click('#next-round-btn')
    }
  }

  assert.equal(await page.evaluate(() => window.jawTransitions), 5)

  // Results view shows instant summary + live share preview + breakdown + receipt
  await page.waitForSelector('#results:not([hidden])')
  await page.waitForTimeout(350)
  assert.match(await page.textContent('#res-headline'), /6 \/ 6 Cleared/)
  assert.match(await page.textContent('#share-preview'), /Cleared 6\/6/)
  await page.screenshot({path: 'scratch/desktop-results-win.png'})

  const share = await page.textContent('#share-preview')
  const savedStats = () => page.evaluate(() => localStorage.getItem('vise:stats'))
  const stats = await savedStats()
  await page.reload()
  await page.waitForSelector('#results:not([hidden])')
  assert.equal(await page.textContent('#share-preview'), share)
  assert.equal(await savedStats(), stats, 'Returning must not record a second play')

  // PNG download works
  const dlPromise = page.waitForEvent('download')
  await page.click('#png-btn')
  await (await dlPromise).saveAs('scratch/vise-receipt.png')

  // Duel link copies & opens straight into duel with rival bar
  await page.click('#duel-btn')
  const duelUrl = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(duelUrl, /#duel=2-/)
  await page.goto('about:blank')
  await page.goto(duelUrl)
  await page.waitForSelector('#rival-bar:not([hidden])')
  assert.match(await page.textContent('#rival-bar'), /6\/6/)

  // Mid-session switch to Practice via #mode-btn + Hint + 3-strikes loss
  await page.click('#mode-btn')
  await page.waitForSelector('dialog[open]')
  await page.locator('[data-cat="0"]').click() // World Countries
  await page.waitForSelector('#answer-input')

  // Clear R1 with France so R2 has a rule to violate
  await page.fill('#answer-input', 'France')
  await page.click('#enter')
  await page.waitForSelector('#cleared-panel:not([hidden])')
  await page.click('#next-round-btn')

  // Use Hint (1 per run)
  await page.click('#hint-btn')
  await page.waitForSelector('#hint-banner:not([hidden])')
  assert.match(await page.textContent('#hint-banner'), /Starts with/)
  assert.equal(await page.locator('#hint-btn').isDisabled(), true)

  // Lose all 3 lives by violating R2 rule three times
  const r2RuleText = await page.textContent('.rule-plate .rule-label')
  // Find 3 countries guaranteed to fail R2 by checking via module lookup
  // Use current mode modal? Simpler: pick seed via duel code or read rule text against COUNTRIES
  const failCandidates = COUNTRIES_FAIL(r2RuleText, dailyVise)
  for (let k = 0; k < 3; k++) {
    await page.fill('#answer-input', failCandidates[k])
    await page.click('#enter')
    await page.waitForTimeout(120)
  }
  await page.waitForSelector('#results:not([hidden])')
  await page.waitForTimeout(300)
  assert.match(await page.textContent('#res-headline'), /Stopped at Round 2/)
  assert.equal(await page.locator('#saved-strip').isVisible(), true)
  await page.screenshot({path: 'scratch/desktop-results-loss.png'})

  // Give up 2-tap confirm flow
  await page.click('#mode-btn')
  await page.locator('[data-cat="4"]').click() // U.S. States
  await page.waitForSelector('#giveup-btn')
  await page.click('#giveup-btn')
  assert.match(await page.textContent('#giveup-btn'), /Sure\?/)
  await page.click('#giveup-btn')
  await page.waitForSelector('#results:not([hidden])')
  assert.match(await page.textContent('#bd-rounds'), /Gave up/)

  // Daily lock returns straight to Daily results
  await page.goto(URL)
  await page.waitForSelector('#results:not([hidden])')
  assert.match(await page.textContent('#res-headline'), /6 \/ 6 Cleared/)

  assert.equal(await page.textContent('#share-preview'), share)
  assert.deepEqual(errors, [])
  console.log('✓ Desktop Playwright E2E passed (0 errors)')
} finally {
  await browser.close()
}

function COUNTRIES_FAIL(ruleLabel) {
  const cat = CATEGORIES[0]
  const rule = cat.rules.find(r => r.label === ruleLabel)
  assert.ok(rule, 'Could not find rule for label: ' + ruleLabel)
  return cat.items.filter(x => x.name !== 'France' && !rule.test(x)).slice(0, 4).map(x => x.name)
}
