import { computed, ref, watch, type Ref } from 'vue'

import { useAlarm } from './useAlarm'
import { useNotifications } from './useNotifications'
import { useNow } from './useNow'
import { useWakeLock } from './useWakeLock'
import { snapshot } from '@/engine/snapshot'
import type { Run } from '@/engine/types'
import { useRunsStore } from '@/stores/runs'
import { useSettingsStore } from '@/stores/settings'
import { useTasksStore } from '@/stores/tasks'

/**
 * Watches a run, drives the clock UI, and fires alarms when segments end.
 */
export function useRunController(run: Ref<Run | undefined>) {
  const runs = useRunsStore()
  const settings = useSettingsStore()
  const tasks = useTasksStore()
  const { now } = useNow()
  const alarm = useAlarm()
  const notifications = useNotifications()

  const snap = computed(() => {
    if (!run.value) return null
    return snapshot(run.value, now.value)
  })

  const keepAwake = computed(
    () => !!run.value && !!snap.value && !snap.value.done && !snap.value.paused
  )
  useWakeLock(keepAwake)

  const focusAmbientActive = computed(
    () =>
      !!run.value &&
      !!snap.value &&
      !snap.value.done &&
      !snap.value.paused &&
      snap.value.segment?.kind === 'focus'
  )

  watch(
    [
      focusAmbientActive,
      () => settings.settings.focusSound.sound,
      () => settings.settings.focusSound.volume,
      () => settings.settings.soundEnabled
    ],
    () => alarm.syncFocusAmbient(focusAmbientActive.value),
    { flush: 'post' }
  )

  const lastSegmentIndex = ref<number | null>(null)
  const lastTickSecond = ref<number | null>(null)
  const finished = ref(false)

  watch(
    snap,
    async current => {
      if (!run.value || !current) {
        lastSegmentIndex.value = null
        finished.value = false
        alarm.stopFocusAmbient()
        alarm.stopAlarm()
        return
      }

      if (current.done) {
        if (!finished.value) {
          finished.value = true
          alarm.stopFocusAmbient()
          alarm.playComplete()
          await notifications.notify('Timer finished', current.segment?.label)
        }
        return
      }

      // Resumed or replaced before dismiss — silence any leftover ring.
      if (finished.value) {
        finished.value = false
        alarm.stopAlarm()
      }

      if (
        lastSegmentIndex.value !== null &&
        current.segmentIndex !== lastSegmentIndex.value
      ) {
        const finishedSegment = run.value.segments[lastSegmentIndex.value]
        // Record the transition immediately so later clock ticks cannot re-handle it
        // while we await persist / notification work.
        lastSegmentIndex.value = current.segmentIndex
        if (
          finishedSegment?.kind === 'focus' &&
          run.value.source.type === 'pomodoro'
        ) {
          await settings.incrementCompletedPomodoros()
          await tasks.recordFocusComplete()
        }
        alarm.playSegmentEnd()
        await notifications.notify(
          current.segment?.label ?? 'Next',
          current.nextSegment ? `Up next: ${current.nextSegment.label}` : undefined
        )
      } else {
        lastSegmentIndex.value = current.segmentIndex
      }

      const remainingSec = Math.ceil(current.segmentRemainingMs / 1000)
      if (
        remainingSec <= 3 &&
        remainingSec > 0 &&
        remainingSec !== lastTickSecond.value &&
        !current.paused
      ) {
        lastTickSecond.value = remainingSec
        alarm.playTick()
      }
      if (remainingSec > 3) lastTickSecond.value = null
    },
    { flush: 'post' }
  )

  async function startGesture() {
    alarm.stopAlarm()
    await alarm.unlockAudio()
    await notifications.requestPermission()
  }

  async function end() {
    alarm.stopAlarm()
    if (run.value) await runs.end(run.value.id)
  }

  /** Stops a finished alarm and clears the run. */
  async function dismiss() {
    alarm.stopAlarm()
    finished.value = false
    if (run.value) await runs.end(run.value.id)
  }

  return {
    now,
    snap,
    isRinging: alarm.isRinging,
    startGesture,
    pause: () => run.value && runs.pause(run.value.id),
    resume: async () => {
      await startGesture()
      if (run.value) await runs.resume(run.value.id)
    },
    skip: () => run.value && runs.skip(run.value.id),
    previous: () => run.value && runs.previous(run.value.id),
    end,
    dismiss
  }
}
