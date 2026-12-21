import {
  CATEGORIES,
  createAutocomplete,
  createMatcher,
  createVise,
  dailyMeta,
  decodeDuel,
  evaluateGuess,
  getHint,
  hasLengthRule,
  lettersOnly,
  outcomeBadge,
  randomSeed,
  sanitizeHandle,
  shareText,
} from './vise.js'
import {caption, linkFor, offline, plot, png} from './ticket.js'
import * as audio from './audio.js'

const $ = s => document.querySelector(s)
const MAX_LIVES = 3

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

// Safe storage helpers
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

// Viewport tracking (zero body.compact height-collapse jump)
const isCoarse = () => matchMedia('(pointer:coarse)').matches
function layout() {
  const v = window.visualViewport
  const height = Math.round(v ? v.height : innerHeight)
  const offsetTop = Math.round(v ? v.offsetTop : 0)
  document.documentElement.style.setProperty('--vh', height + 'px')
  document.documentElement.style.setProperty('--vtop', offsetTop + 'px')
  if (document.body.classList.contains('is-play') && window.scrollY !== 0) {
    window.scrollTo(0, 0)
  }
}
window.addEventListener('resize', layout)
window.visualViewport?.addEventListener('resize', layout)
window.visualViewport?.addEventListener('scroll', layout)
document.fonts.ready.then(layout)

// Audio init
const ios =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let muted = read('muted', true)
let mediaMode = read('mediaMode', ios && !navigator.audioSession)
let autocompleteOn = read('autocomplete', true)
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
  if (state === 'live' && !isCoarse()) focusInput()
}
$('#sound').onpointerdown = e => e.preventDefault()

function enableOnInteraction(e) {
  if (e.type === 'pointerdown' && e.pointerType === 'touch') return
  if (!e.target.closest('#sound, dialog')) audio.unlock({prime: false})
}
document.addEventListener('pointerdown', enableOnInteraction)
document.addEventListener('touchend', enableOnInteraction, {passive: true})
document.addEventListener('click', enableOnInteraction)

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const animate = (el, frames, ms) => {
  if (!reduced.matches && el) el.animate(frames, {duration: ms, easing: 'ease-out'})
}
const focusInput = () => {
  const el = $('#answer-input')
  if (!el.disabled) el.focus({preventScroll: true})
}

// Receipt tear clip-path
const teeth = Array.from({length: 73}, (_, i) => `${(i * 100) / 72}% ${i % 2 ? 98.9 : 100}%`)
document.body.style.setProperty('--tear', `polygon(0 0, ${teeth.join(',')}, 100% 0)`)

// State
let state = 'live' // live | verifying | cleared | over
let daily = dailyMeta()
let isDailyRun = true
let activeDuel = null
let activeCatIdx = daily.categoryIdx
let activeVise = null
let activeMatcher = null
let activeAutocomplete = null
let roundIdx = 0
let livesLeft = MAX_LIVES
let hintsUsed = 0
let roundHintText = ''
let roundRecords = []
let usedMap = new Map()
let acResults = []
let acSelected = -1
let flashTimer = null
let odometerRaf = 0
let clearedGuardAt = 0
let giveUpConfirmTimer = null
let plateClearTimer = null
let verifyTimers = []
let noticeTimer = null
let currentRun = null
let modalTestingId = 0

function getStats() {
  const s = read('stats', {
    played: 0,
    cleared: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastDailyDay: 0,
    byCategory: {},
    bestByCategory: {},
  })
  if (!s.bestByCategory) s.bestByCategory = {}
  if (!s.byCategory) s.byCategory = {}
  return s
}

function clearTimers() {
  clearTimeout(plateClearTimer)
  clearTimeout(giveUpConfirmTimer)
  cancelAnimationFrame(odometerRaf)
  for (const t of verifyTimers) clearTimeout(t)
  verifyTimers = []
}

function showView(view) {
  $('#play').hidden = view !== 'play'
  $('#results').hidden = view !== 'results'
  document.body.classList.toggle('is-play', view === 'play')
  layout()
  if (view === 'results') window.scrollTo({top: 0})
}

function updateModeButton() {
  const btn = $('#mode-btn')
  if (activeDuel) {
    btn.textContent = `${activeDuel.handle ? 'vs ' + activeDuel.handle : 'Duel'} ▾`
    btn.className = 'mode-btn duel'
  } else if (isDailyRun) {
    btn.textContent = `Daily #${daily.dayNum} ▾`
    btn.className = 'mode-btn daily'
  } else {
    btn.textContent = `Practice · ${CATEGORIES[activeCatIdx]?.short || ''} ▾`
    btn.className = 'mode-btn'
  }
}

function setFeedback(text, kind = '') {
  const el = $('#feedback')
  el.textContent = text
  el.className = 'feedback' + (kind ? ' ' + kind : '')
}

// Use the same rule-only counts as the receipt. Never pass names to the meter.
function renderClamp(idx) {
  const {jaws, category} = activeVise
  const count = jaws[idx].poolCount
  const previous = idx ? jaws[idx - 1].poolCount : count
  const lost = previous - count
  const chamber = $('#chamber')
  // Each new rule moves the jaws even when the last two pools differ by one.
  const travel = 0.6 * idx / (jaws.length - 1) + 0.4 * (1 - count / jaws[0].poolCount)
  chamber.classList.remove('crushed', 'recoil', 'slam')
  chamber.style.setProperty('--travel', travel.toFixed(4))
  $('#pool-noun').textContent = category.title
  $('#pool-delta').textContent = idx ? `−${lost} this round` : 'Round 1 of 6'
  $('#pool-summary').textContent = `${category.title}, round ${idx + 1} of 6. ${count} fit.` +
    (idx ? ` ${lost} fewer. New rule: ${jaws[idx].rule.label}.` : '')
  const el = $('#pool-readout')
  el.textContent = count
  if (!idx) return
  audio.clamp(idx)
  if (!reduced.matches) void chamber.offsetWidth // Restart the delta animation for each rule.
  chamber.classList.add('slam')
  if (reduced.matches) return
  const start = performance.now()
  const step = now => {
    const p = Math.max(0, Math.min(1, (now - start) / 420))
    el.textContent = count + Math.round(lost * (1 - p) ** 2)
    if (p < 1) odometerRaf = requestAnimationFrame(step)
  }
  step(start)
}

