import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {render, rate} from './public/cues.js'
import {createVise, dailyMeta} from './public/vise.js'

const cueNames = [
  'relay', 'test', 'tick',
  'clamp', 'clamp0', 'clamp1', 'clamp2', 'clamp3', 'clamp4', 'clamp5',
  'stamp0', 'stamp1', 'stamp2', 'stamp3', 'stamp4', 'stamp5',
  'clear', 'clear0', 'clear1', 'clear2', 'clear3', 'clear4',
  'victory', 'reject', 'unknown', 'autocorrect', 'heart', 'urgent', 'crush', 'print', 'tear',
]

for (const name of cueNames) {
  const data = render(name)
  assert.deepEqual(data, render(name), `Cue ${name} not deterministic`)
  const peak = Math.max(...data.map(Math.abs))
  assert.ok(peak < 0.35, `Cue ${name} peak too high: ${peak}`)
  assert.ok(Math.abs(data[0]) + Math.abs(data.at(-1)) < 0.00001, `Cue ${name} click at boundary`)
  assert.ok(data.length < rate * 0.72, `Cue ${name} too long: ${(data.length / rate).toFixed(3)}s`)
}
console.log('✓ All', cueNames.length, 'procedural Foley audio cue envelopes passed')

const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.cues = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.cues.push(Math.round(this.buffer.duration * 1000))
      return start.apply(this, args)
    }
  })
  await page.goto(process.env.VISE_URL || 'http://localhost:3000/')
  const meta = dailyMeta()
  const v = createVise(meta.categoryIdx, meta.seed)
  await page.waitForSelector('#answer-input')
  await page.evaluate(() => (window.cues = []))

  // A fresh player can submit without sound. Enable audio explicitly and reload.
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Unmute audio')
  await page.fill('#answer-input', 'zzqzx')
  await page.click('#enter')
  assert.deepEqual(await page.evaluate(() => window.cues), [])
  await page.click('#sound')
  await page.reload()
  await page.waitForSelector('#answer-input')
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Mute audio')
  await page.evaluate(() => (window.cues = []))

  // Typing should remain completely silent
  await page.keyboard.type('Test')
  await page.waitForTimeout(300)
  assert.deepEqual(await page.evaluate(() => window.cues), [], 'Typing should be silent')

  // Unknown cue plays
  await page.fill('#answer-input', 'zzqzx')
  await page.click('#enter')
  await page.waitForTimeout(120)
  assert.ok((await page.evaluate(() => window.cues.length)) >= 1, 'Unknown cue should play')

  // Valid answer triggers stamp + clear cues polyphonically
  await page.evaluate(() => (window.cues = []))
  await page.fill('#answer-input', v.jaws[0].survivors[0].name)
  await page.click('#enter')
  await page.waitForSelector('#cleared-panel:not([hidden])')
  const cuesAfterHit = await page.evaluate(() => window.cues)
  assert.ok(cuesAfterHit.length >= 2, 'Expected stamp + clear cues, got ' + cuesAfterHit)

  await page.click('#sound')
  await page.reload()
  await page.waitForSelector('#answer-input')
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Unmute audio')
  assert.deepEqual(errors, [])
  console.log('✓ Runtime audio test passed (opt-in, persistence, silent typing, unknown, stamp, clear)')
} finally {
  await browser.close()
}
