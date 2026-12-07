import { getDb } from '../index'
import type { PomodoroTask } from '@/engine/types'

export async function listTasks(): Promise<PomodoroTask[]> {
  const db = await getDb()
  const tasks = await db.getAll('tasks')
  return tasks.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    return a.createdAt - b.createdAt
  })
}

export async function putTask(task: PomodoroTask): Promise<void> {
  const db = await getDb()
  await db.put('tasks', task)
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('tasks', id)
}

export async function clearTasks(ids: string[]): Promise<void> {
  await Promise.all(ids.map(id => deleteTask(id)))
}
