<script setup lang="ts">
defineProps<{
  title?: string
  footer?: string
}>()
</script>

<template>
  <section class="group">
    <h2 v-if="title" class="title">{{ title }}</h2>
    <div class="card">
      <slot />
    </div>
    <p v-if="footer" class="footer">{{ footer }}</p>
  </section>
</template>

<style scoped>
.group {
  margin-bottom: 24px;
}

.title,
.footer {
  margin: 0 16px 8px;
  font-size: 13px;
  color: var(--label-secondary);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.footer {
  margin: 8px 16px 0;
  text-transform: none;
  line-height: 1.35;
}

.card {
  background: var(--surface);
  border-radius: 12px;
  overflow: hidden;
}
</style>
