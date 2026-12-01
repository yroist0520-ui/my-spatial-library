import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('renders the four real navigation entries', () => {
    render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppShell />
      </MemoryRouter>,
    )

    expect(screen.getAllByText('首页').length).toBeGreaterThan(0)
    expect(screen.getAllByText('照片').length).toBeGreaterThan(0)
    expect(screen.getAllByText('书架').length).toBeGreaterThan(0)
    expect(screen.getAllByText('DIY').length).toBeGreaterThan(0)
  })
})