reduced.addEventListener('change', () => {
  if (!reduced.matches) return
  cancelAnimationFrame(odometerRaf)
  if (activeVise) $('#pool-readout').textContent = activeVise.jaws[roundIdx].poolCount
  for (const animation of document.getAnimations()) animation.cancel()
  ticketEl.style.transform = ''
})

const HEART_ALIVE = `<svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.3s-7.4-4.7-9.6-9.1C.8 9 2.3 4.8 6.4 4.1c2.1-.4 4 .6 5.6 2.5 1.6-1.9 3.5-2.9 5.6-2.5 4.1.7 5.6 4.9 4 8.1-2.2 4.4-9.6 9.1-9.6 9.1z" fill="#FF4D5A" stroke="#C9293A" stroke-width="1.6" stroke-linejoin="round"/><path d="M5.8 7.5c.8-1 2-1.4 3.1-1.1" fill="none" stroke="#FFC4C9" stroke-width="1.8" stroke-linecap="round"/></svg>`
const HEART_LOST = `<svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.3s-7.4-4.7-9.6-9.1C.8 9 2.3 4.8 6.4 4.1c2.1-.4 4 .6 5.6 2.5 1.6-1.9 3.5-2.9 5.6-2.5 4.1.7 5.6 4.9 4 8.1-2.2 4.4-9.6 9.1-9.6 9.1z" fill="#FFF0F2" stroke="#F08A95" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6.8l-1.5 3.6 2.4 2.2-1.6 3.9" fill="none" stroke="#E06371" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function renderLives(popIndex = -1) {
  const el = $('#lives')
  el.replaceChildren()
  el.setAttribute('aria-label', `${livesLeft} ${livesLeft === 1 ? 'life' : 'lives'} remaining`)
  for (let i = 0; i < MAX_LIVES; i++) {
    const span = document.createElement('span')
    const alive = i < livesLeft
    span.className = 'life-dot' + (alive ? '' : ' lost') + (i === popIndex ? ' pop' : '')
    span.innerHTML = alive ? HEART_ALIVE : HEART_LOST
    el.append(span)
  }
}

function renderRoundRail() {
  const rail = $('#round-rail')
  rail.replaceChildren()
  rail.setAttribute('aria-label', `Round ${roundIdx + 1} of 6`)
  for (let i = 0; i < 6; i++) {
    const pip = document.createElement('div')
    pip.className = 'round-pip'
    if (i < roundRecords.length) {
      const ok = roundRecords[i].cleared
      pip.classList.add(ok ? 'cleared' : 'crushed')
      pip.textContent = ok ? '✓' : '✗'
    } else {
      pip.textContent = i + 1
      if (i === roundIdx && state !== 'over') pip.classList.add('active')
    }
    if (activeDuel && activeDuel.cleared > 0 && i === activeDuel.cleared - 1) {
      pip.classList.add('rival-pin')
      pip.title = `Challenger reached Round ${activeDuel.cleared}`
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
  const hearts = '♥'.repeat(activeDuel.livesLeft) + '♡'.repeat(MAX_LIVES - activeDuel.livesLeft)
  $('#rival-label').textContent = `VS ${name} · ${activeDuel.cleared}/6 · ${hearts}`
  const clearedNow = roundRecords.filter(r => r.cleared).length
  const statusEl = $('#rival-status')
  if (clearedNow > activeDuel.cleared || (clearedNow === activeDuel.cleared && livesLeft > activeDuel.livesLeft)) {
    statusEl.textContent = 'AHEAD'
    statusEl.className = 'rival-status ahead'
  } else if (clearedNow === activeDuel.cleared) {
    statusEl.textContent = 'TIED'
    statusEl.className = 'rival-status'
  } else {
    statusEl.textContent = 'CHASING'
    statusEl.className = 'rival-status behind'
  }
}

function ruleIcon(rule, catId) {
  const id = rule.id || ''
  if (id.startsWith('no-')) return '🚫'
  if (id.startsWith('has-')) return '🔤'
  if (id.startsWith('len-')) return '📏'
  if (id.startsWith('start-')) return '🅰️'
  if (id.startsWith('end-')) return '🔚'
  if (id === 'double') return '👯'
  if (id === 'one-word' || id.startsWith('w-') || id === 'st-1w' || id === 'st-2w') return '✏️'
  if (id.startsWith('reg-') || id === 'st-west' || id === 'st-midwest' || id === 'st-ne') return '🌍'
  if (id === 'landlocked' || id === 'cap-ll' || id === 'st-ll') return '⛰️'
  if (id === 'coastal' || id === 'cap-coast' || id === 'st-coast' || id.startsWith('st-atlantic') || id.startsWith('st-gulf') || id.startsWith('st-pacific')) return '🌊'
  if (id === 'island') return '🏝️'
  if (id === 'borders-3' || id === 'st-canada') return '🗺️'
  if (id.startsWith('hemi-')) return '🧭'
  if (id.startsWith('lang-')) return '💬'
  if (id === 'euro') return '💶'
  if (id === 'match-letter' || id === 'diff-letter') return '🔗'
  if (id.startsWith('yr-')) return '🎬'
  if (id.startsWith('the-')) return '🎞️'
  if (id.startsWith('el-')) return '⚗️'
  if (id.startsWith('st-wmiss') || id.startsWith('st-emiss')) return '🛶'
  if (id === 'st-orig') return '⭐'
  if (catId === 'animals') return '🐾'
  return '🎯'
}

// Render ONLY filter rules (jaws[1..roundIdx]) — no redundant base category card!
function renderRules({revealNew = true} = {}) {
  const guide = $('#passive-guide')
  const list = $('#rules')
  list.replaceChildren()
  if (roundIdx === 0) {
    guide.hidden = false
    const noun = activeVise.category.plural.replace(/s$/, '')
    const singular = activeVise.category.id === 'countries' ? 'country' : activeVise.category.id === 'films' ? 'movie' : noun
    guide.innerHTML = `Pick any ${singular} to start. Each round adds one tighter rule — <strong>3 lives</strong>, no repeats.`
    return
  }
  guide.hidden = true
  for (let i = 1; i <= roundIdx; i++) {
    const jaw = activeVise.jaws[i]
    const plate = document.createElement('div')
    plate.className = `rule-plate tone-${(i - 1) % 4}`
    plate.dataset.jawIdx = i
    if (revealNew && i === roundIdx) plate.classList.add('is-new')
    plate.innerHTML = `
      <span class="rule-ico" aria-hidden="true">${ruleIcon(jaw.rule, activeVise.category.id)}</span>
      <div class="rule-body">
        <div class="rule-label">${jaw.rule.label}</div>
        <div class="rule-reason" hidden></div>
      </div>
      ${revealNew && i === roundIdx ? '<span class="rule-tag">NEW</span>' : ''}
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

