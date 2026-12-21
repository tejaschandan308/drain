import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
const url=process.env.DRAIN_URL||'http://localhost:3000/'
try{
  for(const media of [false,true]){
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(useMedia=>{
      localStorage.setItem('drain:mediaMode',JSON.stringify(useMedia))
      const connect=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(to,...args){
        if(to===this.context.destination){
          window.ctx=this.context
          const analyzer=this.context.createAnalyser()
          connect.call(this,analyzer)
          const buffer=new Float32Array(analyzer.fftSize)
          window.peak=0
          setInterval(()=>{
            analyzer.getFloatTimeDomainData(buffer)
            window.peak=Math.max(peak,...buffer)
          },20)
        }
        return connect.call(this,to,...args)
      }
      const play=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(){
        window.player=this
        if(window.deny)return Promise.reject(new DOMException('Interrupted','NotAllowedError'))
        return play.call(this)
      }
    },media)
    for(const [index,guess] of [[2,'France'],[0,'Paris']]){
      await page.goto(url)
      await page.tap('#switch')
      await page.locator('.option').nth(2).tap()
      if(index===0){
        await page.tap('#switch')
        // Interrupt playback while the prompt picker is open.
        if(!media)await page.evaluate(()=>ctx.suspend())
        await page.locator('.option').nth(0).tap()
        if(!media)assert.equal(await page.evaluate(()=>ctx.state),'running')
      }
      await page.waitForTimeout(200)
      await page.evaluate(()=>window.peak=0)
      await page.fill('input',guess)
      await page.tap('#enter')
      assert.equal(await page.textContent('#count'),'1')
      await page.waitForFunction(flag=>flag?window.player?.currentTime>.10:window.peak>.1,media,{timeout:3000})
      console.log(media?'Media':'Web Audio',await page.textContent('h1'),'hit played')
    }
    if(media){
      await page.goto(url+'?retry=1')
      await page.evaluate(()=>window.deny=true)
      await page.tap('#switch')
      await page.locator('.option').first().tap()
      await page.evaluate(()=>window.deny=false)
      await page.tap('input')
      await page.waitForFunction(()=>window.player?.currentTime>0,null,{timeout:3000})
      console.log('Recovered blocked media on next input tap')
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
