import { onMounted, onUnmounted, ref } from 'vue'

/** Shared wall-clock ticker driven by requestAnimationFrame. */
export function useNow(active = true) {
  const now = ref(Date.now())
  let frame = 0
  let running = false

  function tick() {
    now.value = Date.now()
    if (running) frame = requestAnimationFrame(tick)
  }

  function start() {
    if (running) return
    running = true
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    running = false
    if (frame) cancelAnimationFrame(frame)
  }

  onMounted(() => {
    if (active) start()
  })
  onUnmounted(stop)

  return { now, start, stop }
}