function updateLenBadge() {
  const badge = $('#len-badge')
  if (!activeVise || !hasLengthRule(activeVise, roundIdx)) {
    badge.hidden = true
    return
  }
  const n = lettersOnly($('#answer-input').value).length
  badge.hidden = false
  badge.textContent = `${n} ${n === 1 ? 'letter' : 'letters'}`
}

function updateHintUI() {
  const btn = $('#hint-btn')
  const banner = $('#hint-banner')
  const left = Math.max(0, 1 - hintsUsed)
  btn.disabled = left === 0
  const txt = btn.querySelector('.pill-txt')
  if (txt) txt.textContent = left ? 'Hint (1)' : 'Hint used'
  if (roundHintText) {
    banner.hidden = false
    banner.innerHTML = `Hint: <strong>${roundHintText}</strong>`
  } else {
    banner.hidden = true
    banner.textContent = ''
  }
}

function resetGiveUpBtn() {
  clearTimeout(giveUpConfirmTimer)
  const btn = $('#giveup-btn')
  btn.dataset.armed = ''
  const txt = btn.querySelector('.pill-txt')
  if (txt) txt.textContent = 'Give up'
  btn.classList.remove('confirm')
}

function updateStreakFoot() {
  const el = $('#streak-foot')
  if (!el) return
  daily = dailyMeta()
  const stats = getStats()
  const hrs = Math.floor(Math.max(0, daily.nextUtc - Date.now()) / 3600000)
  const mins = Math.floor((Math.max(0, daily.nextUtc - Date.now()) % 3600000) / 60000)
  const streakPart = stats.currentStreak > 0 ? ` · STREAK: ${stats.currentStreak} 🔥` : ''
  el.textContent = `NEXT DAILY IN ${hrs}H ${mins}M${streakPart}`
}

// Autocomplete dropdown (unfiltered category items — zero spoilers)
function closeAutocomplete() {
  acResults = []
  acSelected = -1
  const list = $('#ac-list')
  list.hidden = true
  list.replaceChildren()
  $('#answer-input').setAttribute('aria-expanded', 'false')
  $('#answer-input').removeAttribute('aria-activedescendant')
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]))
}

function renderAutocomplete(query) {
  if (!autocompleteOn || state !== 'live' || !query.trim() || !activeAutocomplete) {
    closeAutocomplete()
    return
  }
  acResults = activeAutocomplete(query.trim(), 6)
  acSelected = -1
  const list = $('#ac-list')
  if (!acResults.length) {
    closeAutocomplete()
    return
  }
  list.replaceChildren()
  acResults.forEach((hit, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'ac-item' + (usedMap.has(hit.item.name) ? ' used' : '')
    btn.setAttribute('role', 'option')
    btn.id = 'suggestion-' + i
    btn.tabIndex = -1
    btn.setAttribute('aria-selected', 'false')
    btn.dataset.idx = i

    let nameHtml = escapeHtml(hit.item.name)
    if (hit.matchStart >= 0 && hit.matchLen > 0) {
      const a = escapeHtml(hit.item.name.slice(0, hit.matchStart))
      const b = escapeHtml(hit.item.name.slice(hit.matchStart, hit.matchStart + hit.matchLen))
      const c = escapeHtml(hit.item.name.slice(hit.matchStart + hit.matchLen))
      nameHtml = `${a}<mark>${b}</mark>${c}`
    }

    const flag = hit.item.flag ? `<span class="ac-flag" aria-hidden="true">${hit.item.flag}</span>` : ''
    const sub = usedMap.has(hit.item.name)
      ? `Used R${usedMap.get(hit.item.name)}`
      : hit.matchedAlias
        ? escapeHtml(hit.matchedAlias)
        : ''
    btn.innerHTML = `<span class="ac-name">${flag}<span>${nameHtml}</span></span>${sub ? `<span class="ac-sub">${sub}</span>` : ''}`
    btn.onmousedown = e => e.preventDefault() // keep input focus for touch/click
    btn.onclick = () => selectAutocompleteItem(i)
    list.append(btn)
  })
  list.hidden = false
  list.scrollLeft = 0
  $('#answer-input').setAttribute('aria-expanded', 'true')
  $('#answer-input').removeAttribute('aria-activedescendant')
}

