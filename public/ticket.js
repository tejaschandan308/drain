import qr from './qr.js'
import {CATEGORIES, encodeDuel, sanitizeHandle} from './vise.js'

document.fonts.load('116px Anton')
document.fonts.load('30px Plex')

export const offline = !/^https?:$/.test(location.protocol)

export function linkFor(run) {
  const code = encodeDuel(run, offline)
  if (offline) return code
  return location.href.split('#')[0] + code
}

export function caption(run) {
  const title = CATEGORIES[run.categoryIdx]?.title || run.categoryTitle || 'THE VISE'
  return (run.daily ? `DAILY #${run.daily}` : `PRACTICE · ${run.seed}`) + ' · ' + title.toUpperCase()
}

export function plot(canvas, run) {
  const p = canvas.getContext('2d')
  const W = 840
  const H = 1180
  const ink = '#1b1a17'
  const muted = '#5d5a52'
  const accent = '#e04208'
  const pass = '#138a4d'

  p.fillStyle = '#f6f1e6'
  p.fillRect(0, 0, W, H)

  const write = (text, x, y, font, maxW = 736) => {
    p.font = font
    p.fillText(text, x, y, maxW)
  }

  const rule = (y, dashed = true) => {
    p.save()
    p.strokeStyle = '#b9b2a2'
    p.lineWidth = 3
    if (dashed) p.setLineDash([12, 9])
    p.beginPath()
    p.moveTo(52, y)
    p.lineTo(W - 52, y)
    p.stroke()
    p.restore()
  }

  // Brand mark
  const mx = 266
  p.fillStyle = ink
  p.fillRect(mx, 56, 20, 48)
  p.fillStyle = accent
  p.fillRect(mx + 20, 56, 7, 48)
  p.fillRect(mx + 39, 56, 7, 48)
  p.fillStyle = ink
  p.fillRect(mx + 46, 56, 20, 48)
  p.textAlign = 'left'
  write('THE VISE', mx + 82, 98, '62px Anton', 240)

  // Subtitle caption
  p.fillStyle = muted
  p.textAlign = 'center'
  write(caption(run), W / 2, 152, '500 28px Plex', 736)
  rule(184)

  // Hero outcome
  p.fillStyle = ink
  const headline = run.won ? '6 / 6 CLEARED' : `STOPPED · ROUND ${Math.min(6, run.cleared + 1)}`
  write(headline, W / 2, 290, '108px Anton', 736)

  // Clean ink stamp (badge or duel verdict)
  const stampText = run.verdict ? run.verdict.toUpperCase() : run.badge
  const stampColor = run.verdict === 'DUEL LOST' || !run.won ? '#c92a22' : run.won ? pass : accent
  p.save()
  p.translate(W / 2, 338)
  p.rotate(-0.04)
  p.fillStyle = '#f6f1e6'
  p.fillRect(-138, -24, 276, 48)
  p.strokeStyle = stampColor
  p.fillStyle = stampColor
  p.lineWidth = 4
  p.strokeRect(-138, -24, 276, 48)
  p.textAlign = 'center'
  write(stampText, 0, 11, '800 30px Inter', 250)
  p.restore()

  rule(384)

  // Simplified 3-lives metric rows
  const tightest = run.tightest != null ? `1 OF ${run.tightest}` : '—'
  const lives = run.livesLeft ?? 0
  const rows = [
    ['ROUNDS', `${run.cleared} / 6`],
    ['LIVES LEFT', `${lives} / 3`],
    ['TIGHTEST', tightest],
    [
      run.daily ? 'DAILY STREAK' : 'HINTS USED',
      run.daily
        ? `${run.streak || 1} DAY${(run.streak || 1) === 1 ? '' : 'S'}`
        : `${run.hintsUsed || 0} USED`,
    ],
  ]

  rows.forEach(([label, value], i) => {
    const y = 432 + i * 52
    p.fillStyle = muted
    p.textAlign = 'left'
    write(label, 56, y, '500 29px Plex', 360)
    p.fillStyle = ink
    p.textAlign = 'right'
    write(value, W - 56, y, '500 31px Plex', 340)
  })

  rule(624)

  // Narrowing Vise Jaw diagram
  p.fillStyle = muted
  p.textAlign = 'left'
  write('CLAMP PROFILE', 56, 658, '500 24px Plex', 400)
  p.textAlign = 'right'
  write('FITTING', W - 56, 658, '500 24px Plex', 260)

  const maxLog = Math.log(Math.max(2, run.pools[0] || 100))
  const trackX = 112
  const trackW = 556
  const rowH = 34
  const gap = 11

  for (let i = 0; i < 6; i++) {
    const y = 678 + i * (rowH + gap)
    const count = run.pools[i] ?? 0
    const cleared = i < run.cleared
    const stoppedHere = !run.won && i === run.cleared
    const ratio = Math.max(0.08, Math.min(1, Math.log(Math.max(1, count)) / maxLog))
    const openW = Math.round(trackW * ratio)
    const jawW = Math.floor((trackW - openW) / 2)

    p.fillStyle = muted
    p.textAlign = 'left'
    write(`R${i + 1}`, 56, y + 25, '500 24px Plex', 50)

    p.fillStyle = '#e6dfd0'
    p.fillRect(trackX, y, trackW, rowH)

    if (stoppedHere) {
      p.fillStyle = '#c92a22'
      p.fillRect(trackX, y, trackW, rowH)
      p.fillStyle = '#f6f1e6'
      p.textAlign = 'center'
      write(run.endReason === 'gave_up' ? 'GAVE UP' : 'OUT OF LIVES', trackX + trackW / 2, y + 24, '500 20px Plex', trackW)
    } else {
      p.fillStyle = ink
      p.fillRect(trackX, y, Math.max(8, jawW), rowH)
      p.fillRect(trackX + trackW - Math.max(8, jawW), y, Math.max(8, jawW), rowH)
      p.fillStyle = cleared ? pass : accent
      p.fillRect(trackX + Math.max(8, jawW) - 5, y, 5, rowH)
      p.fillRect(trackX + trackW - Math.max(8, jawW), y, 5, rowH)
    }

    p.fillStyle = stoppedHere ? '#c92a22' : cleared ? ink : '#9b9587'
    p.textAlign = 'right'
    const mark = cleared ? '✓' : stoppedHere ? '✗' : '·'
    write(`${String(count).padStart(3, ' ')} ${mark}`, W - 56, y + 25, '500 26px Plex', 110)
  }

  rule(960)

  // Bottom callout + QR code
  const handle = sanitizeHandle(run.handle)
  const tagline = run.verdict
    ? (run.verdict === 'DUEL WON' ? 'Rematch?' : run.verdict === 'DEAD HEAT' ? 'Run it back.' : 'Try again.')
    : handle ? `Beat ${handle}.` : 'Beat that.'

  p.fillStyle = ink
  p.textAlign = 'left'
  write(tagline, 58, 1054, '800 66px Inter', 480)
  p.fillStyle = muted
  const scanText = offline ? linkFor(run) : 'SCAN TO PLAY THIS EXACT VISE'
  write(scanText, 60, 1104, '500 22px Plex', 450)
  if (!offline) {
    p.save()
    const ax = 60 + Math.min(450, p.measureText(scanText).width) + 12
    const ay = 1096
    p.strokeStyle = accent
    p.fillStyle = accent
    p.lineWidth = 3.5
    p.lineCap = 'round'
    p.beginPath()
    p.moveTo(ax, ay)
    p.lineTo(ax + 24, ay)
    p.stroke()
    p.beginPath()
    p.moveTo(ax + 20, ay - 6)
    p.lineTo(ax + 30, ay)
    p.lineTo(ax + 20, ay + 6)
    p.closePath()
    p.fill()
    p.restore()
  }

  const code = qr(0, 'M')
  code.addData(linkFor(run))
  code.make()
  const n = code.getModuleCount()
  const size = Math.floor(178 / n)
  const qrTotal = n * size
  const x0 = W - 56 - qrTotal
  const y0 = 1068 - Math.floor(qrTotal / 2)
  p.fillStyle = ink
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (code.isDark(i, j)) p.fillRect(x0 + j * size, y0 + i * size, size, size)
    }
  }

  const shade = p.createLinearGradient(0, 0, W, 0)
  shade.addColorStop(0, '#5a3d1a14')
  shade.addColorStop(0.08, '#ffffff14')
  shade.addColorStop(0.5, '#00000000')
  shade.addColorStop(0.92, '#ffffff10')
  shade.addColorStop(1, '#4a301418')
  p.fillStyle = shade
  p.fillRect(0, 0, W, H)

  const img = p.getImageData(0, 0, W, H)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const v = ((i * 2654435761) >>> 24) % 9 - 4
    d[i] += v
    d[i + 1] += v
    d[i + 2] += v
  }
  p.putImageData(img, 0, 0)

  canvas.setAttribute(
    'aria-label',
    `${caption(run)}: ${headline}, ${lives} of 3 lives left, ${stampText}`,
  )
}

export async function png() {
  return new Promise(resolve => document.querySelector('#paper').toBlob(resolve, 'image/png'))
}
