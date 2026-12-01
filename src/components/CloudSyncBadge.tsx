import { Cloud } from 'lucide-react'
import { useSyncStore } from '../sync/syncStore'

export function CloudSyncBadge({ onClick }: { onClick: () => void }) {
  const { status } = useSyncStore()
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink"
    >
      <Cloud size={15} strokeWidth={1.6} />
      <span className="hidden sm:inline">
        {status === 'syncing' ? '同步中' : status === 'error' ? '同步异常' : status === 'idle' ? '云端' : '未连接'}
      </span>
    </button>
  )
}
