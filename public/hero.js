// The lump of coal. One polygon that morphs from rock (0) to brilliant cut (1),
// so the play screen, results screen and share card all draw the same character.
const N = 14
let seed = 77
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const ROCK = Array.from({length: N}, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / N
  const r = 0.86 + rnd() * 0.2
  return [Math.cos(a) * r * 1.04, Math.min(0.88, Math.sin(a) * r)]
})
const GEM = [[0, -.8], [.3, -.8], [.58, -.8], [.8, -.55], [1.04, -.28], [.7, .14], [.36, .55], [0, .96], [-.36, .55], [-.7, .14], [-1.04, -.28], [-.8, -.55], [-.58, -.8], [-.3, -.8]]
const ROCK_IN = Array.from({length: 7}, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7 + 0.2
  const r = 0.44 + rnd() * 0.14
  return [Math.cos(a) * r, Math.sin(a) * r]
})
const GEM_IN = [[0, -.3], [.42, -.28], [.5, -.24], [.2, .3], [-.2, .3], [-.5, -.24], [-.42, -.28]]
const GRAIN = Array.from({length: 24}, () => rnd() * 0.36 - 0.18)

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => {
  const x = Array.isArray(a) ? a : hex(a)
  const y = Array.isArray(b) ? b : hex(b)
  return x.map((v, i) => Math.round(v + (y[i] - v) * t))
}
export const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const lerp = (p, q, t) => p.map((v, i) => [v[0] + (q[i][0] - v[0]) * t, v[1] + (q[i][1] - v[1]) * t])

// Cold coal to red hot, then ice once it turns.
const DARK = ['#131218', '#191420', '#25111a', '#3a100f', '#5c1209', '#8a1d06']
const LITE = ['#52505f', '#5d5068', '#7a3f4a', '#a8412c', '#e0561c', '#ff9436']

export function drawHero(c, o) {
  const {x, y, r, morph = 0, heat = 0, squash = 1, mood = 'idle', look = [0, 0], cracks = 0, t = 0, face = true} = o
  const outer = lerp(ROCK, GEM, morph)
  const inner = lerp(ROCK_IN, GEM_IN, morph)
  const h0 = Math.floor(heat)
  const hf = heat - h0
  const pick = ramp => mix(ramp[Math.min(5, h0)], ramp[Math.min(5, h0 + 1)], hf)
  const dark = mix(pick(DARK), '#4fb7dc', morph)
  const lite = mix(pick(LITE), '#ffffff', morph)
  const wide = Math.min(1.55, 1 / Math.sqrt(Math.max(0.1, squash)))

  c.save()
  c.translate(x, y) // y is the ground
  c.scale(wide, squash)
  c.translate(0, -0.88 * r - morph * 0.08 * r)
  c.scale(r, r)
  c.lineJoin = 'round'

  const tri = (pts, k) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length
    let v = 0.36 - cx * 0.3 - cy * 0.42 + GRAIN[k % GRAIN.length] * (1 + morph)
    if (morph > 0.9) v += 0.22 * Math.sin(t * 2.2 + k * 1.9) + 0.16
    c.fillStyle = css(mix(dark, lite, Math.max(0, Math.min(1, v))))
    c.strokeStyle = c.fillStyle
    c.lineWidth = 0.014
    c.beginPath()
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])))
    c.closePath()
    c.fill()
    c.stroke()
  }
  let k = 0
  for (let i = 0; i < N; i++) tri([outer[i], outer[(i + 1) % N], inner[Math.floor((i + 1) / 2) % 7]], k++)
  for (let j = 0; j < 7; j++) tri([inner[j], inner[(j + 1) % 7], outer[(2 * j + 1) % N]], k++)
  tri(inner, k)

  // Hot seams between the facets.
  if (heat > 0.5 && morph < 0.6) {
    c.strokeStyle = css(mix('#ff5a1f', '#fff0a8', heat / 5), Math.min(0.9, heat * 0.13) * (0.75 + 0.25 * Math.sin(t * 5)))
    c.lineWidth = 0.022
    c.beginPath()
    for (let j = 0; j < 7; j++) {
      c.moveTo(...inner[j])
      c.lineTo(...outer[2 * j])
    }
    c.stroke()
  }
  // One crack for each life lost.
  const CR = [[[.62, -.7], [.42, -.42], [.6, -.2], [.44, .06]], [[-.86, .1], [-.55, .2], [-.62, .42], [-.3, .56], [-.34, .8]], [[-.2, -.95], [-.1, -.6], [.12, -.5], [0, .2], [.2, .4], [.1, .9]]]
  for (let i = 0; i < cracks; i++) {
    for (const [w, col] of [[0.085, '#0a0a0d'], [0.032, heat > 2 ? '#ffd76a' : '#c9c4d4']]) {
      c.strokeStyle = col
      c.lineWidth = w
      c.beginPath()
      CR[i].forEach((p, n) => (n ? c.lineTo(...p) : c.moveTo(...p)))
      c.stroke()
    }
  }
  if (face) drawFace(c, mood, look, t, morph)
  c.restore()
}

