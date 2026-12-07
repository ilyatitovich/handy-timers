import { describe, expect, it } from 'vitest'

import {
  buildPomodoroSegments,
  buildTimerSegment,
  buildWorkoutSegments,
  DEFAULT_POMODORO,
  workoutTotalMs
} from './builders'
import type { Workout } from './types'

describe('builders', () => {
  it('builds alternating focus and break segments', () => {
    const segments = buildPomodoroSegments(
      { ...DEFAULT_POMODORO, sessionsToBuild: 4, longBreakEvery: 4 },
      4
    )
    expect(segments.filter(s => s.kind === 'focus')).toHaveLength(4)
    expect(segments[segments.length - 1]?.kind).toBe('break')
    expect(segments[segments.length - 1]?.durationMs).toBe(DEFAULT_POMODORO.longBreakMs)
  })

  it('builds a single free-timer segment', () => {
    const [segment] = buildTimerSegment({
      id: 't1',
      name: 'Pasta',
      durationMs: 9 * 60 * 1000,
      createdAt: 0
    })
    expect(segment?.label).toBe('Pasta')
    expect(segment?.durationMs).toBe(540_000)
  })

  it('flattens workout rounds and rest between rounds', () => {
    const workout: Workout = {
      id: 'w1',
      name: 'HIIT',
      warmupMs: 1_000,
      cooldownMs: 2_000,
      updatedAt: 0,
      blocks: [
        {
          id: 'b1',
          name: 'Circuit',
          rounds: 2,
          restBetweenRoundsMs: 500,
          steps: [
            { id: 's1', name: 'Squats', kind: 'work', durationMs: 1_000 },
            { id: 's2', name: 'Rest', kind: 'rest', durationMs: 500 }
          ]
        }
      ]
    }

    const segments = buildWorkoutSegments(workout)
    expect(segments[0]?.kind).toBe('warmup')
    expect(segments[segments.length - 1]?.kind).toBe('cooldown')
    expect(segments.filter(s => s.label.includes('rest')).length).toBeGreaterThan(0)
    expect(workoutTotalMs(workout)).toBe(1_000 + (1_000 + 500) * 2 + 500 + 2_000)
  })
})
