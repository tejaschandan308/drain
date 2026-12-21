import {
  CATEGORIES,
  createMatcher,
  createVise,
  dailyMeta,
  decodeDuel,
  evaluateGuess,
  gradeFor,
  randomSeed,
  sanitizeHandle,
  scoreJaw,
  shareText,
} from './vise.js'
import {caption, linkFor, offline, plot, png} from './ticket.js'
import * as audio from './audio.js'

const $ = s => document.querySelector(s)
const ROUND_SECONDS = 20
const READ_MS = 1400

const icons = {
  sound: 'M2 9h4l6-5v16l-6-5H2z',
  mute: 'M3 9h4l5-5v16l-5-5H3zM17 10l5 5m0-5-5 5',
  stats: 'M4 21V11m6 10V4m6 17v-7m4 7H2',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M9.5 9a2.5 2.5 0 1 1 4 2c-1 .8-1.5 1-1.5 2.3M12 17h.01',
  close: 'M6 6l12 12M18 6 6 18',
}
const icon = id =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/>${id === 'sound' ? '<path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>' : ''}</svg>`
document.querySelectorAll('[data-icon]').forEach(el => (el.innerHTML = icon(el.dataset.icon)))

// Storage helpers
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

// Viewport & mobile keyboard handling
function layout() {
  const v = window.visualViewport
  const height = Math.min(innerHeight, v?.height || innerHeight)
  document.documentElement.style.setProperty('--vh', height + 'px')
  const isCompact =
    height < 525 ||
    height < innerHeight * 0.78 ||
    (height < 635 && document.activeElement === $('#answer-input') && innerWidth < 600 && screen.height - height > 180)
  document.body.classList.toggle('compact', isCompact)
}
window.addEventListener('resize', layout)
window.visualViewport?.addEventListener('resize', layout)
window.visualViewport?.addEventListener('scroll', layout)
document.fonts.ready.then(layout)

// Audio init
const ios =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let muted = read('muted', false)
let mediaMode = read('mediaMode', ios && !navigator.audioSession)
audio.useMedia(mediaMode)
audio.mute(muted)

function updateSpeaker() {
  const btn = $('#sound')
  btn.innerHTML = icon(muted ? 'mute' : 'sound')
  btn.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio')
  btn.setAttribute('title', muted ? 'Unmute audio' : 'Mute audio')
}
updateSpeaker()

$('#sound').onclick = () => {
  muted = !muted
  audio.mute(muted)
  save('muted', muted)
  updateSpeaker()
  if (!muted) {
    audio.unlock({prime: false})
    audio.relay()
  }
  if (state === 'live' || state === 'reading') focusInput()
}
$('#sound').onpointerdown = e => e.preventDefault()

function enableOnInteraction(e) {
  if (e.type === 'pointerdown' && e.pointerType === 'touch') return
  if (!e.target.closest('#sound, dialog')) audio.unlock({prime: false})
}
document.addEventListener('pointerdown', enableOnInteraction)
document.addEventListener('touchend', enableOnInteraction, {passive: true})
document.addEventListener('click', enableOnInteraction)

// Reduced motion helper
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const animate = (el, frames, ms) => {
  if (!reduced && el) el.animate(frames, {duration: ms, easing: 'ease-out'})
}

const focusInput = () => {
  const el = $('#answer-input')
  if (!el.disabled) el.focus({preventScroll: true})
}

// Receipt tear clip-paths
const teeth = Array.from({length: 73}, (_, i) => `${(i * 100) / 72}% ${i % 2 ? 98.9 : 100}%`)
document.body.style.setProperty('--tear', `polygon(0 0, ${teeth.join(',')}, 100% 0)`)

// Game state
let state = 'ready' // ready | reading | live | verifying | cleared | over
let daily = dailyMeta()
let isDailyRun = true
let activeDuel = null
let activeCatIdx = daily.categoryIdx
let activeVise = null
let activeMatcher = null
let jawIdx = 0
let jawMisses = 0
let jawRecords = []
let usedMap = new Map()
let totalScore = 0
let totalTime = 0
let timeLeft = ROUND_SECONDS
let jawStartedAt = 0
let readEndsAt = 0
let nextBeatAt = 0
let clearedGuardAt = 0
let overtook = false
let currentRun = null
let noticeTimer = null
let countdownTimer = null
let plateClearTimer = null
let verifyTimers = []
let modalTestingId = 0

function getStats() {
  return read('stats', {
    played: 0,
    cleared: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastDailyDay: 0,
    bestScore: 0,
    byCategory: {},
  })
}

function showView(view) {
  $('#ready').hidden = view !== 'ready'
  $('#play').hidden = view !== 'play'
  $('#results').hidden = view !== 'results'
  document.body.classList.toggle('playing', view === 'play')
  document.body.classList.remove('low')
  if (view === 'results') window.scrollTo({top: 0})
}

function updateStreakChip() {
  const stats = getStats()
  const chip = $('#streak-chip')
  if (stats.currentStreak > 0) {
    chip.hidden = false
    chip.textContent = `${stats.currentStreak}d`
    chip.title = `${stats.currentStreak}-day daily streak`
  } else {
    chip.hidden = true
  }
}

function updateModeBadge() {
  const badge = $('#mode')
  if (state === 'ready') {
    if (activeDuel) {
      badge.textContent = 'DUEL'
      badge.className = 'badge daily'
    } else {
      badge.textContent = `DAILY #${daily.dayNum}`
      badge.className = 'badge daily'
    }
  } else if (activeDuel) {
    badge.textContent = activeDuel.handle ? `VS ${activeDuel.handle}` : 'DUEL'
    badge.className = 'badge daily'
  } else if (isDailyRun) {
    badge.textContent = `DAILY #${daily.dayNum}`
    badge.className = 'badge daily'
  } else {
    badge.textContent = 'PRACTICE'
    badge.className = 'badge'
  }
}

