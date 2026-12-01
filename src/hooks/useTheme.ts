import { useEffect } from 'react'
import { applyTheme, getTheme } from '../domain/theme'
import { useLibraryStore } from '../store/libraryStore'

/** 订阅主题状态并应用到 document 根元素，跨页面统一。 */
export function useTheme(): void {
  const themeId = useLibraryStore((state) => state.themeId)
  const overrides = useLibraryStore((state) => state.themeOverrides)

  useEffect(() => {
    applyTheme(getTheme(themeId), overrides)
  }, [themeId, overrides])
}
