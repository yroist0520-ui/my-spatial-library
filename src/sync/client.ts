import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { SupabaseConfig } from './config'

let cachedClient: SupabaseClient | null = null
let cachedKey = ''

export function getSupabaseClient(config: SupabaseConfig | null): SupabaseClient | null {
  if (!config) {
    return null
  }
  const key = `${config.url}::${config.anonKey}`
  if (cachedClient && cachedKey === key) {
    return cachedClient
  }
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  cachedKey = key
  return cachedClient
}

export function resetSupabaseClient(): void {
  cachedClient = null
  cachedKey = ''
}
