import { openDB, type IDBPDatabase } from 'idb'

const DB_NAME = 'my-spatial-library'
const DB_VERSION = 2
const STORE_NAME = 'keyval'
const BLOB_STORE_NAME = 'assets'

let dbPromise: Promise<IDBPDatabase> | null = null
const memoryStore = new Map<string, string>()
const memoryBlobStore = new Map<string, Blob>()

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined'
}

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME)
        }
        if (!db.objectStoreNames.contains(BLOB_STORE_NAME)) {
          db.createObjectStore(BLOB_STORE_NAME)
        }
      },
    })
  }
  return dbPromise
}

export const localStore = {
  async getItem(key: string): Promise<string | null> {
    if (!hasIndexedDB()) {
      return memoryStore.get(key) ?? null
    }
    const db = await getDb()
    const value = await db.get(STORE_NAME, key)
    return typeof value === 'string' ? value : null
  },

  async setItem(key: string, value: string): Promise<void> {
    if (!hasIndexedDB()) {
      memoryStore.set(key, value)
      return
    }
    const db = await getDb()
    await db.put(STORE_NAME, value, key)
  },

  async removeItem(key: string): Promise<void> {
    if (!hasIndexedDB()) {
      memoryStore.delete(key)
      return
    }
    const db = await getDb()
    await db.delete(STORE_NAME, key)
  },
}

export const assetStore = {
  async put(id: string, blob: Blob): Promise<void> {
    if (!hasIndexedDB()) {
      memoryBlobStore.set(id, blob)
      return
    }
    const db = await getDb()
    await db.put(BLOB_STORE_NAME, blob, id)
  },

  async get(id: string): Promise<Blob | null> {
    if (!hasIndexedDB()) {
      return memoryBlobStore.get(id) ?? null
    }
    const db = await getDb()
    const blob = await db.get(BLOB_STORE_NAME, id)
    return blob instanceof Blob ? blob : null
  },

  async remove(id: string): Promise<void> {
    if (!hasIndexedDB()) {
      memoryBlobStore.delete(id)
      return
    }
    const db = await getDb()
    await db.delete(BLOB_STORE_NAME, id)
  },
}
