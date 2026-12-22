import {
  CATEGORIES, createAutocomplete, createMatcher, createVise, dailyMeta, decodeDuel, encodeDuel,
  evaluateGuess, getHint, hasLengthRule, lettersOnly, randomSeed, sanitizeHandle, shareText,
} from './vise.js'
import {HINT_COST, LINES, POINTS, rankOf, RANKS, tierOf} from './rarity.js'
import {createPoison, GENTLE, offer} from './poison.js'
import * as audio from './audio.js'
import {createStage, HEAT} from './stage.js'
import {drawCard} from './card.js'

const $ = id => document.getElementById(id)
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...kids)
  return node
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const scored = (score, gems) => `${score}${gems ? ` with ${gems} 💎` : ''}`
const offline = !/^https?:$/.test(location.protocol)
const coarse = () => matchMedia('(pointer: coarse)').matches
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const pause = ms => new Promise(done => setTimeout(done, reduced.matches ? ms * 0.5 : ms))
const RAIL = [...HEAT.slice(0, 5), HEAT[6]]

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('vise:' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem('vise:' + key, JSON.stringify(value))
  } catch {}
}

const app = $('app')
const stage = createStage($('stage'), {app, jaw: $('top'), reduced})

let daily = dailyMeta()
let game = null // everything about the current run
let phase = 'intro' // intro | live | busy | over
let pending = null // what Start will play
let shownRun = null
let hits = []
let picked = -1

// Layout -------------------------------------------------------------------

function layout(snap = false) {
  const v = window.visualViewport
  const h = Math.round(v ? v.height : innerHeight)
  document.documentElement.style.setProperty('--vh', h + 'px')
  document.documentElement.style.setProperty('--vtop', Math.round(v ? v.offsetTop : 0) + 'px')
  app.classList.toggle('short', h < 560)
  app.classList.toggle('tiny', h < 440)
  app.style.setProperty('--gap', $('gap').clientHeight + 'px')
  stage.measure(snap)
  if (scrollY) scrollTo(0, 0)
}
addEventListener('resize', () => layout())
window.visualViewport?.addEventListener('resize', () => layout())
window.visualViewport?.addEventListener('scroll', () => layout())
document.fonts.ready.then(() => layout(true))

function show(view) {
  app.dataset.view = view
  layout()
}

// Sound --------------------------------------------------------------------

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let muted = read('muted2', false)
let mediaMode = read('mediaMode', ios && !navigator.audioSession)
audio.useMedia(mediaMode)
audio.mute(muted)
function paintSound() {
  $('sound').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="${muted ? 'M16 9.5l5 5m0-5l-5 5' : 'M16 9q2.4 3 0 6M19 6q5 6 0 12'}"/></svg>`
  $('sound').setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute')
}
paintSound()
$('sound').onpointerdown = e => e.preventDefault() // keep the keyboard open
$('sound').onclick = () => {
  muted = !muted
  save('muted2', muted)
  audio.mute(muted)
  paintSound()
  if (!muted) {
    audio.unlock({prime: false})
    audio.relay()
    audio.pressure()
  }
}
for (const type of ['pointerup', 'keydown']) document.addEventListener(type, () => audio.unlock({prime: false}))
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !muted) {
    audio.unlock({prime: false})
    audio.pressure()
  }
})

// Intro --------------------------------------------------------------------

function untilNext() {
  const left = Math.max(0, dailyMeta().nextUtc - Date.now())
  return `${Math.floor(left / 3600000)}h ${Math.floor((left % 3600000) / 60000)}m`
}

function openIntro(next) {
  phase = 'intro'
  pending = next
  game = null
  audio.pressure(0)
  stage.reset()
  stage.setHeat(0, false)
  const cat = CATEGORIES[next.categoryIdx]
  const duel = next.duel
  $('start').textContent = duel ? 'Beat that' : 'Start squeezing'
  if (duel) {
    const who = duel.handle || 'Someone'
    const rank = RANKS[duel.rank].name.toLowerCase()
    $('pitch').textContent = duel.rank < 6
      ? `${who} got crushed into ${rank} with ${scored(duel.score, duel.gems)}. Surely you can do better.`
      : `${who} made a ${rank} with ${scored(duel.score, duel.gems)}. Think you're harder than that?`
  } else if (next.poison) $('pitch').textContent = 'Two rules, one gentle and one nasty. You pick which one drops on him. Nasty scores more.'
  else $('pitch').textContent = 'Every answer adds a rule. Every rule tightens the vise. Survive six and he turns into a diamond.'
  const streak = read('stats', {}).currentStreak
  $('intro-foot').textContent = `${next.daily ? `Daily #${next.daily}` : next.poison ? 'Pick your poison' : 'Practice'}: ${cat.title}${next.daily && streak ? `. Streak ${streak}` : ''}`
  show('intro')
  stage.fill(cat.items.length)
  stage.measure(true)
}

