# Handy Timers

Local-first PWA for Pomodoro, free timers, and workout intervals.

## Stack

- Vue 3 + TypeScript + Vite
- Pinia + Vue Router
- IndexedDB via `idb`
- Plain CSS (iOS Clock light/dark tokens)
- `vite-plugin-pwa` for install/offline

## Scripts

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
pnpm build
pnpm preview
```

## Features

1. **Pomodoro** — focus/break intervals, presets, settings, session counter
2. **Timers** — wheel picker, saved presets, multiple concurrent runs
3. **Workouts** — blocks with work/rest steps, rounds, warm-up/cool-down, sequential player
