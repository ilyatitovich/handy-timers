<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

import Sheet from '@/components/Sheet.vue'
import type { PomodoroTask } from '@/engine/types'
import { useTasksStore } from '@/stores/tasks'

const tasks = useTasksStore()

const showAdd = ref(false)
const showMenu = ref(false)
const title = ref('')
const estimate = ref<number | null>(null)
const titleInput = ref<HTMLInputElement | null>(null)
const menuBtn = ref<HTMLButtonElement | null>(null)
const menuStyle = ref<Record<string, string>>({})

const canSave = computed(() => title.value.trim().length > 0)

function placeMenu() {
  const btn = menuBtn.value
  if (!btn) return
  const rect = btn.getBoundingClientRect()
  const gap = 6
  const menuWidth = 180
  const estimatedHeight = 140
  const openUp = rect.bottom + gap + estimatedHeight > window.innerHeight - 8
  const left = Math.min(
    Math.max(8, rect.right - menuWidth),
    window.innerWidth - menuWidth - 8
  )
  menuStyle.value = openUp
    ? {
        top: 'auto',
        bottom: `${window.innerHeight - rect.top + gap}px`,
        left: `${left}px`,
        right: 'auto'
      }
    : {
        top: `${rect.bottom + gap}px`,
        bottom: 'auto',
        left: `${left}px`,
        right: 'auto'
      }
}

function openMenu() {
  showMenu.value = true
  void nextTick(placeMenu)
}

function closeMenu() {
  showMenu.value = false
}

async function openAdd() {
  closeMenu()
  title.value = ''
  estimate.value = null
  showAdd.value = true
  await nextTick()
  titleInput.value?.focus()
}

function onViewportChange() {
  if (showMenu.value) placeMenu()
}

window.addEventListener('resize', onViewportChange)
window.addEventListener('scroll', onViewportChange, true)

onBeforeUnmount(() => {
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
})

async function saveTask() {
  if (!canSave.value) return
  const est =
    typeof estimate.value === 'number' &&
    Number.isInteger(estimate.value) &&
    estimate.value > 0
      ? estimate.value
      : null
  await tasks.addTask(title.value, est)
  showAdd.value = false
}

function progressLabel(task: PomodoroTask) {
  if (task.estimate === null) {
    return task.completedCount > 0 ? String(task.completedCount) : ''
  }
  return `${task.completedCount}/${task.estimate}`
}
</script>

<template>
  <section class="tasks">
    <header class="header">
      <h2>Tasks</h2>
      <button
        ref="menuBtn"
        type="button"
        class="menu-btn"
        aria-label="Task options"
        :aria-expanded="showMenu"
        @click="showMenu ? closeMenu() : openMenu()"
      >
        <span aria-hidden="true">⋮</span>
      </button>
    </header>

    <ul v-if="tasks.tasks.length" class="list">
      <li
        v-for="task in tasks.tasks"
        :key="task.id"
        class="item"
        :class="{
          active: task.id === tasks.activeTaskId,
          done: task.done
        }"
      >
        <button
          type="button"
          class="check"
          :aria-label="task.done ? 'Mark incomplete' : 'Mark complete'"
          :aria-pressed="task.done"
          @click="tasks.toggleDone(task.id)"
        >
          <span class="box" :class="{ checked: task.done }" />
        </button>
        <button
          type="button"
          class="select"
          :disabled="task.done"
          @click="tasks.setActive(task.id)"
        >
          <span class="title">{{ task.title }}</span>
          <span v-if="progressLabel(task)" class="progress">
            {{ progressLabel(task) }}
          </span>
        </button>
      </li>
    </ul>

    <button type="button" class="add" @click="openAdd">
      <span class="plus" aria-hidden="true">+</span>
      Add Task
    </button>

    <Teleport to="body">
      <div
        v-if="showMenu"
        class="menu-layer"
      >
        <div class="scrim" aria-hidden="true" @click="closeMenu" />
        <div class="menu" role="menu" :style="menuStyle">
          <button type="button" role="menuitem" @click="openAdd">
            Add Task
          </button>
          <button
            type="button"
            role="menuitem"
            :disabled="!tasks.doneTasks.length"
            @click="tasks.clearFinished(); closeMenu()"
          >
            Clear finished
          </button>
          <button
            type="button"
            role="menuitem"
            class="danger"
            :disabled="!tasks.tasks.length"
            @click="tasks.clearAll(); closeMenu()"
          >
            Clear all tasks
          </button>
        </div>
      </div>
    </Teleport>

    <Sheet :open="showAdd" title="Add Task" @close="showAdd = false">
      <label class="field">
        <span>What are you working on?</span>
        <input
          ref="titleInput"
          v-model="title"
          type="text"
          maxlength="80"
          placeholder="Write a blog post"
          @keydown.enter.prevent="saveTask"
        >
      </label>
      <label class="field">
        <span>Est. pomodoros (optional)</span>
        <input
          v-model.number="estimate"
          type="number"
          min="1"
          max="20"
          placeholder="—"
        >
      </label>
      <button
        type="button"
        class="primary"
        :disabled="!canSave"
        @click="saveTask"
      >
        Save
      </button>
    </Sheet>
  </section>
</template>

<style scoped>
.tasks {
  position: relative;
  margin-top: 36px;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--separator);
}

.header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.menu-btn {
  width: 32px;
  height: 28px;
  border-radius: 6px;
  background: var(--fill);
  color: var(--label);
  font-size: 18px;
  line-height: 1;
}

.menu-layer {
  position: fixed;
  inset: 0;
  z-index: 60;
  pointer-events: none;
}

.scrim {
  position: absolute;
  inset: 0;
  pointer-events: auto;
}

.menu {
  position: fixed;
  z-index: 1;
  min-width: 180px;
  padding: 6px;
  border-radius: 10px;
  background: var(--surface);
  box-shadow: var(--shadow);
  pointer-events: auto;
}

.menu button {
  display: block;
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  text-align: left;
  color: var(--label);
}

.menu button:hover,
.menu button:focus-visible {
  background: var(--fill);
}

.menu button:disabled {
  opacity: 0.4;
}

.menu .danger {
  color: var(--red);
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.item {
  display: flex;
  align-items: stretch;
  gap: 4px;
  border-bottom: 1px solid var(--separator);
  background: var(--surface);
}

.item.active {
  outline: 2px solid color-mix(in srgb, var(--accent) 55%, transparent);
  outline-offset: -2px;
}

.item.done .title {
  color: var(--label-secondary);
  text-decoration: line-through;
}

.check {
  display: grid;
  place-items: center;
  width: 44px;
  flex: none;
}

.box {
  width: 20px;
  height: 20px;
  border: 2px solid var(--label-secondary);
  border-radius: 4px;
}

.box.checked {
  border-color: var(--accent);
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='white' stroke-width='2' d='M3 8l3 3 7-7'/%3E%3C/svg%3E")
      center / 14px no-repeat,
    var(--accent);
}

.select {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 14px 12px 14px 0;
  text-align: left;
}

.select:disabled {
  cursor: default;
}

.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16px;
  font-weight: 500;
}

.progress {
  flex: none;
  color: var(--label-secondary);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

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

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
  color: var(--label-secondary);
  font-size: 13px;
}

.field input {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 10px;
  background: var(--fill);
  color: var(--label);
}

.primary {
  width: 100%;
  padding: 14px;
  border-radius: 12px;
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}

.primary:disabled {
  opacity: 0.4;
}
</style>
