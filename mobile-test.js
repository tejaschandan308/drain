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

  await p.goto(process.env.VISE_URL || 'http://localhost:3000')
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

  // Clear Round 1..3 so we can capture Round 4 multi-rule stack on 390x844
  for (let r = 0; r < 3; r++) {
    const pick = v.jaws[r].survivors.find(x => !used.has(x.name))
    used.add(pick.name)
    await p.fill('#answer-input', pick.name)
    await p.tap('#enter')
    await p.waitForSelector('#cleared-panel:not([hidden])')
    await p.tap('#next-round-btn')
  }
  await p.waitForTimeout(500)
  await shot('mobile-round4')

  const typeSizes = () => p.evaluate(() =>
    ['.rule-label','#answer-input','#enter'].map(sel => getComputedStyle(document.querySelector(sel)).fontSize),
  )
  const regularType = await typeSizes()
  assert.ok(regularType.every(size => parseFloat(size) >= 16))
  // Simulate mobile keyboard open (390x373): verify zero scroll jump, upward autocomplete, unclipped Guess & Give up
  await p.tap('#answer-input')
  await p.setViewportSize({width: 390, height: 373})
  await p.waitForTimeout(160)
  await p.fill('#answer-input', 'a')
  await p.waitForSelector('#ac-list:not([hidden]) .ac-item')
  assert.deepEqual(await typeSizes(), regularType, 'Opening the keyboard must not shrink type')
  assert.ok((await p.locator('.well').boundingBox()).height >= 48)
  const scrollY = await p.evaluate(() => window.scrollY)
  assert.equal(scrollY, 0, 'Play screen must not scroll vertically when keyboard opens')
  const acBox = await p.locator('#ac-list').boundingBox()
  const inputBox = await p.locator('#answer-input').boundingBox()
  const enterBox = await p.locator('#enter').boundingBox()
  const giveupBox = await p.locator('#giveup-btn').boundingBox()
  assert.ok(enterBox && enterBox.y + enterBox.height <= 373, 'Guess button clipped in compact mode: ' + JSON.stringify(enterBox))
  assert.ok(giveupBox && giveupBox.y + giveupBox.height <= 373, 'Give up button clipped in compact mode: ' + JSON.stringify(giveupBox))
  assert.ok(acBox && acBox.y + acBox.height <= inputBox.y + 4, 'Autocomplete should float above input in compact mode')
  await shot('mobile-compact-ac')

  // Tap autocomplete item then clear Round 4..6
  await p.locator('#ac-list .ac-item').first().tap()
  assert.equal(await p.getAttribute('#answer-input', 'aria-expanded'), 'false')
  assert.equal(await p.getAttribute('#answer-input', 'autocorrect'), 'on')
  await p.setViewportSize({width: 390, height: 844})
  await p.emulateMedia({reducedMotion: 'reduce'})

  const assertFits = async (width, height) => {
    await p.setViewportSize({width, height})
    await p.waitForFunction(h => document.body.offsetHeight === h, height)
    assert.deepEqual(await typeSizes(), regularType)
    const clipped = await p.evaluate(() => {
      const box = sel => document.querySelector(sel).getBoundingClientRect()
      const rules = box('.rules-scroll')
      const suggestions = box('#ac-list')
      const out = []
      for (const el of document.querySelectorAll('.rule-label, #round-rail, #lives, #hint-banner, #ac-list, #answer-input, #enter, #giveup-btn')) {
        const b = el.getBoundingClientRect()
        if (!b.height || b.top < 0 || b.bottom > visualViewport.height || b.left < 0 || b.right > visualViewport.width) {
          out.push(el.id || el.textContent)
        }
        if (el.matches('.rule-label') && (b.top < rules.top || b.bottom > Math.min(rules.bottom, suggestions.top))) {
          out.push(el.textContent)
        }
      }
      return out
    })
    assert.deepEqual(clipped, [], `Clipped at ${width}×${height}`)
  }

  for (let r = 3; r < 6; r++) {
    if (r > 3) {
      assert.equal(await p.textContent('#pool-readout'), String(v.jaws[r].poolCount))
      assert.equal(await p.evaluate(() => document.getAnimations().length), 0)
    }
    if (r === 5) {
      // Safari can resize only the visual viewport while the page remains tall.
      await p.tap('#answer-input')
      await p.evaluate(() => {
        Object.defineProperty(visualViewport, 'height', {configurable: true, value: 373})
        visualViewport.dispatchEvent(new Event('resize'))
      })
      assert.equal(await p.evaluate(() => innerHeight), 844)
      assert.deepEqual(await typeSizes(), regularType)
      assert.ok((await p.locator('#guess-form').boundingBox()).y < 320)
      assert.ok(await p.locator('.rules-scroll').evaluate(el => el.scrollHeight <= el.clientHeight))
      await p.evaluate(() => {
        delete visualViewport.height
        visualViewport.dispatchEvent(new Event('resize'))
      })
      await p.tap('#hint-btn')
      await p.fill('#answer-input', 'a')
      await p.keyboard.press('ArrowUp')
      await assertFits(390, 373)
      await shot('mobile-round6-suggestions')
      await assertFits(320, 340)
      await assertFits(320, 300)
      await assertFits(390, 373)
      // With reduced motion enabled the live canvas should stay completely still.
      const field = () => p.locator('#energy').evaluate(canvas => canvas.toDataURL())
      const still = await field()
      await p.waitForTimeout(120)
      assert.ok(await field() === still, 'Core is animating despite reduced motion')
      await p.keyboard.press('Escape')
      await p.fill('#answer-input', 'zzqzx')
      await p.keyboard.press('Enter')
      assert.match(await p.textContent('#feedback'), /no life lost/i)
      assert.equal(await p.evaluate(() => document.getAnimations().length), 0)
    }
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
  await p.setViewportSize({width: 390, height: 844})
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