function clearTimers() {
  clearTimeout(plateClearTimer)
  for (const t of verifyTimers) clearTimeout(t)
  verifyTimers = []
}

function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = String(Math.floor(s / 3600)).padStart(2, '0')
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const sec = String(s % 60).padStart(2, '0')
  return `NEXT ${h}:${m}:${sec}`
}

function renderCatGrid() {
  const grid = $('#cat-grid')
  grid.replaceChildren()
  CATEGORIES.forEach((cat, idx) => {
    const btn = document.createElement('button')
    btn.className = 'cat-tile' + (!activeDuel && idx === activeCatIdx ? ' active' : '')
    btn.innerHTML = `<b>${cat.title}</b><span>${cat.items.length} items</span>`
    btn.onclick = () => {
      activeDuel = null
      if (location.hash && !offline) history.replaceState(null, '', location.href.split('#')[0])
      startGame({categoryIdx: idx, seed: randomSeed(), dailyRun: false})
    }
    grid.append(btn)
  })
}

function goHome() {
  clearTimers()
  daily = dailyMeta()
  state = 'ready'
  updateModeBadge()
  updateStreakChip()
  showView('ready')

  const cat = activeDuel ? CATEGORIES[activeDuel.categoryIdx] : CATEGORIES[daily.categoryIdx]
  activeCatIdx = activeDuel ? activeDuel.categoryIdx : daily.categoryIdx

  const banner = $('#duel-banner')
  const doneCard = $('#daily-done-card')
  const startBtn = $('#start-btn')
  const viewDailyBtn = $('#view-daily-btn')
  const countdownEl = $('#ready-countdown')

  if (activeDuel) {
    banner.hidden = false
    const who = activeDuel.handle ? `${activeDuel.handle}` : 'Your friend'
    banner.innerHTML = `<div><strong>Duel: Beat ${who}</strong><span>${activeDuel.cleared}/6 jaws · ${activeDuel.score} pts · ${activeDuel.time.toFixed(1)}s</span></div><button id="clear-duel" class="text-btn">Exit</button>`
    $('#clear-duel').onclick = () => {
      activeDuel = null
      if (location.hash && !offline) history.replaceState(null, '', location.href.split('#')[0])
      goHome()
    }
    $('#ready-kicker').textContent = `DUEL · SEED ${activeDuel.seed}`
    countdownEl.textContent = ''
    doneCard.hidden = true
    viewDailyBtn.hidden = true
    startBtn.textContent = 'ACCEPT DUEL'
    startBtn.onclick = () =>
      startGame({
        categoryIdx: activeDuel.categoryIdx,
        seed: activeDuel.seed,
        dailyRun: false,
        duel: activeDuel,
      })
  } else {
    banner.hidden = true
    $('#ready-kicker').textContent = `DAILY #${daily.dayNum}`
    const dailySaved = read('daily:' + daily.dayNum, null)
    if (dailySaved) {
      doneCard.hidden = false
      doneCard.innerHTML = `<div><span>DAILY #${daily.dayNum} LOCKED</span><strong>${dailySaved.won ? '6/6 CLEARED' : `JAW ${dailySaved.cleared}/6`} · ${dailySaved.score} PTS</strong></div><span class="mono-label">${dailySaved.grade}</span>`
      startBtn.textContent = 'PLAY PRACTICE VISE'
      startBtn.onclick = () =>
        startGame({categoryIdx: Math.floor(Math.random() * CATEGORIES.length), seed: randomSeed(), dailyRun: false})
      viewDailyBtn.hidden = false
      viewDailyBtn.onclick = () => showResults(dailySaved)
    } else {
      doneCard.hidden = true
      viewDailyBtn.hidden = true
      startBtn.textContent = 'START DAILY VISE'
      startBtn.onclick = () => startGame({categoryIdx: daily.categoryIdx, seed: daily.seed, dailyRun: true})
    }
    countdownEl.textContent = formatCountdown(daily.nextUtc - Date.now())
  }

  $('#ready-title').textContent = cat.title
  $('#ready-count').textContent = cat.items.length
  renderCatGrid()

  clearInterval(countdownTimer)
  countdownTimer = setInterval(() => {
    if (state !== 'ready' || activeDuel) return
    $('#ready-countdown').textContent = formatCountdown(daily.nextUtc - Date.now())
  }, 1000)
}

