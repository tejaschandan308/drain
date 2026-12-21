import * as media from './media.js'
import {render,rate} from './cues.js'

let fallback=false, muted=false, started=false
let context, output, voice, protectedUntil=0
const buffers=new Map()

// A new event replaces the tail of the previous cue with a short fade.
// No independent percussion loop or queued sounds after a long frame.
function release(){
  if(!voice)return
  const {gain,source}=voice
  const t=context.currentTime
  gain.gain.setValueAtTime(1,t)
  gain.gain.linearRampToValueAtTime(0,t+.009)
  source.stop(t+.01)
  voice=null
}
function silence(){
  media.stop()
  release()
  protectedUntil=0
}
export function useMedia(value){
  silence()
  fallback=value
}
export function state(){
  return fallback?'media':context?.state||'inactive'
}
export function mute(value){
  muted=value
  if(muted)silence()
}
function blocked(){
  window.dispatchEvent(new Event('soundblocked'))
}
// The first attempt may be rejected before Safari accepts the touch.
// Retry inside the next gesture rather than waiting for a page reload.
window.addEventListener('soundblocked',()=>{
  started=false
  protectedUntil=0
})
export function unlock({prime=true}={}){
  if(muted)return
  const fresh=!started
  started=true
  try{
    if(navigator.audioSession && navigator.audioSession.type!=='playback')
      navigator.audioSession.type='playback'
  }catch{}
  if(!fallback){
    if(!context||context.state==='closed'){
      buffers.clear()
      voice=null
      const Audio=window.AudioContext||window.webkitAudioContext
      try{context=new Audio()}catch{fallback=true}
      if(!fallback){
        output=context.createGain()
        output.connect(context.destination)
      }
    }
    if(!fallback&&context.state!=='running')context.resume().catch(blocked)
  }
  // Prime playback with one soft latch on the first gesture only.
  if(fresh&&prime)play('relay')
}
function play(name){
  if(muted||document.hidden)return
  const now=performance.now()
  if(now<protectedUntil&&['heart','relay','print'].includes(name))return
  if(name==='hit'||name==='save')protectedUntil=now+610
  else if(name==='miss'||name==='repeat')protectedUntil=now+275
  else if(name==='empty')protectedUntil=now+700
  else if(name==='test')protectedUntil=now+560
  else protectedUntil=now+75
  if(fallback)return media.play(name)
  if(!context||context.state==='closed')return
  if(!buffers.has(name)){
    const samples=render(name)
    const buffer=context.createBuffer(1,samples.length,rate)
    buffer.getChannelData(0).set(samples)
    buffers.set(name,buffer)
  }
  release()
  const source=context.createBufferSource()
  const gain=context.createGain()
  source.buffer=buffers.get(name)
  source.connect(gain).connect(output)
  voice={gain,source}
  source.onended=()=>{if(voice?.source===source)voice=null}
  source.start()
}
export function prepareRound(){
  silence()
  unlock({prime:false})
  play('relay')
}
export function test(){
  unlock({prime:false})
  return play('test')
}
export const relay=()=>play('relay')
export const reject=duplicate=>play(duplicate?'repeat':'miss')
export const heart=()=>play('heart')
export const surge=clutch=>play(clutch?'save':'hit')
export const collapse=()=>play('empty')
export const print=()=>play('print')
export const tear=()=>play('tear')
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();started=false}})
