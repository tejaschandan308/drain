// Both playback paths use the same rendered, peak-bounded mono instrument.
export const rate = 24000
const root = 293.665 // D4. Success rises a fifth, a clutch adds the octave.
export function render(name) {
  const parts = []
  // Each resonance has a rounded attack and a decay that reaches zero.
  function tone(start, hz, length, level, attack=.004, drop=0) {
    parts.push({start,hz,length,level,attack,drop})
  }
  function felt(start, hz, level, duration=.26) {
    tone(start, hz, duration, level)
    tone(start, hz*2.005, duration*.42, level*.17, .002)
    tone(start, hz*3.04, .035, level*.055, .002)
  }
  function latch(t,level) {
    tone(t, 318,.054,level,.0017,62)
    tone(t, 805,.027,level*.38,.0013,120)
  }
  switch(name) {
    case 'test':
      for(const [i,hz] of [root,root*1.5,root*2].entries())felt(i*.16,hz,.215)
      break
    case 'relay': latch(0,.084);break
    case 'hit':
    case 'save':
      latch(0,.098)
      felt(.009,root,.19,.185)
      felt(.077,root*1.5,.216,.26)
      if(name==='save')felt(.16,root*2,.205,.39)
      break
    case 'miss':
      tone(0,root*.75,.16,.17,.004,58)
      tone(0,root*1.5,.078,.052,.003,116)
      break
    case 'repeat':
      latch(0,.136);latch(.084,.108);break
    case 'heart':
      // The second partial keeps the pulse audible on small speakers.
      for(const [t,g] of [[0,.174],[.124,.092]]){
        tone(t,112,.153,g,.009,34)
        tone(t,224,.126,g*.65,.008,68)
      }
      break
    case 'empty':
      felt(0,root,.15,.17)
      felt(.128,root*.5,.196,.41)
      break
    case 'print':
      // Two short advances of the same paper roller and a soft stop.
      for(const t of [0,.167]){
        tone(t,216,.147,.057,.016,24)
        for(let i=0;i<5;i++)latch(t+i*.023,.039)
      }
      latch(.337,.075)
      break
    case 'tear':
      for(let i=0;i<7;i++)tone(i*.012,510+i*48,.032,.055,.002,140)
      break
    default: throw Error('Unknown sound: '+name)
  }
  const data=new Float32Array(Math.ceil(rate*Math.max(...parts.map(p=>p.start+p.length))))
  for(const {start,hz,length,level,attack,drop} of parts){
    const offset=Math.round(start*rate)
    for(let i=0;i<length*rate;i++){
      const t=i/rate
      const phase=2*Math.PI*t*(hz-drop*t/(2*length))
      const envelope=t<attack?Math.sin(t/attack*Math.PI*.5)**2:((length-t)/(length-attack))**2.7
      data[offset+i]+=level*envelope*Math.sin(phase)
    }
  }
  return data
}