function setJawClamp(poolCount, totalCount) {
  const ratio = Math.log(Math.max(1, poolCount)) / Math.log(Math.max(2, totalCount))
  // 0.0 -> 39% each jaw (narrow center aperture); 1.0 -> 4% each jaw (wide open)
  const pct = Math.max(4, Math.min(39, Math.round(4 + (1 - ratio) * 35)))
  const chamber = $('#chamber')
  chamber.style.setProperty('--jaw', pct + '%')
  chamber.classList.toggle('tight', poolCount <= 10)
  chamber.classList.remove('crushed')
}

function renderJawRail() {
  const rail = $('#jaw-rail')
  rail.replaceChildren()
  for (let i = 0; i < 6; i++) {
    const pip = document.createElement('div')
    pip.className = 'jaw-pip'
    pip.textContent = i + 1
    if (i < jawRecords.length) {
      pip.classList.add(jawRecords[i].cleared ? 'cleared' : 'crushed')
    } else if (i === jawIdx && state !== 'over') {
      pip.classList.add('active')
    }
    if (activeDuel && activeDuel.cleared > 0 && i === activeDuel.cleared - 1) {
      pip.classList.add('rival-pin')
      pip.title = `Challenger reached Jaw ${activeDuel.cleared}`
    }
    rail.append(pip)
  }
}

function updateRivalBar() {
  const bar = $('#rival-bar')
  if (!activeDuel) {
    bar.hidden = true
    return
  }
  bar.hidden = false
  const name = activeDuel.handle || 'RIVAL'
  $('#rival-label').textContent = `VS ${name} · ${activeDuel.cleared}/6 · ${activeDuel.score} PTS`
  const clearedNow = jawRecords.filter(r => r.cleared).length
  const statusEl = $('#rival-status')
  if (clearedNow > activeDuel.cleared || (clearedNow === activeDuel.cleared && totalScore > activeDuel.score)) {
    statusEl.textContent = 'AHEAD!'
    statusEl.className = 'rival-status ahead'
    if (!overtook) {
      overtook = true
      setFeedback(`Passed ${name}!`, 'ok')
    }
  } else if (clearedNow === activeDuel.cleared && totalScore === activeDuel.score) {
    statusEl.textContent = 'TIED'
    statusEl.className = 'rival-status'
  } else {
    statusEl.textContent = 'CHASING'
    statusEl.className = 'rival-status behind'
  }
}

function renderRules({revealNew = true} = {}) {
  const list = $('#rules')
  list.replaceChildren()
  for (let i = 0; i <= jawIdx; i++) {
    const jaw = activeVise.jaws[i]
    const plate = document.createElement('div')
    plate.className = 'rule-plate'
    plate.dataset.idx = i
    if (revealNew && i === jawIdx && i > 0) plate.classList.add('is-new')
    plate.innerHTML = `
      <span class="rule-idx">0${i + 1}</span>
      <div class="rule-body">
        <div class="rule-label">${jaw.rule.label}</div>
        <div class="rule-reason" hidden></div>
      </div>
      ${revealNew && i === jawIdx && i > 0 ? '<span class="rule-tag">NEW</span>' : ''}
      <span class="rule-stamp" aria-hidden="true"></span>
    `
    list.append(plate)
  }
}

function renderUsedStrip() {
  const strip = $('#used-strip')
  const used = [...usedMap.keys()]
  if (!used.length) {
    strip.hidden = true
    return
  }
  strip.hidden = false
  strip.replaceChildren()
  for (const name of used) {
    const chip = document.createElement('span')
    chip.className = 'used-chip'
    chip.textContent = name
    strip.append(chip)
  }
}

function setFeedback(text, kind = '') {
  const el = $('#feedback')
  el.textContent = text
  el.className = 'feedback' + (kind ? ' ' + kind : '')
}

function updateTimerUI() {
  $('#timer-readout').textContent = `${Math.max(0, timeLeft).toFixed(1)}s`
  $('#bar').style.transform = `scaleX(${Math.max(0, Math.min(1, timeLeft / ROUND_SECONDS))})`
  document.body.classList.toggle('low', state === 'live' && timeLeft <= 5 && timeLeft > 0)
}

function startGame({categoryIdx, seed, dailyRun = false, duel = null}) {
  clearTimers()
  clearInterval(countdownTimer)
  audio.prepareRound()
  isDailyRun = dailyRun
  activeDuel = duel
  activeCatIdx = categoryIdx
  activeVise = createVise(categoryIdx, seed)
  activeMatcher = createMatcher(activeVise.category.items)
  jawIdx = 0
  jawRecords = []
  usedMap = new Map()
  totalScore = 0
  totalTime = 0
  overtook = false
  currentRun = null

  updateModeBadge()
  $('#play-cat').textContent = activeVise.category.title
  $('#answer-input').placeholder = activeVise.category.placeholder
  $('#score-readout').textContent = '0'
  showView('play')
  openJaw(0)
}

