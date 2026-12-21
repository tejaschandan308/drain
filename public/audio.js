import * as media from './media.js'
import {render, rate} from './cues.js'

let fallback = false, muted = false, started = false
let context, output, protectedUntil = 0
const MAX_VOICES = 4
const activeVoices = new Set()
const buffers = new Map()

function releaseVoice(v) {
  if (!v || !activeVoices.has(v)) return
  activeVoices.delete(v)
  try {
    const t = context.currentTime
    v.gain.gain.cancelScheduledValues(t)
    v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), t)
    v.gain.gain.linearRampToValueAtTime(0, t + 0.012)
    v.source.stop(t + 0.014)
  } catch {}
}

function silence() {
  media.stop()
  for (const v of [...activeVoices]) releaseVoice(v)
  protectedUntil = 0
}

export function useMedia(value) {
  silence()
  fallback = value
}

export function state() {
  return fallback ? 'media' : context?.state || 'inactive'
}

export function mute(value) {
  muted = value
  if (muted) silence()
}

function blocked() {
  window.dispatchEvent(new Event('soundblocked'))
}

window.addEventListener('soundblocked', () => {
  started = false
  protectedUntil = 0
})

export function unlock({prime = true} = {}) {
  if (muted) return
  const fresh = !started
  started = true
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback'
    }
  } catch {}
  if (!fallback) {
    if (!context || context.state === 'closed') {
      buffers.clear()
      activeVoices.clear()
      const Audio = window.AudioContext || window.webkitAudioContext
      try {
        context = new Audio()
      } catch {
        fallback = true
      }
      if (!fallback) {
        output = context.createGain()
        output.gain.value = 0.9
        output.connect(context.destination)
      }
    }
    if (!fallback && context.state !== 'running') context.resume().catch(blocked)
  }
  if (fresh && prime) play('relay')
}

function play(name) {
  if (muted || document.hidden) return
  const now = performance.now()
  if (now < protectedUntil && ['heart', 'relay', 'print', 'tick'].includes(name)) return
  if (name === 'tick') protectedUntil = now + 30
  else if (name.startsWith('stamp')) protectedUntil = now + 35
  else if (name.startsWith('clear') || name === 'victory') protectedUntil = now + 320
  else if (name === 'reject' || name === 'unknown' || name === 'autocorrect') protectedUntil = now + 140
  else if (name === 'crush') protectedUntil = now + 520
  else if (name === 'test') protectedUntil = now + 500
  else if (name.startsWith('clamp')) protectedUntil = now + 150
  else protectedUntil = now + 60

  if (fallback) return media.play(name)
  if (!context || context.state === 'closed') return
  if (!buffers.has(name)) {
    const samples = render(name)
    const buffer = context.createBuffer(1, samples.length, rate)
    buffer.getChannelData(0).set(samples)
    buffers.set(name, buffer)
  }
  if (name === 'crush') {
    for (const v of [...activeVoices]) releaseVoice(v)
  } else if (activeVoices.size >= MAX_VOICES) {
    const oldest = activeVoices.values().next().value
    releaseVoice(oldest)
  }
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = buffers.get(name)
  source.connect(gain).connect(output)
  const voice = {gain, source}
  activeVoices.add(voice)
  source.onended = () => activeVoices.delete(voice)
  source.start()
}

export function prepareRound() {
  silence()
  unlock({prime: false})
  play('clamp0')
}

export function test() {
  unlock({prime: false})
  return play('test')
}

export const relay = () => play('relay')
export const clamp = (jawIdx = 0) => play('clamp' + Math.max(0, Math.min(5, jawIdx)))
export const tick = () => play('tick')
export const stamp = idx => play('stamp' + Math.max(0, Math.min(5, idx)))
export const clear = (jawIdx = 0) => play('clear' + Math.max(0, Math.min(4, jawIdx)))
export const victory = () => play('victory')
export const reject = () => play('reject')
export const unknown = () => play('unknown')
export const autocorrect = () => play('autocorrect')
export const heart = () => play('heart')
export const urgent = () => play('urgent')
export const crush = () => play('crush')
export const print = () => play('print')
export const tear = () => play('tear')

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    silence()
    started = false
  }
})
