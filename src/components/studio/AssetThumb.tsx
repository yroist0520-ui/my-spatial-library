import { useAssetUrl } from '../../hooks/useAssetUrl'

interface AssetThumbProps {
  assetId: string
  name: string
  className?: string
}

export function AssetThumb({ assetId, name, className = '' }: AssetThumbProps) {
  const url = useAssetUrl(assetId)

  return (
    <div className={`overflow-hidden rounded-lg border border-line bg-surface-raised ${className}`}>
      {url ? (
        <img src={url} alt={name} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[11px] text-ink-muted">
          素材
        </div>
      )}
    </div>
  )
}
