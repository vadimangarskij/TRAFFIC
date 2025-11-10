import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTelegram } from './contexts/TelegramContext'
import { useAuth } from './contexts/AuthContext'
import { MainLayout } from './components/layout/MainLayout'
import { LoadingScreen } from './components/ui/LoadingScreen'

// Pages
import { HomePage } from './pages/HomePage'
import { AfishaPage } from './pages/AfishaPage'
import { EventDetailPage } from './pages/EventDetailPage'
import { BookingPage } from './pages/BookingPage'
import { CartPage } from './pages/CartPage'
import { TinderPage } from './pages/TinderPage'
import { MatchesPage } from './pages/MatchesPage'
import { VacanciesPage } from './pages/VacanciesPage'
import { VacancyDetailPage } from './pages/VacancyDetailPage'
import { ProfilePage } from './pages/ProfilePage'
import { PromoterDashboardPage } from './pages/PromoterDashboardPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { MediaPage } from './pages/MediaPage'
import { LoginPage } from './pages/LoginPage'

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 },
}

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.3,
}

function App() {
  const { webApp, isReady } = useTelegram()
  const { user, isLoading } = useAuth()

  useEffect(() => {
    if (webApp && isReady) {
      // Initialize Telegram WebApp
      webApp.ready()
      webApp.expand()
      
      // Set theme colors
      const colorScheme = webApp.colorScheme
      document.documentElement.classList.toggle('dark', colorScheme === 'dark')
      
      // Enable haptic feedback
      webApp.HapticFeedback.impactOccurred('medium')
      
      // Set header color
      webApp.setHeaderColor(webApp.themeParams.bg_color || '#6366f1')
      
      console.log('Telegram WebApp initialized')
    }
  }, [webApp, isReady])

  if (isLoading || !isReady) {
    return <LoadingScreen />
  }

  return (
    <div className="telegram-app">
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Navigate to="/home" replace />} />
            <Route path="home" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <HomePage />
              </motion.div>
            } />
            
            <Route path="afisha" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <AfishaPage />
              </motion.div>
            } />
            
            <Route path="event/:id" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <EventDetailPage />
              </motion.div>
            } />
            
            <Route path="booking/:eventId" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <BookingPage />
              </motion.div>
            } />
            
            <Route path="cart" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <CartPage />
              </motion.div>
            } />
            
            <Route path="tinder" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <TinderPage />
              </motion.div>
            } />
            
            <Route path="matches" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <MatchesPage />
              </motion.div>
            } />
            
            <Route path="vacancies" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <VacanciesPage />
              </motion.div>
            } />
            
            <Route path="vacancy/:id" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <VacancyDetailPage />
              </motion.div>
            } />
            
            <Route path="media" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <MediaPage />
              </motion.div>
            } />
            
            <Route path="profile" element={
              <motion.div
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
              >
                <ProfilePage />
              </motion.div>
            } />
            
            {/* Protected routes */}
            {user?.role === 'promoter' && (
              <Route path="promoter" element={
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <PromoterDashboardPage />
                </motion.div>
              } />
            )}
            
            {(user?.role === 'admin' || user?.role === 'manager') && (
              <Route path="admin" element={
                <motion.div
                  initial="initial"
                  animate="in"
                  exit="out"
                  variants={pageVariants}
                  transition={pageTransition}
                >
                  <AdminDashboardPage />
                </motion.div>
              } />
            )}
            
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
      </AnimatePresence>
    </div>
  )
}

export default App