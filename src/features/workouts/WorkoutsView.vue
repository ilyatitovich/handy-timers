<script setup lang="ts">
import { useRouter } from 'vue-router'

import ListGroup from '@/components/ListGroup.vue'
import { workoutTotalMs } from '@/engine/builders'
import { useWorkoutsStore } from '@/stores/workouts'
import { formatDuration } from '@/utils/format'

const workouts = useWorkoutsStore()
const router = useRouter()

async function create() {
  const workout = await workouts.create()
  await router.push({ name: 'workout-edit', params: { id: workout.id } })
}
</script>

<template>
  <div class="page">
    <div class="top">
      <h1 class="page-title">Workouts</h1>
      <button type="button" class="add" @click="create">Add</button>
    </div>

    <ListGroup v-if="!workouts.workouts.length" footer="Create a workout with work and rest steps, then hit Start.">
      <p class="empty">No workouts yet</p>
    </ListGroup>

    <ListGroup v-else title="Yours">
      <TransitionGroup name="list" tag="div" class="list-group-anim">
        <article
          v-for="workout in workouts.workouts"
          :key="workout.id"
          class="card-row"
        >
          <button
            type="button"
            class="main"
            @click="router.push({ name: 'workout-play', params: { id: workout.id } })"
          >
            <span class="name">{{ workout.name }}</span>
            <span class="meta">
              {{ workout.blocks.length }} blocks ·
              {{ formatDuration(workoutTotalMs(workout)) }}
            </span>
          </button>
          <div class="side">
            <button
              type="button"
              class="link"
              @click="router.push({ name: 'workout-edit', params: { id: workout.id } })"
            >
              Edit
            </button>
            <button
              type="button"
              class="danger"
              @click="workouts.remove(workout.id)"
            >
              Delete
            </button>
          </div>
        </article>
      </TransitionGroup>
    </ListGroup>
  </div>
</template>

<style scoped>
.top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.add,
.link {
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
}

.empty {
  margin: 0;
  padding: 24px 16px;
  color: var(--label-secondary);
  text-align: center;
}

.card-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--separator);
}

.card-row:last-child {
  border-bottom: 0;
}

.main {
  flex: 1;
  text-align: left;
  min-width: 0;
}

.name {
  display: block;
  font-size: 17px;
  font-weight: 600;
}

.meta {
  display: block;
  margin-top: 4px;
  color: var(--label-secondary);
  font-size: 13px;
}

.side {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.danger {
  color: var(--red);
  font-size: 13px;
}
</style>
