<script setup lang="ts">
import { computed } from 'vue'

import ListGroup from '@/components/ListGroup.vue'
import ListRow from '@/components/ListRow.vue'
import { useNotifications } from '@/composables/useNotifications'
import { useTheme } from '@/composables/useTheme'
import type { ThemePreference } from '@/engine/types'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const { preference, setTheme } = useTheme()
const notifications = useNotifications()

const themes: { id: ThemePreference; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' }
]

const permissionLabel = computed(() => {
  switch (notifications.permission.value) {
    case 'granted':
      return 'Allowed'
    case 'denied':
      return 'Blocked'
    default:
      return 'Not asked'
  }
})
</script>

<template>
  <div class="page">
    <h1 class="page-title">Settings</h1>

    <ListGroup title="Appearance">
      <div class="segmented">
        <button
          v-for="theme in themes"
          :key="theme.id"
          type="button"
          :class="{ active: preference === theme.id }"
          @click="setTheme(theme.id)"
        >
          {{ theme.label }}
        </button>
      </div>
    </ListGroup>

    <ListGroup title="Alerts">
      <ListRow label="Sound">
        <input
          type="checkbox"
          :checked="settings.settings.soundEnabled"
          @change="
            settings.setSoundEnabled(($event.target as HTMLInputElement).checked)
          "
        >
      </ListRow>
      <ListRow label="Vibration">
        <input
          type="checkbox"
          :checked="settings.settings.vibrateEnabled"
          @change="
            settings.setVibrateEnabled(
              ($event.target as HTMLInputElement).checked
            )
          "
        >
      </ListRow>
      <ListRow label="Notifications" :detail="permissionLabel">
        <button
          type="button"
          class="link"
          @click="notifications.requestPermission()"
        >
          Request
        </button>
      </ListRow>
    </ListGroup>

    <ListGroup
      title="About background timers"
      footer="On iPhone, a home-screen PWA can only alert you while JavaScript is running. Keep the screen awake during workouts, or leave the app open. Android and desktop can show system notifications more reliably."
    >
      <ListRow label="Local-first" detail="IndexedDB" />
      <ListRow label="Offline" detail="Installable PWA" />
    </ListGroup>
  </div>
</template>

<style scoped>
.segmented {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 8px;
}

.segmented button {
  padding: 10px 8px;
  border-radius: 9px;
  background: transparent;
  color: var(--label);
  font-weight: 500;
}

.segmented button.active {
  background: var(--fill-opaque);
}

.link {
  color: var(--accent);
  font-weight: 500;
}

input[type='checkbox'] {
  width: 22px;
  height: 22px;
  accent-color: var(--accent);
}
</style>
