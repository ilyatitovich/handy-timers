<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import CircleButton from '@/components/CircleButton.vue'
import ProgressRing from '@/components/ProgressRing.vue'
import { useRunController } from '@/composables/useRunController'
import { workoutTotalMs } from '@/engine/builders'
import type { Workout } from '@/engine/types'
import { useRunsStore } from '@/stores/runs'
import { useWorkoutsStore } from '@/stores/workouts'
import { formatDuration } from '@/utils/format'

const props = defineProps<{ id: string }>()
const workouts = useWorkoutsStore()
const runs = useRunsStore()
const router = useRouter()

const workout = ref<Workout | null>(null)

onMounted(async () => {
  workout.value = (await workouts.find(props.id)) ?? null
})

const run = computed(
  () => runs.runFor('workout', props.id) ?? runs.runFor('workout')
)
const { snap, startGesture, pause, resume, skip, previous, end, dismiss } =
  useRunController(run)

const ringProgress = computed(() => {
  if (!snap.value?.segment) return 0
  return 1 - snap.value.segmentRemainingMs / snap.value.segment.durationMs
})

const ringColor = computed(() => {
  const kind = snap.value?.segment?.kind
  if (kind === 'rest' || kind === 'cooldown') return 'var(--green)'
  if (kind === 'warmup') return 'var(--blue)'
  return 'var(--accent)'
})

const display = computed(() => {
  if (!snap.value) {
    return formatDuration(workout.value ? workoutTotalMs(workout.value) : 0)
  }
  return formatDuration(snap.value.segmentRemainingMs)
})

async function start() {
  if (!workout.value) return
  await startGesture()
  await runs.startWorkout(workout.value)
}

async function stop() {
  await end()
  await router.push({ name: 'workouts' })
}

async function stopAlarm() {
  await dismiss()
}
</script>

<template>
  <div class="page player">
    <div class="top">
      <button type="button" class="link" @click="router.back()">Close</button>
      <button
        type="button"
        class="link"
        @click="router.push({ name: 'workout-edit', params: { id } })"
      >
        Edit
      </button>
    </div>

    <h1 class="title">{{ workout?.name ?? 'Workout' }}</h1>

    <div class="stage">
      <ProgressRing :progress="ringProgress" :color="ringColor" :size="300" />
      <div class="overlay">
        <p class="kind">{{ snap?.segment?.label ?? 'Ready' }}</p>
        <p class="time time-display">{{ display }}</p>
        <p v-if="snap?.nextSegment" class="next">
          Next · {{ snap.nextSegment.label }}
        </p>
        <p v-else-if="snap && !snap.done" class="next">Last step</p>
      </div>
    </div>

    <p v-if="snap && !snap.done" class="overall">
      {{ formatDuration(snap.remainingMs) }} left ·
      {{ Math.round(snap.progress * 100) }}%
    </p>

    <div class="controls">
      <CircleButton
        v-if="run && !snap?.done"
        label="End"
        variant="cancel"
        @click="stop"
      />
      <CircleButton
        v-else
        label="Prev"
        variant="neutral"
        :disabled="!run || !!snap?.done"
        @click="previous"
      />

      <CircleButton
        v-if="snap?.done"
        label="Stop"
        variant="stop"
        @click="stopAlarm"
      />
      <CircleButton
        v-else-if="!run"
        label="Start"
        variant="start"
        :disabled="!workout"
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
        label="Skip"
        variant="neutral"
        :disabled="!run || !!snap?.done"
        @click="skip"
      />
    </div>
  </div>
</template>

<style scoped>
.player {
  padding-bottom: calc(24px + env(safe-area-inset-bottom));
}

.top {
  display: flex;
  justify-content: space-between;
}

.link {
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
}

.title {
  margin: 12px 0 24px;
  font-size: 28px;
  font-weight: 700;
  text-align: center;
}

.stage {
  position: relative;
  width: 300px;
  height: 300px;
  margin: 0 auto 16px;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
  pointer-events: none;
}

.kind {
  margin: 0;
  color: var(--label-secondary);
  font-size: 15px;
  font-weight: 600;
}

.time {
  margin: 10px 0;
  font-size: 64px;
  font-weight: 300;
  line-height: 1;
}

.next,
.overall {
  margin: 0;
  color: var(--label-secondary);
  font-size: 14px;
  text-align: center;
}

.overall {
  margin-bottom: 28px;
}

.controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 8px;
}
</style>