function selectAutocompleteItem(idx) {
  const hit = acResults[idx]
  if (!hit) return
  const input = $('#answer-input')
  input.value = hit.item.name
  closeAutocomplete()
  updateLenBadge()
  setFeedback('Press Enter or Guess to submit')
  input.focus({preventScroll: true})
}

function highlightAcRow() {
  document.querySelectorAll('#ac-list .ac-item').forEach((el, i) => {
    const selected = i === acSelected
    el.classList.toggle('selected', selected)
    el.setAttribute('aria-selected', String(selected))
    if (selected) {
      $('#answer-input').setAttribute('aria-activedescendant', el.id)
      el.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'})
    }
  })
}

function formatReasonHtml(rule, reason) {
  const safe = escapeHtml(reason)
  if (rule.id.startsWith('no-')) {
    const ch = rule.id.slice(3)
    return safe.replace(`&quot;${ch}&quot;`, `<strong>"${ch}"</strong>`).replace(`"${ch}"`, `<strong>"${ch}"</strong>`)
  }
  return safe
}

function startGame({categoryIdx, seed, dailyRun = false, duel = null}) {
  clearTimers()
  closeAutocomplete()
  resetGiveUpBtn()
  isDailyRun = dailyRun
  activeDuel = duel
  activeCatIdx = categoryIdx
  activeVise = createVise(categoryIdx, seed)
  activeMatcher = createMatcher(activeVise.category.items)
  activeAutocomplete = createAutocomplete(activeVise.category.items)
  roundIdx = 0
  livesLeft = MAX_LIVES
  hintsUsed = 0
  roundHintText = ''
  roundRecords = []
  usedMap = new Map()
  currentRun = null

  audio.prepareRound()
  updateModeButton()
  $('#answer-input').placeholder = activeVise.category.placeholder
  updateStreakFoot()
  showView('play')
  openRound(0)
}

function openRound(idx) {
  clearTimers()
  closeAutocomplete()
  resetGiveUpBtn()
  roundIdx = idx
  roundHintText = ''
  state = 'live'

  $('#dock').hidden = false
  $('#cleared-panel').hidden = true
  $('#answer-input').disabled = false
  $('#answer-input').value = ''
  $('#enter').disabled = false
  renderClamp(idx)
  flashWell()
  renderLives()
  renderRoundRail()
  updateRivalBar()
  renderRules({revealNew: true})
  renderUsedStrip()
  updateLenBadge()
  updateHintUI()
  setFeedback(roundIdx === 0 ? 'Type or pick from the list' : 'Match all rules · No repeats')
  if (idx > 0 || !isCoarse()) focusInput()
}

$('#answer-input').onfocus = () => {
  requestAnimationFrame(() => {
    if (document.body.classList.contains('is-play') && window.scrollY !== 0) {
      window.scrollTo(0, 0)
    }
    layout()
  })
}

$('#answer-input').oninput = e => {
  audio.unlock({prime: false})
  updateLenBadge()
  if (e.isComposing) return closeAutocomplete()
  if ($('#feedback').matches('.bad, .warn')) {
    clearPlateFeedback()
    setFeedback('Type or pick from the list')
  }
  renderAutocomplete(e.target.value)
}

$('#answer-input').onkeydown = e => {
  if (e.isComposing || e.keyCode === 229 || $('#ac-list').hidden || !acResults.length) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    acSelected = (acSelected + 1) % acResults.length
    highlightAcRow()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    acSelected = acSelected <= 0 ? acResults.length - 1 : acSelected - 1
    highlightAcRow()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    closeAutocomplete()
  } else if ((e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) && acSelected >= 0) {
    e.preventDefault()
    selectAutocompleteItem(acSelected)
  }
}

document.addEventListener('click', e => {
  if (!e.target.closest('.input-wrap')) closeAutocomplete()
})

function flashWell(kind) {
  const well = $('.well')
  clearTimeout(flashTimer)
  well.classList.remove('flash-bad', 'flash-warn', 'flash-ok')
  if (!kind) return
  well.classList.add('flash-' + kind)
  flashTimer = setTimeout(() => well.classList.remove('flash-' + kind), 440)
}

function clearPlateFeedback() {
  document.querySelectorAll('.rule-plate').forEach(p => {
    p.classList.remove('pass', 'fail')
    const r = p.querySelector('.rule-reason')
    if (r) {
      r.hidden = true
      r.textContent = ''
    }
    const st = p.querySelector('.rule-stamp')
    if (st) st.textContent = ''
  })
}

