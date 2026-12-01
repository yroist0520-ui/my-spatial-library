/**
 * 统一主题系统
 * 主题只定义颜色令牌，所有页面通过 CSS 变量消费，保证跨页面一致。
 */

export interface ThemeColors {
  canvas: string
  surface: string
  surfaceRaised: string
  ink: string
  inkMuted: string
  line: string
  accent: string
  accentSoft: string
  shelf: string
  detailBg: string
}

export interface Theme {
  id: string
  name: string
  caption: string
  colors: ThemeColors
  /** 详情页是否为深色主题（影响遮罩与文字策略） */
  dark: boolean
}

/** 把 #rrggbb 转成 Tailwind 配置使用的 "r g b" 形式 */
export function hexToRgbTriple(hex: string): string {
  const value = hex.replace('#', '')
  const normalized = value.length === 3
    ? value.split('').map((char) => char + char).join('')
    : value
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  if ([r, g, b].some((channel) => Number.isNaN(channel))) {
    return '247 246 242'
  }
  return `${r} ${g} ${b}`
}

export const presetThemes: Theme[] = [
  {
    id: 'paper',
    name: '宣纸',
    caption: 'WARM PAPER',
    dark: false,
    colors: {
      canvas: '#f7f6f2',
      surface: '#ffffff',
      surfaceRaised: '#faf9f6',
      ink: '#1f201e',
      inkMuted: '#6b6c67',
      line: '#e0ded6',
      accent: '#596a58',
      accentSoft: '#e7ece4',
      shelf: '#9b8268',
      detailBg: '#f2f0e9',
    },
  },
  {
    id: 'ink',
    name: '墨夜',
    caption: 'MIDNIGHT INK',
    dark: true,
    colors: {
      canvas: '#16181c',
      surface: '#202329',
      surfaceRaised: '#282c33',
      ink: '#f2efe8',
      inkMuted: '#a6a59f',
      line: '#34383f',
      accent: '#c2a878',
      accentSoft: '#333028',
      shelf: '#6b5b46',
      detailBg: '#101216',
    },
  },
  {
    id: 'clay',
    name: '陶土',
    caption: 'RED CLAY',
    dark: false,
    colors: {
      canvas: '#f6f1ec',
      surface: '#fffdfb',
      surfaceRaised: '#f8f1eb',
      ink: '#2b2320',
      inkMuted: '#806f66',
      line: '#e8ddd4',
      accent: '#a9603f',
      accentSoft: '#f4e4d9',
      shelf: '#a97b5c',
      detailBg: '#efe6de',
    },
  },
  {
    id: 'moss',
    name: '苔庭',
    caption: 'MOSS GARDEN',
    dark: false,
    colors: {
      canvas: '#f0f3ef',
      surface: '#fdfefd',
      surfaceRaised: '#f5f8f4',
      ink: '#1e2a24',
      inkMuted: '#65756b',
      line: '#dbe3db',
      accent: '#4a7355',
      accentSoft: '#e2ece2',
      shelf: '#8a8f6e',
      detailBg: '#e7ede7',
    },
  },
]

export function getTheme(id: string): Theme {
  return presetThemes.find((theme) => theme.id === id) ?? presetThemes[0]
}

export function applyTheme(theme: Theme, overrides?: Partial<ThemeColors>): void {
  if (typeof document === 'undefined') {
    return
  }
  const root = document.documentElement
  const colors = { ...theme.colors, ...overrides }
  const tokens: Array<[keyof ThemeColors, string]> = [
    ['canvas', '--color-canvas'],
    ['surface', '--color-surface'],
    ['surfaceRaised', '--color-surface-raised'],
    ['ink', '--color-ink'],
    ['inkMuted', '--color-ink-muted'],
    ['line', '--color-line'],
    ['accent', '--color-accent'],
    ['accentSoft', '--color-accent-soft'],
    ['shelf', '--color-shelf'],
    ['detailBg', '--color-detail-bg'],
  ]
  for (const [key, cssVar] of tokens) {
    root.style.setProperty(cssVar, hexToRgbTriple(colors[key]))
  }
  root.dataset.theme = theme.id
  root.dataset.themeDark = String(theme.dark)
}
