import { useEffect, useState } from 'react'
import { useLibraryStore } from './libraryStore'

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useLibraryStore.persist.hasHydrated())

  useEffect(() => useLibraryStore.persist.onFinishHydration(() => setHydrated(true)), [])

  return hydrated
}
