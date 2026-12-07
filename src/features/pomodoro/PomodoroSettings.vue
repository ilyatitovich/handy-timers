<script setup lang="ts">
import { computed, watch } from 'vue'

import Sheet from '@/components/Sheet.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import { ALARM_SOUNDS, FOCUS_SOUNDS, useAlarm } from '@/composables/useAlarm'
import { DEFAULT_POMODORO } from '@/engine/builders'
import { snapshot } from '@/engine/snapshot'
import type { AlarmSound, FocusSound, PomodoroSettings } from '@/engine/types'
import { useRunsStore } from '@/stores/runs'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const settings = useSettingsStore()
const runs = useRunsStore()
const {
  previewAlarm,
  setFocusAmbient,
  setFocusAmbientVolume,
  stopFocusAmbient
} = useAlarm()

const presets = [
  { id: 'classic', label: '25 / 5', focus: 25, short: 5, long: 15 },
  { id: 'long', label: '50 / 10', focus: 50, short: 10, long: 20 },
  { id: 'short', label: '15 / 3', focus: 15, short: 3, long: 10 }
] as const

function isValid(value: number, max: number) {
  return Number.isInteger(value) && value >= 1 && value <= max
}

function minutesOf(key: 'focusMs' | 'shortBreakMs' | 'longBreakMs', max: number) {
  return computed({
    get: () => Math.round(settings.pomodoro[key] / 60_000),
    set: value => {
      if (isValid(value, max)) void settings.updatePomodoro({ [key]: value * 60_000 })
    }
  })
}

const focusMin = minutesOf('focusMs', 120)
const shortMin = minutesOf('shortBreakMs', 60)
const longMin = minutesOf('longBreakMs', 60)

const every = computed({
  get: () => settings.pomodoro.longBreakEvery,
  set: value => {
    if (isValid(value, 12)) void settings.updatePomodoro({ longBreakEvery: value })
  }
})

function toggleOf(key: 'autoStartBreaks' | 'autoStartFocus') {
  return computed({
    get: () => settings.pomodoro[key],
    set: value => void settings.updatePomodoro({ [key]: value } as Partial<PomodoroSettings>)
  })
}

const autoStartBreaks = toggleOf('autoStartBreaks')
const autoStartFocus = toggleOf('autoStartFocus')

const alarmSound = computed({
  get: () => settings.settings.alarm.sound,
  set: (sound: AlarmSound) => void settings.updateAlarm({ sound })
})

const alarmVolume = computed({
  get: () => settings.settings.alarm.volume,
  set: value => void settings.updateAlarm({ volume: value })
})

const alarmRepeat = computed({
  get: () => settings.settings.alarm.repeat,
  set: value => {
    if (isValid(value, 10)) void settings.updateAlarm({ repeat: value })
  }
})

const focusSound = computed(() => settings.settings.focusSound.sound)

const focusVolume = computed({
  get: () => settings.settings.focusSound.volume,
  set: value => void settings.updateFocusSound({ volume: value })
})

function onAlarmSoundChange(event: Event) {
  const sound = (event.target as HTMLSelectElement).value as AlarmSound
  void settings.updateAlarm({ sound })
  void previewAlarm({ sound })
}

function onAlarmVolumeChange() {
  void previewAlarm({ volume: alarmVolume.value })
}

function onFocusSoundChange(event: Event) {
  const sound = (event.target as HTMLSelectElement).value as FocusSound
  void settings.updateFocusSound({ sound })
  void setFocusAmbient(sound, focusVolume.value)
}

function onFocusVolumeInput() {
  setFocusAmbientVolume(focusVolume.value)
}

function onFocusVolumeChange() {
  if (focusSound.value === 'none') return
  void setFocusAmbient(focusSound.value, focusVolume.value)
}

