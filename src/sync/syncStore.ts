import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'signed-out'

interface SyncState {
  status: SyncStatus
  message: string
  user: User | null
  lastSyncedAt: string | null
  pendingCount: number
  setStatus: (status: SyncStatus, message?: string) => void
  setUser: (user: User | null) => void
  setLastSyncedAt: (value: string) => void
  setPendingCount: (value: number) => void
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'idle',
  message: '尚未连接云端',
  user: null,
  lastSyncedAt: null,
  pendingCount: 0,
  setStatus: (status, message) =>
    set((state) => ({ status, message: message ?? state.message })),
  setUser: (user) => set({ user }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  setPendingCount: (pendingCount) => set({ pendingCount }),
}))
