import { describe, expect, it } from 'vitest'
import { localStore } from './indexedDb'

describe('localStore', () => {
  it('writes, reads and removes a value', async () => {
    await localStore.setItem('test:key', 'hello')
    expect(await localStore.getItem('test:key')).toBe('hello')

    await localStore.removeItem('test:key')
    expect(await localStore.getItem('test:key')).toBeNull()
  })
})
