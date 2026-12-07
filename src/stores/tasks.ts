import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'

import { clearTasks, listTasks, putTask } from '@/db/repos/tasksRepo'
import type { PomodoroTask } from '@/engine/types'
import { useSettingsStore } from '@/stores/settings'
import { createId } from '@/utils/id'

export const useTasksStore = defineStore('tasks', () => {
  const tasks = shallowRef<PomodoroTask[]>([])
  const ready = ref(false)

  const settings = useSettingsStore()

  const activeTaskId = computed(() => settings.settings.activeTaskId)

  const activeTask = computed(
    () => tasks.value.find(task => task.id === activeTaskId.value) ?? null
  )

  const openTasks = computed(() => tasks.value.filter(task => !task.done))
  const doneTasks = computed(() => tasks.value.filter(task => task.done))

  async function load() {
    tasks.value = await listTasks()
    ready.value = true
  }

  async function persist(task: PomodoroTask) {
    await putTask(task)
    const index = tasks.value.findIndex(item => item.id === task.id)
    if (index === -1) {
      tasks.value = [...tasks.value, task]
    } else {
      const copy = [...tasks.value]
      copy[index] = task
      tasks.value = copy
    }
    tasks.value = [
      ...tasks.value.filter(item => !item.done),
      ...tasks.value.filter(item => item.done)
    ]
  }

  async function addTask(title: string, estimate: number | null = null) {
    const trimmed = title.trim()
    if (!trimmed) return null
    const task: PomodoroTask = {
      id: createId('task'),
      title: trimmed,
      estimate:
        estimate !== null && Number.isInteger(estimate) && estimate > 0
          ? estimate
          : null,
      completedCount: 0,
      done: false,
      createdAt: Date.now()
    }
    await persist(task)
    if (!activeTaskId.value) await setActive(task.id)
    return task
  }

  async function setActive(id: string | null) {
    if (id) {
      const task = tasks.value.find(item => item.id === id)
      if (!task || task.done) return
    }
    await settings.setActiveTaskId(id)
  }

  async function toggleDone(id: string) {
    const task = tasks.value.find(item => item.id === id)
    if (!task) return
    const next = { ...task, done: !task.done }
    await persist(next)
    if (next.done && activeTaskId.value === id) {
      const nextOpen = openTasks.value.find(item => item.id !== id)
      await setActive(nextOpen?.id ?? null)
    } else if (!next.done && !activeTaskId.value) {
      await setActive(id)
    }
  }

  async function recordFocusComplete() {
    const id = activeTaskId.value
    if (!id) return
    const task = tasks.value.find(item => item.id === id)
    if (!task || task.done) return
    const completedCount = task.completedCount + 1
    const done =
      task.estimate !== null && completedCount >= task.estimate ? true : task.done
    await persist({ ...task, completedCount, done })
    if (done) {
      const nextOpen = openTasks.value.find(item => item.id !== id)
      await setActive(nextOpen?.id ?? null)
    }
  }

  async function clearFinished() {
    const ids = doneTasks.value.map(task => task.id)
    if (!ids.length) return
    await clearTasks(ids)
    tasks.value = tasks.value.filter(task => !task.done)
  }

  async function clearAll() {
    const ids = tasks.value.map(task => task.id)
    if (!ids.length) return
    await clearTasks(ids)
    tasks.value = []
    await setActive(null)
  }

  return {
    tasks,
    ready,
    activeTaskId,
    activeTask,
    openTasks,
    doneTasks,
    load,
    addTask,
    setActive,
    toggleDone,
    recordFocusComplete,
    clearFinished,
    clearAll
  }
})
