// Both playback paths use the same rendered, peak-bounded mono instrument.
export const rate = 24000
const root = 293.665 // D4

export function render(name) {
  const parts = []
  function tone(start, hz, length, level, attack = 0.004, drop = 0) {
    parts.push({start, hz, length, level, attack, drop})
  }
  function felt(start, hz, level, duration = 0.24) {
    tone(start, hz, duration, level)
    tone(start, hz * 2.004, duration * 0.4, level * 0.16, 0.002)
    tone(start, hz * 3.03, 0.032, level * 0.05, 0.002)
  }
  function latch(t, level, hz = 318) {
    tone(t, hz, 0.052, level, 0.0016, 60)
    tone(t, hz * 2.5, 0.025, level * 0.36, 0.0012, 110)
  }

  if (name.startsWith('stamp')) {
    const idx = Math.max(0, Math.min(5, Number(name.slice(5)) || 0))
    const scale = [1, 1.122, 1.26, 1.335, 1.498, 1.682][idx]
    latch(0, 0.095, 290 + idx * 45)
    tone(0.006, root * scale, 0.09, 0.135, 0.002, 8)
  } else {
    switch (name) {
      case 'test':
        for (const [i, hz] of [root, root * 1.5, root * 2].entries()) felt(i * 0.15, hz, 0.2, 0.22)
        break
      case 'relay':
        latch(0, 0.085)
        break
      case 'clamp':
        // Machined steel jaw sliding inward and locking
        tone(0, 96, 0.18, 0.22, 0.006, 28)
        tone(0, 192, 0.11, 0.08, 0.004, 42)
        latch(0.03, 0.09, 260)
        break
      case 'clear':
        felt(0, root, 0.18, 0.19)
        felt(0.072, root * 1.5, 0.21, 0.27)
        break
      case 'victory':
        felt(0, root, 0.18, 0.17)
        felt(0.09, root * 1.2599, 0.19, 0.2)
        felt(0.18, root * 1.5, 0.2, 0.22)
        felt(0.27, root * 2, 0.21, 0.3)
        break
      case 'reject':
        // Dry damped double-knock on broken rule
        latch(0, 0.14, 210)
        tone(0, root * 0.68, 0.12, 0.13, 0.003, 45)
        latch(0.088, 0.12, 180)
        tone(0.088, root * 0.6, 0.14, 0.14, 0.003, 52)
        break
      case 'unknown':
        tone(0, 175, 0.085, 0.12, 0.003, 38)
        latch(0, 0.07, 250)
        break
      case 'heart':
        for (const [t, g] of [[0, 0.16], [0.12, 0.085]]) {
          tone(t, 108, 0.14, g, 0.009, 32)
          tone(t, 216, 0.11, g * 0.6, 0.008, 62)
        }
        break
      case 'crush':
        // Heavy descending hydraulic slam
        tone(0, 130, 0.34, 0.22, 0.004, 72)
        tone(0, 260, 0.18, 0.1, 0.003, 120)
        felt(0.06, root * 0.5, 0.18, 0.36)
        break
      case 'print':
        for (const t of [0, 0.165]) {
          tone(t, 216, 0.145, 0.056, 0.015, 24)
          for (let i = 0; i < 5; i++) latch(t + i * 0.023, 0.038)
        }
        latch(0.335, 0.075)
        break
      case 'tear':
        for (let i = 0; i < 7; i++) tone(i * 0.012, 510 + i * 48, 0.032, 0.055, 0.002, 140)
        break
      default:
        throw Error('Unknown sound: ' + name)
    }
  }

  const end = Math.max(...parts.map(p => p.start + p.length))
  const data = new Float32Array(Math.ceil(rate * end) + 1)
  for (const {start, hz, length, level, attack, drop} of parts) {
    const offset = Math.round(start * rate)
    const count = Math.floor(length * rate)
    for (let i = 0; i < count; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * t * (hz - (drop * t) / (2 * length))
      const envelope =
        t < attack
          ? Math.sin((t / attack) * Math.PI * 0.5) ** 2
          : ((length - t) / (length - attack)) ** 2.7
      data[offset + i] += level * envelope * Math.sin(phase)
    }
  }
  data[0] = 0
  data[data.length - 1] = 0
  return data
}
