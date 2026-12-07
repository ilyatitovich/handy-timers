<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import ReloadPrompt from '@/components/ReloadPrompt.vue'
import TabBar from '@/components/TabBar.vue'
import { useTheme } from '@/composables/useTheme'
import { useRunsStore } from '@/stores/runs'
import { useSettingsStore } from '@/stores/settings'
import { useTasksStore } from '@/stores/tasks'
import { useTimersStore } from '@/stores/timers'
import { useWorkoutsStore } from '@/stores/workouts'

const route = useRoute()
useTheme()

const settings = useSettingsStore()
const timers = useTimersStore()
const workouts = useWorkoutsStore()
const runs = useRunsStore()
const tasks = useTasksStore()

onMounted(async () => {
  await Promise.all([
    settings.load(),
    timers.load(),
    workouts.load(),
    runs.load(),
    tasks.load()
  ])
})

const showTabBar = computed(
  () => route.name !== 'workout-play' && route.name !== 'workout-edit'
)
</script>

<template>
  <div class="app-shell">
    <RouterView v-slot="{ Component, route: viewRoute }">
      <Transition name="page" :duration="200">
        <component :is="Component" :key="viewRoute.fullPath" />
      </Transition>
    </RouterView>
    <Transition name="fade">
      <TabBar v-if="showTabBar" />
    </Transition>
    <ReloadPrompt />
  </div>
</template>
