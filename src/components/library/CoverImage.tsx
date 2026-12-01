import { useAssetUrl } from '../../hooks/useAssetUrl'

interface CoverImageProps {
  assetId: string | null
  title: string
  className?: string
}

export function CoverImage({ assetId, title, className = '' }: CoverImageProps) {
  const url = useAssetUrl(assetId)

  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-raised ${className}`}
    >
      {url ? (
        <img src={url} alt={`${title} 封面`} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
          <span className="font-display text-lg leading-snug">{title.slice(0, 2) || '书'}</span>
          <span className="note-label mt-2">NO COVER</span>
        </div>
      )}
    </div>
  )
}