function openJaw(idx) {
  clearTimers()
  jawIdx = idx
  jawMisses = 0
  timeLeft = ROUND_SECONDS
  state = 'reading'
  readEndsAt = performance.now() + READ_MS
  jawStartedAt = 0
  nextBeatAt = 0

  const jaw = activeVise.jaws[jawIdx]
  $('#dock').hidden = false
  $('#cleared-panel').hidden = true
  $('#answer-input').disabled = false
  $('#answer-input').value = ''
  $('#enter').disabled = false
  $('#pool-readout').textContent = jaw.poolCount
  $('#jaw-sub').textContent = `JAW ${jawIdx + 1} OF 6`
  setJawClamp(jaw.poolCount, activeVise.jaws[0].poolCount)
  renderJawRail()
  updateRivalBar()
  renderRules({revealNew: true})
  renderUsedStrip()
  updateTimerUI()
  setFeedback(jawIdx === 0 ? 'Name any valid answer' : 'New rule clamped — read it')
  if (jawIdx > 0) audio.clamp()
  if (!matchMedia('(pointer:coarse)').matches) focusInput()
}

function activateClock() {
  if (state !== 'reading') return
  state = 'live'
  jawStartedAt = performance.now()
  setFeedback('Clock running')
}

function tick(now) {
  requestAnimationFrame(tick)
  if (state === 'reading') {
    if (now >= readEndsAt) activateClock()
    return
  }
  if (state !== 'live') return
  const elapsed = (now - jawStartedAt) / 1000
  timeLeft = Math.max(0, ROUND_SECONDS - elapsed)
  updateTimerUI()
  if (timeLeft <= 5 && timeLeft > 0 && now >= nextBeatAt) {
    nextBeatAt = now + 460 + timeLeft * 75
    audio.heart()
    animate($('#alarm'), [{opacity: 0.65}, {opacity: 0}], 280)
  }
  if (timeLeft <= 0) {
    handleCrush()
  }
}
requestAnimationFrame(tick)

$('#answer-input').oninput = () => {
  audio.unlock({prime: false})
  if (state === 'reading' && $('#answer-input').value.trim()) {
    activateClock()
  }
}

function flashWell(kind) {
  const well = $('.well')
  well.classList.remove('flash-bad', 'flash-warn')
  void well.offsetWidth
  well.classList.add(kind === 'warn' ? 'flash-warn' : 'flash-bad')
  setTimeout(() => well.classList.remove('flash-bad', 'flash-warn'), 420)
}

function clearPlateFeedback() {
  document.querySelectorAll('.rule-plate').forEach(p => {
    p.classList.remove('pass', 'fail')
    const reason = p.querySelector('.rule-reason')
    if (reason) {
      reason.hidden = true
      reason.textContent = ''
    }
    const stamp = p.querySelector('.rule-stamp')
    if (stamp) stamp.textContent = ''
  })
}

