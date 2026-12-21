import {render,rate} from './cues.js'
// Phone fallback. Generate mono PCM directly so playback doesn't require
// an AudioContext. Reuse a media element across gestures on mobile Safari.
let player,enabled=false
const samples=new Map()
function synth(name){
  const data=render(name)
  const length=data.length
  const bytes=new ArrayBuffer(44+length*2)
  const wav=new DataView(bytes)
  function string(at,s){for(let i=0;i<s.length;i++)wav.setUint8(at+i,s.charCodeAt(i))}
  const u32=(i,v)=>wav.setUint32(i,v,true)
  const u16=(i,v)=>wav.setUint16(i,v,true)
  string(0,'RIFF');u32(4,bytes.byteLength-8);string(8,'WAVEfmt ')
  u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2)
  u16(32,2);u16(34,16);string(36,'data');u32(40,length*2)
  data.forEach((s,i)=>wav.setInt16(44+i*2,32767*Math.max(-1,Math.min(1,s)),true))
  return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
}
export function stop(){
  enabled=false
  player?.pause()
}
export function play(name){
  if(!window.Audio)return Promise.resolve(false)
  if(!samples.has(name))samples.set(name,synth(name))
  if(!player){
    player=new Audio()
    player.playsInline=true
  }
  enabled=true
  player.src=samples.get(name)
  return player.play().then(()=>true).catch(err=>{
    if(enabled&&err.name!=='AbortError')window.dispatchEvent(new Event('soundblocked'))
    return false
  })
}
