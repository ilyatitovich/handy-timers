<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

const tabs = [
  { to: '/pomodoro', label: 'Pomodoro', icon: '◎' },
  { to: '/timers', label: 'Timers', icon: '⏱' },
  { to: '/workouts', label: 'Workouts', icon: '▦' },
  { to: '/settings', label: 'Settings', icon: '⚙' }
] as const

function isActive(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <nav class="tab-bar" aria-label="Main">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="tab"
      :class="{ active: isActive(tab.to) }"
    >
      <span class="icon" aria-hidden="true">{{ tab.icon }}</span>
      <span>{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tab-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
  background: var(--tab-bar-bg);
  backdrop-filter: blur(20px);
  border-top: 1px solid var(--separator);
  z-index: 20;
}

.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 4px;
  border-radius: 10px;
  color: var(--label-secondary);
  font-size: 10px;
  font-weight: 500;
  text-decoration: none;
}

.tab .icon {
  font-size: 20px;
  line-height: 1.1;
}

.tab.active {
  color: var(--accent);
}
</style>
