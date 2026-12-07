<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import ListGroup from '@/components/ListGroup.vue'
import Sheet from '@/components/Sheet.vue'
import { workoutTotalMs } from '@/engine/builders'
import type { Workout, WorkoutBlock, WorkoutStep } from '@/engine/types'
import {
  emptyBlock,
  emptyStep,
  useWorkoutsStore
} from '@/stores/workouts'
import { formatDuration } from '@/utils/format'
import { createId } from '@/utils/id'

const props = defineProps<{ id: string }>()
const workouts = useWorkoutsStore()
const router = useRouter()

const draft = ref<Workout | null>(null)
const saving = ref(false)
const showExerciseSettings = ref(false)
const exerciseName = ref('Work')
const exerciseKind = ref<WorkoutStep['kind']>('work')
const exerciseSeconds = ref(40)

async function loadDraft(id: string) {
  const found = await workouts.find(id)
  // Pinia state is deeply reactive; structuredClone(proxy) throws DataCloneError.
  draft.value = found
    ? (JSON.parse(JSON.stringify(found)) as Workout)
    : null
}

onMounted(async () => {
  await loadDraft(props.id)
})

watch(
  () => props.id,
  async id => {
    await loadDraft(id)
  }
)

const total = computed(() => (draft.value ? workoutTotalMs(draft.value) : 0))

const canSaveExercise = computed(
  () =>
    exerciseName.value.trim().length > 0 &&
    Number.isFinite(exerciseSeconds.value) &&
    exerciseSeconds.value > 0
)

function secondsOf(ms: number) {
  return Math.round(ms / 1000)
}

function setSeconds(target: { durationMs?: number }, key: 'durationMs', value: number) {
  target[key] = Math.max(0, value) * 1000
}

function setWarmup(seconds: number) {
  if (!draft.value) return
  draft.value.warmupMs = Math.max(0, seconds) * 1000
}

function setCooldown(seconds: number) {
  if (!draft.value) return
  draft.value.cooldownMs = Math.max(0, seconds) * 1000
}

function addBlock() {
  draft.value?.blocks.push(emptyBlock())
}

function removeBlock(index: number) {
  draft.value?.blocks.splice(index, 1)
}

function moveBlock(index: number, delta: number) {
  if (!draft.value) return
  const next = index + delta
  if (next < 0 || next >= draft.value.blocks.length) return
  const copy = [...draft.value.blocks]
  const [item] = copy.splice(index, 1)
  copy.splice(next, 0, item!)
  draft.value.blocks = copy
}

function duplicateBlock(block: WorkoutBlock) {
  const clone = JSON.parse(JSON.stringify(block)) as WorkoutBlock
  draft.value?.blocks.push({
    ...clone,
    id: createId('block'),
    steps: clone.steps.map(step => ({ ...step, id: createId('step') }))
  })
}

function addStep(block: WorkoutBlock, kind: WorkoutStep['kind']) {
  block.steps.push(emptyStep(kind))
}

function removeStep(block: WorkoutBlock, index: number) {
  block.steps.splice(index, 1)
}

function openExerciseSettings() {
  exerciseKind.value = 'work'
  exerciseName.value = 'Work'
  exerciseSeconds.value = 40
  showExerciseSettings.value = true
}

function closeExerciseSettings() {
  showExerciseSettings.value = false
}

function saveExercise() {
  if (!draft.value || !canSaveExercise.value) return
  const step: WorkoutStep = {
    id: createId('step'),
    name: exerciseName.value.trim(),
    kind: exerciseKind.value,
    durationMs: Math.max(1, exerciseSeconds.value) * 1000
  }
  const lastBlock = draft.value.blocks[draft.value.blocks.length - 1]
  if (!lastBlock) {
    draft.value.blocks.push({
      id: createId('block'),
      name: 'Block',
      rounds: 1,
      restBetweenRoundsMs: 0,
      steps: [step]
    })
  } else {
    lastBlock.steps.push(step)
  }
  closeExerciseSettings()
}

