<script setup lang="ts">
import { useId, ref, watch } from 'vue'

import { closeTopLayer } from '@/utils/transition'

const props = withDefaults(
  defineProps<{ open: boolean; title?: string; variant?: 'sheet' | 'modal' }>(),
  { title: undefined, variant: 'sheet' }
)
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()
let closing = false

watch(
  () => props.open,
  async value => {
    const el = dialog.value
    if (!el) return

    if (value) {
      el.removeAttribute('data-closing')
      closing = false
      if (!el.open) el.showModal()
      return
    }

    if (el.open) await requestClose()
  }
)

async function requestClose() {
  const el = dialog.value
  if (!el?.open || closing) return
  closing = true
  try {
    await closeTopLayer(el)
  } finally {
    closing = false
  }
}

function onClose() {
  emit('close')
}

function onCancel(event: Event) {
  event.preventDefault()
  void requestClose()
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
    @cancel="onCancel"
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
  overflow: hidden;
  background: transparent;
  color: inherit;
  overscroll-behavior: contain;
}

.sheet::backdrop {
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

<!-- Unscoped: @starting-style must stay top-level for reliable entry transitions. -->
<style>
dialog.sheet {
  transition-property: display, overlay;
  transition-duration: var(--motion-sheet);
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

dialog.sheet::backdrop {
  background-color: transparent;
  transition-property: background-color, display, overlay;
  transition-duration: var(--motion-sheet);
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

dialog.sheet .panel {
  translate: 0 100%;
  transition: translate var(--motion-sheet) ease-out;
}

dialog.sheet.modal .panel {
  translate: 0 12px;
  scale: 0.96;
  opacity: 0;
  transition:
    translate var(--motion-sheet) ease-out,
    scale var(--motion-sheet) ease-out,
    opacity var(--motion-sheet) ease-out;
}

:is(dialog.sheet[open]):where(:not([data-closing]))::backdrop {
  background-color: rgba(0, 0, 0, 0.45);

  @starting-style {
    background-color: transparent;
  }
}

:is(dialog.sheet[open]):where(:not([data-closing])) .panel {
  translate: 0 0;

  @starting-style {
    translate: 0 100%;
  }
}

:is(dialog.sheet.modal[open]):where(:not([data-closing])) .panel {
  translate: 0 0;
  scale: 1;
  opacity: 1;

  @starting-style {
    translate: 0 12px;
    scale: 0.96;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  dialog.sheet,
  dialog.sheet::backdrop,
  dialog.sheet .panel {
    transition-duration: 0.1s;
  }

  dialog.sheet .panel,
  dialog.sheet.modal .panel {
    translate: none;
    scale: none;
  }

  :is(dialog.sheet[open]):where(:not([data-closing])) .panel,
  :is(dialog.sheet.modal[open]):where(:not([data-closing])) .panel {
    translate: none;
    scale: none;

    @starting-style {
      translate: none;
      scale: none;
    }
  }
}
</style>
