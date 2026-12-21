// The picture people post. Drawn with the same hero as the game.
import {drawDust, drawHero} from './hero.js'
import {HEAT} from './stage.js'

export async function drawCard(run) {
  await document.fonts.load('900 100px Anybody')
  const cv = document.createElement('canvas')
  const W = (cv.width = 1080)
  const H = (cv.height = 1350)
  const c = cv.getContext('2d')
  const won = run.reached === 6
  const steel = '#14161b'
  const cream = '#fff6e4'
  c.fillStyle = HEAT[won ? 6 : run.reached]
  c.fillRect(0, 0, W, H)
  const ground = 800
  if (won) {
    c.save()
    c.translate(W / 2, 600)
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = ['#ffffffb0', '#fff2a8a0', '#ffc4f090'][i % 3]
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(1500, -130)
      c.lineTo(1500, 130)
      c.fill()
    }
    c.restore()
  }
  if (won) drawHero(c, {x: W / 2, y: ground - 18, r: 235, morph: 1, heat: 5, mood: 'smug', t: 0.6})
  else drawDust(c, {x: W / 2, y: ground + 4, r: 300, t: 1})

  const teeth = (y, dir) => {
    c.beginPath()
    for (let x = 0; x <= W; x += 60) {
      c.moveTo(x, y)
      c.lineTo(x + 30, y + 30 * dir)
      c.lineTo(x + 60, y)
    }
    c.fill()
  }
  c.fillStyle = steel
  c.fillRect(0, 0, W, 226)
  teeth(225, 1)
  c.fillRect(0, ground, W, H)
  teeth(ground + 1, -1)

  const text = (s, x, y, size, {color = cream, stretch = 'normal', align = 'left', max = W - 144, weight = 900} = {}) => {
    c.fontStretch = stretch
    c.font = `${weight} ${size}px Anybody`
    while (c.measureText(s).width > max && size > 20) c.font = `${weight} ${--size}px Anybody`
    c.textAlign = align
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  text('THE VISE', 72, 142, 96, {max: 560})
  text(run.daily ? `#${run.daily}` : 'Practice', W - 72, 96, 44, {align: 'right', max: 300, color: '#ffd21f'})
  text(run.categoryTitle, W - 72, 146, 36, {align: 'right', max: 340, weight: 700})
  text(run.rankName, 72, 970, 150)
  text(run.roast, 72, 1034, 42, {weight: 600, color: '#c9ccd4'})
  text(`${run.score}/100`, 72, 1144, 88, {color: '#ffd21f'})
  if (run.gems) text(`${run.gems} rare`, W - 72, 1140, 48, {align: 'right', max: 400})
  for (let i = 0; i < 6; i++) {
    const x = 72 + i * 158
    c.fillStyle = run.rounds[i]?.answer ? (i === 5 ? HEAT[6] : HEAT[i]) : '#262a32'
    c.fillRect(x, 1180, 146, 44)
    if (run.rounds[i]?.tier === 2) {
      c.fillStyle = steel
      c.beginPath()
      c.moveTo(x + 73, 1187)
      c.lineTo(x + 88, 1202)
      c.lineTo(x + 73, 1217)
      c.lineTo(x + 58, 1202)
      c.fill()
    }
  }
  text(run.handle ? `Think you're harder than ${run.handle}?` : 'How much can you take?', 72, 1296, 40, {weight: 800})
  return cv
}
