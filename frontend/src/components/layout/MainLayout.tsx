import React, { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Home, 
  Calendar, 
  Heart, 
  Briefcase, 
  User, 
  Menu, 
  X,
  Music,
  Users,
  Settings,
  LogOut,
  ChevronRight,
  Ticket,
  TrendingUp,
  Shield
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import { useTelegram } from '@/contexts/TelegramContext'
import { cn } from '@/lib/utils'

interface NavItem {
  id: string
  label: string
  icon: React.ReactNode
  path: string
  badge?: number
  requiresRole?: string[]
}

export function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const { showAlert } = useTelegram()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    showAlert('You have been logged out')
  }

  const mainNavItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" />, path: '/home' },
    { id: 'afisha', label: 'Events', icon: <Calendar className="h-5 w-5" />, path: '/afisha' },
    { id: 'tinder', label: 'Social', icon: <Heart className="h-5 w-5" />, path: '/tinder' },
    { id: 'vacancies', label: 'Jobs', icon: <Briefcase className="h-5 w-5" />, path: '/vacancies' },
    { id: 'media', label: 'Media', icon: <Music className="h-5 w-5" />, path: '/media' },
  ]

  const secondaryNavItems: NavItem[] = [
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" />, path: '/profile' },
    ...(user?.role === 'promoter' ? [
      { id: 'promoter', label: 'Dashboard', icon: <TrendingUp className="h-5 w-5" />, path: '/promoter', requiresRole: ['promoter'] }
    ] : []),
    ...(user?.role === 'admin' || user?.role === 'manager' ? [
      { id: 'admin', label: 'Admin', icon: <Shield className="h-5 w-5" />, path: '/admin', requiresRole: ['admin', 'manager'] }
    ] : []),
  ]

  const NavItemComponent = ({ item, isSecondary = false }: { item: NavItem, isSecondary?: boolean }) => {
    const isActive = location.pathname === item.path
    
    return (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          navigate(item.path)
          setIsSidebarOpen(false)
        }}
        className={cn(
          'w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200',
          isActive 
            ? 'bg-primary/20 text-primary border border-primary/30' 
            : 'hover:bg-white/10 text-foreground/80 hover:text-foreground',
          isSecondary && 'mt-2 pt-4 border-t border-white/10'
        )}
      >
        <div className="flex items-center gap-3">
          {item.icon}
          <span className="font-medium">{item.label}</span>
        </div>
        <div className="flex items-center gap-2">
          {item.badge && (
            <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
              {item.badge}
            </span>
          )}
          <ChevronRight className="h-4 w-4 opacity-50" />
        </div>
      </motion.button>
    )
  }

  return (
    <div className="telegram-app flex">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ x: isSidebarOpen ? 0 : -300 }}
        className="fixed top-0 left-0 h-full w-72 glass border-r border-white/20 z-40 overflow-y-auto"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-2xl font-bold text-gradient">EventConnect</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* User Profile */}
          {user && (
            <Card className="mb-6 p-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-primary to-accent flex items-center justify-center text-white font-bold">
                  {user.first_name?.[0] || user.username?.[0] || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {user.first_name} {user.last_name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    @{user.username}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full',
                      user.role === 'admin' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                      user.role === 'manager' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400' :
                      user.role === 'promoter' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' :
                      'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                    )}>
                      {user.role}
                    </span>
                    {user.is_verified && (
                      <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Navigation */}
          <nav className="space-y-2">
            {mainNavItems.map((item) => (
              <NavItemComponent key={item.id} item={item} />
            ))}
            
            {secondaryNavItems.map((item) => (
              <NavItemComponent key={item.id} item={item} isSecondary />
            ))}
          </nav>

          {/* Logout */}
          <div className="mt-8 pt-4 border-t border-white/10">
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </motion.aside>

      {/* Overlay */}
      {isSidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="glass border-b border-white/20 px-4 py-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">
                {mainNavItems.find(item => item.path === location.pathname)?.label || 'EventConnect'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {user?.role === 'promoter' && (
                <Button variant="glass" size="sm">
                  <Ticket className="h-4 w-4 mr-1" />
                  Sales
                </Button>
              )}
              {user?.role === 'admin' && (
                <Button variant="glass" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="p-4"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}