$('start').onclick = () => begin(pending)

// Play ---------------------------------------------------------------------

function begin({categoryIdx, seed, daily: day = null, duel = null, poison = false}) {
  audio.unlock({prime: false})
  const vise = poison ? createPoison(categoryIdx, seed) : createVise(categoryIdx, seed)
  const items = vise.category.items
  game = {
    vise, day, duel, poison, idx: 0, lives: 3, hints: 0, score: 0, used: new Map(), rounds: [],
    match: createMatcher(items), suggest: createAutocomplete(items),
  }
  phase = 'live'
  stage.reset()
  stage.setHeat(0, false)
  $('noun').textContent = vise.category.title
  $('answer').value = ''
  $('num').textContent = items.length
  $('count-label').textContent = fitLabel(0)
  $('hint').disabled = false
  $('hint').textContent = `Hint, −${HINT_COST}`
  hideShout()
  hideOffer()
  closeSuggestions()
  paintRules()
  paintRail()
  paintLives()
  paintScore()
  calmSkip()
  paintLength()
  show('play')
  stage.fill(items.length)
  say(`Any ${vise.category.baseLabel.replace(/^Name an? /, '')} works. For now.`)
  $('answer').focus({preventScroll: true}) // same tap, so phones open the keyboard
  audio.slam(0)
  audio.pressure(1)
}

function say(text, kind = '') {
  $('feedback').textContent = text
  $('feedback').className = 'feedback ' + kind
}

function paintRail() {
  const {idx, rounds, duel} = game
  $('rail').setAttribute('aria-label', `Round ${Math.min(6, idx + 1)} of 6`)
  $('rail').replaceChildren(...RAIL.map((color, i) => {
    const pip = el('i', {className: rounds[i] ? (rounds[i].answer ? 'done' : 'skipped') : i === idx ? (phase === 'over' ? 'fail' : 'now') : ''})
    pip.style.setProperty('--c', color)
    if (duel && i === Math.min(5, duel.reached)) pip.dataset.rival = duel.handle || 'Rival'
    return pip
  }))
}

function paintLives() {
  $('lives').setAttribute('aria-label', `${game.lives} of 3 lives left`)
  $('lives').innerHTML = [0, 1, 2].map(i =>
    `<svg viewBox="0 0 24 22" class="${i < game.lives ? '' : 'lost'}"><path d="M12 20 2 10V5l4-3h3l3 3 3-3h3l4 3v5z"/></svg>`).join('')
}

// Always the points earned less the hint, so the results list adds up to it.
function updateScore() {
  const before = game.score
  game.score = Math.max(0, game.rounds.reduce((sum, r) => sum + (r.gain || 0), 0) - game.hints * HINT_COST)
  paintScore()
  if (game.score === before) return
  const box = $('score')
  box.classList.remove('up', 'down')
  void box.offsetWidth
  box.classList.add(game.score > before ? 'up' : 'down')
}
function paintScore() {
  $('score').textContent = game.score
  $('score').setAttribute('aria-label', `Score ${game.score}`)
}

