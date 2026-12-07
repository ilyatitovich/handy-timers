import { openDB, type IDBPDatabase } from 'idb'

import { DB_NAME, DB_VERSION, type HandyTimersDB } from './schema'

let dbPromise: Promise<IDBPDatabase<HandyTimersDB>> | null = null

export function getDb(): Promise<IDBPDatabase<HandyTimersDB>> {
  if (!dbPromise) {
    dbPromise = openDB<HandyTimersDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings')
        }
        if (!db.objectStoreNames.contains('timers')) {
          db.createObjectStore('timers', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('workouts')) {
          db.createObjectStore('workouts', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('runs')) {
          const runs = db.createObjectStore('runs', { keyPath: 'id' })
          runs.createIndex('by-source-type', 'source.type')
        }
        if (!db.objectStoreNames.contains('tasks')) {
          db.createObjectStore('tasks', { keyPath: 'id' })
        }
      }
    })
  }
  return dbPromise
}

/** Test helper: close and drop the cached connection so a fresh DB can be opened. */
export async function resetDbCache(): Promise<void> {
  if (dbPromise) {
    try {
      const db = await dbPromise
      db.close()
    } catch {
      /* ignore */
    }
  }
  dbPromise = null
}
