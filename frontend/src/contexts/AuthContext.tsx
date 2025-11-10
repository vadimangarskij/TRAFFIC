import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useTelegram } from './TelegramContext'
import { api } from '@/lib/api'
import { User } from '@/types'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: () => Promise<void>
  logout: () => void
  updateUser: (data: Partial<User>) => Promise<void>
  updateLocation: (lat: number, lng: number) => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { user: telegramUser, isReady } = useTelegram()

  useEffect(() => {
    if (isReady && telegramUser) {
      initializeAuth()
    } else if (isReady && !telegramUser) {
      setIsLoading(false)
    }
  }, [isReady, telegramUser])

  const initializeAuth = async () => {
    try {
      setIsLoading(true)
      
      // First, login or register the user
      await login()
      
      // Then fetch full user profile
      const response = await api.get('/users/profile')
      setUser(response.data)
    } catch (error) {
      console.error('Auth initialization failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const login = async () => {
    if (!telegramUser) {
      throw new Error('Telegram user not available')
    }

    try {
      // Create or get user from backend
      const response = await api.post('/auth/telegram', {
        telegram_id: telegramUser.id.toString(),
        username: telegramUser.username,
        first_name: telegramUser.first_name,
        last_name: telegramUser.last_name,
        auth_date: telegramUser.auth_date,
        hash: telegramUser.hash,
      })

      // Store token
      if (response.data.access_token) {
        localStorage.setItem('token', response.data.access_token)
        api.defaults.headers.common['Authorization'] = `Bearer ${response.data.access_token}`
      }

      return response.data
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('token')
    delete api.defaults.headers.common['Authorization']
  }

  const updateUser = async (data: Partial<User>) => {
    try {
      const response = await api.patch('/users/profile', data)
      setUser(prev => prev ? { ...prev, ...response.data } : null)
      return response.data
    } catch (error) {
      console.error('Failed to update user:', error)
      throw error
    }
  }

  const updateLocation = async (lat: number, lng: number) => {
    try {
      const response = await api.patch('/users/location', { lat, lng })
      setUser(prev => prev ? { ...prev, location: { lat, lng } } : null)
      return response.data
    } catch (error) {
      console.error('Failed to update location:', error)
      throw error
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
    updateLocation,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}