// Reads as one sentence: every rule joined by "and", newest one biggest.
function paintRules() {
  const n = game.idx
  $('rules').replaceChildren(...game.vise.jaws.slice(1, n + 1).map((j, i) => {
    const rule = el('div', {className: 'rule', textContent: j.rule.label})
    rule.dataset.i = i + 1
    rule.style.setProperty('--c', HEAT[i + 1])
    if (i + 1 >= 3) rule.classList.add('dark')
    const clause = el('div', {className: 'clause'}, ...(i ? [el('span', {className: 'and', textContent: 'and'})] : []), rule)
    return clause
  }))
  $('answer').placeholder = n < 1 ? 'Name one' : n === 1 ? 'Must fit the rule' : n === 2 ? 'Must fit both rules' : `Must fit all ${n} rules`
}
const fitLabel = n => (n < 1 ? 'answers fit' : n === 1 ? 'fit the rule' : n === 2 ? 'fit both rules' : `fit all ${n} rules`)

function paintLength() {
  const on = game && hasLengthRule(game.vise, game.idx)
  $('len').hidden = !on
  if (on) $('len').textContent = lettersOnly($('answer').value).length
}

function shout(name, tag, line, kind = '') {
  const box = $('shout')
  const longest = Math.max(...name.split(/\s+/).map(w => w.length), name.length * 0.5)
  box.style.setProperty('--fit', `${Math.min(17, 142 / longest)}vw`)
  box.replaceChildren(el('b', {textContent: name}), el('span', {className: kind, textContent: tag}), el('em', {textContent: line}))
  box.classList.add('on')
  $('gap').classList.add('shouting')
}
function hideShout() {
  $('shout').classList.remove('on')
  $('gap').classList.remove('shouting')
}

// Points for a round. In Pick your poison they come with the rule you chose.
const worth = idx => game.vise.jaws[idx].points ?? POINTS[idx]

let answerOffer = null
function hideOffer() {
  $('offer').hidden = true
  answerOffer = null
}
// Two rules hang over him. The input keeps focus so the keyboard stays put.
function choose() {
  const run = game
  const picks = offer(game.vise, game.used)
  phase = 'choose'
  $('answer').value = ''
  hideShout()
  stage.feel('scared')
  return new Promise(done => {
    answerOffer = i => {
      if (game !== run || phase !== 'choose') return
      phase = 'busy'
      hideOffer()
      $('answer').value = ''
      $('answer').focus({preventScroll: true})
      audio.stamp(picks[i].nasty ? 4 : 1)
      game.vise.jaws.push(picks[i])
      done()
    }
    $('offer-picks').replaceChildren(...picks.map((j, i) => {
      const b = el('button', {type: 'button', className: 'pick' + (j.nasty ? ' nasty' : '')},
        el('b', {textContent: j.rule.label}),
        el('span', {}, j.nasty ? 'Nasty' : 'Gentle', el('i', {textContent: `+${j.points}`})))
      b.onmousedown = e => e.preventDefault()
      b.onclick = () => answerOffer?.(i)
      return b
    }))
    $('offer').hidden = false
  })
}

async function tighten() {
  const run = game
  const {vise} = game
  const idx = ++game.idx
  // If every remaining answer was already used, repeats open up. No dead ends.
  if (vise.jaws[idx].survivors.every(s => game.used.has(s.name))) game.used.clear()
  const from = $('top').offsetHeight
  hideShout()
  paintRules()
  paintRail()
  layout()
  audio.pressure(idx + 1)
  await stage.slam({
    from, count: vise.jaws[idx].poolCount, level: idx,
    onHit() {
      audio.slam(idx)
      navigator.vibrate?.(30 + idx * 12)
      const before = vise.jaws[idx - 1].poolCount
      const now = vise.jaws[idx].poolCount
      $('num').textContent = now
      $('count-label').textContent = fitLabel(idx)
      $('count').classList.remove('hit')
      void $('count').offsetWidth
      $('count').classList.add('hit')
      say(`${before - now === 1 ? 'Just one' : `${before - now} ${vise.category.plural}`} crushed. This round is worth ${worth(idx)}.`)
      calmSkip()
      phase = 'live' // playable from the impact, not from the end of the wobble
      paintLength()
      if ($('answer').value) suggest()
    },
  })
  if (game === run) layout()
}

