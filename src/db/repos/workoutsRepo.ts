import { getDb } from '../index'
import type { Workout } from '@/engine/types'

export async function listWorkouts(): Promise<Workout[]> {
  const db = await getDb()
  const workouts = await db.getAll('workouts')
  return workouts.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getWorkout(id: string): Promise<Workout | undefined> {
  const db = await getDb()
  return db.get('workouts', id)
}

export async function putWorkout(workout: Workout): Promise<void> {
  const db = await getDb()
  await db.put('workouts', workout)
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('workouts', id)
}
