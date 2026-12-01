export interface SupabaseConfig {
  url: string
  anonKey: string
}

const CONFIG_KEY = 'msl:supabase-config'

export function loadSupabaseConfig(): SupabaseConfig | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as Partial<SupabaseConfig>
    if (!parsed.url || !parsed.anonKey) {
      return null
    }
    return { url: parsed.url, anonKey: parsed.anonKey }
  } catch {
    return null
  }
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
}

export function clearSupabaseConfig(): void {
  window.localStorage.removeItem(CONFIG_KEY)
}

export function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')
  } catch {
    return false
  }
}
