import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  deleteTimer,
  listTimers,
  putTimer
} from '@/db/repos/timersRepo'
import type { FreeTimer } from '@/engine/types'
import { createId } from '@/utils/id'

export const useTimersStore = defineStore('timers', () => {
  const timers = ref<FreeTimer[]>([])
  const ready = ref(false)

  async function load() {
    timers.value = await listTimers()
    ready.value = true
  }

  async function addTimer(input: {
    name: string
    description?: string
    durationMs: number
    color?: string
  }) {
    const description = input.description?.trim()
    const timer: FreeTimer = {
      id: createId('timer'),
      name: input.name,
      description: description || undefined,
      durationMs: input.durationMs,
      color: input.color,
      createdAt: Date.now()
    }
    await putTimer(timer)
    timers.value = [timer, ...timers.value]
    return timer
  }

  async function updateTimer(
    id: string,
    patch: Partial<Pick<FreeTimer, 'name' | 'description' | 'durationMs' | 'color'>>
  ) {
    const existing = timers.value.find(t => t.id === id)
    if (!existing) return
    const next = { ...existing, ...patch }
    await putTimer(next)
    timers.value = timers.value.map(t => (t.id === id ? next : t))
  }

  async function removeTimer(id: string) {
    await deleteTimer(id)
    timers.value = timers.value.filter(t => t.id !== id)
  }

  return {
    timers,
    ready,
    load,
    addTimer,
    updateTimer,
    removeTimer
  }
})
