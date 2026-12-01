import { Check, Palette, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { getTheme, presetThemes, type ThemeColors } from '../domain/theme'
import { useLibraryStore } from '../store/libraryStore'

const editableColors: Array<{ key: keyof ThemeColors; label: string }> = [
  { key: 'canvas', label: '背景' },
  { key: 'shelf', label: '书架' },
  { key: 'accent', label: '强调色' },
  { key: 'ink', label: '文字' },
]

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false)
  const themeId = useLibraryStore((state) => state.themeId)
  const overrides = useLibraryStore((state) => state.themeOverrides)
  const setTheme = useLibraryStore((state) => state.setTheme)
  const setThemeColor = useLibraryStore((state) => state.setThemeColor)
  const resetThemeColors = useLibraryStore((state) => state.resetThemeColors)

  const active = getTheme(themeId)
  const hasOverrides = Object.keys(overrides).length > 0

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="切换主题"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink"
      >
        <Palette size={15} strokeWidth={1.6} />
        <span className="hidden sm:inline">{active.name}</span>
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="关闭主题面板"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-line bg-surface p-4 shadow-xl">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-base">视觉主题</p>
              <span className="note-label">THEME</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {presetThemes.map((theme) => {
                const selected = theme.id === themeId && !hasOverrides
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setTheme(theme.id)}
                    className={`relative flex items-center gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                      selected ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent'
                    }`}
                  >
                    <span className="flex -space-x-1.5">
                      <span
                        className="h-5 w-5 rounded-full border border-line"
                        style={{ backgroundColor: theme.colors.canvas }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-line"
                        style={{ backgroundColor: theme.colors.surface }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-line"
                        style={{ backgroundColor: theme.colors.accent }}
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs">{theme.name}</span>
                      <span className="block truncate text-[10px] text-ink-muted">
                        {theme.caption}
                      </span>
                    </span>
                    {selected ? (
                      <Check size={13} className="ml-auto shrink-0 text-accent" />
                    ) : null}
                  </button>
                )
              })}
            </div>

            <div className="mt-4 border-t border-line pt-3">
              <div className="flex items-center justify-between">
                <span className="note-label">自定义颜色</span>
                {hasOverrides ? (
                  <button
                    type="button"
                    onClick={resetThemeColors}
                    className="flex items-center gap-1 text-[11px] text-ink-muted transition-colors hover:text-ink"
                  >
                    <RotateCcw size={11} />
                    还原
                  </button>
                ) : null}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {editableColors.map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-ink-muted">
                    <input
                      type="color"
                      aria-label={`自定义${label}颜色`}
                      value={overrides[key] ?? active.colors[key]}
                      onChange={(event) => setThemeColor(key, event.target.value)}
                      className="h-7 w-7 cursor-pointer rounded-lg border border-line bg-surface p-0.5"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
