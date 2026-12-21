import {existsSync, mkdirSync} from 'node:fs'
import {chromium} from 'playwright'

mkdirSync('scratch', {recursive: true})
const execPath = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find(existsSync)
const browser = await chromium.launch({executablePath: execPath, args: ['--no-sandbox']})
const page = await browser.newPage()
page.on('pageerror', e => console.error(e))
await page.goto('http://localhost:3000')
for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [390, 380]]) {
  await page.setViewportSize({width, height})
  await page.waitForTimeout(300)
  await page.screenshot({path: `scratch/view-${width}x${height}.png`})
}
await browser.close()
console.log('Saved previews to scratch/')
