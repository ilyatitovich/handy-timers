<script setup lang="ts">
import { computed } from 'vue'

import CircleButton from '@/components/CircleButton.vue'
import { useRunController } from '@/composables/useRunController'
import type { FreeTimer } from '@/engine/types'
import { useRunsStore } from '@/stores/runs'
import { formatDuration } from '@/utils/format'

const props = defineProps<{ timer: FreeTimer }>()
const emit = defineEmits<{ delete: [] }>()

const runs = useRunsStore()
const run = computed(() => runs.activeRunFor('timer', props.timer.id))
const { snap, startGesture, pause, resume, end } = useRunController(run)

const remaining = computed(() => {
  if (snap.value && !snap.value.done) return snap.value.segmentRemainingMs
  return props.timer.durationMs
})

async function start() {
  await startGesture()
  await runs.startTimer(props.timer)
}
</script>

<template>
  <article class="row">
    <div class="info">
      <h3>{{ timer.name }}</h3>
      <p v-if="timer.description" class="description">{{ timer.description }}</p>
      <p class="time time-display">{{ formatDuration(remaining) }}</p>
    </div>
    <div class="actions">
      <CircleButton
        v-if="!run || snap?.done"
        label="Start"
        variant="start"
        @click="start"
      />
      <template v-else>
        <CircleButton
          v-if="snap?.paused"
          label="Resume"
          variant="start"
          @click="resume"
        />
        <CircleButton v-else label="Pause" variant="stop" @click="pause" />
        <CircleButton label="Cancel" variant="cancel" @click="end" />
      </template>
      <button
        v-if="!run || snap?.done"
        type="button"
        class="delete"
        @click="emit('delete')"
      >
        Delete
      </button>
    </div>
  </article>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--separator);
}

.row:last-child {
  border-bottom: 0;
}

.info h3 {
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 600;
}

.description {
  margin: 0 0 6px;
  color: var(--label-secondary);
  font-size: 13px;
  line-height: 1.3;
}

.time {
  margin: 0;
  font-size: 34px;
  font-weight: 300;
  color: var(--accent);
}

.actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.actions :deep(.circle-btn) {
  width: 64px;
  height: 64px;
}

.actions :deep(.label) {
  font-size: 13px;
}

.delete {
  color: var(--red);
  font-size: 13px;
}
</style>
