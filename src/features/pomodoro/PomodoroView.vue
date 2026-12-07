<script setup lang="ts">
import { computed, ref } from 'vue'

import PomodoroSettingsSheet from './PomodoroSettings.vue'
import TaskPanel from './TaskPanel.vue'
import CircleButton from '@/components/CircleButton.vue'
import ProgressRing from '@/components/ProgressRing.vue'
import { useAlarm } from '@/composables/useAlarm'
import { useNotifications } from '@/composables/useNotifications'
import { useRunController } from '@/composables/useRunController'
import { snapshot } from '@/engine/snapshot'
import { useRunsStore } from '@/stores/runs'
import { useSettingsStore } from '@/stores/settings'
import { useTasksStore } from '@/stores/tasks'
import { formatDuration } from '@/utils/format'

const settings = useSettingsStore()
const runs = useRunsStore()
const tasks = useTasksStore()
const alarm = useAlarm()
const notifications = useNotifications()

const showSettings = ref(false)

const run = computed(() => runs.runFor('pomodoro'))
const { snap, startGesture, pause, resume, skip, end, dismiss } =
  useRunController(run)

const ringProgress = computed(() => {
  if (!snap.value?.segment) return 0
  const total = snap.value.segment.durationMs
  if (!total) return 0
  return 1 - snap.value.segmentRemainingMs / total
})

const ringColor = computed(() => {
  const kind = snap.value?.segment?.kind
  if (kind === 'break') return 'var(--green)'
  return 'var(--accent)'
})

const display = computed(() => {
  if (!snap.value) {
    return formatDuration(settings.pomodoro.focusMs)
  }
  return formatDuration(snap.value.segmentRemainingMs)
})

const statusLabel = computed(() => {
  if (!snap.value) return 'Ready'
  if (snap.value.done) return 'Done'
  if (snap.value.paused) return 'Paused'
  return snap.value.segment?.label ?? 'Focus'
})

async function start() {
  await startGesture()
  await alarm.unlockAudio()
  await notifications.requestPermission()
  await runs.startPomodoro(settings.pomodoro)
}

async function onEnd() {
  if (run.value && snapshot(run.value, Date.now()).segment?.kind === 'focus') {
    /* no-op: only count completed focus via natural finish in a later enhancement */
  }
  await end()
}

async function onStopAlarm() {
  await dismiss()
}
</script>

<template>
  <div class="page pomodoro">
    <div class="top">
      <h1 class="page-title">Pomodoro</h1>
      <button type="button" class="settings-link" @click="showSettings = true">
        Settings
      </button>
    </div>

    <p class="sessions">
      {{ settings.settings.completedPomodoros }} completed today
    </p>

    <div class="stage">
      <ProgressRing :progress="ringProgress" :color="ringColor" />
      <div class="overlay">
        <p class="status">{{ statusLabel }}</p>
        <p class="time time-display">{{ display }}</p>
        <p v-if="tasks.activeTask && !tasks.activeTask.done" class="task-name">
          {{ tasks.activeTask.title }}
        </p>
        <p v-else-if="snap?.nextSegment" class="next">
          Next · {{ snap.nextSegment.label }}
        </p>
      </div>
    </div>

    <div class="controls">
      <CircleButton
        v-if="run && !snap?.done"
        label="Cancel"
        variant="cancel"
        @click="onEnd"
      />
      <span v-else class="spacer" />

      <CircleButton
        v-if="snap?.done"
        label="Stop"
        variant="stop"
        @click="onStopAlarm"
      />
      <CircleButton
        v-else-if="!run"
        label="Start"
        variant="start"
        @click="start"
      />
      <CircleButton
        v-else-if="snap?.paused"
        label="Resume"
        variant="start"
        @click="resume"
      />
      <CircleButton v-else label="Pause" variant="stop" @click="pause" />

      <CircleButton
        v-if="run && !snap?.done"
        label="Skip"
        variant="neutral"
        @click="skip"
      />
      <span v-else class="spacer" />
    </div>

    <TaskPanel />

    <PomodoroSettingsSheet
      :open="showSettings"
      @close="showSettings = false"
    />
  </div>
</template>

<style scoped>
.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.settings-link {
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
}

.sessions {
  margin: -8px 0 24px;
  color: var(--label-secondary);
}

.stage {
  position: relative;
  width: 280px;
  height: 280px;
  margin: 0 auto 36px;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  pointer-events: none;
}

.status {
  margin: 0;
  color: var(--label-secondary);
  font-size: 15px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.time {
  margin: 8px 0;
  font-size: 64px;
  font-weight: 300;
  line-height: 1;
}

.next,
.task-name {
  margin: 0;
  color: var(--label-secondary);
  font-size: 14px;
}

.task-name {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 8px;
}

.spacer {
  width: 88px;
}
</style>
