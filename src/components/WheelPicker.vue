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

    <div class="col-wrap">
      <div ref="hourRef" class="col" @scroll="onScroll">
        <div class="spacer" />
        <div v-for="n in options(24)" :key="`h${n}`" class="item">
          <span class="value">{{ n }}</span>
        </div>
        <div class="spacer" />
      </div>
      <span class="unit" aria-hidden="true">hr</span>
    </div>

    <div class="col-wrap">
      <div ref="minuteRef" class="col" @scroll="onScroll">
        <div class="spacer" />
        <div v-for="n in options(60)" :key="`m${n}`" class="item">
          <span class="value">{{ String(n).padStart(2, '0') }}</span>
        </div>
        <div class="spacer" />
      </div>
      <span class="unit" aria-hidden="true">min</span>
    </div>

    <div class="col-wrap">
      <div ref="secondRef" class="col" @scroll="onScroll">
        <div class="spacer" />
        <div v-for="n in options(60)" :key="`s${n}`" class="item">
          <span class="value">{{ String(n).padStart(2, '0') }}</span>
        </div>
        <div class="spacer" />
      </div>
      <span class="unit" aria-hidden="true">sec</span>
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

.col-wrap {
  position: relative;
  z-index: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

.col {
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  touch-action: pan-y;
}

.col::-webkit-scrollbar {
  display: none;
}

.item,
.spacer {
  height: 40px;
  scroll-snap-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.spacer {
  height: 80px;
}

.value {
  display: inline-block;
  min-width: 2ch;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.unit {
  pointer-events: none;
  position: absolute;
  left: 50%;
  top: 50%;
  /* Sit just past the right edge of the 2ch value box, plus a small gap. */
  margin-left: calc(1ch + 6px);
  translate: 0 -50%;
  color: var(--label-secondary);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
}
</style>