$('#guess-form').onsubmit = e => {
  e.preventDefault()
  if (state !== 'live') return
  const input = $('#answer-input')
  const raw = input.value.trim()
  if (!raw) return
  audio.unlock({prime: false})
  closeAutocomplete()
  resetGiveUpBtn()

  const res = evaluateGuess(raw, activeVise, roundIdx, activeMatcher, usedMap)
  clearTimeout(plateClearTimer)
  clearPlateFeedback()

  // Unknown string -> never costs a life, preserves text!
  if (res.status === 'unknown') {
    audio.unknown()
    flashWell('warn')
    animate($('.well'), [{transform: 'translateY(0)'}, {transform: 'translateY(-4px)'}, {transform: 'translateY(0)'}], 200)
    setFeedback('Not recognized · Check spelling · No life lost', 'warn')
    input.focus({preventScroll: true})
    input.select()
    return
  }

  // Repeat -> never costs a life!
  if (res.status === 'repeat') {
    audio.unknown()
    flashWell('warn')
    animate($('.search-ico'), [{transform: 'rotate(-180deg)'}, {transform: 'rotate(0)'}], 300)
    input.value = ''
    updateLenBadge()
    setFeedback(`Already used in round ${res.usedOnJaw} · No life lost`, 'warn')
    focusInput()
    return
  }

  // Valid item that breaks an active rule -> costs 1 life!
  if (res.status === 'violated') {
    livesLeft = Math.max(0, livesLeft - 1)
    flashWell('bad')
    input.value = ''
    updateLenBadge()
    renderLives(livesLeft)
    updateRivalBar()

    for (const pi of res.passedRules) {
      const p = document.querySelector(`.rule-plate[data-jaw-idx="${pi}"]`)
      if (!p) continue
      p.classList.add('pass')
      p.querySelector('.rule-stamp').textContent = '✓'
    }
    for (const fail of res.failedRules) {
      const p = document.querySelector(`.rule-plate[data-jaw-idx="${fail.index}"]`)
      if (!p) continue
      p.classList.add('fail')
      const rEl = p.querySelector('.rule-reason')
      rEl.innerHTML = formatReasonHtml(fail.rule, fail.reason)
      rEl.hidden = false
      p.querySelector('.rule-stamp').textContent = '✗'
    }

    if (livesLeft <= 0) {
      audio.crush()
      $('#chamber').classList.add('crushed')
      $('#pool-delta').textContent = 'Out of lives'
      setFeedback('Rule broken · −1 life · Out of lives!', 'bad')
      animate($('#alarm'), [{opacity: 0.85}, {opacity: 0.15}, {opacity: 0.5}, {opacity: 0}], 560)
      input.disabled = true
      $('#enter').disabled = true
      roundRecords.push({
        round: roundIdx + 1,
        ruleLabel: activeVise.jaws[roundIdx].rule.label,
        poolCount: activeVise.jaws[roundIdx].poolCount,
        answer: null,
        cleared: false,
      })
      renderRoundRail()
      finishRun(false, 'crushed')
      return
    }

    audio.reject()
    animate($('#alarm'), [{opacity: 0.45}, {opacity: 0}], 240)
    const broken = res.failedRules.length
    setFeedback(`${broken === 1 ? 'Rule broken' : broken + ' rules broken'} · −1 life · ${livesLeft} left`, 'bad')
    plateClearTimer = setTimeout(() => {
      if (state === 'live') clearPlateFeedback()
    }, 3400)
    focusInput()
    return
  }

  // Valid answer!
  state = 'verifying'
  $('#chamber').classList.add('recoil')
  input.value = ''
  input.disabled = true
  $('#enter').disabled = true
  updateLenBadge()
  flashWell('ok')
  setFeedback(roundIdx ? '✓ Fits every rule!' : '✓ Answer accepted!', 'ok')

  const plates = [...document.querySelectorAll('.rule-plate')]
  const stepMs = reduced.matches ? 0 : 100
  if (plates.length === 0) {
    audio.stamp(0)
  } else {
    plates.forEach((p, i) => {
      const t = setTimeout(() => {
        p.classList.remove('is-new')
        p.querySelector('.rule-tag')?.remove()
        p.classList.add('pass')
        p.querySelector('.rule-stamp').textContent = '✓'
        audio.stamp(i)
      }, i * stepMs)
      verifyTimers.push(t)
    })
  }

  const doneDelay = Math.max(1, plates.length) * stepMs + (reduced.matches ? 50 : 180)
  const finishTimer = setTimeout(() => {
    usedMap.set(res.item.name, roundIdx + 1)
    roundRecords.push({
      round: roundIdx + 1,
      ruleLabel: activeVise.jaws[roundIdx].rule.label,
      poolCount: activeVise.jaws[roundIdx].poolCount,
      answer: res.item.name,
      cleared: true,
    })
    renderRoundRail()
    updateRivalBar()

    if (roundIdx === 5) {
      audio.victory()
      finishRun(true, 'cleared')
    } else {
      audio.clear(roundIdx)
      showRoundCleared(res.item.name, activeVise.jaws[roundIdx].poolCount)
    }
  }, doneDelay)
  verifyTimers.push(finishTimer)
}

function showRoundCleared(answerName, poolCount) {
  state = 'cleared'
  clearedGuardAt = performance.now() + 300
  $('#dock').hidden = true
  $('#cleared-panel').hidden = false
  $('#cleared-answer').textContent = answerName
  $('#cleared-meta').textContent =
    roundIdx === 0
      ? `All ${poolCount} ${activeVise.category.plural} fit`
      : `1 of ${poolCount} that fit`
  $('#next-round-btn').textContent = `Next Round (${roundIdx + 2}/6) →`
}

$('#next-round-btn').onclick = () => {
  if (state !== 'cleared') return
  openRound(roundIdx + 1)
}

$('#hint-btn').onclick = () => {
  if (state !== 'live' || hintsUsed >= 1) return
  const hint = getHint(activeVise, roundIdx, usedMap)
  if (!hint) return
  hintsUsed = 1
  roundHintText = hint.text
  updateHintUI()
  audio.autocorrect()
  setFeedback('Hint revealed — 1 per run', 'warn')
  focusInput()
}

