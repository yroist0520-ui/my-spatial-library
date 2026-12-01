import { beforeEach, describe, expect, it } from 'vitest'
import { clearSupabaseConfig, isValidSupabaseUrl, loadSupabaseConfig, saveSupabaseConfig } from './config'

describe('supabase config', () => {
  beforeEach(() => {
    clearSupabaseConfig()
  })

  it('validates Supabase URLs', () => {
    expect(isValidSupabaseUrl('https://abc.supabase.co')).toBe(true)
    expect(isValidSupabaseUrl('http://abc.supabase.co')).toBe(false)
    expect(isValidSupabaseUrl('https://example.com')).toBe(false)
  })

  it('saves, loads and clears config', () => {
    const config = { url: 'https://abc.supabase.co', anonKey: 'public-key' }
    saveSupabaseConfig(config)
    expect(loadSupabaseConfig()).toEqual(config)
    clearSupabaseConfig()
    expect(loadSupabaseConfig()).toBeNull()
  })
})
