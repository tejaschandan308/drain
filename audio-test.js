import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {render, rate} from './public/cues.js'

const cues = [
  'relay', 'test', 'unknown', 'autocorrect', 'heart', 'strain', 'diamond', 'shatter', 'crack',
  ...[0, 1, 2, 3, 4, 5].map(i => 'slam' + i), ...[0, 1, 2, 3, 4].map(i => 'key' + i), 'tier0', 'tier1', 'tier2',
]
for (const name of cues) {
  const data = render(name)
  const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  assert.deepEqual(data, render(name), `${name} not deterministic`)
  assert.ok(peak > 0.02 && peak < 0.35, `${name} peak ${peak}`)
  assert.ok(Math.abs(data[0]) + Math.abs(data.at(-1)) < 1e-5, `${name} clicks at its edges`)
  assert.ok(data.length < rate * 2, `${name} too long`)
}
console.log(`✓ ${cues.length} generated sounds are clean`)

const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
const page = await browser.newPage()
await page.addInitScript(() => {
  window.plays = 0
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...a) {
    window.plays++
    return start.apply(this, a)
  }
})
await page.goto(process.env.VISE_URL || 'http://localhost:3000')
assert.equal(await page.evaluate(() => window.plays), 0, 'Silent before the first tap')
await page.click('#start')
await page.waitForTimeout(150)
assert.ok((await page.evaluate(() => window.plays)) > 0, 'Start makes a sound')
await page.click('#sound')
await page.evaluate(() => (window.plays = 0))
await page.fill('#answer', 'zzqzx')
await page.click('#go')
await page.waitForTimeout(1200)
assert.equal(await page.evaluate(() => window.plays), 0, 'Mute silences everything')
await browser.close()
console.log('✓ Sound starts on tap and mute holds')
