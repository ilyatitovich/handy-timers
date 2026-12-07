export type SegmentKind = 'focus' | 'break' | 'work' | 'rest' | 'timer' | 'warmup' | 'cooldown'

export interface Segment {
  id: string
  label: string
  kind: SegmentKind
  durationMs: number
}

export type RunSourceType = 'pomodoro' | 'timer' | 'workout'

export interface RunSource {
  type: RunSourceType
  refId: string
}

export interface Run {
  id: string
  source: RunSource
  segments: Segment[]
  startedAt: number
  pausedAt: number | null
  pausedTotalMs: number
  /** Extra elapsed time applied when skipping forward through segments. */
  skippedMs: number
  completedSessions?: number
}

export interface RunSnapshot {
  elapsedMs: number
  totalMs: number
  remainingMs: number
  segmentIndex: number
  segment: Segment | null
  segmentElapsedMs: number
  segmentRemainingMs: number
  nextSegment: Segment | null
  done: boolean
  paused: boolean
  progress: number
}

export interface PomodoroSettings {
  focusMs: number
  shortBreakMs: number
  longBreakMs: number
  longBreakEvery: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
  sessionsToBuild: number
}

export interface FreeTimer {
  id: string
  name: string
  /** Optional note shown under the title. */
  description?: string
  durationMs: number
  color?: string
  createdAt: number
}

export interface WorkoutStep {
  id: string
  name: string
  kind: 'work' | 'rest'
  durationMs: number
}

export interface WorkoutBlock {
  id: string
  name: string
  rounds: number
  restBetweenRoundsMs: number
  steps: WorkoutStep[]
}

export interface Workout {
  id: string
  name: string
  warmupMs: number
  cooldownMs: number
  blocks: WorkoutBlock[]
  updatedAt: number
}

export interface PomodoroTask {
  id: string
  title: string
  /** Optional planned focus sessions for this task. */
  estimate: number | null
  /** Focus sessions completed while this task was active. */
  completedCount: number
  done: boolean
  createdAt: number
}

export type ThemePreference = 'system' | 'light' | 'dark'

export type AlarmSound = 'chime' | 'bell' | 'digital' | 'kitchen'

export interface AlarmSettings {
  sound: AlarmSound
  /** 0–100 */
  volume: number
  repeat: number
}

export type FocusSound = 'none' | 'white' | 'rain' | 'brown' | 'ticking'

export interface FocusSoundSettings {
  sound: FocusSound
  /** 0–100 */
  volume: number
}

export interface AppSettings {
  theme: ThemePreference
  soundEnabled: boolean
  vibrateEnabled: boolean
  pomodoro: PomodoroSettings
  alarm: AlarmSettings
  focusSound: FocusSoundSettings
  completedPomodoros: number
  activeTaskId: string | null
}