$('#guess-form').onsubmit = e => {
  e.preventDefault()
  if (state !== 'reading' && state !== 'live') return
  const input = $('#answer-input')
  const raw = input.value.trim()
  if (!raw) return
  audio.unlock({prime: false})
  if (state === 'reading') activateClock()
  const now = performance.now()
  timeLeft = Math.max(0, ROUND_SECONDS - (now - jawStartedAt) / 1000)
  if (timeLeft <= 0) {
    handleCrush()
    return
  }
  updateTimerUI()

  const res = evaluateGuess(raw, activeVise, jawIdx, activeMatcher, usedMap)
  clearTimeout(plateClearTimer)
  clearPlateFeedback()

  if (res.status === 'unknown') {
    jawMisses++
    audio.unknown()
    flashWell('bad')
    animate($('#guess-form'), [0, -7, 6, -4, 2, 0].map(x => ({transform: `translateX(${x}px)`})), 240)
    setFeedback(`"${raw.slice(0, 22)}" not recognized — fix spelling`, 'bad')
    // Keep text so players can fix a typo immediately
    input.focus({preventScroll: true})
    input.select()
    return
  }

  if (res.status === 'repeat') {
    jawMisses++
    audio.reject()
    flashWell('warn')
    input.value = ''
    setFeedback(`${res.item.name} already used on Jaw ${res.usedOnJaw}`, 'warn')
    focusInput()
    return
  }

  if (res.status === 'violated') {
    jawMisses++
    audio.reject()
    flashWell('bad')
    input.value = ''
    const plates = [...document.querySelectorAll('.rule-plate')]
    for (const pi of res.passedRules) {
      plates[pi]?.classList.add('pass')
      const st = plates[pi]?.querySelector('.rule-stamp')
      if (st) st.textContent = '✓'
    }
    for (const fail of res.failedRules) {
      const p = plates[fail.index]
      if (!p) continue
      p.classList.add('fail')
      const rEl = p.querySelector('.rule-reason')
      if (rEl) {
        rEl.textContent = fail.reason
        rEl.hidden = false
      }
      const st = p.querySelector('.rule-stamp')
      if (st) st.textContent = '✗'
    }
    const first = res.failedRules[0]
    setFeedback(
      res.failedRules.length > 1
        ? `${res.item.name} broke ${res.failedRules.length} rules`
        : first.reason,
      'bad',
    )
    plateClearTimer = setTimeout(() => {
      if (state === 'live') clearPlateFeedback()
    }, 2800)
    focusInput()
    return
  }

  // Valid answer! Freeze clock and run sequential rule-stamp verification.
  state = 'verifying'
  document.body.classList.remove('low')
  const jawElapsed = Math.max(0.1, ROUND_SECONDS - timeLeft)
  const pts = scoreJaw(timeLeft, jawMisses)
  input.value = ''
  input.disabled = true
  $('#enter').disabled = true
  setFeedback(`Verifying ${res.item.name}…`, 'ok')

  const plates = [...document.querySelectorAll('.rule-plate')]
  const stepMs = reduced ? 0 : 105
  plates.forEach((p, i) => {
    const t = setTimeout(() => {
      p.classList.remove('is-new')
      const tag = p.querySelector('.rule-tag')
      if (tag) tag.remove()
      p.classList.add('pass')
      const st = p.querySelector('.rule-stamp')
      if (st) st.textContent = '✓'
      audio.stamp(i)
    }, i * stepMs)
    verifyTimers.push(t)
  })

  const doneDelay = plates.length * stepMs + (reduced ? 60 : 200)
  const finishTimer = setTimeout(() => {
    usedMap.set(res.item.name, jawIdx + 1)
    totalScore += pts.total
    totalTime += jawElapsed
    jawRecords.push({
      jaw: jawIdx + 1,
      ruleLabel: activeVise.jaws[jawIdx].rule.label,
      poolCount: activeVise.jaws[jawIdx].poolCount,
      answer: res.item.name,
      cleared: true,
      misses: jawMisses,
      time: +jawElapsed.toFixed(1),
      score: pts.total,
      breakdown: pts,
    })
    $('#score-readout').textContent = totalScore
    renderJawRail()
    updateRivalBar()

    if (jawIdx === 5) {
      audio.victory()
      finishRun(true)
    } else {
      audio.clear()
      showJawCleared(res.item.name, pts, activeVise.jaws[jawIdx].poolCount)
    }
  }, doneDelay)
  verifyTimers.push(finishTimer)
}

function showJawCleared(answerName, pts, poolCount) {
  state = 'cleared'
  clearedGuardAt = performance.now() + 350
  $('#dock').hidden = true
  $('#cleared-panel').hidden = false
  $('#cleared-answer').textContent = answerName
  $('#cleared-total').textContent = `+${pts.total}`
  const parts = [`${pts.base} base`, `+${pts.speed} speed`, pts.clean ? `+${pts.clean} clean` : '0 clean']
  const poolNote =
    jawIdx === 0
      ? `${poolCount} possible answers`
      : `1 of ${poolCount} survivor${poolCount === 1 ? '' : 's'}`
  $('#cleared-meta').textContent = `${parts.join(' · ')}  —  ${poolNote}`
  $('#next-jaw-btn').textContent = `NEXT JAW (${jawIdx + 2}/6) →`
}

$('#next-jaw-btn').onclick = () => {
  if (state !== 'cleared') return
  openJaw(jawIdx + 1)
}

function handleCrush() {
  if (state === 'over') return
  state = 'over'
  document.body.classList.remove('low')
  audio.crush()
  $('#answer-input').disabled = true
  $('#enter').disabled = true
  $('#chamber').classList.add('crushed')
  $('#jaw-sub').textContent = 'CRUSHED'
  setFeedback("Time's up — crushed!", 'bad')
  animate($('#alarm'), [{opacity: 0.9}, {opacity: 0.15}, {opacity: 0.65}, {opacity: 0}], 650)

  totalTime += ROUND_SECONDS
  jawRecords.push({
    jaw: jawIdx + 1,
    ruleLabel: activeVise.jaws[jawIdx].rule.label,
    poolCount: activeVise.jaws[jawIdx].poolCount,
    answer: null,
    cleared: false,
    misses: jawMisses,
    time: ROUND_SECONDS,
    score: 0,
  })
  renderJawRail()
  finishRun(false)
}

