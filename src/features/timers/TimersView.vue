<script setup lang="ts">
import { computed, ref } from 'vue'

import TimerRow from './TimerRow.vue'
import ListGroup from '@/components/ListGroup.vue'
import Sheet from '@/components/Sheet.vue'
import WheelPicker from '@/components/WheelPicker.vue'
import { useTimersStore } from '@/stores/timers'
import { msFromParts } from '@/utils/format'

const timers = useTimersStore()

const showAdd = ref(false)
const hours = ref(0)
const minutes = ref(5)
const seconds = ref(0)
const title = ref('')
const description = ref('')

const durationMs = computed(() =>
  msFromParts(hours.value, minutes.value, seconds.value)
)

const canSave = computed(
  () => durationMs.value > 0 && title.value.trim().length > 0
)

function resetDraft() {
  hours.value = 0
  minutes.value = 5
  seconds.value = 0
  title.value = ''
  description.value = ''
}

function openAdd() {
  resetDraft()
  showAdd.value = true
}

function closeAdd() {
  showAdd.value = false
  resetDraft()
}

function onPickerChange(value: {
  hours: number
  minutes: number
  seconds: number
}) {
  hours.value = value.hours
  minutes.value = value.minutes
  seconds.value = value.seconds
}

async function saveTimer() {
  if (!canSave.value) return
  await timers.addTimer({
    name: title.value.trim(),
    description: description.value.trim() || undefined,
    durationMs: durationMs.value
  })
  closeAdd()
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">Timers</h1>

    <ListGroup>
      <button type="button" class="add-row" @click="openAdd">
        Add timer
      </button>
    </ListGroup>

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

    <Sheet :open="showAdd" title="New Timer" @close="closeAdd">
      <ListGroup>
        <label class="field">
          <span class="field-label">Title</span>
          <input
            v-model="title"
            type="text"
            placeholder="Pasta, laundry…"
            maxlength="40"
            autofocus
            autocomplete="off"
          >
        </label>
        <label class="field">
          <span class="field-label">Description</span>
          <input
            v-model="description"
            type="text"
            placeholder="Optional"
            maxlength="120"
            autocomplete="off"
          >
        </label>
      </ListGroup>

      <WheelPicker
        :hours="hours"
        :minutes="minutes"
        :seconds="seconds"
        @change="onPickerChange"
      />

      <button
        type="button"
        class="save"
        :disabled="!canSave"
        @click="saveTimer"
      >
        Save
      </button>
    </Sheet>
  </div>
</template>

<style scoped>
.add-row {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 48px;
  padding: 10px 16px;
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
  text-align: left;
}

.add-row:active {
  background: var(--fill);
}

.field {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--separator);
}

.field:last-child {
  border-bottom: 0;
}

.field-label {
  flex: 0 0 auto;
  width: 6.5rem;
  font-size: 17px;
}

.field input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--label);
  font-size: 17px;
  text-align: right;
}

.field input::placeholder {
  color: var(--label-tertiary);
}

.save {
  display: block;
  width: 100%;
  margin-top: 24px;
  padding: 14px;
  border-radius: 12px;
  background: var(--accent);
  color: #000;
  font-size: 17px;
  font-weight: 600;
}

.save:disabled {
  opacity: 0.4;
}
</style>
