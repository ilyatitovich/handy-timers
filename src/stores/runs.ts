import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'

import {
  clearRunsByType,
  deleteRun,
  listRuns,
  putRun
} from '@/db/repos/runsRepo'
import {
  buildPomodoroSegments,
  buildTimerSegment,
  buildWorkoutSegments,
  createRun
} from '@/engine/builders'
import {
  pauseRun,
  resumeRun,
  skipBack,
  skipForward,
  snapshot
} from '@/engine/snapshot'
import type {
  FreeTimer,
  PomodoroSettings,
  Run,
  RunSourceType,
  Workout
} from '@/engine/types'

export const useRunsStore = defineStore('runs', () => {
  const runs = shallowRef<Run[]>([])
  const ready = ref(false)

  const byId = computed(() => {
    const map = new Map<string, Run>()
    for (const run of runs.value) map.set(run.id, run)
    return map
  })

  async function load() {
    runs.value = await listRuns()
    ready.value = true
  }

  async function persist(run: Run) {
    await putRun(run)
    const index = runs.value.findIndex(r => r.id === run.id)
    if (index === -1) {
      runs.value = [...runs.value, run]
    } else {
      const copy = [...runs.value]
      copy[index] = run
      runs.value = copy
    }
  }

  async function remove(id: string) {
    await deleteRun(id)
    runs.value = runs.value.filter(r => r.id !== id)
  }

  function runsOf(type: RunSourceType) {
    return runs.value.filter(r => r.source.type === type)
  }

  function activeRunFor(type: RunSourceType, refId?: string) {
    return runs.value.find(
      r =>
        r.source.type === type &&
        (refId === undefined || r.source.refId === refId) &&
        !snapshot(r, Date.now()).done
    )
  }

  async function startPomodoro(settings: PomodoroSettings) {
    await clearRunsByType('pomodoro')
    const run = createRun(
      { type: 'pomodoro', refId: 'pomodoro' },
      buildPomodoroSegments(settings)
    )
    await persist(run)
    return run
  }

  async function startTimer(timer: FreeTimer) {
    const existing = activeRunFor('timer', timer.id)
    if (existing) await remove(existing.id)
    const run = createRun(
      { type: 'timer', refId: timer.id },
      buildTimerSegment(timer)
    )
    await persist(run)
    return run
  }

  async function startWorkout(workout: Workout) {
    await clearRunsByType('workout')
    const run = createRun(
      { type: 'workout', refId: workout.id },
      buildWorkoutSegments(workout)
    )
    await persist(run)
    return run
  }

  async function pause(id: string, now = Date.now()) {
    const run = byId.value.get(id)
    if (!run) return
    await persist(pauseRun(run, now))
  }

  async function resume(id: string, now = Date.now()) {
    const run = byId.value.get(id)
    if (!run) return
    await persist(resumeRun(run, now))
  }

  async function skip(id: string, now = Date.now()) {
    const run = byId.value.get(id)
    if (!run) return
    await persist(skipForward(run, now))
  }

  async function previous(id: string, now = Date.now()) {
    const run = byId.value.get(id)
    if (!run) return
    await persist(skipBack(run, now))
  }

  async function end(id: string) {
    await remove(id)
  }

  return {
    runs,
    ready,
    byId,
    load,
    remove,
    runsOf,
    activeRunFor,
    startPomodoro,
    startTimer,
    startWorkout,
    pause,
    resume,
    skip,
    previous,
    end,
    persist
  }
})
