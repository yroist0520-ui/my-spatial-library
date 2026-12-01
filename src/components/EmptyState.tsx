import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description: string
  meta?: string
  action?: ReactNode
}

export function EmptyState({ title, description, meta, action }: EmptyStateProps) {
  return (
    <div className="surface-card flex min-h-64 flex-col items-center justify-center p-10 text-center">
      <div className="mb-5 h-10 w-10 rounded-full border border-line" aria-hidden="true" />
      <h2 className="font-display text-xl tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-7 text-ink-muted">{description}</p>
      {meta ? <p className="note-label mt-6">{meta}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}
