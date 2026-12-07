<script setup lang="ts">
defineProps<{ label: string }>()

const checked = defineModel<boolean>({ required: true })
</script>

<template>
  <input
    v-model="checked"
    type="checkbox"
    role="switch"
    class="toggle"
    :aria-label="label"
  >
</template>

<style scoped>
.toggle {
  appearance: none;
  position: relative;
  flex: none;
  width: 51px;
  height: 31px;
  margin: 0;
  border-radius: 999px;
  background: var(--fill);
  cursor: pointer;
  transition: background 0.2s;
}

.toggle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 27px;
  height: 27px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s;
}

.toggle:checked {
  background: var(--green);
}

.toggle:checked::after {
  transform: translateX(20px);
}

.toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