async function save() {
  if (!draft.value) return
  saving.value = true
  try {
    await workouts.save(draft.value)
    await router.push({ name: 'workouts' })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page editor">
    <div class="top">
      <button type="button" class="link" @click="router.back()">Back</button>
      <button type="button" class="link" :disabled="saving || !draft" @click="save">
        Save
      </button>
    </div>

    <template v-if="draft">
      <label class="name">
        <span class="visually-hidden">Name</span>
        <input v-model="draft.name" type="text" maxlength="48">
      </label>
      <p class="total">Total {{ formatDuration(total) }}</p>

      <ListGroup title="Warm-up & cool-down">
        <label class="row">
          <span>Warm-up (sec)</span>
          <input
            type="number"
            min="0"
            :value="secondsOf(draft.warmupMs)"
            @change="setWarmup(Number(($event.target as HTMLInputElement).value))"
          >
        </label>
        <label class="row">
          <span>Cool-down (sec)</span>
          <input
            type="number"
            min="0"
            :value="secondsOf(draft.cooldownMs)"
            @change="setCooldown(Number(($event.target as HTMLInputElement).value))"
          >
        </label>
      </ListGroup>

      <ListGroup
        v-for="(block, blockIndex) in draft.blocks"
        :key="block.id"
        :title="`Block ${blockIndex + 1}`"
      >
        <label class="row">
          <span>Name</span>
          <input v-model="block.name" type="text">
        </label>
        <label class="row">
          <span>Rounds</span>
          <input v-model.number="block.rounds" type="number" min="1" max="50">
        </label>
        <label class="row">
          <span>Rest between rounds (sec)</span>
          <input
            type="number"
            min="0"
            :value="secondsOf(block.restBetweenRoundsMs)"
            @change="
              block.restBetweenRoundsMs =
                Math.max(0, Number(($event.target as HTMLInputElement).value)) * 1000
            "
          >
        </label>

        <div
          v-for="(step, stepIndex) in block.steps"
          :key="step.id"
          class="step"
        >
          <input v-model="step.name" type="text" class="step-name">
          <select v-model="step.kind">
            <option value="work">Work</option>
            <option value="rest">Rest</option>
          </select>
          <input
            type="number"
            min="1"
            :value="secondsOf(step.durationMs)"
            @change="setSeconds(step, 'durationMs', Number(($event.target as HTMLInputElement).value))"
          >
          <button type="button" class="danger" @click="removeStep(block, stepIndex)">
            ×
          </button>
        </div>

        <div class="block-actions">
          <button type="button" class="link" @click="addStep(block, 'work')">
            + Work
          </button>
          <button type="button" class="link" @click="addStep(block, 'rest')">
            + Rest
          </button>
          <button type="button" class="link" @click="moveBlock(blockIndex, -1)">
            ↑
          </button>
          <button type="button" class="link" @click="moveBlock(blockIndex, 1)">
            ↓
          </button>
          <button type="button" class="link" @click="duplicateBlock(block)">
            Duplicate
          </button>
          <button type="button" class="danger" @click="removeBlock(blockIndex)">
            Delete block
          </button>
        </div>
      </ListGroup>

      <button type="button" class="add-exercise" @click="openExerciseSettings">
        <span class="plus" aria-hidden="true">+</span>
        Add a new exercise
      </button>

      <button type="button" class="add-block" @click="addBlock">Add block</button>
    </template>

    <Sheet
      :open="showExerciseSettings"
      title="Exercise"
      variant="modal"
      @close="closeExerciseSettings"
    >
      <ListGroup>
        <label class="field">
          <span class="field-label">Title</span>
          <input
            v-model="exerciseName"
            type="text"
            maxlength="40"
            autofocus
            autocomplete="off"
            enterkeyhint="next"
          >
        </label>
        <label class="field">
          <span class="field-label">Type</span>
          <select v-model="exerciseKind">
            <option value="work">Work</option>
            <option value="rest">Rest</option>
          </select>
        </label>
        <label class="field">
          <span class="field-label">Duration (sec)</span>
          <input
            v-model.number="exerciseSeconds"
            type="number"
            min="1"
            max="3600"
            inputmode="numeric"
          >
        </label>
      </ListGroup>

      <button
        type="button"
        class="primary"
        :disabled="!canSaveExercise"
        @click="saveExercise"
      >
        Add Exercise
      </button>
    </Sheet>
  </div>
</template>

<style scoped>
.editor {
  padding-bottom: calc(24px + env(safe-area-inset-bottom));
}

.top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.link {
  color: var(--accent);
  font-size: 17px;
  font-weight: 500;
}

.link:disabled {
  opacity: 0.4;
}

.name input {
  width: 100%;
  margin: 8px 0 4px;
  padding: 8px 0;
  border: 0;
  background: transparent;
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.total {
  margin: 0 0 20px;
  color: var(--label-secondary);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--separator);
}

.row input,
.step input,
.step select {
  width: 96px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--separator);
  background: var(--bg);
  color: var(--label);
  text-align: right;
}

.row input[type='text'] {
  width: 55%;
  text-align: left;
}

.step {
  display: grid;
  grid-template-columns: 1fr 72px 72px 32px;
  gap: 8px;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid var(--separator);
}

.step-name {
  width: 100% !important;
  text-align: left !important;
}

.block-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 16px;
}

.danger {
  color: var(--red);
}

.add-exercise {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 8px;
  padding: 18px 12px;
  border: 1.5px dashed var(--separator);
  border-radius: 10px;
  color: var(--label-secondary);
  font-size: 16px;
  font-weight: 600;
}

.plus {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  font-size: 16px;
  line-height: 1;
}

.add-block {
  width: 100%;
  margin-top: 12px;
  padding: 14px;
  border-radius: 12px;
  background: var(--surface);
  color: var(--accent);
  font-weight: 600;
}

.field {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 11px 16px;
}

.field:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--separator);
}

.field-label {
  flex: 0 0 auto;
  min-width: 7.5rem;
  color: var(--label);
  font-size: 17px;
}

.field input,
.field select {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  outline: none;
  box-shadow: none;
  background: transparent;
  color: var(--label);
  font-size: 17px;
  text-align: right;
}

.primary {
  width: 100%;
  margin: 8px 0 20px;
  padding: 14px;
  border-radius: 12px;
  background: var(--accent);
  color: #fff;
  font-weight: 600;
}

.primary:disabled {
  opacity: 0.4;
}
</style>
