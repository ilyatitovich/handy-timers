import type {
  FreeTimer,
  PomodoroSettings,
  Run,
  Segment,
  Workout
} from './types'
import { createId } from '@/utils/id'

export const DEFAULT_POMODORO: PomodoroSettings = {
  focusMs: 25 * 60 * 1000,
  shortBreakMs: 5 * 60 * 1000,
  longBreakMs: 15 * 60 * 1000,
  longBreakEvery: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  sessionsToBuild: 8
}

export function buildPomodoroSegments(
  settings: PomodoroSettings,
  sessions = settings.sessionsToBuild
): Segment[] {
  const segments: Segment[] = []
  for (let i = 1; i <= sessions; i++) {
    segments.push({
      id: createId('focus'),
      label: `Focus ${i}`,
      kind: 'focus',
      durationMs: settings.focusMs
    })
    const isLong = i % settings.longBreakEvery === 0
    if (i < sessions || settings.autoStartBreaks) {
      segments.push({
        id: createId('break'),
        label: isLong ? `Long break` : `Short break`,
        kind: 'break',
        durationMs: isLong ? settings.longBreakMs : settings.shortBreakMs
      })
    }
  }
  return segments
}

export function buildTimerSegment(timer: FreeTimer): Segment[] {
  return [
    {
      id: createId('timer'),
      label: timer.name,
      kind: 'timer',
      durationMs: timer.durationMs
    }
  ]
}

export function buildWorkoutSegments(workout: Workout): Segment[] {
  const segments: Segment[] = []

  if (workout.warmupMs > 0) {
    segments.push({
      id: createId('warmup'),
      label: 'Warm-up',
      kind: 'warmup',
      durationMs: workout.warmupMs
    })
  }

  for (const block of workout.blocks) {
    for (let round = 1; round <= block.rounds; round++) {
      for (const step of block.steps) {
        segments.push({
          id: createId('step'),
          label:
            block.rounds > 1
              ? `${step.name} (${block.name} · ${round}/${block.rounds})`
              : step.name || block.name,
          kind: step.kind,
          durationMs: step.durationMs
        })
      }
      if (round < block.rounds && block.restBetweenRoundsMs > 0) {
        segments.push({
          id: createId('rest'),
          label: `${block.name} · rest`,
          kind: 'rest',
          durationMs: block.restBetweenRoundsMs
        })
      }
    }
  }

  if (workout.cooldownMs > 0) {
    segments.push({
      id: createId('cooldown'),
      label: 'Cool-down',
      kind: 'cooldown',
      durationMs: workout.cooldownMs
    })
  }

  return segments
}

export function createRun(
  source: Run['source'],
  segments: Segment[],
  now = Date.now()
): Run {
  return {
    id: createId('run'),
    source,
    segments,
    startedAt: now,
    pausedAt: null,
    pausedTotalMs: 0,
    skippedMs: 0,
    completedSessions: 0
  }
}

export function workoutTotalMs(workout: Workout): number {
  return buildWorkoutSegments(workout).reduce((sum, s) => sum + s.durationMs, 0)
}
