import { describe, expect, it } from 'vitest'
import { createBook } from './factories'
import { migratePhotoBook } from './photoMigration'

describe('migratePhotoBook', () => {
  it('fills photo fields from legacy book fields', () => {
    const legacy = createBook({
      title: '旧照片',
      note: '旧备注',
      coverAssetId: 'cover-1',
      name: undefined,
      description: undefined,
      originalAssetId: undefined,
      thumbnailAssetId: undefined,
      spineText: undefined,
      spineColor: undefined,
      thickness: undefined,
      tilt: undefined,
      uploadedAt: undefined,
    })

    const migrated = migratePhotoBook(legacy)

    expect(migrated.name).toBe('旧照片')
    expect(migrated.description).toBe('旧备注')
    expect(migrated.originalAssetId).toBe('cover-1')
    expect(migrated.thumbnailAssetId).toBe('cover-1')
    expect(migrated.spineText).toBe('旧照片')
    expect(migrated.spineColor).toBe('#8a9a82')
    expect(migrated.thickness).toBe(0.16)
    expect(migrated.tilt).toBe(0)
  })
})