for (const id of ['go', 'hint', 'skip']) $(id).onmousedown = e => e.preventDefault() // taps must not close the keyboard
$('form').onsubmit = async e => {
  e.preventDefault()
  const input = $('answer')
  const raw = input.value.trim()
  if (phase !== 'live' || !raw) return
  closeSuggestions()
  calmSkip()
  const run = game
  const {vise, idx} = game
  const res = evaluateGuess(raw, vise, idx, game.match, game.used)

  if (res.status === 'unknown' || res.status === 'repeat') {
    audio.unknown()
    say(res.status === 'unknown' ? "Don't know that one. No life lost." : `You used that in round ${res.usedOnJaw}. No life lost.`, 'warn')
    input.select()
    return
  }

  input.value = ''
  paintLength()
  const plates = [...document.querySelectorAll('.rule')]
  plates.forEach(p => p.classList.remove('pass', 'fail'))

  if (res.status === 'violated') {
    game.lives--
    calmSkip()
    for (const p of plates) p.classList.add(res.failedRules.some(f => f.index === +p.dataset.i) ? 'fail' : 'pass')
    setTimeout(() => plates.forEach(p => p.classList.remove('pass', 'fail')), 2600)
    paintLives()
    say(res.failedRules[0].reason + '.', 'bad')
    navigator.vibrate?.([40, 40, 80])
    if (!game.lives) return lose('crushed')
    stage.hurt(3 - game.lives)
    audio.crack()
    return
  }

  phase = 'busy'
  const tier = tierOf(vise.category.id, res.item)
  const gain = worth(idx)
  game.used.set(res.item.name, idx + 1)
  game.rounds.push({answer: res.item.name, tier, gain, nasty: vise.jaws[idx].nasty})
  paintRail()
  say('')
  // Tick every rule off in turn, so it is plain that all of them counted.
  for (const [i, p] of plates.entries()) {
    p.classList.add('pass')
    audio.stamp(i)
    await pause(105)
    if (game !== run) return
  }
  updateScore()
  const lines = LINES[tier]
  shout(res.item.name, tier === 2 ? `+${gain} and a rare 💎` : `+${gain} points`, lines[(res.item.name.length + idx) % lines.length], 't' + tier)
  stage.cheer(tier)
  audio.tier(tier)
  await pause(tier === 2 ? 1250 : 1000)
  if (game === run) onward()
}

// Next round, or the grand finale after the sixth.
async function onward() {
  const run = game
  if (game.idx < 5) {
    if (game.poison) await choose()
    return game === run && tighten()
  }
  phase = 'over'
  hideShout()
  $('count').style.visibility = 'hidden'
  $('answer').blur()
  audio.pressure(0)
  audio.strain()
  await stage.hold(() => {
    audio.diamond()
    navigator.vibrate?.([60, 30, 200])
  })
  if (game === run) finish()
}

// Skip: a life, no points, and one answer you could have had. It picks one the
// next rule will crush where it can, so it never hands over a later round.
async function skip() {
  const run = game
  const {vise, idx} = game
  const next = vise.jaws[idx + 1]?.survivors || []
  const open = vise.jaws[idx].survivors.filter(s => !game.used.has(s.name))
  const famous = [...open].sort((a, b) => tierOf(vise.category.id, a) - tierOf(vise.category.id, b))
  const missed = famous.find(s => !next.includes(s)) || famous[0]
  game.lives--
  phase = 'busy'
  closeSuggestions()
  $('answer').value = ''
  paintLength()
  paintLives()
  game.used.set(missed.name, idx + 1)
  game.rounds.push({answer: null, missed: missed.name})
  paintRail()
  say('')
  shout(missed.name, 'Skipped, 0 points', 'That would have worked.')
  stage.hurt(3 - game.lives)
  audio.crack()
  navigator.vibrate?.([40, 40, 80])
  await pause(1500)
  if (game === run) onward()
}