$('#giveup-btn').onclick = () => {
  if (state !== 'live') return
  const btn = $('#giveup-btn')
  if (btn.dataset.armed !== '1') {
    btn.dataset.armed = '1'
    const txt = btn.querySelector('.pill-txt')
    if (txt) txt.textContent = 'Sure? Give up'
    btn.classList.add('confirm')
    clearTimeout(giveUpConfirmTimer)
    giveUpConfirmTimer = setTimeout(resetGiveUpBtn, 3200)
    return
  }
  resetGiveUpBtn()
  closeAutocomplete()
  audio.crush()
  $('#answer-input').disabled = true
  $('#enter').disabled = true
  $('#chamber').classList.add('crushed')
  roundRecords.push({
    round: roundIdx + 1,
    ruleLabel: activeVise.jaws[roundIdx].rule.label,
    poolCount: activeVise.jaws[roundIdx].poolCount,
    answer: null,
    cleared: false,
  })
  renderRoundRail()
  finishRun(false, 'gave_up')
}

function finishRun(won, endReason) {
  state = 'over'
  const clearedCount = roundRecords.filter(r => r.cleared).length
  const badge = outcomeBadge(clearedCount, livesLeft, hintsUsed)
  const clearedPools = roundRecords.filter(r => r.cleared).map(r => r.poolCount)
  const tightest = clearedPools.length ? Math.min(...clearedPools) : null

  let verdict = null
  if (activeDuel) {
    const cmp =
      clearedCount - activeDuel.cleared ||
      livesLeft - activeDuel.livesLeft ||
      activeDuel.hintsUsed - hintsUsed
    verdict = cmp > 0 ? 'DUEL WON' : cmp === 0 ? 'DEAD HEAT' : 'DUEL LOST'
  }

  const stats = getStats()
  stats.played++
  if (won) stats.cleared++
  const catId = activeVise.category.id
  stats.byCategory[catId] = (stats.byCategory[catId] || 0) + 1
  stats.bestByCategory[catId] = Math.max(stats.bestByCategory[catId] ?? -1, clearedCount)

  let streak = stats.currentStreak
  if (isDailyRun && !activeDuel) {
    if (stats.lastDailyDay === daily.dayNum - 1) streak = stats.currentStreak + 1
    else if (stats.lastDailyDay !== daily.dayNum) streak = 1
    stats.currentStreak = streak
    stats.bestStreak = Math.max(stats.bestStreak, streak)
    stats.lastDailyDay = daily.dayNum
  }
  save('stats', stats)

  const run = {
    categoryIdx: activeVise.categoryIdx,
    categoryTitle: activeVise.category.title,
    seed: activeVise.seed,
    daily: isDailyRun && !activeDuel ? daily.dayNum : null,
    won,
    endReason,
    cleared: clearedCount,
    livesLeft,
    hintsUsed,
    badge,
    tightest,
    streak: isDailyRun && !activeDuel ? streak : 0,
    handle: sanitizeHandle(read('handle', '')),
    verdict,
    pools: activeVise.jaws.map(j => j.poolCount),
    jaws: activeVise.jaws.map((j, i) => {
      const rec = roundRecords[i]
      return {
        number: j.number,
        ruleLabel: j.rule.label,
        poolCount: j.poolCount,
        answer: rec?.answer || null,
        cleared: !!rec?.cleared,
        survivors: j.survivors.map(x => x.name),
      }
    }),
    date: Date.now(),
  }

  if (run.daily) save('daily:' + run.daily, run)
  save('tickets', [run, ...read('tickets', [])].slice(0, 50))

  const delay = won ? 480 : 760
  setTimeout(() => {
    audio.print()
    showResults(run)
  }, delay)
}

function showResults(run) {
  currentRun = run
  state = 'over'
  updateModeButton()
  showView('results')

  $('#res-kicker').textContent = caption(run)
  const badgeEl = $('#res-badge')
  badgeEl.textContent = run.verdict || run.badge
  badgeEl.className = 'res-badge ' + (run.verdict === 'DUEL LOST' || !run.won ? 'loss' : 'good')

  $('#res-headline').textContent = run.won
    ? '6 / 6 Cleared'
    : `Stopped at Round ${Math.min(6, run.cleared + 1)}`

  const hearts = '♥'.repeat(Math.max(0, run.livesLeft)) + '♡'.repeat(Math.max(0, MAX_LIVES - run.livesLeft))
  $('#res-lives').innerHTML = `<span class="hearts">${hearts}</span><span>${run.livesLeft} of 3 lives left${run.hintsUsed ? ' · 1 hint' : ''}</span>`

  // Immediate "Could have saved you" strip when run ends early
  const savedStrip = $('#saved-strip')
  const savedChips = $('#saved-chips')
  if (!run.won) {
    const usedNames = new Set(run.jaws.map(j => j.answer).filter(Boolean))
    const stopIdx = Math.min(5, run.cleared)
    const candidates = (run.jaws[stopIdx]?.survivors || []).filter(n => !usedNames.has(n)).slice(0, 5)
    if (candidates.length) {
      savedStrip.hidden = false
      savedChips.replaceChildren()
      for (const name of candidates) {
        const chip = document.createElement('span')
        chip.className = 'survivor-chip'
        chip.textContent = name
        savedChips.append(chip)
      }
    } else savedStrip.hidden = true
  } else savedStrip.hidden = true

  $('#share-preview').textContent = shareText(run, linkFor(run))
  $('#again-btn').textContent = activeDuel ? 'Rematch' : 'Play Practice'
  $('#duel-btn').textContent = offline ? 'Duel Code' : 'Duel Link'
  $('#notice').textContent = ''

  renderBreakdown(run)
  plot($('#paper'), run)
}

