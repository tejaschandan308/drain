import qr from './qr.js'
import {CATEGORIES, encodeDuel, sanitizeHandle} from './vise.js'

document.fonts.load('900 116px Inter')
document.fonts.load('500 30px Plex')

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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export function plot(canvas, run) {
  const p = canvas.getContext('2d')
  const W = 840
  const H = 1180
  const ink = '#16233B'
  const muted = '#526482'
  const blue = '#2F6BFF'
  const blueDeep = '#1B4AC7'
  const coral = '#FF4D5A'
  const coralDeep = '#D63344'
  const mint = '#1CC87E'
  const mintDeep = '#139D61'
  const line = '#DCE5F4'

  // Crisp bright card background
  p.fillStyle = '#FFFFFF'
  p.fillRect(0, 0, W, H)

  // Soft sky header band
  p.fillStyle = '#EBF2FC'
  p.fillRect(0, 0, W, 198)

  // Outer card frame accent
  p.strokeStyle = line
  p.lineWidth = 10
  p.strokeRect(5, 5, W - 10, H - 10)

  const write = (text, x, y, font, maxW = 736) => {
    p.font = font
    p.fillText(text, x, y, maxW)
  }

  const rule = y => {
    p.save()
    p.strokeStyle = '#D1DDF0'
    p.lineWidth = 4
    p.setLineDash([12, 10])
    p.beginPath()
    p.moveTo(56, y)
    p.lineTo(W - 56, y)
    p.stroke()
    p.restore()
  }

  // Tactile arcade mini badge + wordmark
  p.fillStyle = blueDeep
  roundRect(p, 212, 54, 62, 60, 16)
  p.fill()
  p.fillStyle = blue
  roundRect(p, 212, 48, 62, 58, 16)
  p.fill()
  p.fillStyle = '#FFFFFF'
  roundRect(p, 220, 56, 46, 42, 10)
  p.fill()
  p.fillStyle = coral
  roundRect(p, 226, 62, 13, 30, 5)
  p.fill()
  roundRect(p, 247, 62, 13, 30, 5)
  p.fill()

  p.textAlign = 'left'
  p.fillStyle = blueDeep
  write('THE VISE', 292, 100, '900 60px Inter', 320)
  p.fillStyle = blue
  write('THE VISE', 292, 95, '900 60px Inter', 320)

  // Subtitle caption pill
  p.fillStyle = '#FFFFFF'
  p.strokeStyle = '#C9D8F0'
  p.lineWidth = 3
  roundRect(p, 130, 128, W - 260, 44, 22)
  p.fill()
  p.stroke()
  p.fillStyle = muted
  p.textAlign = 'center'
  write(caption(run), W / 2, 159, '700 22px Plex', 540)

  // Hero outcome
  const headline = run.won ? '6 / 6 CLEARED' : `STOPPED · ROUND ${Math.min(6, run.cleared + 1)}`
  p.fillStyle = ink
  write(headline, W / 2, 294, '900 78px Inter', 736)

  // Rounded tactile stamp pill
  const stampText = (run.verdict ? run.verdict : run.badge).toUpperCase()
  const isLoss = run.verdict === 'DUEL LOST' || !run.won
  const pillFill = isLoss ? coral : run.won ? mint : blue
  const pillDeep = isLoss ? coralDeep : run.won ? mintDeep : blueDeep

  p.fillStyle = pillDeep
  roundRect(p, W / 2 - 148, 326, 296, 52, 26)
  p.fill()
  p.fillStyle = pillFill
  roundRect(p, W / 2 - 148, 320, 296, 52, 26)
  p.fill()
  p.fillStyle = '#FFFFFF'
  write(stampText, W / 2, 356, '900 28px Inter', 260)

  rule(404)

  // Metric tiles (2x2 clean tactile grid)
  const tightest = run.tightest != null ? `1 OF ${run.tightest}` : '—'
  const lives = run.livesLeft ?? 0
  const metrics = [
    ['ROUNDS', `${run.cleared} / 6`, blue],
    ['LIVES LEFT', `${lives} / 3`, lives > 0 ? coral : muted],
    ['TIGHTEST', tightest, ink],
    [
      run.daily ? 'STREAK' : 'HINTS',
      run.daily ? `${run.streak || 1} DAY${(run.streak || 1) === 1 ? '' : 'S'}` : `${run.hintsUsed || 0} USED`,
      run.daily ? '#D98E0B' : ink,
    ],
  ]

  metrics.forEach(([label, value, color], idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const x = 56 + col * 372
    const y = 430 + row * 94
    p.fillStyle = '#E1EAF7'
    roundRect(p, x, y + 4, 356, 78, 18)
    p.fill()
    p.fillStyle = '#F5F8FD'
    p.strokeStyle = line
    p.lineWidth = 3
    roundRect(p, x, y, 356, 78, 18)
    p.fill()
    p.stroke()
    p.fillStyle = muted
    p.textAlign = 'left'
    write(label, x + 22, y + 32, '800 18px Inter', 150)
    p.fillStyle = color
    p.textAlign = 'right'
    write(value, x + 334, y + 58, '900 34px Inter', 180)
  })

  rule(638)

  // Clamp Profile (bumper jaw bars)
  p.fillStyle = muted
  p.textAlign = 'left'
  write('CLAMP PROFILE', 56, 676, '800 21px Inter', 400)
  p.textAlign = 'right'
  write('FITTING', W - 56, 676, '800 21px Inter', 260)

  const maxLog = Math.log(Math.max(2, run.pools[0] || 100))
  const trackX = 112
  const trackW = 556
  const rowH = 34
  const gap = 12

  for (let i = 0; i < 6; i++) {
    const y = 696 + i * (rowH + gap)
    const count = run.pools[i] ?? 0
    const cleared = i < run.cleared
    const stoppedHere = !run.won && i === run.cleared
    const ratio = Math.max(0.1, Math.min(1, Math.log(Math.max(1, count)) / maxLog))
    const openW = Math.round(trackW * ratio)
    const jawW = Math.max(16, Math.floor((trackW - openW) / 2))

    p.fillStyle = muted
    p.textAlign = 'left'
    write(`R${i + 1}`, 56, y + 25, '800 22px Plex', 50)

    p.fillStyle = '#E8EFFA'
    roundRect(p, trackX, y, trackW, rowH, 10)
    p.fill()

    if (stoppedHere) {
      p.fillStyle = coral
      roundRect(p, trackX, y, trackW, rowH, 10)
      p.fill()
      p.fillStyle = '#FFFFFF'
      p.textAlign = 'center'
      write(run.endReason === 'gave_up' ? 'GAVE UP' : 'OUT OF LIVES', trackX + trackW / 2, y + 24, '800 19px Inter', trackW)
    } else {
      const bumperColor = cleared ? mint : coral
      const bumperEdge = cleared ? mintDeep : coralDeep
      p.fillStyle = bumperEdge
      roundRect(p, trackX, y + 2, jawW, rowH - 2, 9)
      p.fill()
      roundRect(p, trackX + trackW - jawW, y + 2, jawW, rowH - 2, 9)
      p.fill()
      p.fillStyle = bumperColor
      roundRect(p, trackX, y, jawW, rowH - 4, 9)
      p.fill()
      roundRect(p, trackX + trackW - jawW, y, jawW, rowH - 4, 9)
      p.fill()
    }

    p.fillStyle = stoppedHere ? coralDeep : cleared ? ink : '#8B9CB5'
    p.textAlign = 'right'
    const mark = cleared ? '✓' : stoppedHere ? '✗' : '·'
    write(`${String(count).padStart(3, ' ')} ${mark}`, W - 56, y + 25, '700 24px Plex', 110)
  }

  rule(984)

  // Footer CTA + QR code
  const handle = sanitizeHandle(run.handle)
  const tagline = run.verdict
    ? (run.verdict === 'DUEL WON' ? 'Rematch?' : run.verdict === 'DEAD HEAT' ? 'Run it back.' : 'Try again.')
    : handle ? `Beat ${handle}.` : 'Beat that.'

  p.fillStyle = ink
  p.textAlign = 'left'
  write(tagline, 58, 1068, '900 62px Inter', 480)
  p.fillStyle = muted
  const scanText = offline ? linkFor(run) : 'SCAN TO PLAY THIS EXACT VISE'
  write(scanText, 60, 1114, '700 20px Plex', 450)
  if (!offline) {
    p.save()
    const ax = 60 + Math.min(450, p.measureText(scanText).width) + 12
    const ay = 1107
    p.strokeStyle = blue
    p.fillStyle = blue
    p.lineWidth = 4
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
  const size = Math.floor(156 / n)
  const qrTotal = n * size
  const x0 = W - 66 - qrTotal
  const y0 = 1078 - Math.floor(qrTotal / 2)
  p.fillStyle = '#F5F8FD'
  roundRect(p, x0 - 12, y0 - 12, qrTotal + 24, qrTotal + 24, 14)
  p.fill()
  p.strokeStyle = line
  p.lineWidth = 3
  p.stroke()
  p.fillStyle = ink
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (code.isDark(i, j)) p.fillRect(x0 + j * size, y0 + i * size, size, size)
    }
  }

  canvas.setAttribute(
    'aria-label',
    `${caption(run)}: ${headline}, ${lives} of 3 lives left, ${stampText}`,
  )
}

export async function png() {
  return new Promise(resolve => document.querySelector('#paper').toBlob(resolve, 'image/png'))
}
