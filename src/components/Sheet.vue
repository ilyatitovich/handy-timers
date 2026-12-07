<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ open: boolean; title?: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)

watch(
  () => props.open,
  value => {
    const el = dialog.value
    if (!el) return
    if (value && !el.open) el.showModal()
    if (!value && el.open) el.close()
  }
)

function onClose() {
  emit('close')
}
</script>

<template>
  <dialog ref="dialog" class="sheet" @close="onClose" @click.self="onClose">
    <div class="panel" @click.stop>
      <header v-if="title || $slots.header" class="header">
        <slot name="header">
          <h2>{{ title }}</h2>
          <button type="button" class="done" @click="onClose">Done</button>
        </slot>
      </header>
      <div class="body">
        <slot />
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.sheet {
  position: fixed;
  inset: 0;
  margin: 0;
  padding: 0;
  border: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  background: transparent;
  color: inherit;
}

.sheet::backdrop {
  background: rgba(0, 0, 0, 0.45);
}

.panel {
  position: absolute;
  inset: auto 0 0;
  margin-inline: auto;
  width: 100%;
  max-width: 430px;
  max-height: 88%;
  overflow: auto;
  background: var(--bg);
  border-radius: 16px 16px 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 16px 8px;
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
}

.header h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.done {
  color: var(--accent);
  font-weight: 600;
}

.body {
  padding: 8px 16px 24px;
}
</style>