async function lose(why) {
  const run = game
  phase = 'over'
  game.why = why
  $('answer').blur()
  $('count').style.visibility = 'hidden'
  hideShout()
  paintRail()
  audio.pressure(0)
  await stage.crush(() => {
    audio.shatter()
    navigator.vibrate?.(300)
  })
  if (game === run) finish()
}

$('hint').onclick = () => {
  if (phase !== 'live' || game.hints) return
  const h = getHint(game.vise, game.idx, game.used)
  if (!h) return
  game.hints = 1
  updateScore()
  $('hint').disabled = true
  $('hint').textContent = `Starts with ${h.firstLetter}, ${h.letterCount} letters`
  audio.autocorrect()
  $('answer').focus({preventScroll: true})
}

// On the last life there is nothing left to pay with, so Skip becomes Give up.
let skipTimer
function calmSkip() {
  clearTimeout(skipTimer)
  $('skip').className = ''
  $('skip').textContent = game?.lives > 1 ? 'Skip, −1 life' : 'Give up'
}
$('skip').onclick = () => {
  if (phase !== 'live') return
  const last = game.lives < 2
  if (!$('skip').className) {
    $('skip').className = 'sure'
    $('skip').textContent = last ? 'Really? He has a family' : 'Sure? Tap again'
    skipTimer = setTimeout(calmSkip, 3200)
    return
  }
  calmSkip()
  if (last) lose('gave up')
  else skip()
}

// Suggestions cover the whole category, never just the answers that fit.
function closeSuggestions() {
  hits = []
  picked = -1
  $('ac').hidden = true
  $('answer').setAttribute('aria-expanded', 'false')
  $('answer').removeAttribute('aria-activedescendant')
}
function suggest() {
  hits = phase === 'live' && $('answer').value.trim() ? game.suggest($('answer').value.trim(), 8) : []
  if (!hits.length) return closeSuggestions()
  picked = -1
  $('ac').replaceChildren(...hits.map(({item}, i) => {
    const b = el('button', {type: 'button', id: 'ac' + i, tabIndex: -1, textContent: (item.flag ? item.flag + ' ' : '') + item.name})
    if (game.used.has(item.name)) b.className = 'used'
    b.setAttribute('role', 'option')
    b.onpointerdown = e => e.pointerType === 'mouse' && e.preventDefault()
    b.onmousedown = e => e.preventDefault()
    b.onclick = () => take(i)
    return b
  }))
  $('ac').hidden = false
  $('ac').scrollLeft = 0
  $('answer').setAttribute('aria-expanded', 'true')
}
function take(i) {
  $('answer').value = hits[i].item.name
  closeSuggestions()
  paintLength()
  say('Squeeze to lock it in.')
  $('answer').focus({preventScroll: true})
}
$('answer').oninput = e => {
  if (!game) return
  paintLength()
  if (e.isComposing) return
  stage.type()
  audio.key(e.target.value.length)
  if ($('feedback').matches('.bad, .warn')) say('')
  suggest()
}
$('answer').onkeydown = e => {
  if (e.isComposing || !hits.length) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    picked = (picked + (e.key === 'ArrowDown' ? 1 : hits.length - (picked < 0 ? 0 : 1))) % hits.length
    ;[...$('ac').children].forEach((b, i) => {
      b.classList.toggle('sel', i === picked)
      b.setAttribute('aria-selected', i === picked)
    })
    const b = $('ac').children[picked]
    $('answer').setAttribute('aria-activedescendant', b.id)
    $('ac').scrollLeft = b.offsetLeft - 40
  } else if (e.key === 'Escape') closeSuggestions()
  else if ((e.key === 'Enter' || e.key === 'Tab') && picked >= 0) {
    e.preventDefault()
    take(picked)
  }
}

// Results ------------------------------------------------------------------

