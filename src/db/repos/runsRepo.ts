import { getDb } from '../index'
import type { Run, RunSourceType } from '@/engine/types'

export async function listRuns(): Promise<Run[]> {
  const db = await getDb()
  return db.getAll('runs')
}

export async function listRunsByType(type: RunSourceType): Promise<Run[]> {
  const db = await getDb()
  return db.getAllFromIndex('runs', 'by-source-type', type)
}

export async function getRun(id: string): Promise<Run | undefined> {
  const db = await getDb()
  return db.get('runs', id)
}

export async function putRun(run: Run): Promise<void> {
  const db = await getDb()
  await db.put('runs', run)
}

export async function deleteRun(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('runs', id)
}

export async function clearRunsByType(type: RunSourceType): Promise<void> {
  const runs = await listRunsByType(type)
  await Promise.all(runs.map(run => deleteRun(run.id)))
}
