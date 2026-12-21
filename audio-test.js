import assert from 'node:assert/strict'
import {render,rate} from './public/cues.js'
import {chromium} from 'playwright'

for(const name of ['relay','test','hit','save','miss','repeat','heart','empty','print','tear']){
  const data=render(name)
  assert.deepEqual(data,render(name))
  assert.ok(Math.max(...data.map(Math.abs))<.31)
  assert.ok(Math.abs(data[0])+Math.abs(data.at(-1))<.00001)
  assert.ok(data.length<rate*.6)
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.cues=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      window.cues.push(Math.round(this.buffer.duration*1000))
      return start.apply(this,args)
    }
  })
  await page.goto(process.env.DRAIN_URL||'http://localhost:3000/')
  await page.click('#switch')
  await page.locator('.option').first().click()
  await page.evaluate(()=>window.cues=[])
  await page.keyboard.type('Paris')
  await page.waitForTimeout(1200)
  assert.deepEqual(await page.evaluate(()=>window.cues),[])
  for(const word of ['','Paris','xyz','London']){
    if(word)await page.fill('input',word)
    await page.keyboard.press('Enter')
  }
  assert.deepEqual(await page.evaluate(()=>window.cues.slice(0,4)),[337,138,160,337])
  await page.waitForFunction(()=>window.cues.includes(277))
  assert.deepEqual(errors,[])
  console.log('Passed quiet typing, consistent hit, repeat, miss and low-time cues.')
}finally{await browser.close()}
