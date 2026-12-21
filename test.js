import {existsSync, mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {
  CATEGORIES,
  createMatcher,
  createVise,
  dailyMeta,
  decodeDuel,
  encodeDuel,
} from './public/vise.js'

mkdirSync('scratch', {recursive: true})
const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const URL = process.env.VISE_URL || 'http://localhost:3000'

// 1. Validate all 6 datasets & every canonical name + alias
for (const cat of CATEGORIES) {
  const match = createMatcher(cat.items)
  for (const item of cat.items) {
    for (const alias of [item.name, ...(item.aliases || [])]) {
      assert.equal(match(alias)?.name, item.name, `${cat.id}: "${alias}" mismatch`)
    }
  }
}
console.log('✓ Datasets & aliases verified (6 categories)')

// 2. Validate 365 consecutive Daily Vises + 100 random Practice Vises per category (965 total)
function assertViseInvariants(v) {
  const cat = CATEGORIES[v.categoryIdx]
  assert.equal(v.jaws.length, 6)
  const groups = new Set()
  let thematic = 0
  let lexical = 0
  for (let i = 1; i < 6; i++) {
    const prev = v.jaws[i - 1]
    const cur = v.jaws[i]
    assert.ok(cur.poolCount < prev.poolCount, `Non-shrinking pool at jaw ${i + 1} in ${cat.id} (${v.seed})`)
    assert.ok(!groups.has(cur.rule.group), `Duplicate group ${cur.rule.group}`)
    groups.add(cur.rule.group)
    if (cur.rule.kind === 'thematic') thematic++
    else lexical++
  }
  const last = v.jaws[5]
  assert.ok(thematic >= 2, `Expected >=2 thematic rules in ${cat.id}`)
  assert.ok(lexical <= 3, `Expected <=3 lexical rules in ${cat.id}`)
  assert.ok(
    last.poolCount >= cat.finalMin && last.poolCount <= cat.finalMax,
    `Final pool ${last.poolCount} out of range for ${cat.id}`,
  )
  assert.ok(
    last.survivors.some(x => x.fame === 1),
    `Final jaw missing famous survivor in ${cat.id}`,
  )
}

const now = Date.now()
for (let d = 0; d < 365; d++) {
  const m = dailyMeta(now + d * 86400000)
  assertViseInvariants(createVise(m.categoryIdx, m.seed))
}
for (let c = 0; c < CATEGORIES.length; c++) {
  for (let s = 0; s < 100; s++) assertViseInvariants(createVise(c, 'P' + s))
}
console.log('✓ 965 generated Vises passed all invariants')

// 3. Duel codec sanity
const duelHash = encodeDuel({categoryIdx: 2, seed: 'D1', cleared: 5, score: 420, time: 39.4, handle: 'Alex!'}, false)
assert.deepEqual(decodeDuel(duelHash), {categoryIdx: 2, seed: 'D1', cleared: 5, score: 420, time: 39.4, handle: 'ALEX'})
const offCode = encodeDuel({categoryIdx: 0, seed: 'ABC123', cleared: 6, score: 555, time: 24.1, handle: 'Mia'}, true)
assert.match(offCode, /^VISE-1-0-ABC123-6-555-241-MIA$/)
console.log('✓ Duel codec verified')

// 4. Full Playwright desktop E2E flow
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
  await page.waitForSelector('#start-btn')
  await page.screenshot({path: 'scratch/desktop-ready.png'})

  // Start Today's Daily Vise
  const meta = dailyMeta()
  const dailyVise = createVise(meta.categoryIdx, meta.seed)
  await page.click('#start-btn')
  await page.waitForSelector('#answer-input')

  // Unrecognized word preserves input text!
  await page.fill('#answer-input', 'zzqzx')
  await page.click('#enter')
  assert.equal(await page.inputValue('#answer-input'), 'zzqzx', 'Unknown input must not be wiped')
  assert.match(await page.textContent('#feedback'), /not recognized/i)

  // Pick a rule-violating item on Jaw 2 after clearing Jaw 1
  const used = new Set()
  const pickValid = jIdx => {
    const pick = dailyVise.jaws[jIdx].survivors.find(x => !used.has(x.name))
    assert.ok(pick, `Need unused survivor for jaw ${jIdx + 1}`)
    used.add(pick.name)
    return pick.name
  }

  // Clear Jaw 1
  const ans1 = pickValid(0)
  await page.fill('#answer-input', ans1)
  await page.click('#enter')
  await page.waitForSelector('#cleared-panel:not([hidden])')
  // Check Jaw Cleared card does NOT reveal another survivor name!
  const clearedText = await page.textContent('#cleared-panel')
  const otherJ1 = dailyVise.jaws[0].survivors.find(x => x.name !== ans1 && !clearedText.includes(x.name))
  assert.ok(otherJ1)
  await page.screenshot({path: 'scratch/desktop-cleared.png'})
  await page.click('#next-jaw-btn')

  // Test rule violation highlight on Jaw 2
  const j2Fail = dailyVise.jaws[0].survivors.find(
    x => !used.has(x.name) && !dailyVise.jaws[1].rule.test(x),
  )
  assert.ok(j2Fail, 'Need failing answer for jaw 2')
  await page.fill('#answer-input', j2Fail.name)
  await page.click('#enter')
  await page.waitForSelector('.rule-plate.fail')
  await page.screenshot({path: 'scratch/desktop-fail.png'})

  // Test repeat lockout
  await page.fill('#answer-input', ans1)
  await page.click('#enter')
  assert.match(await page.textContent('#feedback'), /already used/i)

  // Clear Jaws 2..6
  for (let j = 1; j < 6; j++) {
    const ans = pickValid(j)
    await page.fill('#answer-input', ans)
    await page.click('#enter')
    if (j < 5) {
      await page.waitForSelector('#cleared-panel:not([hidden])')
      await page.click('#next-jaw-btn')
    }
  }

  // Results receipt prints
  await page.waitForSelector('#results:not([hidden])')
  await page.waitForTimeout(850)
  await page.screenshot({path: 'scratch/desktop-results.png'})
  assert.match(await page.textContent('#bd-summary'), /6\/6/)
  // Verify survivors panel shows Jaw 6 survivors
  const survText = await page.textContent('#bd-survivors')
  assert.ok(survText.includes(dailyVise.jaws[5].survivors[0].name))

  // PNG download works
  const downloadPromise = page.waitForEvent('download')
  await page.click('#png-btn')
  await (await downloadPromise).saveAs('scratch/vise-receipt.png')

  // Duel link copies & loads exact same Vise with Ghost Rival banner
  await page.click('#duel-btn')
  const copiedLink = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(copiedLink, /#duel=1-/)
  await page.goto('about:blank')
  await page.goto(copiedLink)
  await page.waitForSelector('#duel-banner:not([hidden])')
  assert.match(await page.textContent('#duel-banner'), /6\/6/)

  // Daily lock persists on normal reload
  await page.goto(URL)
  await page.waitForSelector('#daily-done-card:not([hidden])')
  assert.match(await page.textContent('#daily-done-card'), /LOCKED/)

  // Help & Stats modals work
  await page.click('#stats')
  await page.waitForSelector('dialog[open]')
  assert.match(await page.textContent('#content'), /Your record/)
  await page.click('#close')
  await page.click('#help')
  await page.waitForSelector('dialog[open]')
  assert.match(await page.textContent('#content'), /Six tightening rules/)
  await page.click('#help-ok')

  // Timeout / crushed-run path on a Practice Vise
  await page.locator('#cat-grid .cat-tile').first().click()
  await page.waitForSelector('#answer-input')
  await page.fill('#answer-input', 'a') // start clock immediately without submitting
  await page.waitForSelector('#results:not([hidden])', {timeout: 28000})
  await page.waitForTimeout(200)
  const crushedLabel = await page.locator('#paper').getAttribute('aria-label')
  assert.match(crushedLabel, /CRUSHED/)
  assert.match(await page.textContent('#bd-jaws'), /Crushed \(time up\)/)
  await page.screenshot({path: 'scratch/desktop-crushed.png'})

  // Assert zero errors
  assert.deepEqual(errors, [])
  console.log('✓ Desktop Playwright E2E passed (0 errors)')
} finally {
  await browser.close()
}
