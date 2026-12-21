// Everything behind the two jaws: heat, the crowd of answers, the hero, debris.
// The top jaw is a DOM element; this module moves it so squash and steel agree.
import {css, drawDust, drawHero, mix} from './hero.js'

export const HEAT = ['#2b6c94', '#7647a0', '#cc2f2a', '#f2641a', '#ffbf1c', '#fff2cc', '#bfeeff', '#5b5752']
const SPARK = ['#ffffff', '#ffe3f7', '#ffe2b0', '#fff4c2', '#8a2407', '#c2330a', '#ffffff', '#8d877f']
const {random, min, max, sin, cos, PI} = Math
const easeIn = p => p * p * p
const easeOut = p => 1 - (1 - p) ** 3
const spring = p => 1 - Math.exp(-6 * p) * cos(15 * p)

export function createStage(canvas, {app, jaw, reduced}) {
  const c = canvas.getContext('2d')
  let W = 0, H = 0, top = 0, ground = 0
  let jawY = 0, shake = 0, flash = 0, trembling = 0
  let heat = 0, shownHeat = 0, wipe = null, bg = 0
  let mood = 'idle', moodUntil = 0, baseMood = 'idle'
  let morph = 0, cracks = 0, dust = false, beams = 0, hop = 0, typed = 0, heroX = 0, heroR = 60, side = false
  let look = [0, 0], sparks = [], bits = [], drops = [], tweens = [], last = 0, clock = 0, size = 3

  function measure(snap = false) {
    const w = app.clientWidth, h = app.clientHeight
    const scale = min(devicePixelRatio || 1, 2)
    if (w !== W || h !== H) {
      W = w
      H = h
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      c.setTransform(scale, 0, 0, scale, 0, 0)
    }
    top = jaw.offsetHeight
    ground = document.getElementById('bottom').offsetTop
    const gap = max(40, ground - top)
    side = gap < 250
    app.classList.toggle('side', side)
    const r = app.dataset.view === 'results' ? min(gap * 0.38, 130) : side ? min(gap * 0.36, 62) : min(gap * 0.235, 120, w * 0.25)
    const x = side && app.dataset.view === 'play' ? w / 2 + min(w * 0.24, 130) : w / 2
    if (snap || reduced.matches) [heroR, heroX] = [r, x]
    measure.r = r
    measure.x = x
  }

  function tween(ms, fn) {
    if (reduced.matches) {
      fn(1)
      return Promise.resolve()
    }
    return new Promise(done => tweens.push({t0: clock, ms: ms / 1000, fn, done}))
  }
  const wait = ms => tween(ms, () => {})

  function fill(n) {
    sparks = Array.from({length: n}, () => {
      const a = random() * 2 * PI, v = 8 + random() * 26
      return {x: random() * W, y: top + random() * max(10, ground - top), vx: cos(a) * v, vy: sin(a) * v, a: random() * PI, k: 0.7 + random() * 0.6}
    })
  }

  function cull(n) {
    // The number drawn is always the number of answers that still fit.
    while (sparks.length > n) {
      const [s] = sparks.splice(Math.floor(random() * sparks.length), 1)
      const a = Math.atan2(s.y - ground, s.x - heroX) + (random() - 0.5) * 0.7
      const v = 260 + random() * 620
      bits.push({x: s.x, y: s.y, vx: cos(a) * v, vy: sin(a) * v * 0.7 - 120, r: size * s.k * 1.2, a: random() * 6, va: 12, life: 0.5 + random() * 0.6, col: SPARK[shownHeat], g: 900})
    }
    if (sparks.length < n) fill(n)
  }

  function burst(n, col, {x = heroX, y = ground - heroR, v = 420, r = 5, g = 1000, life = 0.9} = {}) {
    if (reduced.matches) return
    for (let i = 0; i < n; i++) {
      const a = random() * 2 * PI, s = v * (0.25 + random())
      bits.push({x, y, vx: cos(a) * s, vy: sin(a) * s - v * 0.35, r: r * (0.4 + random()), a: random() * 6, va: random() * 20 - 10, life: life * (0.5 + random() * 0.8), col: Array.isArray(col) ? col[i % col.length] : col, g})
    }
  }

  function feel(m, ms = 0) {
    mood = m
    moodUntil = ms ? clock + ms / 1000 : 0
    if (!ms) baseMood = m
  }

  const setHeat = (i, sweep = true) => {
    if (i === shownHeat) return
    if (sweep && !reduced.matches) wipe = {from: shownHeat, p: 0}
    shownHeat = i
    heat = min(5, i)
    app.style.setProperty('--heat', HEAT[i])
    app.classList.toggle('hot', i >= 3 && i < 7)
    document.querySelector('meta[name=theme-color]').content = '#14161b'
  }

  // The new rule has already made the jaw taller. Start from where its edge was.
  async function slam({from, count, level, onHit}) {
    measure()
    const start = -(top - from)
    jawY = reduced.matches ? 0 : start
    feel('scared')
    await tween(300, p => (jawY = start - 40 * easeOut(p)))
    const reach = max(0, ground - top - heroR * 0.72)
    await tween(95, p => (jawY = start - 40 + (reach - start + 40) * easeIn(p)))
    feel('squeeze')
    shake = 13 + level * 4
    flash = 0.75
    setHeat(level)
    cull(count)
    burst(12 + level * 5, ['#14161b', '#fff', '#6a6d78'], {y: ground - heroR * 0.4, v: 520, r: 6})
    onHit?.()
    await wait(130 + level * 22)
    // Let go: whoever survived gets thrown back up into the room.
    for (const s of sparks) {
      s.vx += (random() - 0.5) * 260
      s.vy = -(80 + random() * 620)
    }
    await tween(620, p => (jawY = reach * (1 - spring(p))))
    jawY = 0
    feel(level >= 3 ? 'scared' : 'idle')
  }

  async function hold(onBreak) {
    measure()
    const reach = max(0, ground - top - heroR * 1.15)
    feel('squeeze')
    await tween(160, p => (jawY = reach * easeIn(p)))
    await tween(1150, p => {
      trembling = 1 + p * 9
      jawY = reach + sin(p * 90) * 3 * p
      shake = max(shake, p * 5)
    })
    trembling = 0
    onBreak?.()
    flash = 1
    shake = 30
    setHeat(6)
    cull(0)
    burst(90, ['#ffffff', '#8fe3ff', '#fff2a8', '#ffb3ec'], {v: 900, r: 8, g: 500, life: 1.6})
    burst(24, ['#14161b', '#30343d'], {y: top + reach, v: 700, r: 16})
    feel('happy')
    tween(260, p => (morph = easeOut(p)))
    tween(1200, p => (beams = easeOut(p)))
    await tween(700, p => (jawY = reach * (1 - easeOut(p)) - 26 * sin(p * PI)))
    jawY = 0
    feel('smug')
  }

  async function crush(onHit) {
    measure()
    feel('scared')
    await tween(420, p => (jawY = -34 * easeOut(p)))
    const reach = ground - top - 6
    await tween(110, p => (jawY = -34 + (reach + 34) * easeIn(p)))
    dust = true
    shake = 30
    flash = 0.9
    setHeat(7, false)
    burst(110, ['#131218', '#2b2933', '#52505f', '#131218'], {y: ground - 14, v: 760, r: 11, life: 1.5})
    cull(0)
    onHit?.()
    await wait(420)
    await tween(700, p => (jawY = reach * (1 - easeOut(p))))
    jawY = 0
  }

  function reset() {
    tweens.splice(0).forEach(t => t.done())
    bits = []
    drops = []
    wipe = null
    jawY = shake = flash = trembling = morph = cracks = beams = hop = 0
    dust = false
    feel('idle')
  }

  function frame(now) {
    requestAnimationFrame(frame)
    const dt = min(0.04, (now - last) / 1000 || 0.016)
    last = now
    clock += dt
    for (const t of [...tweens]) {
      const p = min(1, (clock - t.t0) / t.ms)
      t.fn(p)
      if (p === 1) {
        tweens.splice(tweens.indexOf(t), 1)
        t.done()
      }
    }
    const still = reduced.matches
    heroR += (measure.r - heroR) * min(1, dt * 12)
    heroX += (measure.x - heroX) * min(1, dt * 12)
    if (moodUntil && clock > moodUntil) {
      mood = baseMood
      moodUntil = 0
    }
    shake *= Math.exp(-dt * 9)
    flash = max(0, flash - dt * 4.5)
    typed = max(0, typed - dt * 5)
    hop = max(0, hop - dt * 2.4)
    const sx = still ? 0 : (random() - 0.5) * shake, sy = still ? 0 : (random() - 0.5) * shake
    app.style.transform = shake > 0.4 && !still ? `translate(${sx}px,${sy}px)` : ''
    const quiver = still ? 0 : sin(clock * 47) * (typed * 1.6 + (heat > 2 && !dust && !morph ? (heat - 2) * 0.35 : 0))
    jaw.style.transform = `translate3d(0,${(jawY + quiver).toFixed(2)}px,0)`

    // Heat
    c.fillStyle = HEAT[wipe ? wipe.from : shownHeat]
    c.fillRect(0, 0, W, H)
    if (wipe) {
      wipe.p += dt * 2.6
      c.fillStyle = HEAT[shownHeat]
      c.beginPath()
      c.arc(heroX, ground - heroR * 0.5, easeOut(min(1, wipe.p)) * Math.hypot(W, H), 0, 7)
      c.fill()
      if (wipe.p >= 1) wipe = null
    }
    const cy = ground - heroR * 0.9
    if (beams) {
      c.save()
      c.translate(heroX, cy)
      c.rotate(still ? 0 : clock * 0.22)
      const cols = ['#ffffff', '#fff2a8', '#ffffff', '#ffc4f0', '#ffffff', '#a8f0ff']
      for (let i = 0; i < 12; i++) {
        c.rotate(PI / 6)
        c.fillStyle = css(mix(cols[i % 6], cols[i % 6], 0), 0.62 * beams)
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(max(W, H) * 1.2, -max(W, H) * (0.08 + 0.05 * (i % 2)))
        c.lineTo(max(W, H) * 1.2, max(W, H) * 0.08)
        c.fill()
      }
      c.restore()
    } else if (!dust) {
      // A plain disc of heat under the hero, larger as pressure builds.
      c.fillStyle = `rgba(255,255,255,${0.07 + heat * 0.02})`
      for (const k of [1.7, 2.5 + heat * 0.18]) {
        c.beginPath()
        c.arc(heroX, cy, heroR * (k + (still ? 0 : 0.05 * sin(clock * (1.5 + heat)))), 0, 7)
        c.fill()
      }
    }

    // Crowd
    const want = min(9, 2.3 + 14 / Math.sqrt(sparks.length + 1))
    size += (want - size) * min(1, dt * 5)
    const roof = top + jawY + 16
    c.fillStyle = SPARK[shownHeat]
    const speed = still ? 0 : 1 + heat * 0.45
    for (const s of sparks) {
      s.x += s.vx * dt * speed
      s.y += s.vy * dt * speed
      s.a += dt * 1.4 * speed
      const v = Math.hypot(s.vx, s.vy)
      if (v > 34) {
        const k = Math.exp(-dt * 1.9)
        s.vx *= k
        s.vy *= k
      }
      if (s.x < 6) s.vx = Math.abs(s.vx)
      if (s.x > W - 6) s.vx = -Math.abs(s.vx)
      if (s.y < roof) [s.y, s.vy] = [min(ground - 8, roof), Math.abs(s.vy)]
      if (s.y > ground - 20) [s.y, s.vy] = [max(roof, ground - 20), -Math.abs(s.vy)]
      const r = size * s.k
      c.save()
      c.translate(s.x, s.y)
      c.rotate(s.a)
      c.fillRect(-r / 2, -r / 2, r, r)
      c.restore()
    }

    // Hero
    const room = ground - (top + jawY) - 12
    const squash = max(0.08, min(1, room / (heroR * 1.86)))
    const bob = still ? 0 : Math.abs(sin(hop * PI * 2)) * heroR * 0.35 * hop
    const breathe = still ? 1 : 1 + 0.018 * sin(clock * (2.2 + heat))
    const tx = document.activeElement?.id === 'answer' ? 0 : look[0]
    const target = mood === 'scared' ? [0, -1] : document.activeElement?.id === 'answer' ? [tx, 1] : look
    look = [look[0] + (target[0] - look[0]) * 0.1, look[1] + (target[1] - look[1]) * 0.1]
    if (dust) drawDust(c, {x: heroX, y: ground + 2, r: heroR * 1.05, t: still ? 1 : clock})
    else {
      c.fillStyle = 'rgba(10,8,14,.28)'
      c.beginPath()
      c.ellipse(heroX, ground - 1, heroR * (1.02 - bob / heroR * 0.4) / Math.sqrt(squash), heroR * 0.09, 0, 0, 7)
      c.fill()
      const jx = still ? 0 : (random() - 0.5) * trembling
      drawHero(c, {x: heroX + jx, y: ground - 1 - bob - morph * heroR * 0.12, r: heroR, morph, heat, squash: squash * breathe, mood, look, cracks, t: still ? 1 : clock})
      if (heat >= 3 && !morph && !still && random() < dt * (heat - 1.5)) {
        drops.push({x: heroX + (random() - 0.5) * heroR * 1.5, y: ground - heroR * 1.6, vy: -40, life: 0.8})
      }
    }
    c.fillStyle = '#dff6ff'
    for (const d of drops) {
      d.vy += 500 * dt
      d.y += d.vy * dt
      d.life -= dt
      c.beginPath()
      c.ellipse(d.x, d.y, 3, 5, 0, 0, 7)
      c.fill()
    }
    drops = drops.filter(d => d.life > 0 && d.y < ground)

    // Debris
    for (const b of bits) {
      b.life -= dt
      b.vy += b.g * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      if (b.y > ground - 3 && b.vy > 0) {
        b.y = ground - 3
        b.vy *= -0.34
        b.vx *= 0.6
      }
      c.globalAlpha = min(1, max(0, b.life * 3))
      c.fillStyle = b.col
      c.save()
      c.translate(b.x, b.y)
      c.rotate(b.a)
      c.beginPath()
      c.moveTo(-b.r, b.r * 0.6)
      c.lineTo(b.r * 0.2, -b.r)
      c.lineTo(b.r, b.r * 0.7)
      c.fill()
      c.restore()
    }
    c.globalAlpha = 1
    bits = bits.filter(b => b.life > 0)
    if (flash && !still) {
      c.fillStyle = `rgba(255,255,255,${flash})`
      c.fillRect(0, 0, W, H)
    }
  }

  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') look = [max(-1, min(1, (e.clientX - heroX) / 260)), max(-1, min(1, (e.clientY - ground + heroR) / 260))]
  })
  requestAnimationFrame(frame)

  return {
    measure, slam, hold, crush, reset, setHeat, fill, feel,
    setCracks(n) {
      cracks = n
    },
    type() {
      typed = 1
    },
    cheer(tier) {
      hop = 1
      feel('happy', 900)
      burst([8, 22, 60][tier], tier === 2 ? ['#ffd21f', '#fff', '#ff8a1f'] : ['#ffffff'], {v: [260, 420, 760][tier], r: [4, 5, 7][tier]})
    },
    hurt(lost) {
      cracks = lost
      shake = 16
      feel('dead', 800)
      burst(20, ['#131218', '#52505f'], {v: 420, r: 7})
    },
    // Jump straight to a finished state when a saved result is opened.
    finish(won) {
      reset()
      sparks = []
      setHeat(won ? 6 : 7, false)
      dust = !won
      morph = beams = won ? 1 : 0
      feel(won ? 'smug' : 'idle')
      measure(true)
    },
  }
}
