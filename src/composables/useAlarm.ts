import { readonly, ref } from 'vue'

import type { AlarmSound, FocusSound } from '@/engine/types'
import { useSettingsStore } from '@/stores/settings'

let audioCtx: AudioContext | null = null
let ringTimer: ReturnType<typeof setTimeout> | null = null
const ringing = ref(false)

const RING_GAP_MS = 400

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) audioCtx = new Ctx()
  return audioCtx
}

/** Must be called from a user gesture (Start) so iOS unlocks audio. */
export async function unlockAudio(): Promise<void> {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') await ctx.resume()
}

interface Note {
  frequency: number
  durationMs: number
  /** Seconds from the start of the pattern. */
  at: number
  type?: OscillatorType
  /** Relative loudness, 0–1. */
  level?: number
}

interface Pattern {
  notes: Note[]
  /** Seconds before the pattern may repeat. */
  length: number
}

function pulses(count: number, spacing: number, note: Omit<Note, 'at'>): Note[] {
  return Array.from({ length: count }, (_, i) => ({ ...note, at: i * spacing }))
}

export const ALARM_SOUNDS: { id: AlarmSound; label: string }[] = [
  { id: 'chime', label: 'Chime' },
  { id: 'bell', label: 'Bell' },
  { id: 'digital', label: 'Digital' },
  { id: 'kitchen', label: 'Kitchen' }
]

export const FOCUS_SOUNDS: { id: FocusSound; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'white', label: 'White Noise' },
  { id: 'rain', label: 'Rain' },
  { id: 'brown', label: 'Brown Noise' },
  { id: 'ticking', label: 'Ticking' }
]

const PATTERNS: Record<AlarmSound, Pattern> = {
  chime: {
    notes: [
      { frequency: 523, durationMs: 180, at: 0 },
      { frequency: 659, durationMs: 180, at: 0.2 },
      { frequency: 784, durationMs: 320, at: 0.4 }
    ],
    length: 0.9
  },
  bell: {
    notes: [
      { frequency: 880, durationMs: 1200, at: 0 },
      { frequency: 1760, durationMs: 600, at: 0, level: 0.4 }
    ],
    length: 1.3
  },
  digital: {
    notes: pulses(4, 0.12, {
      frequency: 2000,
      durationMs: 70,
      type: 'square',
      level: 0.35
    }),
    length: 0.8
  },
  kitchen: {
    notes: pulses(12, 0.07, {
      frequency: 1400,
      durationMs: 40,
      type: 'triangle'
    }),
    length: 1
  }
}

function beep(note: Note, volume: number, offset = 0) {
  const ctx = getContext()
  if (!ctx) return
  const peak = 0.5 * (volume / 100) * (note.level ?? 1)
  if (peak <= 0.0001) return
  const start = ctx.currentTime + offset + note.at
  const end = start + note.durationMs / 1000
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = note.type ?? 'sine'
  oscillator.frequency.value = note.frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(end + 0.05)
}

function playPattern(sound: AlarmSound, volume: number, repeat: number) {
  const pattern = PATTERNS[sound]
  for (let i = 0; i < repeat; i++) {
    for (const note of pattern.notes) beep(note, volume, i * pattern.length)
  }
}

function makeNoiseBuffer(
  ctx: AudioContext,
  kind: 'white' | 'brown' | 'rain',
  seconds = 2
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    if (kind === 'white') {
      data[i] = white
    } else if (kind === 'brown') {
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    } else {
      last = 0.95 * last + 0.05 * white
      data[i] = last
    }
  }
  return buffer
}

interface FocusAmbient {
  sound: Exclude<FocusSound, 'none'>
  nodes: AudioNode[]
  gain: GainNode
  stop: () => void
}

let focusAmbient: FocusAmbient | null = null

function focusPeak(volume: number) {
  return 0.18 * (volume / 100)
}

function stopFocusAmbient() {
  if (!focusAmbient) return
  focusAmbient.stop()
  focusAmbient = null
}

