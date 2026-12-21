import * as media from './media.js'
let fallback=false,started=false
export function useMedia(value){
  fallback=value
  media.stop()
  if(context)master.gain.setTargetAtTime(muted||fallback?0:.82,context.currentTime,.01)
}
export function state(){
  return fallback?'media':context?.state||'inactive'
}
function blocked(){
  window.dispatchEvent(new Event('soundblocked'))
}
let context,master,hum,filter,noise,muted=false
export function unlock(){
  if(muted)return
  const fresh=!started
  started=true
  // A playback session uses iPhone media volume instead of ringer volume.
  try{
    if(navigator.audioSession && navigator.audioSession.type!=='playback')
      navigator.audioSession.type='playback'
  }catch{}
  if(fallback){if(fresh)chime();return}
  if(context?.state==='closed')context=null
  if(!context){
    const Audio=window.AudioContext||window.webkitAudioContext
    try{context=new Audio()}catch{
      useMedia(true)
      if(fresh)chime()
      return
    }
    master=context.createGain()
    master.gain.value=muted?0:.82
    const compressor=context.createDynamicsCompressor()
    master.connect(compressor).connect(context.destination)
    hum=context.createGain();hum.gain.value=0
    filter=context.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=130
    filter.connect(hum).connect(master)
    for(const f of [55,110.7,164.8,220.2]){
      const o=context.createOscillator()
      o.type='sawtooth';o.frequency.value=f;o.connect(filter);o.start()
    }
    noise=context.createBuffer(1,context.sampleRate,context.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(context.state!=='running')context.resume().catch(blocked)
  if(fresh)chime()
}
export function mute(value){
  muted=value
  if(muted)media.stop()
  if(context)master.gain.setTargetAtTime(value||fallback?0:.82,context.currentTime,.02)
}
function note(f,end,volume,duration,delay=0,type='sine'){
  if(!context||muted||fallback)return
  const start=context.currentTime+delay
  const o=context.createOscillator(),g=context.createGain()
  o.type=type;o.frequency.setValueAtTime(f,start);o.frequency.exponentialRampToValueAtTime(end,start+duration)
  g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+.006)
  g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  o.connect(g).connect(master);o.start(start);o.stop(start+duration+.02)
}
function air(from,to,duration,volume,delay=0){
  if(!context||muted||fallback)return
  const source=context.createBufferSource(),bp=context.createBiquadFilter(),g=context.createGain(),t=context.currentTime+delay
  source.buffer=noise;bp.type='bandpass';bp.Q.value=2
  bp.frequency.setValueAtTime(from,t);bp.frequency.exponentialRampToValueAtTime(to,t+duration)
  g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration)
  source.connect(bp).connect(g).connect(master);source.start(t);source.stop(t+duration)
}
export function pressure(speed,danger){
  if(!context||fallback)return
  filter.frequency.setTargetAtTime(220+Math.min(700,220*Math.max(0,speed-1))+(danger?180:0),context.currentTime,.3)
  hum.gain.setTargetAtTime(speed?Math.min(.11,.036*speed)+(danger?.027:0):0,context.currentTime,.12)
}
export function test(){
  const alreadyStarted=started
  unlock()
  if(alreadyStarted)return chime()
}
export function chime(){
  if(fallback)return muted?undefined:media.play('chime')
  for(const [i,f] of [523,659,784].entries())note(f,f,.36,.42,.14*i,'triangle')
}
export function type(){
  if(fallback)return muted?undefined:media.play('type')
  note(690+Math.random()*180,294,.13,.063,0,'triangle')
  air(4100,1100,.044,.37)
}
export function relay(delay=0){
  if(fallback)return muted?undefined:media.play('relay')
  air(3000,600,.06,.28,delay)
  note(510,215,.12,.075,delay,'triangle')
}
export function reject(duplicate){
  if(fallback)return muted?undefined:media.play('reject')
  note(270,95,.27,.25,0,'triangle');air(810,240,.17,.42)
  if(duplicate)note(270,95,.27,.25,.113,'triangle')
  else note(145,92,.10,.17,.02,'sawtooth')
}
export function heart(){
  if(fallback)return muted?undefined:media.play('heart')
  relay();note(166,48,.58,.25);note(105,56,.38,.22,.105)
  note(320,137,.24,.2,0,'triangle')
  air(360,110,.15,.34)
}
export function surge(n,clutch){
  if(fallback)return muted?undefined:media.play(clutch?'clutch':'surge')
  const root=[330,392,440,494,587,660][(n-1)%6]
  air(3500,820,.088,.75);air(880,290,.155,.74,.058)
  note(288,65,.53,.32,.048,'triangle')
  for(const [i,r] of (clutch?[.5,1,1.5,2,3]:[1,1.5]).entries())note(root*r*.98,root*r,.22/(1+i*.38),.45+i*.04,.057*i+.08,'triangle')
  if(clutch)note(100,620,.08,.44,0,'sawtooth')
}
export function collapse(){
  if(fallback)return muted?undefined:media.play('collapse')
  pressure(0,false)
  relay();air(2100,110,.37,.47);note(510,35,.32,.61,0,'triangle')
  note(120,50,.33,.22,.39)
}
export function print(){
  if(fallback)return muted?undefined:media.play('print')
  for(let i=0;i<20;i++){
    const t=i*.041
    air(2400,850,.06,.25,t)
    note(420+i%3*70,305,.075,.072,t,'sawtooth')
  }
  relay(.85)
}
export function tear(){
  if(fallback)return muted?undefined:media.play('tear')
  for(let i=0;i<8;i++)air(1400+i*360,490,.098,.49,.015*i)
}
