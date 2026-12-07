import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  deleteWorkout,
  getWorkout,
  listWorkouts,
  putWorkout
} from '@/db/repos/workoutsRepo'
import type { Workout, WorkoutBlock, WorkoutStep } from '@/engine/types'
import { createId } from '@/utils/id'

export function emptyStep(kind: WorkoutStep['kind'] = 'work'): WorkoutStep {
  return {
    id: createId('step'),
    name: kind === 'work' ? 'Work' : 'Rest',
    kind,
    durationMs: kind === 'work' ? 40_000 : 20_000
  }
}

export function emptyBlock(): WorkoutBlock {
  return {
    id: createId('block'),
    name: 'Block',
    rounds: 3,
    restBetweenRoundsMs: 30_000,
    steps: [emptyStep('work'), emptyStep('rest')]
  }
}

export function emptyWorkout(name = 'New workout'): Workout {
  return {
    id: createId('workout'),
    name,
    warmupMs: 0,
    cooldownMs: 0,
    blocks: [emptyBlock()],
    updatedAt: Date.now()
  }
}

export const useWorkoutsStore = defineStore('workouts', () => {
  const workouts = ref<Workout[]>([])
  const ready = ref(false)

  async function load() {
    workouts.value = await listWorkouts()
    ready.value = true
  }

  async function save(workout: Workout) {
    const next = { ...workout, updatedAt: Date.now() }
    await putWorkout(next)
    const index = workouts.value.findIndex(w => w.id === next.id)
    if (index === -1) {
      workouts.value = [next, ...workouts.value]
    } else {
      const copy = [...workouts.value]
      copy[index] = next
      workouts.value = copy.sort((a, b) => b.updatedAt - a.updatedAt)
    }
    return next
  }

  async function remove(id: string) {
    await deleteWorkout(id)
    workouts.value = workouts.value.filter(w => w.id !== id)
  }

  async function find(id: string) {
    return workouts.value.find(w => w.id === id) ?? (await getWorkout(id))
  }

  async function create() {
    return save(emptyWorkout())
  }

  async function duplicate(id: string) {
    const original = await find(id)
    if (!original) return
    const copy: Workout = {
      ...structuredClone(original),
      id: createId('workout'),
      name: `${original.name} copy`,
      updatedAt: Date.now()
    }
    return save(copy)
  }

  return {
    workouts,
    ready,
    load,
    save,
    remove,
    find,
    create,
    duplicate
  }
})
