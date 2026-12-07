<script setup lang="ts">
import { computed } from 'vue'

import ListGroup from '@/components/ListGroup.vue'
import ListRow from '@/components/ListRow.vue'
import Sheet from '@/components/Sheet.vue'
import { DEFAULT_POMODORO } from '@/engine/builders'
import { useSettingsStore } from '@/stores/settings'

defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const settings = useSettingsStore()

const presets = [
  { id: 'classic', label: '25 / 5', focus: 25, short: 5, long: 15 },
  { id: 'long', label: '50 / 10', focus: 50, short: 10, long: 20 },
  { id: 'short', label: '15 / 3', focus: 15, short: 3, long: 10 }
] as const

const focusMin = computed({
  get: () => Math.round(settings.pomodoro.focusMs / 60_000),
  set: value => void settings.updatePomodoro({ focusMs: value * 60_000 })
})
const shortMin = computed({
  get: () => Math.round(settings.pomodoro.shortBreakMs / 60_000),
  set: value => void settings.updatePomodoro({ shortBreakMs: value * 60_000 })
})
const longMin = computed({
  get: () => Math.round(settings.pomodoro.longBreakMs / 60_000),
  set: value => void settings.updatePomodoro({ longBreakMs: value * 60_000 })
})
const every = computed({
  get: () => settings.pomodoro.longBreakEvery,
  set: value => void settings.updatePomodoro({ longBreakEvery: value })
})

function applyPreset(preset: (typeof presets)[number]) {
  void settings.updatePomodoro({
    focusMs: preset.focus * 60_000,
    shortBreakMs: preset.short * 60_000,
    longBreakMs: preset.long * 60_000
  })
}

function resetDefaults() {
  void settings.updatePomodoro({ ...DEFAULT_POMODORO })
}
</script>

<template>
  <Sheet :open="open" title="Pomodoro" @close="$emit('close')">
    <ListGroup title="Presets">
      <div class="presets">
        <button
          v-for="preset in presets"
          :key="preset.id"
          type="button"
          class="chip"
          @click="applyPreset(preset)"
        >
          {{ preset.label }}
        </button>
      </div>
    </ListGroup>

    <ListGroup title="Intervals">
      <ListRow label="Focus">
        <label class="field">
          <input v-model.number="focusMin" type="number" min="1" max="120">
          <span>min</span>
        </label>
      </ListRow>
      <ListRow label="Short break">
        <label class="field">
          <input v-model.number="shortMin" type="number" min="1" max="60">
          <span>min</span>
        </label>
      </ListRow>
      <ListRow label="Long break">
        <label class="field">
          <input v-model.number="longMin" type="number" min="1" max="60">
          <span>min</span>
        </label>
      </ListRow>
      <ListRow label="Long break every">
        <label class="field">
          <input v-model.number="every" type="number" min="1" max="12">
          <span>sessions</span>
        </label>
      </ListRow>
    </ListGroup>

    <ListGroup title="Auto-start">
      <ListRow label="Auto-start breaks">
        <input
          type="checkbox"
          :checked="settings.pomodoro.autoStartBreaks"
          @change="
            settings.updatePomodoro({
              autoStartBreaks: ($event.target as HTMLInputElement).checked
            })
          "
        >
      </ListRow>
      <ListRow label="Auto-start focus">
        <input
          type="checkbox"
          :checked="settings.pomodoro.autoStartFocus"
          @change="
            settings.updatePomodoro({
              autoStartFocus: ($event.target as HTMLInputElement).checked
            })
          "
        >
      </ListRow>
    </ListGroup>

    <ListGroup>
      <button type="button" class="reset" @click="resetDefaults">
        Reset to defaults
      </button>
      <button
        type="button"
        class="reset"
        @click="settings.resetCompletedPomodoros()"
      >
        Reset completed count
      </button>
    </ListGroup>
  </Sheet>
</template>

<style scoped>
.presets {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
}

.chip {
  flex: 1;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--fill);
  font-weight: 600;
}

.field {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--label-secondary);
}

.field input {
  width: 64px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--separator);
  background: var(--bg);
  color: var(--label);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.reset {
  width: 100%;
  padding: 14px 16px;
  text-align: left;
  color: var(--red);
  border-bottom: 1px solid var(--separator);
}

.reset:last-child {
  border-bottom: 0;
}
</style>
