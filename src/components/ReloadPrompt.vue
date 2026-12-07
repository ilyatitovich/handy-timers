<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW()

function close() {
  offlineReady.value = false
  needRefresh.value = false
}
</script>

<template>
  <Transition name="fade">
    <div v-if="offlineReady || needRefresh" class="toast" role="alert">
      <p v-if="offlineReady">Ready to work offline.</p>
      <p v-else>Update available.</p>
      <div class="actions">
        <button v-if="needRefresh" type="button" @click="updateServiceWorker()">
          Reload
        </button>
        <button type="button" @click="close">Close</button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.toast {
  position: fixed;
  left: 50%;
  bottom: calc(96px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(calc(100% - 32px), 398px);
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  box-shadow: var(--shadow);
  z-index: 40;
}

.toast p {
  margin: 0 0 10px;
}

.actions {
  display: flex;
  gap: 12px;
}

.actions button {
  color: var(--accent);
  font-weight: 600;
}
</style>