watch(
  () => props.open,
  open => {
    if (open) return
    const run = runs.activeRunFor('pomodoro')
    const snap = run ? snapshot(run, Date.now()) : null
    const keepPlaying =
      !!snap &&
      !snap.done &&
      !snap.paused &&
      snap.segment?.kind === 'focus' &&
      settings.settings.soundEnabled &&
      settings.settings.focusSound.sound !== 'none'
    if (keepPlaying) {
      void setFocusAmbient(
        settings.settings.focusSound.sound,
        settings.settings.focusSound.volume
      )
      return
    }
    stopFocusAmbient()
  }
)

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
  <Sheet
    :open="open"
    title="Settings"
    variant="modal"
    @close="$emit('close')"
  >
    <section class="section">
      <h3 class="heading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        Timer
      </h3>

      <p class="label">Time (minutes)</p>
      <div class="times">
        <label>
          <span>Pomodoro</span>
          <input v-model.number="focusMin" type="number" min="1" max="120">
        </label>
        <label>
          <span>Short Break</span>
          <input v-model.number="shortMin" type="number" min="1" max="60">
        </label>
        <label>
          <span>Long Break</span>
          <input v-model.number="longMin" type="number" min="1" max="60">
        </label>
      </div>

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

      <div class="row">
        <span class="label">Auto Start Breaks</span>
        <ToggleSwitch v-model="autoStartBreaks" label="Auto Start Breaks" />
      </div>
      <div class="row">
        <span class="label">Auto Start Pomodoros</span>
        <ToggleSwitch v-model="autoStartFocus" label="Auto Start Pomodoros" />
      </div>
      <label class="row">
        <span class="label">Long Break interval</span>
        <input
          v-model.number="every"
          class="small"
          type="number"
          min="1"
          max="12"
        >
      </label>
    </section>

    <section class="section">
      <h3 class="heading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9H4z" />
          <path d="M16 9a4 4 0 0 1 0 6" />
        </svg>
        Sound
      </h3>

      <label class="row">
        <span class="label">Alarm Sound</span>
        <select
          class="select"
          :value="alarmSound"
          @change="onAlarmSoundChange"
        >
          <option v-for="sound in ALARM_SOUNDS" :key="sound.id" :value="sound.id">
            {{ sound.label }}
          </option>
        </select>
      </label>
      <div class="row end">
        <span class="hint">{{ alarmVolume }}</span>
        <input
          v-model.number="alarmVolume"
          class="slider"
          type="range"
          min="0"
          max="100"
          step="5"
          aria-label="Alarm volume"
          @change="onAlarmVolumeChange"
        >
      </div>
      <label class="row end">
        <span class="hint">repeat</span>
        <input
          v-model.number="alarmRepeat"
          class="small"
          type="number"
          min="1"
          max="10"
        >
      </label>

      <label class="row focus-sound">
        <span class="label">Focus Sound</span>
        <select
          class="select"
          :value="focusSound"
          @change="onFocusSoundChange"
        >
          <option v-for="sound in FOCUS_SOUNDS" :key="sound.id" :value="sound.id">
            {{ sound.label }}
          </option>
        </select>
      </label>
      <div class="row end">
        <span class="hint">{{ focusVolume }}</span>
        <input
          v-model.number="focusVolume"
          class="slider"
          type="range"
          min="0"
          max="100"
          step="5"
          aria-label="Focus volume"
          @input="onFocusVolumeInput"
          @change="onFocusVolumeChange"
        >
      </div>
    </section>

    <section class="section resets">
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
    </section>
  </Sheet>
</template>

<style scoped>
.section {
  padding: 20px 0;
  border-bottom: 1px solid var(--separator);
}

.section:last-child {
  border-bottom: 0;
}

.heading {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 16px;
  color: var(--label-secondary);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.heading svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.label {
  margin: 0;
  font-weight: 600;
}

.times {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 10px;
}

.times label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--label-secondary);
  font-size: 13px;
}

input[type='number'],
.select {
  width: 100%;
  padding: 10px;
  border: 0;
  border-radius: 6px;
  background: var(--fill);
  color: var(--label);
  font-variant-numeric: tabular-nums;
}

input.small {
  width: 64px;
}

.select {
  width: auto;
  min-width: 112px;
  cursor: pointer;
}

.presets {
  display: flex;
  gap: 8px;
  margin: 14px 0 6px;
}

.chip {
  flex: 1;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--fill);
  color: var(--label-secondary);
  font-size: 14px;
  font-weight: 600;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
}

.row.end {
  justify-content: flex-end;
}

.focus-sound {
  margin-top: 28px;
}

.hint {
  color: var(--label-secondary);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

.slider {
  width: 112px;
  accent-color: var(--label-secondary);
}

.resets {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.reset {
  color: var(--red);
}
</style>
