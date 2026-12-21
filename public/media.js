// Phone fallback. Generate mono PCM directly so playback doesn't require
// an AudioContext. Reuse a media element across gestures on mobile Safari.
let player,enabled=false
const samples=new Map()
const cues={
  chime:[[523,523,.23],[659,659,.24,.14],[784,784,.4,.28]],
  type:[[1250,500,.05]],
  relay:[[650,230,.09]],
  reject:[[280,124,.27],[240,95,.22,.11]],
  heart:[[220,83,.17],[180,76,.17,.13]],
  surge:[[460,460,.16],[660,660,.16,.06],[925,925,.25,.12]],
  clutch:[[390,523,.15],[659,659,.18,.06],[784,784,.21,.12],[1047,1047,.3,.18]],
  collapse:[[720,70,.62],[184,55,.29,.39]],
  print:Array.from({length:16},(_,i)=>[570+i%3*90,340,.052,i*.052]),
  tear:[[1550,140,.24]]
}
function synth(name){
  const rate=24000
  const notes=cues[name]
  const length=Math.ceil(rate*Math.max(...notes.map(([, ,duration,start=0])=>duration+start)))
  const data=new Float32Array(length)
  for(const [from,to,duration,start=0] of notes){
    const offset=Math.round(start*rate)
    for(let i=0;i<duration*rate&&offset+i<length;i++){
      const t=i/rate,u=t/duration
      const phase=2*Math.PI*t*(from+(to-from)*u/2)
      const wave=Math.sin(phase)+.21*Math.sin(phase*2)
      const noise=['relay','print','tear','type'].includes(name)?Math.random()-.5:0
      data[offset+i]+=(wave*.49+noise*.7)*Math.min(1,i/75)*(1-u)**1.7
    }
  }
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
let protectedUntil=0
export function stop(){
  enabled=false
  player?.pause()
  protectedUntil=0
}
export function play(name){
  if(!window.Audio)return Promise.resolve(false)
  const now=performance.now()
  if(now<protectedUntil&&['type','relay','heart'].includes(name))return
  if(!samples.has(name))samples.set(name,synth(name))
  if(!player){
    player=new Audio()
    player.playsInline=true
  }
  enabled=true
  protectedUntil=now+({chime:620,surge:220,clutch:400,collapse:630,heart:190,reject:200}[name]||0)
  player.src=samples.get(name)
  return player.play().then(()=>true).catch(err=>{
    if(enabled&&err.name!=='AbortError')window.dispatchEvent(new Event('soundblocked'))
    return false
  })
}
