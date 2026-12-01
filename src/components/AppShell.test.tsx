import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('renders the two real navigation entries', () => {
    render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppShell />
      </MemoryRouter>,
    )

    expect(screen.getAllByText('浏览').length).toBeGreaterThan(0)
    expect(screen.getAllByText('收藏').length).toBeGreaterThan(0)
  })
})