function finishRun(won) {
  state = 'over'
  const clearedCount = jawRecords.filter(r => r.cleared).length
  const grade = gradeFor(clearedCount, totalScore)
  const timeRounded = +totalTime.toFixed(1)
  const clearedPools = jawRecords.filter(r => r.cleared).map(r => r.poolCount)
  const tightest = clearedPools.length ? Math.min(...clearedPools) : null

  // Compute duel verdict
  let verdict = null
  if (activeDuel) {
    const cmp =
      clearedCount - activeDuel.cleared ||
      totalScore - activeDuel.score ||
      activeDuel.time - timeRounded
    verdict = cmp > 0 ? 'DUEL WON' : cmp === 0 ? 'DEAD HEAT' : 'DUEL LOST'
  }

  // Update stats & daily streak
  const stats = getStats()
  stats.played++
  if (won) stats.cleared++
  if (totalScore > stats.bestScore) stats.bestScore = totalScore
  const catId = activeVise.category.id
  stats.byCategory[catId] = (stats.byCategory[catId] || 0) + 1

  let streak = stats.currentStreak
  if (isDailyRun && !activeDuel) {
    if (stats.lastDailyDay === daily.dayNum - 1) streak = stats.currentStreak + 1
    else if (stats.lastDailyDay !== daily.dayNum) streak = 1
    stats.currentStreak = streak
    stats.bestStreak = Math.max(stats.bestStreak, streak)
    stats.lastDailyDay = daily.dayNum
  }
  save('stats', stats)
  updateStreakChip()

  const run = {
    categoryIdx: activeVise.categoryIdx,
    categoryTitle: activeVise.category.title,
    seed: activeVise.seed,
    daily: isDailyRun && !activeDuel ? daily.dayNum : null,
    won,
    cleared: clearedCount,
    score: totalScore,
    time: timeRounded,
    grade,
    tightest,
    streak: isDailyRun && !activeDuel ? streak : 0,
    handle: sanitizeHandle(read('handle', '')),
    verdict,
    pools: activeVise.jaws.map(j => j.poolCount),
    jaws: activeVise.jaws.map((j, i) => {
      const rec = jawRecords[i]
      return {
        number: j.number,
        ruleLabel: j.rule.label,
        poolCount: j.poolCount,
        answer: rec?.answer || null,
        cleared: !!rec?.cleared,
        misses: rec?.misses || 0,
        time: rec?.time ?? 0,
        score: rec?.score ?? 0,
        survivors: j.survivors.map(x => x.name),
      }
    }),
    date: Date.now(),
  }

  if (run.daily) save('daily:' + run.daily, run)
  save('tickets', [run, ...read('tickets', [])].slice(0, 50))

  const delay = won ? 550 : 900
  setTimeout(() => {
    audio.print()
    showResults(run)
  }, delay)
}

function showResults(run) {
  currentRun = run
  state = 'over'
  showView('results')
  updateModeBadge()

  $('#again-btn').textContent = activeDuel
    ? 'Rematch'
    : run.daily
      ? 'Play Practice'
      : 'New Vise'
  $('#duel-btn').textContent = offline ? 'Duel Code' : 'Duel Link'
  $('#notice').textContent = ''

  plot($('#paper'), run)
  animate(
    $('#ticket'),
    [
      {transform: 'translateY(-100%)'},
      {transform: 'translateY(-62%)', offset: 0.25},
      {transform: 'translateY(-59%)', offset: 0.34},
      {transform: 'translateY(0%)'},
    ],
    760,
  )

  renderBreakdown(run)
}

function renderBreakdown(run) {
  $('#bd-summary').textContent = `${run.cleared}/6 · ${run.score} PTS · ${run.grade}`
  const jawsEl = $('#bd-jaws')
  jawsEl.replaceChildren()
  const myAnswers = new Set(run.jaws.map(j => j.answer).filter(Boolean))

  for (const j of run.jaws) {
    const row = document.createElement('div')
    const isCrushed = !run.won && j.number === run.cleared + 1
    row.className = 'bd-row' + (j.cleared ? ' ok' : isCrushed ? ' miss' : '')
    row.innerHTML = `
      <span class="jnum">J${j.number}</span>
      <div>
        <span class="jans">${j.cleared ? j.answer : isCrushed ? 'Crushed (time up)' : 'Locked'}</span>
        <span class="jrule">${j.ruleLabel} · ${j.poolCount} valid</span>
      </div>
      <span class="jpts">${j.cleared ? '+' + j.score : isCrushed ? '✗' : '—'}</span>
    `
    jawsEl.append(row)
  }

  // Survivors tabs (default to crushing jaw or Jaw 6)
  const defaultIdx = run.won ? 5 : Math.min(5, run.cleared)
  const tabsEl = $('#bd-tabs')
  tabsEl.replaceChildren()

  const showJawSurvivors = idx => {
    const j = run.jaws[idx]
    tabsEl.querySelectorAll('.bd-tab').forEach((b, bi) => b.classList.toggle('active', bi === idx))
    $('#bd-rule-label').textContent = `Jaw ${j.number}: ${j.ruleLabel} (${j.survivors.length} valid)`
    const list = $('#bd-survivors')
    list.replaceChildren()
    for (const name of j.survivors.slice(0, 60)) {
      const chip = document.createElement('span')
      chip.className = 'survivor-chip' + (myAnswers.has(name) ? ' mine' : '')
      chip.textContent = name
      list.append(chip)
    }
    if (j.survivors.length > 60) {
      const more = document.createElement('span')
      more.className = 'survivor-chip'
      more.textContent = `+${j.survivors.length - 60} more`
      list.append(more)
    }
  }

  run.jaws.forEach((j, idx) => {
    const btn = document.createElement('button')
    btn.className = 'bd-tab'
    btn.textContent = `J${j.number}`
    btn.onclick = () => showJawSurvivors(idx)
    tabsEl.append(btn)
  })
  showJawSurvivors(defaultIdx)
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if ($('#modal').open) return
  if (state === 'cleared' && e.key === 'Enter' && !e.repeat && performance.now() >= clearedGuardAt) {
    e.preventDefault()
    openJaw(jawIdx + 1)
    return
  }
  if ((state === 'reading' || state === 'live') && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && e.key !== ' ') {
    if (document.activeElement !== $('#answer-input')) focusInput()
  }
})

