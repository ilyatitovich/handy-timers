import { onUnmounted, ref, watch, type Ref } from 'vue'

export function useWakeLock(active: Ref<boolean>) {
  const supported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const locked = ref(false)
  let sentinel: WakeLockSentinel | null = null

  async function request() {
    if (!supported || !active.value) return
    try {
      sentinel = await navigator.wakeLock.request('screen')
      locked.value = true
      sentinel.addEventListener('release', () => {
        locked.value = false
      })
    } catch {
      locked.value = false
    }
  }

  async function release() {
    try {
      await sentinel?.release()
    } catch {
      /* ignore */
    }
    sentinel = null
    locked.value = false
  }

  watch(
    active,
    value => {
      if (value) void request()
      else void release()
    },
    { immediate: true }
  )

  function onVisibility() {
    if (document.visibilityState === 'visible' && active.value) void request()
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility)
  }

  onUnmounted(() => {
    document.removeEventListener('visibilitychange', onVisibility)
    void release()
  })

  return { supported, locked }
}
