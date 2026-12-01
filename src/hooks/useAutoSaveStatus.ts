import { useEffect, useState } from 'react'
import { useLibraryStore } from '../store/libraryStore'

export function useAutoSaveStatus(): 'saved' | 'saving' {
  const [status, setStatus] = useState<'saved' | 'saving'>('saved')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = useLibraryStore.subscribe((state, previous) => {
      const changed =
        state.books !== previous.books ||
        state.categories !== previous.categories ||
        state.assets !== previous.assets
      if (!changed) {
        return
      }
      setStatus('saving')
      if (timer) {
        clearTimeout(timer)
      }
      timer = setTimeout(() => setStatus('saved'), 600)
    })

    return () => {
      unsubscribe()
      if (timer) {
        clearTimeout(timer)
      }
    }
  }, [])

  return status
}
