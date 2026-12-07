<script setup lang="ts">
import { computed, ref } from 'vue'

import TimerRow from './TimerRow.vue'
import CircleButton from '@/components/CircleButton.vue'
import ListGroup from '@/components/ListGroup.vue'
import Sheet from '@/components/Sheet.vue'
import WheelPicker from '@/components/WheelPicker.vue'
import { useAlarm } from '@/composables/useAlarm'
import { useNotifications } from '@/composables/useNotifications'
import { useRunsStore } from '@/stores/runs'
import { useTimersStore } from '@/stores/timers'
import { msFromParts, partsFromMs } from '@/utils/format'

const timers = useTimersStore()
const runs = useRunsStore()
const alarm = useAlarm()
const notifications = useNotifications()

const hours = ref(0)
const minutes = ref(5)
const seconds = ref(0)
const name = ref('')
const showSave = ref(false)

const durationMs = computed(() =>
  msFromParts(hours.value, minutes.value, seconds.value)
)

const canStart = computed(() => durationMs.value > 0)

function onPickerChange(value: {
  hours: number
  minutes: number
  seconds: number
}) {
  hours.value = value.hours
  minutes.value = value.minutes
  seconds.value = value.seconds
}

async function startQuick() {
  if (!canStart.value) return
  await alarm.unlockAudio()
  await notifications.requestPermission()
  const timer = await timers.addTimer({
    name: name.value.trim() || formatQuickName(),
    durationMs: durationMs.value
  })
  await runs.startTimer(timer)
  name.value = ''
}

function formatQuickName() {
  const p = partsFromMs(durationMs.value)
  if (p.hours) return `${p.hours}h ${p.minutes}m`
  if (p.minutes) return `${p.minutes} min`
  return `${p.seconds} sec`
}

async function savePreset() {
  if (!canStart.value) return
  await timers.addTimer({
    name: name.value.trim() || formatQuickName(),
    durationMs: durationMs.value
  })
  showSave.value = false
  name.value = ''
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">Timers</h1>

    <WheelPicker
      :hours="hours"
      :minutes="minutes"
      :seconds="seconds"
      @change="onPickerChange"
    />

    <div class="quick-actions">
      <button type="button" class="link" @click="showSave = true">
        Save
      </button>
      <CircleButton
        label="Start"
        variant="start"
        :disabled="!canStart"
        @click="startQuick"
      />
      <span class="ghost" />
    </div>

    <ListGroup
      v-if="timers.timers.length"
      title="Saved"
      footer="Multiple timers can run at the same time."
    >
      <TimerRow
        v-for="timer in timers.timers"
        :key="timer.id"
        :timer="timer"
        @delete="timers.removeTimer(timer.id)"
      />
    </ListGroup>

    <Sheet :open="showSave" title="Save timer" @close="showSave = false">
      <label class="name-field">
        <span>Name</span>
        <input
          v-model="name"
          type="text"
          placeholder="Pasta, laundry…"
          maxlength="40"
        >
      </label>
      <button
        type="button"
        class="primary"
        :disabled="!canStart"
        @click="savePreset"
      >
        Save preset
      </button>
    </Sheet>
  </div>
</template>

<style scoped>
.quick-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 24px 0 32px;
  padding: 0 8px;
}

.link,
.ghost {
  width: 72px;
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
}

.ghost {
  visibility: hidden;
}

.name-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
  color: var(--label-secondary);
  font-size: 13px;
}

.name-field input {
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--separator);
  background: var(--surface);
  color: var(--label);
  font-size: 17px;
}

.primary {
  width: 100%;
  padding: 14px;
  border-radius: 12px;
  background: var(--accent);
  color: #000;
  font-weight: 600;
}

.primary:disabled {
  opacity: 0.4;
}
</style>