function renderBreakdown(run) {
  $('#bd-summary').textContent = `${run.cleared}/6 · ${run.livesLeft} ♥ left`
  const jawsEl = $('#bd-rounds')
  jawsEl.replaceChildren()
  const myAnswers = new Set(run.jaws.map(j => j.answer).filter(Boolean))

  for (const j of run.jaws) {
    const row = document.createElement('div')
    const stoppedHere = !run.won && j.number === run.cleared + 1
    row.className = 'bd-row' + (j.cleared ? ' ok' : stoppedHere ? ' miss' : '')
    row.innerHTML = `
      <span class="jnum">R${j.number}</span>
      <div>
        <span class="jans">${j.cleared ? escapeHtml(j.answer) : stoppedHere ? (run.endReason === 'gave_up' ? 'Gave up' : 'Out of lives') : 'Not reached'}</span>
        <span class="jrule">${j.number === 1 ? 'Any valid answer' : escapeHtml(j.ruleLabel)} · ${j.poolCount} fit</span>
      </div>
      <span class="jpts">${j.cleared ? '✓' : stoppedHere ? '✗' : '—'}</span>
    `
    jawsEl.append(row)
  }

  const defaultIdx = run.won ? 5 : Math.min(5, run.cleared)
  const tabsEl = $('#bd-tabs')
  tabsEl.replaceChildren()

  const showTab = idx => {
    const j = run.jaws[idx]
    tabsEl.querySelectorAll('.bd-tab').forEach((b, bi) => b.classList.toggle('active', bi === idx))
    $('#bd-rule-label').textContent = `Round ${j.number}: ${j.number === 1 ? 'All valid answers' : j.ruleLabel} (${j.survivors.length} fit)`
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
    btn.textContent = `R${j.number}`
    btn.onclick = () => showTab(idx)
    tabsEl.append(btn)
  })
  showTab(defaultIdx)
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if ($('#modal').open || e.isComposing || e.keyCode === 229) return
  if (state === 'cleared' && e.key === 'Enter' && !e.repeat && performance.now() >= clearedGuardAt) {
    e.preventDefault()
    openRound(roundIdx + 1)
    return
  }
  if (state === 'live' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && e.key !== ' ') {
    if (document.activeElement !== $('#answer-input')) focusInput()
  }
})

// Sharing & Results buttons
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

async function copyImage() {
  try {
    const blob = await png()
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({'image/png': blob})])
      notice('Receipt image copied')
      return
    }
  } catch {}
  downloadPng()
  notice('Clipboard unavailable — saved PNG')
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
  await copyText(text, 'Copied! Paste it anywhere.')
}

