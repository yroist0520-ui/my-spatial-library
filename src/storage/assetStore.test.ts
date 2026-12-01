import { describe, expect, it } from 'vitest'
import { assetStore } from './indexedDb'

describe('assetStore', () => {
  it('stores, reads and removes a blob', async () => {
    const blob = new Blob(['<svg />'], { type: 'image/svg+xml' })
    await assetStore.put('asset-test', blob)

    const stored = await assetStore.get('asset-test')
    expect(stored).not.toBeNull()
    expect(stored?.type).toBe('image/svg+xml')

    await assetStore.remove('asset-test')
    expect(await assetStore.get('asset-test')).toBeNull()
  })
})