function startFocusAmbient(sound: Exclude<FocusSound, 'none'>, volume: number) {
  const ctx = getContext()
  if (!ctx) return
  if (focusAmbient?.sound === sound) {
    focusAmbient.gain.gain.setTargetAtTime(focusPeak(volume), ctx.currentTime, 0.05)
    return
  }
  stopFocusAmbient()

  const gain = ctx.createGain()
  gain.gain.value = focusPeak(volume)
  gain.connect(ctx.destination)

  const nodes: AudioNode[] = [gain]
  let stop = () => {
    for (const node of nodes) {
      try {
        if ('stop' in node && typeof node.stop === 'function') node.stop()
      } catch {
        /* already stopped */
      }
      node.disconnect()
    }
  }

  if (sound === 'ticking') {
    const osc = ctx.createOscillator()
    const click = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 1200
    click.gain.value = 0
    osc.connect(click)
    click.connect(gain)
    osc.start()
    nodes.push(osc, click)

    let alive = true
    const schedule = () => {
      if (!alive) return
      const now = ctx.currentTime
      click.gain.cancelScheduledValues(now)
      click.gain.setValueAtTime(0.0001, now)
      click.gain.exponentialRampToValueAtTime(1, now + 0.005)
      click.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)
      timer = window.setTimeout(schedule, 1000)
    }
    let timer = window.setTimeout(schedule, 0)
    stop = () => {
      alive = false
      window.clearTimeout(timer)
      try {
        osc.stop()
      } catch {
        /* already stopped */
      }
      osc.disconnect()
      click.disconnect()
      gain.disconnect()
    }
  } else {
    const source = ctx.createBufferSource()
    source.buffer = makeNoiseBuffer(ctx, sound)
    source.loop = true
    if (sound === 'rain') {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 900
      source.connect(filter)
      filter.connect(gain)
      nodes.push(source, filter)
    } else {
      source.connect(gain)
      nodes.push(source)
    }
    source.start()
  }

  focusAmbient = { sound, nodes, gain, stop }
}

export function useAlarm() {
  const settings = useSettingsStore()

  function vibrate(pattern: number | number[] = [200, 80, 200]) {
    if (!settings.settings.vibrateEnabled) return
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern)
    }
  }

  function playAlarm(repeat = settings.settings.alarm.repeat) {
    if (!settings.settings.soundEnabled) return
    const { sound, volume } = settings.settings.alarm
    playPattern(sound, volume, Math.max(1, repeat))
  }

  function stopAlarm() {
    if (ringTimer !== null) {
      clearTimeout(ringTimer)
      ringTimer = null
    }
    ringing.value = false
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(0)
    }
  }

  /** Keeps sounding until stopAlarm() — used when a run finishes. */
  function startRinging() {
    stopAlarm()
    ringing.value = true

    const tick = () => {
      if (!ringing.value) return
      const { sound, volume } = settings.settings.alarm
      if (settings.settings.soundEnabled) playPattern(sound, volume, 1)
      vibrate([250, 100, 250, 100, 400])
      const cycleMs = PATTERNS[sound].length * 1000 + RING_GAP_MS
      ringTimer = setTimeout(tick, cycleMs)
    }
    tick()
  }

  function playTick() {
    if (!settings.settings.soundEnabled) return
    beep(
      { frequency: 880, durationMs: 80, at: 0 },
      settings.settings.alarm.volume
    )
  }

  function playSegmentEnd() {
    playAlarm()
    vibrate([180, 60, 180, 60, 300])
  }

  function playComplete() {
    startRinging()
  }

  /** Plays once, even if sound is turned off app-wide. Pass overrides to preview before store updates settle. */
  async function previewAlarm(
    overrides?: Partial<{ sound: AlarmSound; volume: number }>
  ) {
    await unlockAudio()
    const sound = overrides?.sound ?? settings.settings.alarm.sound
    const volume = overrides?.volume ?? settings.settings.alarm.volume
    playPattern(sound, volume, 1)
  }

  async function setFocusAmbient(
    sound: FocusSound,
    volume = settings.settings.focusSound.volume
  ) {
    await unlockAudio()
    if (sound === 'none') {
      stopFocusAmbient()
      return
    }
    startFocusAmbient(sound, volume)
  }

  function syncFocusAmbient(active: boolean) {
    if (
      !active ||
      !settings.settings.soundEnabled ||
      settings.settings.focusSound.sound === 'none'
    ) {
      stopFocusAmbient()
      return
    }
    void setFocusAmbient(
      settings.settings.focusSound.sound,
      settings.settings.focusSound.volume
    )
  }

  function setFocusAmbientVolume(volume: number) {
    const ctx = getContext()
    if (!ctx || !focusAmbient) return
    focusAmbient.gain.gain.setTargetAtTime(focusPeak(volume), ctx.currentTime, 0.05)
  }

  return {
    unlockAudio,
    playTick,
    playSegmentEnd,
    playComplete,
    startRinging,
    stopAlarm,
    isRinging: readonly(ringing),
    previewAlarm,
    setFocusAmbient,
    syncFocusAmbient,
    setFocusAmbientVolume,
    stopFocusAmbient
  }
}
