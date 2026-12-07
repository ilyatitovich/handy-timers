<script setup lang="ts">
import { useId, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{ open: boolean; title?: string; variant?: 'sheet' | 'modal' }>(),
  { title: undefined, variant: 'sheet' }
)
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

watch(
  () => props.open,
  value => {
    const el = dialog.value
    if (!el) return
    if (value && !el.open) el.showModal()
    if (!value && el.open) el.close()
  }
)

function requestClose() {
  dialog.value?.close()
}

function onClose() {
  emit('close')
}
</script>

<template>
  <!--
    Full-bleed transparent dialog: backdrop light-dismiss uses click.self,
    because closedby="any" only hits the ::backdrop (behind this full-size dialog).
  -->
  <dialog
    ref="dialog"
    class="sheet"
    :class="variant"
    :aria-labelledby="title ? titleId : undefined"
    closedby="any"
    @close="onClose"
    @click.self="requestClose"
  >
    <div class="panel" @click.stop>
      <header v-if="title || $slots.header" class="header">
        <slot
          name="header"
          :title-id="titleId"
          :request-close="requestClose"
        >
          <h2 :id="titleId">{{ title }}</h2>
          <button
            v-if="variant === 'modal'"
            type="button"
            class="close"
            aria-label="Close"
            @click="requestClose"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <button v-else type="button" class="done" @click="requestClose">
            Done
          </button>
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
  overscroll-behavior: contain;
}

.sheet::backdrop {
  background: rgba(0, 0, 0, 0.45);
  overflow: hidden;
  overscroll-behavior: contain;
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

.modal .panel {
  inset: 0;
  margin: auto;
  width: calc(100% - 32px);
  max-width: 400px;
  height: fit-content;
  max-height: calc(100% - 32px);
  background: var(--surface);
  border-radius: 12px;
  padding-bottom: 0;
  box-shadow: var(--shadow);
}

.modal .header {
  justify-content: center;
  padding: 14px 48px;
  background: var(--surface);
  border-bottom: 1px solid var(--separator);
}

.modal .header h2 {
  color: var(--label-secondary);
  font-size: 14px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.close {
  position: absolute;
  right: 12px;
  top: 50%;
  translate: 0 -50%;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--label-secondary);
}

.close svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.modal .body {
  padding: 0 20px;
}
</style>
