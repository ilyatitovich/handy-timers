import type { Run, RunSnapshot, Segment } from './types'

export function totalDuration(segments: Segment[]): number {
  return segments.reduce((sum, segment) => sum + segment.durationMs, 0)
}

export function effectiveElapsed(run: Run, now: number): number {
  const pausedExtra = run.pausedAt !== null ? Math.max(0, now - run.pausedAt) : 0
  return Math.max(0, now - run.startedAt - run.pausedTotalMs - pausedExtra + run.skippedMs)
}

export function snapshot(run: Run, now: number): RunSnapshot {
  const totalMs = totalDuration(run.segments)
  const paused = run.pausedAt !== null
  const elapsedMs = Math.min(effectiveElapsed(run, now), totalMs)

  if (run.segments.length === 0 || elapsedMs >= totalMs) {
    return {
      elapsedMs: totalMs,
      totalMs,
      remainingMs: 0,
      segmentIndex: Math.max(0, run.segments.length - 1),
      segment: run.segments[run.segments.length - 1] ?? null,
      segmentElapsedMs: run.segments[run.segments.length - 1]?.durationMs ?? 0,
      segmentRemainingMs: 0,
      nextSegment: null,
      done: true,
      paused,
      progress: 1
    }
  }

  let remaining = elapsedMs
  let segmentIndex = 0

  for (; segmentIndex < run.segments.length; segmentIndex++) {
    const segment = run.segments[segmentIndex]!
    if (remaining < segment.durationMs) {
      const segmentElapsedMs = remaining
      const segmentRemainingMs = segment.durationMs - segmentElapsedMs
      return {
        elapsedMs,
        totalMs,
        remainingMs: totalMs - elapsedMs,
        segmentIndex,
        segment,
        segmentElapsedMs,
        segmentRemainingMs,
        nextSegment: run.segments[segmentIndex + 1] ?? null,
        done: false,
        paused,
        progress: totalMs === 0 ? 0 : elapsedMs / totalMs
      }
    }
    remaining -= segment.durationMs
  }

  const last = run.segments[run.segments.length - 1]
  return {
    elapsedMs: totalMs,
    totalMs,
    remainingMs: 0,
    segmentIndex: run.segments.length - 1,
    segment: last ?? null,
    segmentElapsedMs: last?.durationMs ?? 0,
    segmentRemainingMs: 0,
    nextSegment: null,
    done: true,
    paused,
    progress: 1
  }
}

export function pauseRun(run: Run, now: number): Run {
  if (run.pausedAt !== null) return run
  return { ...run, pausedAt: now }
}

export function resumeRun(run: Run, now: number): Run {
  if (run.pausedAt === null) return run
  return {
    ...run,
    pausedAt: null,
    pausedTotalMs: run.pausedTotalMs + Math.max(0, now - run.pausedAt)
  }
}

/** Jump to the start of the next segment (or finish if already on the last). */
export function skipForward(run: Run, now: number): Run {
  const current = snapshot(run, now)
  if (current.done) return run
  return {
    ...run,
    skippedMs: run.skippedMs + current.segmentRemainingMs
  }
}

/** Jump back to the start of the current segment, or the previous one if near the start. */
export function skipBack(run: Run, now: number): Run {
  const current = snapshot(run, now)
  if (run.segments.length === 0) return run

  const nearStart = current.segmentElapsedMs < 1000
  const targetIndex = nearStart ? Math.max(0, current.segmentIndex - 1) : current.segmentIndex
  const elapsedBeforeTarget = run.segments
    .slice(0, targetIndex)
    .reduce((sum, segment) => sum + segment.durationMs, 0)

  const delta = current.elapsedMs - elapsedBeforeTarget
  return {
    ...run,
    skippedMs: run.skippedMs - delta
  }
}
