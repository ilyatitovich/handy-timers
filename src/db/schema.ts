import type { DBSchema } from 'idb'

import type {
  AppSettings,
  FreeTimer,
  PomodoroTask,
  Run,
  Workout
} from '@/engine/types'

export interface HandyTimersDB extends DBSchema {
  settings: {
    key: string
    value: unknown
  }
  timers: {
    key: string
    value: FreeTimer
  }
  workouts: {
    key: string
    value: Workout
  }
  runs: {
    key: string
    value: Run
    indexes: { 'by-source-type': string }
  }
  tasks: {
    key: string
    value: PomodoroTask
  }
}

export const DB_NAME = 'handy-timers'
export const DB_VERSION = 2

export const SETTINGS_KEY = 'app'

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  soundEnabled: true,
  vibrateEnabled: true,
  completedPomodoros: 0,
  pomodoro: {
    focusMs: 25 * 60 * 1000,
    shortBreakMs: 5 * 60 * 1000,
    longBreakMs: 15 * 60 * 1000,
    longBreakEvery: 4,
    autoStartBreaks: true,
    autoStartFocus: false,
    sessionsToBuild: 8
  },
  alarm: {
    sound: 'chime',
    volume: 50,
    repeat: 1
  },
  focusSound: {
    sound: 'none',
    volume: 50
  },
  activeTaskId: null
}
