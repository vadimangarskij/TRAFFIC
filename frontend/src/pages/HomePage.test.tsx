import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { HomePage } from '../pages/HomePage'
import { AuthProvider } from '../contexts/AuthContext'
import { TelegramProvider } from '../contexts/TelegramContext'

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
})

const renderWithProviders = (ui: React.ReactElement) => {
  const testQueryClient = createTestQueryClient()
  
  return render(
    <QueryClientProvider client={testQueryClient}>
      <BrowserRouter>
        <TelegramProvider>
          <AuthProvider>
            {ui}
          </AuthProvider>
        </TelegramProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

describe('HomePage', () => {
  it('renders welcome message', () => {
    renderWithProviders(<HomePage />)
    
    expect(screen.getByText('Welcome to EventConnect')).toBeInTheDocument()
  })

  it('displays navigation features', () => {
    renderWithProviders(<HomePage />)
    
    expect(screen.getByText('Browse Events')).toBeInTheDocument()
    expect(screen.getByText('Meet People')).toBeInTheDocument()
    expect(screen.getByText('Find Jobs')).toBeInTheDocument()
    expect(screen.getByText('Media Content')).toBeInTheDocument()
  })

  it('shows statistics', () => {
    renderWithProviders(<HomePage />)
    
    expect(screen.getByText('500+')).toBeInTheDocument()
    expect(screen.getByText('10K+')).toBeInTheDocument()
    expect(screen.getByText('50K+')).toBeInTheDocument()
    expect(screen.getByText('500+')).toBeInTheDocument()
  })

  it('navigates to features when clicked', async () => {
    renderWithProviders(<HomePage />)
    
    const eventsLink = screen.getByText('Browse Events')
    fireEvent.click(eventsLink)
    
    await waitFor(() => {
      expect(window.location.pathname).toBe('/afisha')
    })
  })
})