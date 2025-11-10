import '@testing-library/jest-dom'

// Mock Telegram WebApp
Object.defineProperty(window, 'Telegram', {
  value: {
    WebApp: {
      ready: jest.fn(),
      expand: jest.fn(),
      close: jest.fn(),
      showAlert: jest.fn(),
      showConfirm: jest.fn(),
      openLink: jest.fn(),
      openInvoice: jest.fn(),
      shareToStory: jest.fn(),
      requestLocation: jest.fn(),
      requestContact: jest.fn(),
      requestWriteAccess: jest.fn(),
      HapticFeedback: {
        impactOccurred: jest.fn(),
        notificationOccurred: jest.fn(),
        selectionChanged: jest.fn(),
      },
      colorScheme: 'light',
      themeParams: {
        bg_color: '#ffffff',
        text_color: '#000000',
        hint_color: '#999999',
        link_color: '#2481cc',
        button_color: '#2481cc',
        button_text_color: '#ffffff',
      },
      initDataUnsafe: {
        user: {
          id: 12345,
          first_name: 'Test',
          last_name: 'User',
          username: 'testuser',
        },
        auth_date: Date.now() / 1000,
        hash: 'testhash',
      },
    },
  },
  writable: true,
})

// Mock IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))