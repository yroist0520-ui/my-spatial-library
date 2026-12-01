export type ID = string
export type ISODate = string

export type ReadingStatus = 'unread' | 'reading' | 'finished' | 'paused'
export type AssetKind = 'cover' | 'photo' | 'thumbnail' | 'sticker' | 'background' | 'material'

export interface ReadingRecord {
  id: ID
  date: ISODate
  progress: number
  note: string
}

export interface Book {
  id: ID
  title: string
  name?: string
  description?: string
  originalAssetId?: ID | null
  thumbnailAssetId?: ID | null
  spineText?: string
  spineColor?: string
  thickness?: number
  tilt?: number
  /** 原始图片宽度（px），用于按原始比例布局展示 */
  width?: number
  /** 原始图片高度（px），用于按原始比例布局展示 */
  height?: number
  uploadedAt?: ISODate
  author: string | null
  coverAssetId: ID | null
  isbn: string | null
  categoryId: ID | null
  status: ReadingStatus
  progress: number
  rating: number
  note: string
  tags: string[]
  records: ReadingRecord[]
  featured: boolean
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Category {
  id: ID
  name: string
  description: string
  color: string
  icon: string
  order: number
  /** 分类封面（assetId），可选 */
  coverAssetId?: ID | null
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Asset {
  id: ID
  name: string
  kind: AssetKind
  mimeType: string
  size: number
  storagePath: string
  thumbnailPath: string | null
  favorite: boolean
  category: string
  createdAt: ISODate
  updatedAt: ISODate
}
