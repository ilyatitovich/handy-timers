import { getDb } from '../index'
import type { FreeTimer } from '@/engine/types'

export async function listTimers(): Promise<FreeTimer[]> {
  const db = await getDb()
  const timers = await db.getAll('timers')
  return timers.sort((a, b) => b.createdAt - a.createdAt)
}

export async function getTimer(id: string): Promise<FreeTimer | undefined> {
  const db = await getDb()
  return db.get('timers', id)
}

export async function putTimer(timer: FreeTimer): Promise<void> {
  const db = await getDb()
  await db.put('timers', timer)
}

export async function deleteTimer(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('timers', id)
}
