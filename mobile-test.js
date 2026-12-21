import {existsSync, mkdirSync, readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createVise, dailyMeta} from './public/vise.js'

mkdirSync('scratch', {recursive: true})
const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
const p = await browser.newPage({
  viewport: {width: 390, height: 844},
  isMobile: true,
  hasTouch: true,
  permissions: ['clipboard-read', 'clipboard-write'],
})

try {
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  const shot = async n => p.screenshot({path: `scratch/${n}.png`, timeout: 8000})

  await p.goto('http://localhost:3000')
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await p.waitForSelector('#answer-input')
  await shot('mobile-round1')

  // Check 390px header bounds
  const helpBox = await p.locator('#help').boundingBox()
  assert.ok(helpBox && helpBox.x + helpBox.width <= 390, 'Header overflows 390px: ' + JSON.stringify(helpBox))

  const meta = dailyMeta()
  const v = createVise(meta.categoryIdx, meta.seed)
  const used = new Set()

  // Clear Round 1
  const pick1 = v.jaws[0].survivors[0].name
  used.add(pick1)
  await p.fill('#answer-input', pick1)
  await p.tap('#enter')
  await p.waitForSelector('#cleared-panel:not([hidden])')
  await p.tap('#next-round-btn')

  // Compact mobile keyboard open (390x373): verify upward autocomplete & unclipped Guess button
  await p.setViewportSize({width: 390, height: 373})
  await p.waitForTimeout(160)
  await p.fill('#answer-input', 'a')
  await p.waitForSelector('#ac-list:not([hidden]) .ac-item')
  const acBox = await p.locator('#ac-list').boundingBox()
  const inputBox = await p.locator('#answer-input').boundingBox()
  const enterBox = await p.locator('#enter').boundingBox()
  assert.ok(enterBox && enterBox.y + enterBox.height <= 373, 'Guess button clipped in compact mode')
  assert.ok(acBox && acBox.y + acBox.height <= inputBox.y + 4, 'Autocomplete should flip UP above input in compact mode')
  await shot('mobile-compact-ac')

  // Tap autocomplete item then clear Round 2..6
  await p.locator('#ac-list .ac-item').first().tap()
  await p.setViewportSize({width: 390, height: 844})
  for (let r = 1; r < 6; r++) {
    const pick = v.jaws[r].survivors.find(x => !used.has(x.name))
    used.add(pick.name)
    await p.fill('#answer-input', pick.name)
    await p.tap('#enter')
    if (r < 5) {
      await p.waitForSelector('#cleared-panel:not([hidden])')
      await p.tap('#next-round-btn')
    }
  }

  await p.waitForSelector('#results:not([hidden])')
  await p.waitForTimeout(350)
  await shot('mobile-results')

  // Test standalone offline VISE.html v2 duel code entry
  const file = readFileSync('VISE.html', 'utf8')
  await p.goto('about:blank')
  await p.setContent(file)
  await p.waitForSelector('#help')
  await p.tap('#help')
  p.once('dialog', d => d.accept('VISE-2-0-D1-6-3-0-ALEX'))
  await p.tap('#offline-code')
  await p.waitForSelector('#rival-bar:not([hidden])')
  assert.match(await p.textContent('#rival-bar'), /VS ALEX/)

  assert.deepEqual(errors, [])
  console.log('✓ Mobile & standalone VISE.html tests passed (0 errors)')
} finally {
  await browser.close()
}
