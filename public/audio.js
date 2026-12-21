import * as media from './media.js'
import {render, rate} from './cues.js'

let fallback = false, muted = false, started = false
let context, output, protectedUntil = 0
const MAX_VOICES = 10
let wet, bed, level = 0, beat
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
  if (muted) {
    silence()
    hush()
  }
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
        const limit = context.createDynamicsCompressor()
        limit.threshold.value = -9
        limit.ratio.value = 8
        output.connect(limit).connect(context.destination)
        // A generated steel room for the big hits.
        const room = context.createConvolver()
        const ir = context.createBuffer(2, context.sampleRate * 1.5, context.sampleRate)
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch)
          for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4
        }
        room.buffer = ir
        wet = context.createGain()
        wet.gain.value = 0.34
        wet.connect(room).connect(limit)
        bed = null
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
  else if (/^(slam|tier|strain|diamond|shatter|crack)/.test(name)) protectedUntil = now + 120
  else if (name.startsWith('key')) protectedUntil = 0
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
  gain.gain.value = /^(slam|shatter|diamond)/.test(name) ? 2.3 : /^(tier|crack|strain)/.test(name) ? 1.7 : 1.1
  source.connect(gain).connect(output)
  if (/^(slam|shatter|diamond|crack|tier2)/.test(name)) gain.connect(wet)
  const voice = {gain, source}
  activeVoices.add(voice)
  source.onended = () => activeVoices.delete(voice)
  source.start()
}

// A low machine hum and a heartbeat, both of which climb with the pressure.
// level 0 is silent, 1 to 6 follow the rounds.
export function pressure(next = level) {
  level = next
  clearTimeout(beat)
  if (muted || !started || fallback || !context || document.hidden) return hush()
  if (!level) return hush()
  const t = context.currentTime
  if (!bed) {
    const gain = context.createGain()
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    gain.gain.value = 0
    const oscs = [1, 1.007, 1.5].map(m => {
      const o = context.createOscillator()
      o.type = 'sawtooth'
      o.connect(filter)
      o.start()
      return [o, m]
    })
    filter.connect(gain).connect(output)
    bed = {gain, filter, oscs}
  }
  for (const [o, m] of bed.oscs) o.frequency.setTargetAtTime((48 + level * 5) * m, t, 0.5)
  bed.filter.frequency.setTargetAtTime(110 + level * 65, t, 0.6)
  bed.gain.gain.setTargetAtTime(0.018 + level * 0.009, t, 0.6)
  const thump = () => {
    if (level >= 2) play('heart')
    beat = setTimeout(thump, 60000 / (44 + level * 15))
  }
  beat = setTimeout(thump, 900)
}
function hush() {
  clearTimeout(beat)
  try {
    bed?.gain.gain.setTargetAtTime(0, context.currentTime, 0.08)
  } catch {}
}

export function prepareRound() {
  silence()
  unlock({prime: false})
}

export function test() {
  unlock({prime: false})
  return play('test')
}

export const slam = i => play('slam' + i)
export const key = n => play('key' + (n % 5))
export const tier = t => play('tier' + t)
export const strain = () => play('strain')
export const diamond = () => play('diamond')
export const shatter = () => play('shatter')
export const crack = () => play('crack')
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
    hush()
    started = false
  }
})
