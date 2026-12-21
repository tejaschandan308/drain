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
  await p.waitForSelector('#start-btn')
  await shot('mobile-ready')

  const meta = dailyMeta()
  const v = createVise(meta.categoryIdx, meta.seed)
  await p.tap('#start-btn')
  await p.waitForSelector('#answer-input')

  // Clear Jaw 1 on regular mobile
  await p.fill('#answer-input', v.jaws[0].survivors[0].name)
  await p.tap('#enter')
  await p.waitForSelector('#cleared-panel:not([hidden])')
  await p.tap('#next-jaw-btn')

  // Simulate virtual keyboard open (390x373 compact mode)
  await p.setViewportSize({width: 390, height: 373})
  await p.waitForTimeout(200)
  await shot('mobile-compact')

  // Verify input dock fits inside compact viewport
  const inputBox = await p.locator('#enter').boundingBox()
  assert.ok(inputBox && inputBox.y + inputBox.height <= 373, 'Submit button clipped in compact viewport: ' + JSON.stringify(inputBox))

  // Clear Jaw 2 while compact
  const used = new Set([v.jaws[0].survivors[0].name])
  const pick2 = v.jaws[1].survivors.find(x => !used.has(x.name))
  await p.fill('#answer-input', pick2.name)
  await p.tap('#enter')
  await p.waitForSelector('#cleared-panel:not([hidden])')
  await p.setViewportSize({width: 390, height: 844})
  await p.tap('#next-jaw-btn')
  await shot('mobile-play-j3')

  // Play through remaining jaws to inspect mobile receipt
  used.add(pick2.name)
  for (let j = 2; j < 6; j++) {
    const ans = v.jaws[j].survivors.find(x => !used.has(x.name))
    used.add(ans.name)
    await p.fill('#answer-input', ans.name)
    await p.tap('#enter')
    if (j < 5) {
      await p.waitForSelector('#cleared-panel:not([hidden])')
      await p.tap('#next-jaw-btn')
    }
  }
  await p.waitForSelector('#results:not([hidden])')
  await p.waitForTimeout(850)
  const helpBox = await p.locator('#help').boundingBox()
  assert.ok(helpBox && helpBox.x + helpBox.width <= 390, 'Header #help icon overflows 390px viewport: ' + JSON.stringify(helpBox))
  await shot('mobile-results')

  // Test standalone offline VISE.html duel code entry
  const file = readFileSync('VISE.html', 'utf8')
  await p.goto('about:blank')
  await p.setContent(file)
  await p.waitForSelector('#help')
  await p.tap('#help')
  p.once('dialog', d => d.accept('VISE-1-0-D1-5-431-482-ALEX'))
  await p.tap('#offline-code')
  await p.waitForSelector('#duel-banner:not([hidden])')
  assert.match(await p.textContent('#duel-banner'), /ALEX/)
  await p.tap('#start-btn')
  await p.waitForSelector('#rival-bar:not([hidden])')
  assert.match(await p.textContent('#rival-bar'), /VS ALEX/)

  assert.deepEqual(errors, [])
  console.log('✓ Mobile & standalone VISE.html tests passed (0 errors)')
} finally {
  await browser.close()
}
