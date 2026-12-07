import 'fake-indexeddb/auto'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { getDb, resetDbCache } from '../index'
import { DEFAULT_SETTINGS } from '../schema'
import { deleteRun, listRunsByType, putRun } from './runsRepo'
import { getSettings, saveSettings } from './settingsRepo'
import { clearTasks, listTasks, putTask } from './tasksRepo'
import { deleteTimer, listTimers, putTimer } from './timersRepo'

async function wipeDb() {
  await resetDbCache()
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('handy-timers')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error('delete failed'))
    request.onblocked = () => resolve()
  })
}

describe('repositories', () => {
  beforeEach(async () => {
    await wipeDb()
    await getDb()
  })

  afterEach(async () => {
    await wipeDb()
  })

  it('returns default settings then persists overrides', async () => {
    const initial = await getSettings()
    expect(initial.theme).toBe('system')

    await saveSettings({ ...DEFAULT_SETTINGS, theme: 'dark', soundEnabled: false })
    const saved = await getSettings()
    expect(saved.theme).toBe('dark')
    expect(saved.soundEnabled).toBe(false)
  })

  it('stores and lists free timers', async () => {
    await putTimer({
      id: 't1',
      name: 'Pasta',
      durationMs: 540_000,
      createdAt: 2
    })
    await putTimer({
      id: 't2',
      name: 'Wash',
      durationMs: 1_200_000,
      createdAt: 5
    })

    const timers = await listTimers()
    expect(timers.map(t => t.id)).toEqual(['t2', 't1'])
    await deleteTimer('t1')
    expect(await listTimers()).toHaveLength(1)
  })

  it('indexes runs by source type', async () => {
    await putRun({
      id: 'r1',
      source: { type: 'timer', refId: 't1' },
      segments: [],
      startedAt: 1,
      pausedAt: null,
      pausedTotalMs: 0,
      skippedMs: 0
    })
    await putRun({
      id: 'r2',
      source: { type: 'workout', refId: 'w1' },
      segments: [],
      startedAt: 1,
      pausedAt: null,
      pausedTotalMs: 0,
      skippedMs: 0
    })

    expect(await listRunsByType('timer')).toHaveLength(1)
    await deleteRun('r1')
    expect(await listRunsByType('timer')).toHaveLength(0)
  })

  it('stores tasks with finished ones sorted last', async () => {
    await putTask({
      id: 'a',
      title: 'Done first',
      estimate: 2,
      completedCount: 2,
      done: true,
      createdAt: 1
    })
    await putTask({
      id: 'b',
      title: 'Open later',
      estimate: null,
      completedCount: 0,
      done: false,
      createdAt: 3
    })
    await putTask({
      id: 'c',
      title: 'Open earlier',
      estimate: 4,
      completedCount: 1,
      done: false,
      createdAt: 2
    })

    expect((await listTasks()).map(task => task.id)).toEqual(['c', 'b', 'a'])
    await clearTasks(['a'])
    expect(await listTasks()).toHaveLength(2)
  })
})
