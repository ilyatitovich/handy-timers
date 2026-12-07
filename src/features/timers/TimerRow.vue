<script setup lang="ts">
import { computed, ref } from 'vue'

import CircleButton from '@/components/CircleButton.vue'
import { useRunController } from '@/composables/useRunController'
import type { FreeTimer } from '@/engine/types'
import { useRunsStore } from '@/stores/runs'
import { formatDuration } from '@/utils/format'

const props = defineProps<{ timer: FreeTimer }>()
const emit = defineEmits<{ delete: [] }>()

const runs = useRunsStore()
const run = computed(() => runs.runFor('timer', props.timer.id))
const { snap, startGesture, pause, resume, end, dismiss } = useRunController(run)

const swipe = ref<HTMLElement | null>(null)
const actionsOpen = ref(false)
const finished = computed(() => Boolean(snap.value?.done))
const idle = computed(() => !run.value || finished.value)

const remaining = computed(() => {
  if (!snap.value) return props.timer.durationMs
  if (snap.value.done) return 0
  return snap.value.segmentRemainingMs
})

async function start() {
  await startGesture()
  await runs.startTimer(props.timer)
}

async function stopAlarm() {
  await dismiss()
}

function setActionTabIndexes(open: boolean) {
  const panel = swipe.value?.querySelector('.panel')
  panel?.querySelectorAll('button').forEach(button => {
    button.tabIndex = open ? 0 : -1
  })
}

function closeActions() {
  swipe.value?.scrollTo({ left: 0, behavior: 'smooth' })
  actionsOpen.value = false
  setActionTabIndexes(false)
}

function openActions() {
  const el = swipe.value
  if (!el) return
  el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' })
  actionsOpen.value = true
  setActionTabIndexes(true)
}

function toggleActions() {
  if (actionsOpen.value) closeActions()
  else openActions()
}

function onSwipeScroll() {
  const el = swipe.value
  if (!el) return
  const open = el.scrollLeft > el.clientWidth * 0.35
  if (open === actionsOpen.value) return
  actionsOpen.value = open
  setActionTabIndexes(open)
}

function onContentFocusIn(event: FocusEvent) {
  if (!(event.target instanceof HTMLElement)) return
  if (!event.target.matches(':focus-visible')) return
  closeActions()
}

function remove() {
  closeActions()
  emit('delete')
}
</script>

<template>
  <div
    ref="swipe"
    class="swipe"
    @scroll.passive="onSwipeScroll"
  >
    <article class="content" @focusin="onContentFocusIn">
      <div class="info">
        <p class="time time-display">{{ formatDuration(remaining) }}</p>
        <h3 class="name">{{ timer.name }}</h3>
        <p v-if="timer.description" class="description">
          {{ timer.description }}
        </p>
      </div>

      <div class="controls">
        <template v-if="finished">
          <CircleButton label="Stop" variant="stop" @click="stopAlarm" />
        </template>
        <template v-else-if="idle">
          <button
            type="button"
            class="more"
            :aria-label="`${timer.name} actions`"
            :aria-expanded="actionsOpen"
            @click="toggleActions"
          >
            •••
          </button>
          <CircleButton label="Start" variant="start" @click="start" />
        </template>
        <template v-else>
          <CircleButton label="Cancel" variant="cancel" @click="end" />
          <CircleButton
            v-if="snap?.paused"
            label="Resume"
            variant="start"
            @click="resume"
          />
          <CircleButton
            v-else
            label="Pause"
            variant="stop"
            @click="pause"
          />
        </template>
      </div>
    </article>

    <div class="panel" role="group" :aria-label="`${timer.name} actions`">
      <button type="button" tabindex="-1" class="delete" @click="remove">
        Delete
      </button>
    </div>
  </div>
</template>

<style scoped>
.swipe {
  display: grid;
  grid-template-columns: 100% max-content;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  overscroll-behavior: auto;
  overscroll-behavior: chain;
}

.swipe::-webkit-scrollbar {
  display: none;
}

@media (prefers-reduced-motion: no-preference) {
  .swipe {
    scroll-behavior: smooth;
  }
}

.content {
  scroll-snap-align: start;
  scroll-initial-target: nearest;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 88px;
  padding: 14px 16px;
  background: var(--surface);
  border-bottom: 1px solid var(--separator);
}

.swipe:last-child .content {
  border-bottom: 0;
}

.info {
  min-width: 0;
  flex: 1;
}

.time {
  margin: 0;
  font-size: 40px;
  font-weight: 300;
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: var(--accent);
}

.name {
  margin: 4px 0 0;
  color: var(--label-secondary);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.description {
  margin: 2px 0 0;
  color: var(--label-tertiary);
  font-size: 13px;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.controls {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
}

.controls :deep(.circle-btn) {
  width: 68px;
  height: 68px;
}

.controls :deep(.label) {
  font-size: 13px;
  font-weight: 500;
}

.more {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--label-tertiary);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1;
}

.more:active {
  background: var(--fill);
}

.panel {
  scroll-snap-align: end;
  display: flex;
}

.delete {
  display: grid;
  place-items: center;
  min-width: 88px;
  padding: 0 20px;
  background: var(--red);
  color: #fff;
  font-size: 15px;
  font-weight: 500;
}
</style>
