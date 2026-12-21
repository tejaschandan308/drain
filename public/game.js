import {plot,reverse,caption,linkFor,png,offline} from './ticket.js'
import {prompts,matcher} from './data.js'
import * as audio from './audio.js'
import * as art from './art.js'
const $=s=>document.querySelector(s)
const dialog=$('dialog'), input=$('input'),form=$('form'),hint=$('#hint'),game=$('#game')
const icons={
  sound:'M2 9h4l6-5v16l-6-5H2z',
  mute:'M3 9h4l5-5v16l-5-5H3zM17 10l5 5m0-5-5 5',
  stats:'M4 22V3l2 1 3-2 3 2 3-2 3 2 2-1v19l-4-2-4 2-4-2zM8 9h8m-8 5h5',
  help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M9.5 9a2.5 2.5 0 1 1 4 2c-1 .8-1.5 1-1.5 2.3M12 17h.01',
  enter:'M20 5v9H5m5-5-5 5 5 5',
  close:'M6 6l12 12M18 6 6 18',share:'M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/>${id==='sound'?'<path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>':''}</svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
function read(key,fallback){try{return JSON.parse(localStorage.getItem('drain:'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('drain:'+key,JSON.stringify(value))}catch{}}
const daily=Math.floor(Date.now()/86400000)-20453
const today=((daily-1)%4+4)%4
const challenge=location.hash.match(/^#duel=([0-3])-(\d{1,3})-(\d{1,5})$/)
let target=challenge&&{score:+challenge[2],time:+challenge[3]/10}
let index=challenge?+challenge[1]:today
let mode,find,answers,elapsed,seconds,speed,closest,started,nextBeat,history,muted=read('muted',false)
let samples=[],lastSecond,feedback,deadline,previousFrame=-Infinity
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches
const animate=(node,frames,ms)=>{if(!motion)node.animate(frames,{duration:ms,easing:'ease-out'})}
const focus=()=>input.focus({preventScroll:true})
function layout(){
  const v=window.visualViewport
  const height=Math.min(innerHeight,v?.height||innerHeight)
  document.documentElement.style.setProperty('--vh',height+'px')
  document.body.classList.toggle('compact',height<525||height<innerHeight*.78||height<635&&document.activeElement===input&&innerWidth<600&&screen.height-height>180)
  document.body.style.top=(v?.offsetTop||0)+'px'

}
window.addEventListener('resize',layout)
window.visualViewport?.addEventListener('resize',layout)
window.visualViewport?.addEventListener('scroll',layout)
document.fonts.ready.then(layout)
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
let mediaMode=read('mediaMode',ios&&!navigator.audioSession)
audio.useMedia(mediaMode)
function updateSpeaker(){
  const button=$('#sound')
  button.innerHTML=icon(muted?'mute':'sound')
  button.setAttribute('aria-label',mode==='live'?(muted?'Enable audio':'Mute audio'):'Sound settings')
}
function setMuted(value){
  muted=value;audio.mute(muted);save('muted',muted)
  updateSpeaker()
}
setMuted(muted)
function soundStatus(text){
  if($('#audioStatus'))$('#audioStatus').textContent=text
}
let testing=0
function testSound(useMedia){
  const id=++testing
  mediaMode=useMedia
  audio.useMedia(mediaMode)
  setMuted(false)
  const playing=audio.test()
  mediaMode=audio.state()==='media'
  save('mediaMode',mediaMode)
  $('#webTest').classList.toggle('selected',!mediaMode)
  $('#mediaTest').classList.toggle('selected',mediaMode)
  $('#quiet').textContent='Mute game'
  soundStatus('Listen for three rising notes.')
  if(mediaMode){
    playing?.then(ok=>{
      if(testing===id&&!ok)soundStatus('Playback blocked. Try opening this page directly in Safari.')
    })
  }else setTimeout(()=>{
    if(testing===id&&audio.state()!=='running')soundStatus('Audio paused by browser. Try Media audio.')
  },600)
}
window.addEventListener('soundblocked',()=>soundStatus('Playback blocked. Open the game in Safari and try again.'))
$('#sound').onclick=()=>{
  if(mode==='live'){
    setMuted(!muted)
    if(!muted)audio.test()
    focus()
    return
  }
  modal(`<div class="small">DRAIN / Audio</div><h2>Sound check</h2>
    <p>Tap a mode to play three notes. The game remembers your choice.</p>
    <button class="option ${mediaMode?'':'selected'}" id="webTest">Full mix <small>Test ▶</small></button>
    <button class="option ${mediaMode?'selected':''}" id="mediaTest">Media audio <small>Test ▶</small></button>
    <p id="audioStatus" role="status">${muted?'Game muted. Tap either test to unmute.':'If the full mix is silent, try Media audio.'}</p>
    <p>On iPhone, open in Safari and turn up media volume while testing. Check Bluetooth output too.</p>
    <button class="option" id="quiet">${muted?'Enable sound':'Mute game'}</button>
    <button class="primary" id="soundDone">Done</button>`)
  $('#mediaTest').onclick=()=>testSound(true)
  $('#webTest').onclick=()=>testSound(false)
  $('#quiet').onclick=()=>{
    if(muted)testSound(mediaMode)
    else{
      ++testing
      setMuted(true)
      $('#quiet').textContent='Enable sound'
      soundStatus('Game muted.')
    }
  }
  $('#soundDone').onclick=close
}
function reset(){
  samples=[];lastSecond=15
  art.reset()
  $('#results').hidden=true
  document.body.classList.remove('done')
  $('#switch').disabled=false
  $('#display').textContent=''
  $('#challenge').textContent=offline?'Copy duel code':'Copy duel link'
  mode='ready';answers=[];elapsed=0;seconds=15;speed=1;closest=null
  clearTimeout(feedback)
  find=matcher(prompts[index][1])
  history=read('scores'+index,{runs:0,score:0,time:0})
  document.body.classList.remove('playing')
  $('h1').textContent=prompts[index][0]
  $('.title').classList.toggle('long',index===2||index===3)
  $('#mode').textContent=target?'Friend duel':index===today?'Daily #'+daily:'Practice'
  $('#duel').textContent=target?'Beat '+target.score+' answers in '+target.time.toFixed(1)+'s':''
  input.value='';input.disabled=false
  $('#chain').replaceChildren()
  hint.className=''
  hint.innerHTML='Type to start <span>•</span> +4s per hit'
  nextBeat=0
  updateSpeaker();drawStats();layout()
}
function drawStats(){
  $('#count').textContent=answers.length
  $('#rate').textContent=speed.toFixed(1)+'×'
}
function status(message,bad=false){
  const panel=$('#display')
  clearTimeout(feedback);panel.textContent=message;panel.className=bad?'bad':''
  panel.style.fontSize=message.length>11?'calc(1.45 * var(--u))':''
  feedback=setTimeout(()=>{panel.className='';panel.style.fontSize='';panel.textContent='Next answer'},1200)
}
// With ramp v(t) = 1 + t/50, the remaining tank is the integral to the deadline.
function update(now){
  if(mode!=='live')return
  elapsed=Math.min(deadline,(now-started)/1000)
  speed=1+elapsed/50
  seconds=Math.max(0,(deadline-elapsed)*(1+(deadline+elapsed)/100))
  if(seconds<=0){finish();return}
  if(seconds<=5&&now>=nextBeat){
    nextBeat=now+315+seconds*77
    audio.heart();art.thump()
    animate($('#tank'),[{transform:'scale(1.014)'},{transform:'scale(1)'}],240)
  }
  const whole=Math.ceil(seconds)
  if(lastSecond!==whole&&seconds>5)audio.relay()
  lastSecond=whole
  if($('#rate').textContent!==speed.toFixed(1)+'×')drawStats()
}
function refill(){deadline=100*seconds/(Math.sqrt((50+elapsed)**2+100*seconds)+50+elapsed)+elapsed}
function loop(now){
  requestAnimationFrame(loop)
  if(now-previousFrame<(mode==='live'?14:31))return
  previousFrame=now
  if(mode!=='live')return
  update(performance.now())
  art.frame(now,seconds)
}
function start(){
  if(mode!=='ready')return
  started=performance.now();mode='live';updateSpeaker();refill()
  document.body.classList.add('playing')
  $('#switch').disabled=true;status('Press Enter')
  audio.pressure(1,false)
}
input.oninput=()=>{
  audio.unlock()
  if(input.value.trim())start()
  audio.type()
}
function enableOnInteraction(event){
  if(!event.target.closest('#sound,dialog'))audio.unlock()
}
document.addEventListener('pointerdown',enableOnInteraction)
document.addEventListener('touchend',enableOnInteraction,{passive:true})
document.addEventListener('click',enableOnInteraction)
$('#sound').onpointerdown=e=>e.preventDefault()
document.addEventListener('keydown',e=>{
  enableOnInteraction(e)
  if(mode==='over'&&!dialog.open&&e.key==='Enter'&&!e.repeat&&document.activeElement===document.body&&!$('#results').hidden){e.preventDefault();$('#retry').click();return}
  if(!dialog.open&&mode!=='over'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.length===1&&e.key!==' ')focus()
})
$('#enter').onpointerdown=e=>e.preventDefault()
form.onsubmit=e=>{
  e.preventDefault()
  art.press()
  if(mode==='over')return
  focus()
  const raw=input.value.trim()
  if(!raw)return
  start();update(performance.now())
  if(mode!=='live')return
  const name=find(raw)
  input.value=''
  if(!name||answers.includes(name)){
    status(name?'Already used':'Try again',true)
    audio.reject(!!name)
    animate(form,[0,-8,7,-5,3,0].map(x=>({transform:'translateX('+x+'px)',borderColor:x?'#ff4259':''})),265)
    return
  }
  const clutch=seconds<2
  if(!closest||closest.left>seconds)closest={name,left:seconds}
  const gain=Math.min(4,15-seconds)
  samples.push([elapsed,seconds,seconds+gain])
  seconds+=gain;refill();lastSecond=Math.ceil(seconds)
  answers.push(name)
  nextBeat=performance.now()+680
  const chip=document.createElement('span')
  chip.textContent=name
  $('#chain').prepend(chip)
  if($('#chain').children.length>3)$('#chain').lastChild.remove()
  drawStats()
  const amount=gain<.1?'Full':'+'+Number(gain.toFixed(1))+'s'
  status(name.length<10?name+' '+amount:clutch?'Nice save!':amount)

  audio.surge(answers.length,clutch);audio.pressure(speed,seconds<=5)
  art.hit(clutch)
  art.frame(performance.now(),seconds)
}
setInterval(()=>{if(mode==='live')audio.pressure(speed,seconds<=5)},230)
function modal(html,closable=true){
  $('#close').hidden=!closable
  $('#content').innerHTML=html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function close(){dialog.close();if(mode==='ready'&&!matchMedia('(pointer:coarse)').matches)focus()}
dialog.oncancel=e=>{e.preventDefault();close()}
$('#close').onclick=close
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)close()
}
function choose(){
  modal('<div class="small">Choose your game</div><h2>Switch prompt</h2>'+prompts.map(([title],i)=>`<button class="option ${index===i?'selected':''}">${title}<small>${today===i?'Daily #'+daily:'Practice'}</small></button>`).join(''))
  document.querySelectorAll('.option').forEach((btn,i)=>btn.onclick=()=>{
    selectPrompt(i)
    close()
  })
}
function selectPrompt(i){
  if(mode==='live')return
  index=i;target=null
  if(location.hash&&!offline)window.history.replaceState(null,'',location.href.split('#')[0])
  audio.relay();reset()
}
$('#switch').onclick=choose
$('#prev').onclick=()=>selectPrompt((index+prompts.length-1)%prompts.length)
$('#next').onclick=()=>selectPrompt((index+1)%prompts.length)
$('#help').onclick=()=>{
  modal(`<div class="small">How to play</div><h2>Stay alive</h2>
  <p>Type a <strong>new answer</strong> and press <strong>Enter</strong>. Your first keystroke starts the 15-second tank.</p>
  <p>Each hit adds <strong>4 seconds</strong>, up to 15. Misses and repeats cost only the time you spend. The drain gets faster until you run dry.</p>
  <p>Most answers wins. Survival time breaks ties. The daily prompt changes at midnight UTC.</p>
  <p><strong>${prompts[index][0]}</strong><br>${prompts[index][2]}</p>
  <p>Drag a printed ticket sideways to share. Tap the printer to see past runs.</p>
  ${offline?'<button class="option" id="code">Enter duel code</button>':''}<button class="primary" id="go">Got it</button>`)
  $('#go').onclick=close
  if(offline)$('#code').onclick=()=>{
    const value=prompt('Enter a DRAIN duel code')
    if(value===null)return
    const match=value.trim().match(/^DRAIN-([0-3])-(\d{1,3})-(\d{1,5})$/i)
    if(!match){$('#code').textContent='Invalid code · Try again';return}
    index=+match[1];target={score:+match[2],time:+match[3]/10}
    reset();close()
  }
}
function metrics(score,time,third,label){
  return `<div class="result"><div><b>${score}</b>Answers</div><div><b>${time.toFixed(1)}s</b>Survived</div><div><b>${third}</b>${label}</div></div>`
}
let current,noticeTimer
const paper=$('#paper'),ticket=$('#ticket')
function archive(){
  const runs=read('tickets',[])
  modal(`<div class="small">Ticket collection</div><h2>${prompts[index][0]}</h2>
    ${metrics(history.score,history.time,history.runs,'Runs')}
    <p>${history.runs?'Personal best on this device.':'Finish a run to print your first ticket.'}</p>
    ${runs.length?'<div class="small">Recent runs · all prompts</div>':''}
    ${runs.map(run=>`<button class="option"><span>${prompts[run.index][0]}<br><small>${new Date(run.date).toLocaleDateString()}</small></span>${run.answers.length} hits · ${run.time}s</button>`).join('')}`)
  dialog.querySelectorAll('.option').forEach((button,i)=>button.onclick=()=>{
    dialog.close()
    selectPrompt(runs[i].index)
    showTicket(runs[i])
  })
}
$('#stats').onclick=$('.printer').onclick=archive
function finish(){
  mode='over';updateSpeaker();audio.collapse();clearTimeout(feedback);drawStats()
  input.blur();input.disabled=true
  $('#display').textContent='Drained.'
  const time=+elapsed.toFixed(1),score=answers.length
  const compare=o=>score-o.score||time-o.time
  const best=compare(history)>0
  const record=best&&history.runs>0
  history=best?{time,score,runs:history.runs+1}:{...history,runs:history.runs+1}
  save('scores'+index,history)
  const verdict=target?(compare(target)>0?'Duel won':compare(target)===0?'Dead heat':'Duel lost'):null
  const run={index,answers,closest,peak:speed.toFixed(1),time,record,verdict,date:Date.now(),
    daily:index===today?daily:null,samples,partial:input.value.trim().slice(0,30)}
  save('tickets',[run,...read('tickets',[])].slice(0,50))
  animate($('#tank'),[{filter:'brightness(1.45)'},{filter:'brightness(.54)'}],950)
  setTimeout(()=>{audio.print();showTicket(run)},960)
}
function showTicket(run){
  current=run;mode='over';input.disabled=true
  document.body.classList.remove('playing','low')
  document.body.classList.add('done')
  $('#mode').textContent=run.daily?'Daily #'+run.daily:'Practice'
  $('#notice').textContent=''
  $('#results').hidden=false
  flip(false)
  plot(paper,run);reverse(run)
  animate(ticket,[{transform:'translateY(-101%)'},{transform:'translateY(-72%)',offset:.24},{transform:'translateY(-70%)',offset:.32},{transform:'translateY(0%)'}],880)
}
const stub=Array.from({length:43},(_,i)=>i*100/42+'% '+(i%2?82:100)+'%')
$('.printer i').style.setProperty('--tear','polygon(0 0, '+stub.join(',')+', 100% 0)')
const teeth=Array.from({length:81},(_,i)=>i*1.25+'% '+(i%2?99.1:100)+'%')
document.body.style.setProperty('--tear','polygon(0 0, '+teeth.join(',')+', 100% 0)')
function flip(back){
  $('#back').hidden=!back
  paper.style.visibility=back?'hidden':'visible'
  $('#flip').textContent=back?'Show score':'Flip ticket'
}
$('#flip').onclick=()=>{
  audio.relay()
  flip($('#back').hidden)
  animate(ticket,[{transform:'rotateY(-86deg)'},{transform:'rotateY(0deg)'}],240)
}
$('#retry').onclick=()=>{audio.relay();reset();focus()}
$('#another').onclick=choose
function notice(message){
  clearTimeout(noticeTimer)
  $('#notice').textContent=message
  noticeTimer=setTimeout(()=>$('#notice').textContent='',3000)
}
async function copy(text,message){
  try{await navigator.clipboard.writeText(text);notice(message)}
  catch{
    clearTimeout(noticeTimer)
    const field=document.createElement('textarea');field.value=text;field.readOnly=true
    $('#notice').replaceChildren(field);field.select()
    field.onblur=()=>field.remove()
  }
}
$('#challenge').onclick=()=>copy(linkFor(current),offline?'Duel code copied':'Duel link copied')
function download(){
  const a=document.createElement('a')
  a.href=paper.toDataURL();a.download='DRAIN-'+current.date+'.png';a.click()
}
$('#card').onclick=download
async function share(){
  audio.tear()
  const url=linkFor(current)
  const title='DRAIN · '+caption(current)
  const text=title+'\n'+current.answers.length+' answers · '+current.time+'s · '+current.peak+'× drain\nBeat that.'
  if(navigator.share)try{
    const file=new File([await png()],'DRAIN.png',{type:'image/png'})
    const files=[file]
    if(navigator.canShare?.({files}))await navigator.share({title,text:text+'\n'+url,files})
    else await navigator.share(offline?{title,text:text+'\n'+url}:{title,text,url})
    return
  }catch(err){if(err.name==='AbortError')return}
  download()
  await copy(text+'\n'+url,'Ticket saved · duel copied')
}
$('#share').onclick=share
let drag=null
ticket.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  ticket.setPointerCapture(e.pointerId);drag=e.clientX
}
ticket.onpointermove=e=>{
  if(drag===null||!e.isPrimary)return
  const d=e.clientX-drag
  ticket.style.transform='translateX('+d*.55+'px) rotate('+d/16+'deg)'
}
ticket.onpointerup=e=>{
  if(drag===null||!e.isPrimary)return
  const d=e.clientX-drag
  drag=null;ticket.style.transform=''
  if(Math.abs(d)>ticket.clientWidth*.26){
    animate(ticket,[{transform:'translateX('+d*.55+'px)'},{transform:'translateX('+Math.sign(d)*145+'%)',opacity:0,offset:.53},{opacity:0,offset:.56},{opacity:1}],430)
    share()
  }
}
ticket.onpointercancel=()=>{drag=null;ticket.style.transform=''}
reset();requestAnimationFrame(loop)