import { useSettingsStore } from '@/stores/settings'

let audioCtx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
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

function beep(frequency: number, durationMs: number, when = 0) {
  const ctx = getContext()
  if (!ctx) return
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + when)
  gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + when + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + durationMs / 1000)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(ctx.currentTime + when)
  oscillator.stop(ctx.currentTime + when + durationMs / 1000 + 0.05)
}

export function useAlarm() {
  const settings = useSettingsStore()

  function vibrate(pattern: number | number[] = [200, 80, 200]) {
    if (!settings.settings.vibrateEnabled) return
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern)
    }
  }

  function playTick() {
    if (!settings.settings.soundEnabled) return
    beep(880, 80)
  }

  function playSegmentEnd() {
    if (settings.settings.soundEnabled) {
      beep(660, 160, 0)
      beep(880, 220, 0.18)
      beep(990, 280, 0.4)
    }
    vibrate([180, 60, 180, 60, 300])
  }

  function playComplete() {
    if (settings.settings.soundEnabled) {
      beep(523, 180, 0)
      beep(659, 180, 0.2)
      beep(784, 320, 0.4)
    }
    vibrate([250, 100, 250, 100, 400])
  }

  return {
    unlockAudio,
    playTick,
    playSegmentEnd,
    playComplete,
    vibrate
  }
}
