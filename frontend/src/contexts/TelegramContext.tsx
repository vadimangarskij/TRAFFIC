import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { WebApp } from '@telegram-apps/sdk'

interface TelegramContextType {
  webApp: WebApp | null
  isReady: boolean
  user: any
  themeParams: any
  colorScheme: 'light' | 'dark'
  hapticImpact: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void
  hapticNotification: (type: 'error' | 'success' | 'warning') => void
  hapticSelection: () => void
  showAlert: (message: string) => void
  showConfirm: (message: string) => Promise<boolean>
  openLink: (url: string) => void
  openInvoice: (url: string, callback?: (status: string) => void) => void
  shareStory: (mediaUrl: string, text?: string) => void
  requestLocation: () => Promise<{ latitude: number; longitude: number } | null>
  requestContact: () => Promise<any>
  requestWriteAccess: () => Promise<boolean>
}

const TelegramContext = createContext<TelegramContextType | null>(null)

interface TelegramProviderProps {
  children: ReactNode
}

export function TelegramProvider({ children }: TelegramProviderProps) {
  const [webApp, setWebApp] = useState<WebApp | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [themeParams, setThemeParams] = useState<any>({})

  useEffect(() => {
    // Initialize Telegram WebApp
    if (typeof window !== 'undefined' && window.Telegram) {
      const telegramWebApp = window.Telegram.WebApp
      
      // Initialize SDK
      const webAppInstance = new WebApp(telegramWebApp)
      setWebApp(webAppInstance)
      
      // Set up event listeners
      telegramWebApp.ready(() => {
        setIsReady(true)
        setUser(telegramWebApp.initDataUnsafe?.user || null)
        setThemeParams(telegramWebApp.themeParams)
        
        console.log('Telegram WebApp is ready')
      })

      // Theme change listener
      telegramWebApp.onEvent('themeChanged', () => {
        setThemeParams(telegramWebApp.themeParams)
        document.documentElement.classList.toggle('dark', telegramWebApp.colorScheme === 'dark')
      })

      // Viewport change listener
      telegramWebApp.onEvent('viewportChanged', () => {
        // Handle viewport changes if needed
      })

      return () => {
        // Cleanup if needed
      }
    }
  }, [])

  const hapticImpact = (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'medium') => {
    if (webApp?.HapticFeedback) {
      webApp.HapticFeedback.impactOccurred(style)
    }
  }

  const hapticNotification = (type: 'error' | 'success' | 'warning') => {
    if (webApp?.HapticFeedback) {
      webApp.HapticFeedback.notificationOccurred(type)
    }
  }

  const hapticSelection = () => {
    if (webApp?.HapticFeedback) {
      webApp.HapticFeedback.selectionChanged()
    }
  }

  const showAlert = (message: string) => {
    if (webApp) {
      webApp.showAlert(message)
    } else {
      alert(message)
    }
  }

  const showConfirm = (message: string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (webApp) {
        webApp.showConfirm(message, (confirmed: boolean) => {
          resolve(confirmed)
        })
      } else {
        resolve(window.confirm(message))
      }
    })
  }

  const openLink = (url: string) => {
    if (webApp) {
      webApp.openLink(url)
    } else {
      window.open(url, '_blank')
    }
  }

  const openInvoice = (url: string, callback?: (status: string) => void) => {
    if (webApp) {
      webApp.openInvoice(url, callback)
    }
  }

  const shareStory = (mediaUrl: string, text?: string) => {
    if (webApp?.shareToStory) {
      webApp.shareToStory(mediaUrl, text ? { text } : undefined)
    }
  }

  const requestLocation = (): Promise<{ latitude: number; longitude: number } | null> => {
    return new Promise((resolve) => {
      if (webApp?.requestLocation) {
        webApp.requestLocation((location: any) => {
          if (location) {
            resolve({
              latitude: location.latitude,
              longitude: location.longitude,
            })
          } else {
            resolve(null)
          }
        })
      } else {
        // Fallback to browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              resolve({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              })
            },
            () => resolve(null)
          )
        } else {
          resolve(null)
        }
      }
    })
  }

  const requestContact = (): Promise<any> => {
    return new Promise((resolve) => {
      if (webApp?.requestContact) {
        webApp.requestContact((contact: any) => {
          resolve(contact)
        })
      } else {
        resolve(null)
      }
    })
  }

  const requestWriteAccess = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (webApp?.requestWriteAccess) {
        webApp.requestWriteAccess((granted: boolean) => {
          resolve(granted)
        })
      } else {
        resolve(false)
      }
    })
  }

  const value: TelegramContextType = {
    webApp,
    isReady,
    user,
    themeParams,
    colorScheme: webApp?.colorScheme || 'light',
    hapticImpact,
    hapticNotification,
    hapticSelection,
    showAlert,
    showConfirm,
    openLink,
    openInvoice,
    shareStory,
    requestLocation,
    requestContact,
    requestWriteAccess,
  }

  return (
    <TelegramContext.Provider value={value}>
      {children}
    </TelegramContext.Provider>
  )
}

export function useTelegram() {
  const context = useContext(TelegramContext)
  if (!context) {
    throw new Error('useTelegram must be used within a TelegramProvider')
  }
  return context
}

// Extend Window interface for Telegram WebApp
declare global {
  interface Window {
    Telegram: {
      WebApp: any
    }
  }
}