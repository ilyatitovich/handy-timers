<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    detail?: string
    chevron?: boolean
    destructive?: boolean
  }>(),
  { detail: undefined, chevron: false, destructive: false }
)
</script>

<template>
  <div class="row" :class="{ destructive }">
    <div class="main">
      <span class="label">{{ label }}</span>
      <slot />
    </div>
    <span v-if="detail" class="detail">{{ detail }}</span>
    <span v-if="chevron" class="chevron" aria-hidden="true">›</span>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--separator);
}

.row:last-child {
  border-bottom: 0;
}

.main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}

.label {
  font-size: 17px;
}

.detail {
  color: var(--label-secondary);
  font-size: 17px;
}

.chevron {
  color: var(--label-tertiary);
  font-size: 22px;
  line-height: 1;
}

.destructive .label {
  color: var(--red);
}
</style>
