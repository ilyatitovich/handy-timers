<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    variant?: 'start' | 'stop' | 'cancel' | 'neutral'
    disabled?: boolean
  }>(),
  { variant: 'neutral', disabled: false }
)

defineEmits<{ click: [] }>()
</script>

<template>
  <button
    type="button"
    class="circle-btn"
    :class="variant"
    :disabled="disabled"
    :aria-label="label"
    @click="$emit('click')"
  >
    <span class="ring">
      <span class="label">{{ label }}</span>
    </span>
  </button>
</template>

<style scoped>
.circle-btn {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  padding: 3px;
  background: transparent;
}

.ring {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 2px solid transparent;
}

.label {
  font-size: 17px;
  font-weight: 500;
}

.start {
  background: color-mix(in srgb, var(--green) 28%, transparent);
  color: var(--green);
}
.start .ring {
  border-color: color-mix(in srgb, var(--green) 45%, transparent);
}

.stop {
  background: color-mix(in srgb, var(--accent) 28%, transparent);
  color: var(--accent);
}
.stop .ring {
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
}

.cancel {
  background: var(--fill);
  color: var(--label);
}
.cancel .ring {
  border-color: transparent;
}

.neutral {
  background: var(--fill);
  color: var(--label);
}

.circle-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.circle-btn:not(:disabled):active {
  filter: brightness(1.1);
}
</style>
