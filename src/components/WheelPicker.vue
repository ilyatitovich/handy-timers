<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  hours: number
  minutes: number
  seconds: number
}>()

const emit = defineEmits<{
  change: [value: { hours: number; minutes: number; seconds: number }]
}>()

const hourRef = ref<HTMLElement | null>(null)
const minuteRef = ref<HTMLElement | null>(null)
const secondRef = ref<HTMLElement | null>(null)

const ITEM = 40

function options(count: number) {
  return Array.from({ length: count }, (_, i) => i)
}

function scrollToValue(el: HTMLElement | null, value: number) {
  if (!el) return
  el.scrollTop = value * ITEM
}

function readValue(el: HTMLElement | null) {
  if (!el) return 0
  return Math.round(el.scrollTop / ITEM)
}

let frame = 0
function onScroll() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    emit('change', {
      hours: readValue(hourRef.value),
      minutes: readValue(minuteRef.value),
      seconds: readValue(secondRef.value)
    })
  })
}

onMounted(async () => {
  await nextTick()
  scrollToValue(hourRef.value, props.hours)
  scrollToValue(minuteRef.value, props.minutes)
  scrollToValue(secondRef.value, props.seconds)
})

watch(
  () => [props.hours, props.minutes, props.seconds] as const,
  ([h, m, s]) => {
    scrollToValue(hourRef.value, h)
    scrollToValue(minuteRef.value, m)
    scrollToValue(secondRef.value, s)
  }
)
</script>

<template>
  <div class="picker" role="group" aria-label="Duration">
    <div class="highlight" aria-hidden="true" />
    <div ref="hourRef" class="col" @scroll="onScroll">
      <div class="spacer" />
      <div v-for="n in options(24)" :key="`h${n}`" class="item">{{ n }}</div>
      <div class="spacer" />
    </div>
    <div ref="minuteRef" class="col" @scroll="onScroll">
      <div class="spacer" />
      <div v-for="n in options(60)" :key="`m${n}`" class="item">
        {{ String(n).padStart(2, '0') }}
      </div>
      <div class="spacer" />
    </div>
    <div ref="secondRef" class="col" @scroll="onScroll">
      <div class="spacer" />
      <div v-for="n in options(60)" :key="`s${n}`" class="item">
        {{ String(n).padStart(2, '0') }}
      </div>
      <div class="spacer" />
    </div>
    <div class="labels" aria-hidden="true">
      <span>hr</span>
      <span>min</span>
      <span>sec</span>
    </div>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  height: 200px;
  border-radius: 16px;
  background: var(--surface);
  overflow: hidden;
  user-select: none;
}

.highlight {
  pointer-events: none;
  position: absolute;
  left: 8px;
  right: 8px;
  top: 50%;
  height: 40px;
  margin-top: -20px;
  border-radius: 10px;
  background: var(--fill);
  z-index: 0;
}

.col {
  position: relative;
  z-index: 1;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  text-align: center;
}

.col::-webkit-scrollbar {
  display: none;
}

.item,
.spacer {
  height: 40px;
  scroll-snap-align: center;
  display: grid;
  place-items: center;
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.spacer {
  height: 80px;
}

.labels {
  pointer-events: none;
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  z-index: 2;
  color: var(--label-secondary);
  font-size: 12px;
  font-weight: 600;
}

.labels span {
  padding-left: 58%;
}
</style>