$('#share-btn').onclick = shareResult
$('#duel-btn').onclick = () => copyText(linkFor(currentRun), offline ? 'Duel code copied' : 'Duel link copied')
$('#copy-img-btn').onclick = copyImage
$('#png-btn').onclick = downloadPng
$('#again-btn').onclick = () => {
  if (activeDuel) {
    startGame({categoryIdx: activeDuel.categoryIdx, seed: activeDuel.seed, dailyRun: false, duel: activeDuel})
  } else {
    openModePicker()
  }
}
$('#tag-btn').onclick = () => {
  const cur = sanitizeHandle(read('handle', ''))
  modal(`<div class="mono-label dim">DUEL IDENTITY</div><h2>Player Tag</h2>
    <p>Optional short name stamped on your receipt and duel links (up to 10 letters/numbers).</p>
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
      $('#share-preview').textContent = shareText(currentRun, linkFor(currentRun))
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
  if (reduced.matches || dragX === null || !e.isPrimary) return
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
  if (state === 'live' && !isCoarse()) focusInput()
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

function openModePicker() {
  daily = dailyMeta()
  const stats = getStats()
  const dailySaved = read('daily:' + daily.dayNum, null)
  const hrs = Math.floor(Math.max(0, daily.nextUtc - Date.now()) / 3600000)
  const mins = Math.floor((Math.max(0, daily.nextUtc - Date.now()) % 3600000) / 60000)

  modal(`<div class="mono-label dim">SWITCH GAME</div><h2>Pick a Vise</h2>
    <button id="pick-daily" class="option ${isDailyRun && !activeDuel ? 'selected' : ''}">
      <span><strong>Daily #${daily.dayNum}</strong> · ${CATEGORIES[daily.categoryIdx].title}<br><small>${dailySaved ? (dailySaved.won ? 'Cleared 6/6' : `Stopped R${dailySaved.cleared + 1}`) + ' · View receipt' : `Next in ${hrs}h ${mins}m`}</small></span>
      <small>${dailySaved ? 'DONE' : 'PLAY'}</small>
    </button>
    <div class="modal-sep"></div>
    <div class="mono-label dim" style="margin-bottom:4px">UNLIMITED PRACTICE</div>
    ${CATEGORIES.map(
      (cat, i) => `
      <button class="option ${!isDailyRun && !activeDuel && activeCatIdx === i ? 'selected' : ''}" data-cat="${i}">
        <span><strong>${cat.title}</strong><br><small>${cat.items.length} ${cat.plural}${stats.bestByCategory[cat.id] != null ? ` · Best ${stats.bestByCategory[cat.id]}/6` : ''}</small></span>
        <small>Play</small>
      </button>`,
    ).join('')}
    <button id="pick-random" class="btn secondary wide" style="margin-top:12px">Surprise me (Random)</button>`)

  $('#pick-daily').onclick = () => {
    activeDuel = null
    if (location.hash && !offline) history.replaceState(null, '', location.href.split('#')[0])
    closeModal()
    if (dailySaved) {
      isDailyRun = true
      activeCatIdx = daily.categoryIdx
      showResults(dailySaved)
    } else {
      startGame({categoryIdx: daily.categoryIdx, seed: daily.seed, dailyRun: true})
    }
  }
  dialog.querySelectorAll('[data-cat]').forEach(btn => {
    btn.onclick = () => {
      activeDuel = null
      if (location.hash && !offline) history.replaceState(null, '', location.href.split('#')[0])
      closeModal()
      startGame({categoryIdx: +btn.dataset.cat, seed: randomSeed(), dailyRun: false})
    }
  })
  $('#pick-random').onclick = () => {
    activeDuel = null
    if (location.hash && !offline) history.replaceState(null, '', location.href.split('#')[0])
    closeModal()
    startGame({categoryIdx: Math.floor(Math.random() * CATEGORIES.length), seed: randomSeed(), dailyRun: false})
  }
}

$('#mode-btn').onclick = openModePicker
$('#brand').onclick = openModePicker

$('#help').onclick = () => {
  const cat = activeVise?.category || CATEGORIES[activeCatIdx]
  modal(`<div class="mono-label dim">HOW TO PLAY</div><h2>6 rounds. 3 lives.</h2>
    <p>Each round adds <strong>one tighter rule</strong> onto the category. Pick or type an answer that satisfies <strong>all active rules</strong>.</p>
    <p><strong>No timer, no stress:</strong> unrecognized typos and repeats cost <strong>0 lives</strong>. Only a real item that breaks a rule costs a life (♥).</p>
    <p><strong>No repeats:</strong> once you use an answer, it's locked out for the rest of the run. Stuck? Use your <strong>1 Hint</strong> or tap <strong>Give up</strong>.</p>
    <p>The count shows how many entries fit the rules, including any you’ve used. The change shows how many the newest rule removed.</p>
    <p>Suggestions cover the whole category. Use ↑ or ↓ to highlight one, Enter or Tab to fill it, then Enter to guess. Esc closes suggestions.</p>
    <p><strong>${cat.title}:</strong> ${cat.scope}</p>
    ${offline ? '<button id="offline-code" class="option"><span>Enter duel code</span><small>OFFLINE</small></button>' : ''}
    <button id="help-ok" class="btn primary wide">Back to game</button>`)
  $('#help-ok').onclick = closeModal
  if (offline) {
    $('#offline-code').onclick = () => {
      const value = prompt('Enter a VISE duel code (e.g. VISE-2-0-D1-6-3-0-ALEX)')
      if (!value) return
      const parsed = decodeDuel(value)
      if (!parsed) {
        $('#offline-code').querySelector('small').textContent = 'INVALID'
        return
      }
      closeModal()
      startGame({categoryIdx: parsed.categoryIdx, seed: parsed.seed, dailyRun: false, duel: parsed})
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
      <div class="stat-box"><b>${s.cleared}</b><span>Cleared</span></div>
      <div class="stat-box"><b>${s.currentStreak}</b><span>Streak</span></div>
      <div class="stat-box"><b>${s.bestStreak}</b><span>Best</span></div>
    </div>
    <button id="ac-toggle" class="option ${autocompleteOn ? 'selected' : ''}">
      <span><strong>Live autocomplete</strong><br><small>Unfiltered category list while typing</small></span>
      <small>${autocompleteOn ? 'ON' : 'OFF'}</small>
    </button>
    <div class="modal-sep"></div>
    <div class="mono-label dim">AUDIO OUTPUT</div>
    <div class="audio-row">
      <button id="webTest" class="option ${mediaMode ? '' : 'selected'}">Web Audio</button>
      <button id="mediaTest" class="option ${mediaMode ? 'selected' : ''}">Media Audio</button>
    </div>
    <p id="audioStatus" style="font-size:12px;margin-top:6px">If sound is silent on iPhone, tap Media Audio.</p>
    <div class="modal-sep"></div>
    <div class="mono-label dim">RECENT RUNS</div>
    ${
      tickets.length
        ? tickets
            .slice(0, 10)
            .map(
              (r, i) =>
                `<button class="option" data-ticket="${i}"><span><strong>${CATEGORIES[r.categoryIdx]?.short || 'Vise'}</strong> · ${r.daily ? '#' + r.daily : r.seed}<br><small>${new Date(r.date).toLocaleDateString()} · ${r.badge}</small></span><small>${r.cleared}/6</small></button>`,
            )
            .join('')
        : '<p style="margin-top:8px">Finish a run to save it here.</p>'
    }`)
  $('#ac-toggle').onclick = () => {
    autocompleteOn = !autocompleteOn
    save('autocomplete', autocompleteOn)
    const btn = $('#ac-toggle')
    btn.classList.toggle('selected', autocompleteOn)
    btn.querySelector('small:last-child').textContent = autocompleteOn ? 'ON' : 'OFF'
    if (!autocompleteOn) closeAutocomplete()
  }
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

function initFromLocation() {
  daily = dailyMeta()
  const duel = decodeDuel(location.hash)
  if (duel) {
    startGame({categoryIdx: duel.categoryIdx, seed: duel.seed, dailyRun: false, duel})
    return
  }
  const saved = read('daily:' + daily.dayNum, null)
  if (saved) {
    isDailyRun = true
    activeCatIdx = daily.categoryIdx
    showResults(saved)
    return
  }
  startGame({categoryIdx: daily.categoryIdx, seed: daily.seed, dailyRun: true})
}

window.addEventListener('hashchange', () => {
  const duel = decodeDuel(location.hash)
  if (duel) startGame({categoryIdx: duel.categoryIdx, seed: duel.seed, dailyRun: false, duel})
})

initFromLocation()
layout()