function finish() {
  const {vise, rounds, lives, hints, day, duel, idx, score} = game
  const reached = rounds.length
  const answered = rounds.filter(r => r.answer).length
  const rank = rankOf({answered, reached, livesLeft: lives, hintsUsed: hints, full: !game.poison || score === 100})
  const used = new Set(rounds.map(r => r.answer))
  const run = {
    v: 2, poison: game.poison, categoryIdx: vise.categoryIdx, categoryTitle: vise.category.title, seed: vise.seed, daily: day,
    reached, answered, livesLeft: lives, hintsUsed: hints, score, gems: rounds.filter(r => r.tier === 2).length,
    rank, rankName: RANKS[rank].name, roast: RANKS[rank].roast, rounds, why: game.why || null,
    log: vise.jaws.map((j, i) => ({rule: i ? j.rule.label : j.rule.label.replace(/^Name an?/, 'Any'), fit: j.poolCount, nasty: j.nasty, passed: j.passed, ...rounds[i]})),
    saved: reached < 6 ? vise.jaws[idx].survivors.filter(s => !used.has(s.name)).sort((a, b) => tierOf(vise.category.id, a) - tierOf(vise.category.id, b)).slice(0, 4).map(s => s.name) : [],
  }
  const s = {played: 0, cleared: 0, currentStreak: 0, bestStreak: 0, lastDailyDay: 0, ...read('stats', {})}
  s.played++
  if (rank >= 7) s.cleared++
  s.bestScore = Math.max(s.bestScore || 0, score)
  if (day) {
    if (s.lastDailyDay !== day) s.currentStreak = s.lastDailyDay === day - 1 ? s.currentStreak + 1 : 1
    s.lastDailyDay = day
    s.bestStreak = Math.max(s.bestStreak, s.currentStreak)
    save('day:' + day, run)
  }
  save('stats', s)
  results(run, duel, true)
}

function results(run, duel = null, fresh = false) {
  phase = 'over'
  shownRun = run
  $('count').style.visibility = ''
  game ||= {idx: run.reached, rounds: run.rounds, duel}
  paintRail()
  $('r-meta').textContent = `${run.daily ? `Daily #${run.daily}` : run.poison ? 'Pick your poison' : 'Practice'}: ${run.categoryTitle}`
  $('r-rank').textContent = run.rankName
  $('r-roast').textContent = run.why === 'gave up' ? 'You gave up on him. He saw.' : run.roast
  $('r-of').textContent = `out of 100${run.gems ? `, with ${plural(run.gems, 'rare answer')} ${'💎'.repeat(run.gems)}` : ''}`
  countUp(run.score, fresh)

  $('r-duel').hidden = !duel
  if (duel) {
    const who = duel.handle || 'Your rival'
    const d = run.score - duel.score
    const g = run.gems - duel.gems
    $('r-duel').textContent = d > 0 ? `You beat ${who} by ${plural(d, 'point')}. Tell them.`
      : d ? `${who} is ${plural(-d, 'point')} harder than you.`
      : g > 0 ? `Same score as ${who}, but your answers were rarer.`
      : g ? `Same score, but ${who} had rarer answers.` : `Dead level with ${who}. Awkward.`
  }
  $('log').replaceChildren(...run.log.map((r, i) => {
    const row = el('li', {},
      el('i'),
      el('span', {}, el('b', {textContent: r.answer || (r.missed ? `Skipped. ${r.missed} fit` : i === run.reached ? (run.why === 'gave up' ? 'Gave up' : 'Crushed here') : 'Never got here')}), el('small', {textContent: `${r.passed ? (r.nasty ? 'Nasty: ' : 'Gentle: ') : ''}${r.rule}, ${r.fit} fit`}), ...(r.passed ? [el('small', {className: 'passed', textContent: `You passed on: ${r.passed}`})] : [])),
      el('span', {className: r.tier === 2 ? 'rare' : '', textContent: r.answer ? `+${r.gain}${r.tier === 2 ? ' 💎' : ''}` : r.missed ? '0' : ''}))
    row.style.setProperty('--c', r.answer ? RAIL[i] : '#262a32')
    return row
  }))
  if (run.hintsUsed) $('log').append(el('li', {}, el('i'), el('span', {}, el('b', {textContent: 'Used the hint'})), el('span', {textContent: `−${HINT_COST}`})))
  $('saved').hidden = !run.saved.length
  $('saved').textContent = `Would have saved him: ${run.saved.join(', ')}`
  $('handle').value = read('handle', '')
  $('again').textContent = run.poison ? 'Play again' : 'Practice'
  const streak = read('stats', {}).currentStreak || 0
  $('r-foot').textContent = `Next daily in ${untilNext()}.${streak > 1 ? ` Streak ${streak}.` : ''} We pick what counts as rare.`
  $('notice').textContent = ''
  show('results')
  $('results').scrollTop = 0
  if (!fresh) stage.finish(run.reached === 6)
}

