import { getDb } from '../index'
import { DEFAULT_SETTINGS, SETTINGS_KEY } from '../schema'
import type { AppSettings } from '@/engine/types'

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb()
  const stored = (await db.get('settings', SETTINGS_KEY)) as AppSettings | undefined
  if (!stored) return structuredClone(DEFAULT_SETTINGS)
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    pomodoro: { ...DEFAULT_SETTINGS.pomodoro, ...stored.pomodoro },
    alarm: { ...DEFAULT_SETTINGS.alarm, ...stored.alarm },
    focusSound: { ...DEFAULT_SETTINGS.focusSound, ...stored.focusSound }
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb()
  await db.put('settings', settings, SETTINGS_KEY)
}