function drawFace(c, mood, look, t, morph) {
  const ink = '#0d0c12'
  const ey = -0.1 - morph * 0.02
  const blink = mood === 'idle' && t % 3.7 < 0.12
  c.lineCap = 'round'
  for (const s of [-1, 1]) {
    const ex = s * 0.29
    const stroke = (pts, w = 0.075, col = '#fff') => {
      c.lineWidth = w
      c.strokeStyle = col
      c.beginPath()
      pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)))
      c.stroke()
    }
    const line = morph > 0.5 ? ink : '#fff'
    if (mood === 'squeeze') stroke([[ex - s * -.13, ey - .13], [ex - s * .1, ey], [ex - s * -.13, ey + .13]], .075, line)
    else if (mood === 'dead') {
      stroke([[ex - .11, ey - .11], [ex + .11, ey + .11]], .07, line)
      stroke([[ex + .11, ey - .11], [ex - .11, ey + .11]], .07, line)
    } else if (mood === 'happy') {
      c.lineWidth = .08
      c.strokeStyle = line
      c.beginPath()
      c.arc(ex, ey + .06, .14, Math.PI * 1.08, Math.PI * 1.92)
      c.stroke()
    } else {
      const wide = mood === 'scared' ? 1.2 : 1
      c.fillStyle = '#fff'
      c.beginPath()
      c.ellipse(ex, ey, .17 * wide, blink ? .02 : .21 * wide, 0, 0, 7)
      c.fill()
      if (morph > .5) {
        c.lineWidth = .03
        c.strokeStyle = ink
        c.stroke()
      }
      if (!blink) {
        c.fillStyle = ink
        c.beginPath()
        c.arc(ex + look[0] * .07, ey + look[1] * .1, mood === 'scared' ? .06 : .1, 0, 7)
        c.fill()
      }
      if (mood === 'smug') {
        c.save()
        c.beginPath()
        c.ellipse(ex, ey, .18, .22, 0, 0, 7)
        c.clip()
        c.fillStyle = '#7fd4ee'
        c.fillRect(ex - .2, ey - .25, .4, .2)
        c.restore()
        stroke([[ex - .19, ey - .05], [ex + .19, ey - .05]], .04, ink)
      }
    }
  }
  const my = ey + .38
  c.strokeStyle = morph > .5 ? ink : '#fff'
  c.lineWidth = .055
  c.beginPath()
  if (mood === 'happy') c.arc(0, my - .06, .15, .2, Math.PI - .2)
  else if (mood === 'smug') {
    c.moveTo(-.12, my)
    c.quadraticCurveTo(.06, my + .07, .16, my - .06)
  } else if (mood === 'scared') {
    c.moveTo(-.15, my)
    for (let i = 1; i <= 6; i++) c.lineTo(-.15 + i * .05, my + (i % 2 ? -.03 : .03) * (1 + Math.sin(t * 30) * .4))
  } else if (mood === 'squeeze' || mood === 'dead') {
    c.rect(-.13, my - .05, .26, .1)
    c.moveTo(0, my - .05)
    c.lineTo(0, my + .05)
  } else {
    c.moveTo(-.07, my)
    c.lineTo(.07, my)
  }
  c.stroke()
}

// What is left of him when you lose. Still watching you.
export function drawDust(c, {x, y, r, t = 0}) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.fillStyle = '#131218'
  c.beginPath()
  c.moveTo(-1.25, 0)
  c.quadraticCurveTo(-.7, -.08, -.42, -.36)
  c.quadraticCurveTo(-.05, -.74, .3, -.4)
  c.quadraticCurveTo(.62, -.1, 1.25, 0)
  c.fill()
  c.fillStyle = '#52505f'
  for (let i = 0; i < 26; i++) {
    const u = ((i * 37) % 26) / 13 - 1
    const h = (1 - u * u) * .46
    c.fillRect(u * .85, -h * (((i * 17) % 26) / 26) - .02, .035, .035)
  }
  const blink = t % 2.9 < .14
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff'
    c.beginPath()
    c.ellipse(s * .17 - .03, -.3, .115, blink ? .015 : .135, 0, 0, 7)
    c.fill()
    if (!blink) {
      c.fillStyle = '#0d0c12'
      c.beginPath()
      c.arc(s * .17 - .03, -.25, .058, 0, 7)
      c.fill()
    }
  }
  c.restore()
}