function countUp(n, animate) {
  if (!animate || reduced.matches) return ($('r-num').textContent = n)
  const t0 = performance.now()
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / 900))
    $('r-num').textContent = Math.round(n * (1 - (1 - p) ** 3))
    if (p < 1) requestAnimationFrame(step)
  }
  step(t0)
}

const signed = () => ({...shownRun, handle: sanitizeHandle(read('handle', ''))})
const linkFor = run => (offline ? encodeDuel(run, true) : location.href.split('#')[0] + encodeDuel(run))
const toBlob = async run => new Promise(async done => (await drawCard(run)).toBlob(done, 'image/png'))
function notice(text) {
  $('notice').textContent = text
}

$('share').onclick = async () => {
  const run = signed()
  const text = shareText(run, linkFor(run))
  if (navigator.share && coarse()) {
    try {
      await navigator.share({text})
      return
    } catch (err) {
      if (err.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    notice('Copied. Now go and start something.')
  } catch {
    prompt('Copy this:', text)
  }
}
$('save-card').onclick = async () => {
  const blob = await toBlob(signed())
  const file = new File([blob], 'the-vise.png', {type: 'image/png'})
  if (coarse() && navigator.canShare?.({files: [file]})) {
    try {
      await navigator.share({files: [file]})
      return
    } catch (err) {
      if (err.name === 'AbortError') return
    }
  }
  const a = el('a', {href: URL.createObjectURL(blob), download: 'the-vise.png'})
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  notice('Card saved.')
}
$('again').onclick = () => {
  if (!shownRun?.poison) return openMenu()
  clearHash()
  begin({...freshPoison(), poison: true})
}
// A different category from the last one, from those with plenty of answers.
function freshPoison() {
  const ids = CATEGORIES.map((c, i) => i).filter(i => CATEGORIES[i].items.length >= 45 && i !== shownRun?.categoryIdx)
  return {categoryIdx: ids[Math.floor(Math.random() * ids.length)], seed: randomSeed(), poison: true}
}
$('handle').oninput = e => save('handle', sanitizeHandle(e.target.value))

// Menu ---------------------------------------------------------------------

const modal = $('modal')
let poisonOn = read('poison', true)
function clearHash() {
  if (location.hash && !offline) history.replaceState(null, '', location.pathname + location.search)
}
function openDaily() {
  daily = dailyMeta()
  const done = read('day:' + daily.dayNum, null)
  if (done) {
    game = null
    results(done)
  } else openIntro({categoryIdx: daily.categoryIdx, seed: daily.seed, daily: daily.dayNum})
}
function openMenu() {
  daily = dailyMeta()
  const s = {played: 0, cleared: 0, bestStreak: 0, bestScore: 0, ...read('stats', {})}
  const option = (label, note, act) => {
    const b = el('button', {className: 'opt'}, el('span', {textContent: label}), el('small', {textContent: note}))
    b.onclick = () => {
      modal.close()
      clearHash()
      act()
    }
    return b
  }
  const h = text => el('h2', {textContent: text})
  const p = text => el('p', {textContent: text})
  const stat = (n, label) => el('div', {}, el('b', {textContent: n}), label)
  $('content').replaceChildren(
    h('How it works'),
    p('Name something in the category. A new rule slams down. Your next answer has to fit every rule so far. Six rounds, no timer, no repeats.'),
    p(`The rounds are worth ${POINTS.join(', ')}. That adds up to 100.`),
    p(`A wrong answer costs a life, then you try again. Stuck? Skip costs a life and scores 0. The hint costs ${HINT_COST} points. Typos and repeats are free.`),
    p('Lose all three lives and he is dust, but you keep your points. Rare answers earn a 💎, which breaks ties.'),
    h('Today'),
    option(`Daily #${daily.dayNum}: ${CATEGORIES[daily.categoryIdx].title}`, read('day:' + daily.dayNum, null) ? 'See result' : 'Play', openDaily),
    h('Practice'),
    p(`Pick your poison is a test. After each answer you choose which of two rules drops. Nasty rules score up to 100 in total, gentle ones up to ${GENTLE.reduce((a, b) => a + b)}.`),
    (() => {
      const b = el('button', {id: 'poison', className: 'opt'}, el('span', {textContent: 'Pick your poison'}), el('small', {textContent: poisonOn ? 'On' : 'Off'}))
      b.onclick = () => {
        poisonOn = !poisonOn
        save('poison', poisonOn)
        b.lastChild.textContent = poisonOn ? 'On' : 'Off'
      }
      return b
    })(),
    ...CATEGORIES.map((cat, i) => option(cat.title, `${cat.items.length} answers`, () => begin({categoryIdx: i, seed: randomSeed(), poison: poisonOn}))),
    h('Your record'),
    el('div', {className: 'nums'}, stat(s.played, 'Played'), stat(s.cleared, 'Diamonds'), stat(s.bestStreak, 'Best streak'), stat(s.bestScore, 'Best score')),
    h('No sound on your phone?'),
    (() => {
      const b = el('button', {className: 'opt'}, el('span', {textContent: 'Phone audio mode'}), el('small', {textContent: mediaMode ? 'On' : 'Off'}))
      b.onclick = () => {
        mediaMode = !mediaMode
        save('mediaMode', mediaMode)
        audio.useMedia(mediaMode)
        b.lastChild.textContent = mediaMode ? 'On' : 'Off'
        audio.test()
      }
      return b
    })(),
  )
  modal.showModal()
  modal.scrollTop = 0
}
$('menu-btn').onclick = openMenu
$('close').onclick = () => modal.close()
modal.onclick = e => {
  if (e.target === modal) modal.close()
}

document.addEventListener('keydown', e => {
  if (modal.open || e.ctrlKey || e.metaKey || e.altKey) return
  if (phase === 'intro' && e.key === 'Enter' && document.activeElement === document.body) {
    e.preventDefault()
    begin(pending)
  }
  if (phase === 'choose') {
    const i = {1: 0, ArrowLeft: 0, 2: 1, ArrowRight: 1}[e.key]
    if (i != null && !$('offer').contains(document.activeElement)) {
      e.preventDefault()
      answerOffer?.(i)
    } else if (e.key.length === 1 && e.key !== ' ') e.preventDefault()
  }
  if (phase === 'live' && e.key.length === 1 && document.activeElement === document.body) $('answer').focus()
})

function route() {
  daily = dailyMeta()
  if (location.hash === '#poison') return openIntro(freshPoison())
  const duel = decodeDuel(location.hash)
  if (!duel) return openDaily()
  // A challenge on today's puzzle is today's puzzle. Nobody should play it twice.
  const today = !duel.poison && duel.seed === daily.seed && duel.categoryIdx === daily.categoryIdx
  const done = today && read('day:' + daily.dayNum, null)
  if (done) {
    game = null
    return results(done, duel)
  }
  openIntro({categoryIdx: duel.categoryIdx, seed: duel.seed, daily: today ? daily.dayNum : null, duel, poison: !!duel.poison})
}
addEventListener('hashchange', route)
route()
