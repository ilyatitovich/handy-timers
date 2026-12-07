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

    <ListGroup
      v-if="timers.timers.length"
      title="Saved"
      footer="Multiple timers can run at the same time."
    >
      <TransitionGroup name="list" tag="div" class="list-group-anim">
        <TimerRow
          v-for="timer in timers.timers"
          :key="timer.id"
          :timer="timer"
          @delete="timers.removeTimer(timer.id)"
        />
      </TransitionGroup>
    </ListGroup>

    <button type="button" class="add" @click="openAdd">
      <span class="plus" aria-hidden="true">+</span>
      Add Timer
    </button>

    <Sheet :open="showAdd" title="New Timer" @close="closeAdd">
      <template #header="{ titleId, requestClose }">
        <div class="nav">
          <button type="button" class="nav-btn" @click="requestClose()">
            Cancel
          </button>
          <h2 :id="titleId" class="nav-title">New Timer</h2>
          <button
            type="button"
            class="nav-btn accent"
            :disabled="!canSave"
            @click="saveTimer"
          >
            Save
          </button>
        </div>
      </template>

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
            enterkeyhint="next"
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
            enterkeyhint="done"
          >
        </label>
      </ListGroup>

      <ListGroup title="Duration">
        <div class="picker-wrap">
          <WheelPicker
            :hours="hours"
            :minutes="minutes"
            :seconds="seconds"
            @change="onPickerChange"
          />
        </div>
      </ListGroup>
    </Sheet>
  </div>
</template>

<style scoped>
.add {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 12px;
  padding: 18px 12px;
  border: 1.5px dashed var(--separator);
  border-radius: 10px;
  color: var(--label-secondary);
  font-size: 16px;
  font-weight: 600;
}

.plus {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  font-size: 16px;
  line-height: 1;
}

.nav {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  width: 100%;
  gap: 8px;
}

.nav-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  text-align: center;
}

.nav-btn {
  font-size: 17px;
  font-weight: 400;
  color: var(--accent);
}

.nav-btn:first-child {
  justify-self: start;
}

.nav-btn:last-child {
  justify-self: end;
  font-weight: 600;
}

.nav-btn:disabled {
  color: var(--label-tertiary);
}

.field {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 11px 16px;
}

.field:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--separator);
}

.field-label {
  flex: 0 0 auto;
  min-width: 6.75rem;
  color: var(--label);
  font-size: 17px;
}

.field input {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  outline: none;
  box-shadow: none;
  background: transparent;
  color: var(--label);
  font-size: 17px;
  text-align: right;
}

.field input::placeholder {
  color: var(--label-tertiary);
}

.picker-wrap {
  margin: -1px;
}

.picker-wrap :deep(.picker) {
  border-radius: 0;
  background: transparent;
}
</style>