// Results buttons & swipe-to-share
function notice(msg) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = msg
  noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 2800)
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text)
    notice(msg)
  } catch {
    clearTimeout(noticeTimer)
    const ta = document.createElement('textarea')
    ta.value = text
    ta.readOnly = true
    $('#notice').replaceChildren(ta)
    ta.select()
    ta.onblur = () => ta.remove()
  }
}

function downloadPng() {
  const a = document.createElement('a')
  a.href = $('#paper').toDataURL('image/png')
  a.download = `THE-VISE-${currentRun.date}.png`
  a.click()
}

async function shareResult() {
  audio.tear()
  const url = linkFor(currentRun)
  const text = shareText(currentRun, url)
  const title = 'THE VISE · ' + caption(currentRun)
  if (navigator.share) {
    try {
      const file = new File([await png()], 'THE-VISE.png', {type: 'image/png'})
      if (navigator.canShare?.({files: [file]})) {
        await navigator.share({title, text, files: [file]})
      } else {
        await navigator.share({title, text})
      }
      return
    } catch (err) {
      if (err.name === 'AbortError') return
    }
  }
  await copyText(text, 'Result copied to clipboard')
}

$('#share-btn').onclick = shareResult
$('#duel-btn').onclick = () => copyText(linkFor(currentRun), offline ? 'Duel code copied' : 'Duel link copied')
$('#png-btn').onclick = downloadPng
$('#home-btn').onclick = () => goHome()
$('#brand').onclick = () => {
  if (state === 'live' || state === 'reading' || state === 'verifying') return
  goHome()
}
$('#again-btn').onclick = () => {
  if (activeDuel) {
    startGame({categoryIdx: activeDuel.categoryIdx, seed: activeDuel.seed, dailyRun: false, duel: activeDuel})
  } else {
    startGame({categoryIdx: currentRun.categoryIdx, seed: randomSeed(), dailyRun: false})
  }
}
$('#random-btn').onclick = () => {
  activeDuel = null
  startGame({categoryIdx: Math.floor(Math.random() * CATEGORIES.length), seed: randomSeed(), dailyRun: false})
}
$('#tag-btn').onclick = () => {
  const cur = sanitizeHandle(read('handle', ''))
  modal(`<div class="mono-label dim">DUEL IDENTITY</div><h2>Player Tag</h2>
    <p>Optional short name stamped on your receipt and duel links (letters &amp; numbers, up to 10 chars).</p>
    <input id="handle-input" class="modal-input" maxlength="10" value="${cur}" placeholder="E.G. ALEX">
    <button id="save-handle" class="btn primary wide">Save Tag</button>`)
  const hi = $('#handle-input')
  hi.focus()
  $('#save-handle').onclick = () => {
    const cleanTag = sanitizeHandle(hi.value)
    save('handle', cleanTag)
    if (currentRun) {
      currentRun.handle = cleanTag
      plot($('#paper'), currentRun)
    }
    closeModal()
    notice(cleanTag ? `Tag saved: ${cleanTag}` : 'Tag cleared')
  }
}

// Drag receipt sideways to share
const ticketEl = $('#ticket')
let dragX = null
ticketEl.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return
  ticketEl.setPointerCapture(e.pointerId)
  dragX = e.clientX
}
ticketEl.onpointermove = e => {
  if (dragX === null || !e.isPrimary) return
  const d = e.clientX - dragX
  ticketEl.style.transform = `translateX(${d * 0.52}px) rotate(${d / 18}deg)`
}
ticketEl.onpointerup = e => {
  if (dragX === null || !e.isPrimary) return
  const d = e.clientX - dragX
  dragX = null
  ticketEl.style.transform = ''
  if (Math.abs(d) > ticketEl.clientWidth * 0.25) {
    animate(
      ticketEl,
      [
        {transform: `translateX(${d * 0.52}px)`},
        {transform: `translateX(${Math.sign(d) * 140}%)`, opacity: 0, offset: 0.55},
        {opacity: 0, offset: 0.6},
        {opacity: 1},
      ],
      400,
    )
    shareResult()
  }
}
ticketEl.onpointercancel = () => {
  dragX = null
  ticketEl.style.transform = ''
}

// Modals
const dialog = $('#modal')
function modal(html) {
  $('#content').innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function closeModal() {
  dialog.close()
  if (state === 'live' || state === 'reading') focusInput()
}
$('#close').onclick = closeModal
dialog.oncancel = e => {
  e.preventDefault()
  closeModal()
}
dialog.onclick = e => {
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.x || e.clientX > r.right || e.clientY < r.y || e.clientY > r.bottom) closeModal()
}

