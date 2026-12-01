import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info)
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) {
      return this.props.children
    }

    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="surface-card max-w-lg p-8">
          <p className="note-label">SOMETHING WENT WRONG</p>
          <h1 className="mt-2 font-display text-2xl tracking-tight">页面暂时无法载入</h1>
          <p className="mt-3 text-sm leading-7 text-ink-muted">{error.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-ink px-4 py-2 text-sm text-white transition-opacity hover:opacity-90"
          >
            重新加载
          </button>
        </div>
      </div>
    )
  }
}
