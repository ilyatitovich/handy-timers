import { createRouter, createWebHistory } from 'vue-router'

import PomodoroView from '@/features/pomodoro/PomodoroView.vue'
import SettingsView from '@/features/settings/SettingsView.vue'
import TimersView from '@/features/timers/TimersView.vue'
import WorkoutEditor from '@/features/workouts/WorkoutEditor.vue'
import WorkoutPlayer from '@/features/workouts/WorkoutPlayer.vue'
import WorkoutsView from '@/features/workouts/WorkoutsView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/pomodoro' },
    { path: '/pomodoro', name: 'pomodoro', component: PomodoroView },
    { path: '/timers', name: 'timers', component: TimersView },
    { path: '/workouts', name: 'workouts', component: WorkoutsView },
    {
      path: '/workouts/:id/edit',
      name: 'workout-edit',
      component: WorkoutEditor,
      props: true
    },
    {
      path: '/workouts/:id/play',
      name: 'workout-play',
      component: WorkoutPlayer,
      props: true
    },
    { path: '/settings', name: 'settings', component: SettingsView }
  ]
})
