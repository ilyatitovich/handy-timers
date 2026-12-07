import { computed, onMounted, onUnmounted, watch } from 'vue'

import type { ThemePreference } from '@/engine/types'
import { useSettingsStore } from '@/stores/settings'

function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(resolved: 'light' | 'dark') {
  document.documentElement.dataset.theme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', resolved === 'dark' ? '#000000' : '#F2F2F7')
}

export function useTheme() {
  const settings = useSettingsStore()
  const resolved = computed(() => resolveTheme(settings.theme))

  let media: MediaQueryList | null = null

  function onSystemChange() {
    if (settings.theme === 'system') applyTheme(resolveTheme('system'))
  }

  onMounted(() => {
    applyTheme(resolved.value)
    media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', onSystemChange)
  })

  onUnmounted(() => {
    media?.removeEventListener('change', onSystemChange)
  })

  watch(resolved, value => applyTheme(value), { immediate: true })

  return {
    preference: computed(() => settings.theme),
    resolved,
    setTheme: (preference: ThemePreference) => settings.setTheme(preference)
  }
}
