import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { getSettings, saveSettings } from '@/db/repos/settingsRepo'
import { DEFAULT_SETTINGS } from '@/db/schema'
import type {
  AlarmSettings,
  AppSettings,
  FocusSoundSettings,
  PomodoroSettings,
  ThemePreference
} from '@/engine/types'

const THEME_STORAGE_KEY = 'handy-timers-theme'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>(structuredClone(DEFAULT_SETTINGS))
  const ready = ref(false)

  const theme = computed(() => settings.value.theme)
  const pomodoro = computed(() => settings.value.pomodoro)

  async function load() {
    settings.value = await getSettings()
    syncThemeStorage(settings.value.theme)
    ready.value = true
  }

  async function persist() {
    await saveSettings(settings.value)
  }

  function syncThemeStorage(preference: ThemePreference) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
      /* ignore quota / private mode */
    }
  }

  async function setTheme(preference: ThemePreference) {
    settings.value.theme = preference
    syncThemeStorage(preference)
    await persist()
  }

  async function setSoundEnabled(enabled: boolean) {
    settings.value.soundEnabled = enabled
    await persist()
  }

  async function setVibrateEnabled(enabled: boolean) {
    settings.value.vibrateEnabled = enabled
    await persist()
  }

  async function updatePomodoro(partial: Partial<PomodoroSettings>) {
    settings.value.pomodoro = { ...settings.value.pomodoro, ...partial }
    await persist()
  }

  async function updateAlarm(partial: Partial<AlarmSettings>) {
    settings.value.alarm = { ...settings.value.alarm, ...partial }
    await persist()
  }

  async function updateFocusSound(partial: Partial<FocusSoundSettings>) {
    settings.value.focusSound = { ...settings.value.focusSound, ...partial }
    await persist()
  }

  async function incrementCompletedPomodoros(by = 1) {
    settings.value.completedPomodoros += by
    await persist()
  }

  async function resetCompletedPomodoros() {
    settings.value.completedPomodoros = 0
    await persist()
  }

  async function setActiveTaskId(id: string | null) {
    settings.value.activeTaskId = id
    await persist()
  }

  return {
    settings,
    ready,
    theme,
    pomodoro,
    load,
    setTheme,
    setSoundEnabled,
    setVibrateEnabled,
    updatePomodoro,
    updateAlarm,
    updateFocusSound,
    incrementCompletedPomodoros,
    resetCompletedPomodoros,
    setActiveTaskId
  }
})
