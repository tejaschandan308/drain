import {mkdirSync} from "node:fs"; mkdirSync("scratch",{recursive:true})
import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const page=await browser.newPage()
page.on('pageerror',e=>console.error(e))
await page.goto('http://localhost:3000')
for(const [width,height] of [[1440,900],[390,844],[390,380],[1280,720],[320,568],[800,1050]]){
await page.setViewportSize({width,height})
await page.waitForTimeout(500)
await page.screenshot({path:'scratch/'+height+'.png'})
}
await browser.close()