$('#help').onclick = () => {
  const cat = activeVise?.category || CATEGORIES[activeCatIdx]
  modal(`<div class="mono-label dim">HOW TO PLAY</div><h2>Six tightening rules</h2>
    <p>Each jaw clamps one new rule onto the category. Give <strong>1 valid answer</strong> before the <strong>20-second clock</strong> runs out.</p>
    <p><strong>No repeats:</strong> once you use an answer, it's locked out for the rest of the vise. Wrong guesses show the exact rule you broke and cost only time.</p>
    <p><strong>Scoring:</strong> clear all 6 jaws to survive. Each jaw awards up to <strong>100 pts</strong> (60 base + up to 25 speed + up to 15 clean shot).</p>
    <p><strong>${cat.title}:</strong> ${cat.scope}</p>
    ${offline ? '<button id="offline-code" class="option"><span>Enter duel code</span><small>OFFLINE</small></button>' : ''}
    <button id="help-ok" class="btn primary wide">Got it</button>`)
  $('#help-ok').onclick = closeModal
  if (offline) {
    $('#offline-code').onclick = () => {
      const value = prompt('Enter a VISE duel code (e.g. VISE-1-0-D1-5-431-482-ALEX)')
      if (!value) return
      const parsed = decodeDuel(value)
      if (!parsed) {
        $('#offline-code').querySelector('small').textContent = 'INVALID'
        return
      }
      activeDuel = parsed
      closeModal()
      goHome()
    }
  }
}

function testAudioMode(useMedia) {
  const id = ++modalTestingId
  mediaMode = useMedia
  audio.useMedia(mediaMode)
  save('mediaMode', mediaMode)
  muted = false
  audio.mute(false)
  save('muted', false)
  updateSpeaker()
  const p = audio.test()
  $('#webTest')?.classList.toggle('selected', !mediaMode)
  $('#mediaTest')?.classList.toggle('selected', mediaMode)
  if ($('#audioStatus')) $('#audioStatus').textContent = 'Listen for three rising notes.'
  if (mediaMode) {
    p?.then(ok => {
      if (modalTestingId === id && !ok && $('#audioStatus')) {
        $('#audioStatus').textContent = 'Playback blocked. Open in Safari and raise volume.'
      }
    })
  } else {
    setTimeout(() => {
      if (modalTestingId === id && audio.state() !== 'running' && $('#audioStatus')) {
        $('#audioStatus').textContent = 'Web Audio paused — try Media audio.'
      }
    }, 600)
  }
}

$('#stats').onclick = () => {
  const s = getStats()
  const tickets = read('tickets', [])
  modal(`<div class="mono-label dim">STATS &amp; SETTINGS</div><h2>Your record</h2>
    <div class="stat-row">
      <div class="stat-box"><b>${s.played}</b><span>Played</span></div>
      <div class="stat-box"><b>${s.currentStreak}</b><span>Streak</span></div>
      <div class="stat-box"><b>${s.bestStreak}</b><span>Best</span></div>
      <div class="stat-box"><b>${s.bestScore}</b><span>High Pts</span></div>
    </div>
    <div class="mono-label dim">AUDIO OUTPUT</div>
    <div class="audio-row">
      <button id="webTest" class="option ${mediaMode ? '' : 'selected'}">Web Audio</button>
      <button id="mediaTest" class="option ${mediaMode ? 'selected' : ''}">Media Audio</button>
    </div>
    <p id="audioStatus" style="font-size:12px;margin-top:6px">If sound is silent on iPhone, tap Media Audio.</p>
    <div class="modal-sep"></div>
    <div class="mono-label dim">RECENT RECEIPTS</div>
    ${
      tickets.length
        ? tickets
            .slice(0, 12)
            .map(
              (r, i) =>
                `<button class="option" data-ticket="${i}"><span><strong>${CATEGORIES[r.categoryIdx]?.short || 'Vise'}</strong> · ${r.daily ? '#' + r.daily : r.seed}<br><small>${new Date(r.date).toLocaleDateString()} · ${r.grade}</small></span><small>${r.cleared}/6 · ${r.score} PTS</small></button>`,
            )
            .join('')
        : '<p style="margin-top:8px">Finish a run to print your first receipt.</p>'
    }`)
  $('#webTest').onclick = () => testAudioMode(false)
  $('#mediaTest').onclick = () => testAudioMode(true)
  dialog.querySelectorAll('[data-ticket]').forEach(btn => {
    btn.onclick = () => {
      const run = tickets[+btn.dataset.ticket]
      closeModal()
      showResults(run)
    }
  })
}

// Hash duel routing
function checkHash() {
  const parsed = decodeDuel(location.hash)
  if (parsed) {
    activeDuel = parsed
    if (state === 'ready') goHome()
  }
}
window.addEventListener('hashchange', checkHash)

checkHash()
goHome()
layout()