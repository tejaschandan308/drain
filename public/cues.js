// Deterministic procedural Foley + tonal synthesizer for THE VISE.
// Shared by Web Audio and iOS Media fallback; 24 kHz mono, peak-bounded (< 0.35).
export const rate = 24000
const root = 293.665 // D4

function makeRng(seedStr) {
  let s = 2166136261 >>> 0
  for (let i = 0; i < seedStr.length; i++) {
    s = Math.imul(s ^ seedStr.charCodeAt(i), 16777619) >>> 0
  }
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return (s / 4294967296) * 2 - 1
  }
}

export function render(rawName) {
  const name = rawName === 'clamp' ? 'clamp1' : rawName === 'clear' ? 'clear0' : rawName
  const tones = []
  const noises = []
  const rand = makeRng('vise:' + name)

  function tone(start, hz, length, level, attack = 0.004, drop = 0, decayExp = 2.6, shape = 'sine') {
    tones.push({start, hz, length, level, attack, drop, decayExp, shape})
  }
  function felt(start, hz, level, duration = 0.24) {
    tone(start, hz, duration, level, 0.004, 0, 2.5)
    tone(start, hz * 2.004, duration * 0.42, level * 0.18, 0.002, 0, 3.0)
    tone(start, hz * 3.03, 0.036, level * 0.06, 0.002, 0, 3.4)
  }
  function noise(start, length, level, f0, f1 = f0, q = 1.6, mode = 'bp', attack = 0.003, decayExp = 2.2) {
    noises.push({start, length, level, f0, f1, q, mode, attack, decayExp})
  }
  function latch(t, level, hz = 320) {
    tone(t, hz, 0.048, level, 0.0014, 65, 2.8)
    tone(t, hz * 2.5, 0.022, level * 0.36, 0.001, 110, 3.2)
    noise(t, 0.014, level * 0.48, 2600, 1400, 2.2, 'bp', 0.001, 2.8)
  }
  function escapement(t, level, brightHz = 2350) {
    noise(t, 0.015, level, brightHz, brightHz * 0.72, 3.0, 'bp', 0.0008, 3.2)
    tone(t, 920, 0.012, level * 0.22, 0.001, 140, 3.0)
  }

  const bell = (start, hz, length, level) => {
    // Inharmonic partials: struck steel instead of a musical note.
    for (const [m, l] of [[1, 1], [1.51, 0.7], [2.13, 0.55], [2.87, 0.36], [4.1, 0.2]]) {
      tone(start, hz * m, length / Math.sqrt(m), level * l, 0.001, 0, 3.2)
    }
  }

  if (name.startsWith('slam')) {
    const idx = Number(name[4])
    tone(0, 165 + idx * 6, 0.55, 0.34, 0.002, 120, 2.2)
    tone(0, 82 + idx * 4, 0.6, 0.26, 0.002, 44, 2)
    noise(0, 0.3, 0.3, 1500, 160, 1.1, 'lp', 0.001, 2.6)
    noise(0, 0.05, 0.22, 3600, 1500, 1.4, 'bp', 0.001, 2.4)
    bell(0.004, 310 + idx * 46, 0.95, 0.07 + idx * 0.006)
    for (let i = 0; i < 9 - idx; i++) noise(0.12 + i * 0.034, 0.02, 0.035, 5200 - i * 320, 3000, 3, 'bp', 0.001, 3)
  } else if (name.startsWith('key')) {
    const idx = Number(name[3])
    noise(0, 0.012, 0.05, 3000 + idx * 260, 1800, 2.6, 'bp', 0.001, 3)
    tone(0, 480 + idx * 60, 0.028, 0.045, 0.001, 90, 3)
  } else if (name.startsWith('tier')) {
    const t = Number(name[4])
    latch(0, 0.09, 260)
    if (t === 0) {
      felt(0.01, root * 0.75, 0.16, 0.2)
    } else {
      const run = t === 1 ? [1, 1.4983] : [1, 1.2599, 1.4983, 2, 2.5198, 2.9966]
      run.forEach((m, i) => felt(0.01 + i * 0.062, root * m, 0.15, 0.3 + i * 0.05))
      if (t === 2) noise(0.2, 0.6, 0.03, 7000, 9000, 1.2, 'bp', 0.1, 1.8)
    }
  } else if (name === 'strain') {
    // Two seconds of steel that wants to give way.
    tone(0, 92, 1.32, 0.12, 0.7, -190, 0.5, 'saw')
    tone(0, 139, 1.32, 0.07, 0.9, -300, 0.5, 'saw')
    noise(0, 1.32, 0.1, 380, 5200, 2.4, 'bp', 1.1, 0.4)
    for (let i = 0; i < 16; i++) {
      const at = 1.28 * (1 - (1 - i / 16) ** 1.7)
      noise(at, 0.03, 0.07, 1800 + i * 160, 900, 3.4, 'bp', 0.001, 3)
    }
  } else if (name === 'diamond') {
    noise(0, 0.4, 0.2, 7000, 1400, 1, 'bp', 0.001, 2.2)
    tone(0, 146, 0.7, 0.2, 0.002, 80, 2)
    ;[1, 1.2599, 1.4983, 2, 2.5198, 2.9966, 4].forEach((m, i) => {
      felt(0.06 + i * 0.075, root * m, 0.12, 1.1)
      tone(0.06 + i * 0.075, root * m * 1.004, 1.3, 0.05, 0.01, 0, 2.2)
    })
    noise(0.3, 1.4, 0.022, 8200, 9600, 1.2, 'bp', 0.4, 1.6)
  } else if (name === 'shatter') {
    tone(0, 150, 0.7, 0.34, 0.002, 116, 2)
    noise(0, 0.5, 0.32, 2600, 180, 1, 'lp', 0.001, 2.2)
    for (let i = 0; i < 18; i++) tone(0.02 + i * 0.021, 1500 + ((i * 977) % 3600), 0.13, 0.05, 0.001, 0, 3.4)
    felt(0.42, root * 0.5946, 0.12, 0.4)
    felt(0.66, root * 0.5, 0.14, 0.8)
  } else if (name === 'crack') {
    noise(0, 0.05, 0.3, 2800, 700, 1.4, 'bp', 0.001, 2.6)
    noise(0.05, 0.03, 0.18, 4200, 1500, 2, 'bp', 0.001, 3)
    tone(0, 196, 0.24, 0.17, 0.002, 90, 2.6)
    tone(0, 208, 0.22, 0.12, 0.002, 90, 2.8)
    bell(0.01, 205, 0.4, 0.05)
  } else if (name.startsWith('clamp')) {
    const idx = Math.max(0, Math.min(5, Number(name.slice(5)) || 0))
    const steelHz = 88 + idx * 6 // rises slightly as jaws tighten
    const hissHz = 1800 + idx * 320
    // Pneumatic air-brake hiss + machined steel thud + locking latch
    noise(0, 0.14, 0.065 + idx * 0.006, hissHz * 1.15, hissHz * 0.58, 1.5, 'bp', 0.006, 2.3)
    tone(0.012, steelHz, 0.2, 0.19, 0.004, 30, 2.6)
    tone(0.012, steelHz * 2.02, 0.11, 0.075, 0.003, 44, 3.0)
    tone(0.014, 420 + idx * 55, 0.04, 0.038, 0.0015, 65, 3.3)
    latch(0.034, 0.088, 255 + idx * 24)
  } else if (name.startsWith('stamp')) {
    const idx = Math.max(0, Math.min(5, Number(name.slice(5)) || 0))
    const scale = [1, 1.12246, 1.25992, 1.33484, 1.49831, 1.68179][idx] // D E F# G A B
    // Tactile punch click + rising steel-bell harmonic
    noise(0, 0.013, 0.09, 2100 + idx * 180, 1100, 2.4, 'bp', 0.0009, 3.0)
    latch(0, 0.075, 290 + idx * 42)
    tone(0.005, root * scale, 0.125, 0.13, 0.002, 6, 2.7)
    tone(0.005, root * scale * 2.01, 0.055, 0.038, 0.0015, 0, 3.2)
  } else if (name.startsWith('clear')) {
    const idx = Math.max(0, Math.min(4, Number(name.slice(5)) || 0))
    const mult = [1, 1.0595, 1.1225, 1.1892, 1.2599][idx] // D..F# rising per cleared jaw
    // Crisp pneumatic pressure-release hiss + warm fifth resolution
    noise(0, 0.095, 0.058, 3400, 1450, 1.3, 'bp', 0.004, 2.4)
    felt(0.01, root * mult, 0.175, 0.19)
    felt(0.078, root * mult * 1.4983, 0.195, 0.28)
  } else {
    switch (name) {
      case 'test':
        for (const [i, hz] of [root, root * 1.5, root * 2].entries()) felt(i * 0.15, hz, 0.19, 0.22)
        break
      case 'relay':
        latch(0, 0.082, 340)
        break
      case 'tick':
        // Ultra-crisp metallic ratchet tick for rolling odometer
        escapement(0, 0.115, 2400)
        break
      case 'victory':
        noise(0, 0.11, 0.055, 3800, 1600, 1.2, 'bp', 0.004, 2.4)
        felt(0.012, root, 0.155, 0.22)
        felt(0.095, root * 1.2599, 0.165, 0.24)
        felt(0.18, root * 1.4983, 0.175, 0.27)
        felt(0.265, root * 2, 0.19, 0.36)
        break
      case 'reject':
        // Heavy damped metallic double-clank
        noise(0, 0.036, 0.095, 650, 320, 1.8, 'bp', 0.001, 2.8)
        tone(0, 196, 0.115, 0.115, 0.002, 36, 2.8)
        tone(0, 208, 0.105, 0.085, 0.002, 30, 3.0)
        noise(0.086, 0.044, 0.085, 580, 260, 1.8, 'bp', 0.001, 2.8)
        tone(0.086, 174, 0.14, 0.125, 0.002, 42, 2.7)
        tone(0.086, 185, 0.12, 0.08, 0.002, 38, 2.9)
        break
      case 'unknown':
        // Soft muted double-tap
        tone(0, 172, 0.055, 0.09, 0.003, 30, 2.8)
        noise(0, 0.02, 0.042, 700, 420, 1.6, 'lp', 0.002, 2.8)
        tone(0.068, 154, 0.06, 0.078, 0.003, 28, 2.9)
        break
      case 'autocorrect':
        tone(0, 440, 0.045, 0.082, 0.002, 0, 2.8)
        tone(0.026, 554.37, 0.052, 0.092, 0.002, 0, 2.8)
        break
      case 'heart':
        // Deep felt sub-thump + quiet precision watch escapement click
        tone(0, 92, 0.15, 0.155, 0.009, 26, 2.6)
        tone(0, 184, 0.105, 0.062, 0.007, 40, 2.9)
        escapement(0.004, 0.062, 2200)
        tone(0.118, 86, 0.12, 0.082, 0.008, 24, 2.7)
        break
      case 'urgent':
        // Sharper double-escapement tick for final 2.2s shudder
        escapement(0, 0.095, 2900)
        tone(0, 118, 0.085, 0.11, 0.004, 34, 2.8)
        escapement(0.072, 0.082, 3300)
        break
      case 'crush':
        // Heavy hydraulic slam + lowpass noise impact + dark descending fifth shutdown
        tone(0, 122, 0.36, 0.21, 0.003, 78, 2.2)
        tone(0, 244, 0.17, 0.09, 0.002, 120, 2.8)
        noise(0, 0.24, 0.135, 920, 220, 1.3, 'lp', 0.002, 2.4)
        felt(0.06, root * 0.667, 0.12, 0.24)
        felt(0.17, root * 0.5, 0.155, 0.38)
        break
      case 'print':
        // Two-burst thermal stepper-motor buzz + roller clicks + paper-feed friction
        for (const t of [0, 0.175]) {
          tone(t, 180, 0.145, 0.052, 0.012, 16, 1.7, 'saw')
          noise(t, 0.14, 0.026, 3600, 4600, 1.8, 'bp', 0.01, 1.9)
          for (let i = 0; i < 5; i++) latch(t + i * 0.025, 0.032, 310 + i * 18)
        }
        latch(0.355, 0.068, 290)
        break
      case 'tear':
        // Perforated paper rip (swept bandpass noise + perforation ticks)
        noise(0, 0.14, 0.095, 1800, 4200, 1.35, 'bp', 0.006, 2.1)
        for (let i = 0; i < 7; i++) {
          escapement(i * 0.016, 0.044, 2400 + i * 260)
        }
        break
      default:
        throw Error('Unknown sound: ' + name)
    }
  }

  const end = Math.max(
    ...tones.map(p => p.start + p.length),
    ...noises.map(p => p.start + p.length),
  )
  const data = new Float32Array(Math.ceil(rate * end) + 2)

  // Mix resonant tonal partials
  for (const {start, hz, length, level, attack, drop, decayExp, shape} of tones) {
    const offset = Math.round(start * rate)
    const count = Math.floor(length * rate)
    for (let i = 0; i < count; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * t * (hz - (drop * t) / (2 * length))
      const env =
        t < attack
          ? Math.sin((t / attack) * Math.PI * 0.5) ** 2
          : Math.max(0, (length - t) / (length - attack)) ** decayExp
      let wave = Math.sin(phase)
      if (shape === 'saw') {
        // Band-limited gentle 3-harmonic stepper buzz
        wave = wave * 0.65 + Math.sin(phase * 2) * 0.23 + Math.sin(phase * 3) * 0.12
      }
      data[offset + i] += level * env * wave
    }
  }

  // Mix 2-pole State-Variable filtered noise bursts (zero external samples)
  for (const {start, length, level, f0, f1, q, mode, attack, decayExp} of noises) {
    const offset = Math.round(start * rate)
    const count = Math.floor(length * rate)
    let low = 0
    let band = 0
    const damp = 1 / Math.max(0.6, q)
    for (let i = 0; i < count; i++) {
      const u = i / Math.max(1, count - 1)
      const freq = Math.min(rate * 0.42, Math.max(40, f0 + (f1 - f0) * u))
      // Past this limit the filter feeds back on itself and blows up.
      const f = Math.min(2 * Math.sin((Math.PI * freq) / rate), 0.92 * (Math.sqrt(damp * damp + 4) - damp))
      const x = rand()
      low += f * band
      const high = x - low - damp * band
      band += f * high
      const out = mode === 'lp' ? low : band
      const t = i / rate
      const env =
        t < attack
          ? Math.sin((t / attack) * Math.PI * 0.5) ** 2
          : Math.max(0, (length - t) / (length - attack)) ** decayExp
      data[offset + i] += level * env * out
    }
  }

  // Soft headroom shaping + guaranteed peak < 0.34 and click-free boundaries
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    data[i] = 0.34 * Math.tanh(data[i] / 0.34)
    const a = Math.abs(data[i])
    if (a > peak) peak = a
  }
  if (peak > 0.335) {
    const k = 0.33 / peak
    for (let i = 0; i < data.length; i++) data[i] *= k
  }
  data[0] = 0
  data[data.length - 1] = 0
  return data
}
