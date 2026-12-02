/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-raised': 'rgb(var(--color-surface-raised) / <alpha-value>)',
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--color-ink-muted) / <alpha-value>)',
        line: 'rgb(var(--color-line) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        'accent-soft': 'rgb(var(--color-accent-soft) / <alpha-value>)',
        frame: 'rgb(var(--color-frame) / <alpha-value>)',
        'detail-bg': 'rgb(var(--color-detail-bg) / <alpha-value>)',
      },
      fontFamily: {
        // 中英混排：西文 Cormorant Garamond，中文思源宋体
        sans: ['var(--font-stack)'],
        display: ['var(--font-stack)'],
        // 纯中文宋体（标题/正文强调）
        cn: ['var(--font-cn)'],
        serif: ['var(--font-stack)'],
        // 纯英文与数字（品牌标识、计数）
        latin: ['var(--font-en)'],
      },
      borderRadius: {
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
      },
      maxWidth: {
        shell: '1440px',
      },
    },
  },
  plugins: [],
}
