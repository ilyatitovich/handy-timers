import { describe, expect, it } from 'vitest'

import {
  pauseRun,
  resumeRun,
  skipBack,
  skipForward,
  snapshot
} from './snapshot'
import type { Run, Segment } from './types'

function seg(id: string, durationMs: number, label = id): Segment {
  return { id, label, kind: 'work', durationMs }
}

function makeRun(segments: Segment[], overrides: Partial<Run> = {}): Run {
  return {
    id: 'run_1',
    source: { type: 'workout', refId: 'w1' },
    segments,
    startedAt: 1_000_000,
    pausedAt: null,
    pausedTotalMs: 0,
    skippedMs: 0,
    ...overrides
  }
}

describe('snapshot', () => {
  it('reports the first segment at t0', () => {
    const run = makeRun([seg('a', 10_000), seg('b', 5_000)])
    const snap = snapshot(run, run.startedAt)
    expect(snap.segmentIndex).toBe(0)
    expect(snap.segmentRemainingMs).toBe(10_000)
    expect(snap.done).toBe(false)
  })

  it('advances into the next segment', () => {
    const run = makeRun([seg('a', 10_000), seg('b', 5_000)])
    const snap = snapshot(run, run.startedAt + 12_000)
    expect(snap.segment?.id).toBe('b')
    expect(snap.segmentElapsedMs).toBe(2_000)
    expect(snap.segmentRemainingMs).toBe(3_000)
  })

  it('marks done after total duration', () => {
    const run = makeRun([seg('a', 10_000), seg('b', 5_000)])
    const snap = snapshot(run, run.startedAt + 15_000)
    expect(snap.done).toBe(true)
    expect(snap.remainingMs).toBe(0)
  })

  it('freezes elapsed while paused', () => {
    const run = pauseRun(makeRun([seg('a', 10_000)]), 1_003_000)
    const mid = snapshot(run, 1_008_000)
    const later = snapshot(run, 1_020_000)
    expect(mid.elapsedMs).toBe(3_000)
    expect(later.elapsedMs).toBe(3_000)
  })

  it('resumes without counting paused time', () => {
    let run = pauseRun(makeRun([seg('a', 10_000)]), 1_003_000)
    run = resumeRun(run, 1_008_000)
    const snap = snapshot(run, 1_010_000)
    expect(snap.elapsedMs).toBe(5_000)
  })

  it('skipForward jumps to the next segment', () => {
    const run = makeRun([seg('a', 10_000), seg('b', 5_000)])
    const skipped = skipForward(run, run.startedAt + 2_000)
    const snap = snapshot(skipped, run.startedAt + 2_000)
    expect(snap.segment?.id).toBe('b')
  })

  it('skipBack returns to the start of the current segment', () => {
    const run = makeRun([seg('a', 10_000), seg('b', 5_000)])
    const atMid = skipBack(run, run.startedAt + 4_000)
    expect(snapshot(atMid, run.startedAt + 4_000).segmentElapsedMs).toBe(0)
  })

  it('accounts for time that passed while the app was closed', () => {
    const run = makeRun([seg('a', 5_000), seg('b', 5_000), seg('c', 5_000)])
    const snap = snapshot(run, run.startedAt + 12_000)
    expect(snap.segment?.id).toBe('c')
    expect(snap.segmentElapsedMs).toBe(2_000)
  })
})
