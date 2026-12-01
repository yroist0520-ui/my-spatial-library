import type { User } from '@supabase/supabase-js'
import { assetStore } from '../storage/indexedDb'
import { useLibraryStore, type LibraryState } from '../store/libraryStore'
import { getSupabaseClient } from './client'
import type { SupabaseConfig } from './config'
import { SYNC_COLLECTIONS, type SyncCollection, type WorkspaceRow } from './types'

const BUCKET = 'library-assets'

function lastPulledKey(user: User): string {
  return `msl:sync:${user.id}:lastPulledAt`
}

function getLastPulledAt(user: User): string | null {
  return window.localStorage.getItem(lastPulledKey(user))
}

function setLastPulledAt(user: User, value: string): void {
  window.localStorage.setItem(lastPulledKey(user), value)
}

interface LocalItem {
  id: string
  updatedAt?: string
  createdAt?: string
}

function itemUpdatedAt(item: LocalItem | Record<string, unknown>, fallback: string): string {
  const value = (item as Record<string, unknown>).updatedAt ??
    (item as Record<string, unknown>).createdAt ??
    fallback
  return typeof value === 'string' ? value : fallback
}

function getLocalItem(state: LibraryState, collection: SyncCollection, id: string): LocalItem | null {
  if (collection === 'books') return (state.books as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'categories') return (state.categories as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'rooms') return (state.rooms as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'shelves') return (state.shelves as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'sceneObjects') return (state.sceneObjects as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'placements') return (state.placements as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  if (collection === 'assets') return (state.assets as unknown as LocalItem[]).find((item) => item.id === id) ?? null
  return (state.versions as unknown as LocalItem[]).find((item) => item.id === id) ?? null
}

function collectLocalItems(state: LibraryState): WorkspaceRow[] {
  const rows: WorkspaceRow[] = []
  for (const collection of SYNC_COLLECTIONS) {
    const items = state[collection] as unknown as Array<Record<string, unknown>>
    for (const item of items) {
      const id = item.id
      if (typeof id !== 'string') {
        continue
      }
      rows.push({
        collection,
        item_id: id,
        data: item,
        updated_at: itemUpdatedAt(item, new Date().toISOString()),
        deleted_at: null,
      })
    }
  }
  for (const tombstone of state.tombstones) {
    rows.push({
      collection: tombstone.collection,
      item_id: tombstone.id,
      data: {},
      updated_at: tombstone.deletedAt,
      deleted_at: tombstone.deletedAt,
    })
  }
  return rows
}

export async function sendMagicLink(config: SupabaseConfig, email: string): Promise<void> {
  const client = getSupabaseClient(config)
  if (!client) {
    throw new Error('请先配置 Supabase 项目')
  }
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) {
    throw error
  }
}

export async function signOut(config: SupabaseConfig): Promise<void> {
  const client = getSupabaseClient(config)
  if (!client) {
    return
  }
  const { error } = await client.auth.signOut()
  if (error) {
    throw error
  }
}

export function observeAuth(config: SupabaseConfig, callback: (user: User | null) => void) {
  const client = getSupabaseClient(config)
  if (!client) {
    return () => undefined
  }
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null)
  })
  void client.auth.getUser().then(({ data: result }) => callback(result.user ?? null))
  return () => data.subscription.unsubscribe()
}

export async function countPending(config: SupabaseConfig, user: User): Promise<number> {
  const client = getSupabaseClient(config)
  if (!client) {
    return 0
  }
  const state = useLibraryStore.getState()
  const last = getLastPulledAt(user)
  const localPending = SYNC_COLLECTIONS.reduce((count, collection) => {
    const items = state[collection] as unknown as Array<Record<string, unknown>>
    return (
      count +
      items.filter((item) => !last || itemUpdatedAt(item, '') > last).length
    )
  }, 0)
  return localPending + state.tombstones.length
}

export async function syncNow(config: SupabaseConfig, user: User): Promise<void> {
  const client = getSupabaseClient(config)
  if (!client) {
    throw new Error('请先配置 Supabase 项目')
  }

  const state = useLibraryStore.getState()
  const rows = collectLocalItems(state)

  const { error: pushError } = await client
    .from('workspace_items')
    .upsert(
      rows.map((row) => ({ ...row, user_id: user.id })),
      { onConflict: 'user_id,collection,item_id' },
    )
  if (pushError) {
    throw pushError
  }

  for (const asset of state.assets) {
    const blob = await assetStore.get(asset.id)
    if (!blob) {
      continue
    }
    const { error: uploadError } = await client.storage
      .from(BUCKET)
      .upload(`${user.id}/${asset.id}`, blob, {
        contentType: asset.mimeType,
        upsert: true,
      })
    if (uploadError) {
      throw uploadError
    }
  }

  const last = getLastPulledAt(user) ?? '1970-01-01T00:00:00.000Z'
  const { data: remoteRows, error: pullError } = await client
    .from('workspace_items')
    .select('collection,item_id,data,updated_at,deleted_at')
    .eq('user_id', user.id)
    .gt('updated_at', last)
  if (pullError) {
    throw pullError
  }

  const remoteItems = (remoteRows ?? []) as WorkspaceRow[]
  for (const row of remoteItems) {
    if (!SYNC_COLLECTIONS.includes(row.collection)) {
      continue
    }
    if (row.deleted_at) {
      useLibraryStore.getState().deleteLocalItem(row.collection, row.item_id)
      continue
    }
    const local = getLocalItem(useLibraryStore.getState(), row.collection, row.item_id)
    const localUpdated = local ? itemUpdatedAt(local, '') : ''
    if (local && localUpdated > row.updated_at) {
      continue
    }
    useLibraryStore.getState().upsertRemoteItem(row.collection, row.data)
  }

  for (const row of remoteItems) {
    if (row.collection !== 'assets' || row.deleted_at) {
      continue
    }
    const id = row.item_id
    if (await assetStore.get(id)) {
      continue
    }
    const { data: blob, error: downloadError } = await client.storage
      .from(BUCKET)
      .download(`${user.id}/${id}`)
    if (!downloadError && blob) {
      await assetStore.put(id, blob)
    }
  }

  setLastPulledAt(user, new Date().toISOString())
  useLibraryStore.getState().clearTombstones()
}
