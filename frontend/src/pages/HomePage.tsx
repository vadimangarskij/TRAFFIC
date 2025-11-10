import React from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { 
  Calendar, 
  Heart, 
  Briefcase, 
  Music, 
  MapPin, 
  Ticket,
  Users,
  TrendingUp,
  Star,
  ArrowRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import { useTelegram } from '@/contexts/TelegramContext'
import { cn } from '@/lib/utils'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100,
    },
  },
}

export function HomePage() {
  const { user } = useAuth()
  const { showAlert, hapticImpact } = useTelegram()

  const features = [
    {
      icon: <Calendar className="h-8 w-8" />,
      title: 'Browse Events',
      description: 'Discover amazing events near you',
      color: 'from-blue-500 to-cyan-500',
      link: '/afisha',
    },
    {
      icon: <Heart className="h-8 w-8" />,
      title: 'Meet People',
      description: 'Connect with others through swipes',
      color: 'from-pink-500 to-rose-500',
      link: '/tinder',
    },
    {
      icon: <Briefcase className="h-8 w-8" />,
      title: 'Find Jobs',
      description: 'Apply for event-related positions',
      color: 'from-green-500 to-emerald-500',
      link: '/vacancies',
    },
    {
      icon: <Music className="h-8 w-8" />,
      title: 'Media Content',
      description: 'Watch videos and listen to music from events',
      color: 'from-purple-500 to-indigo-500',
      link: '/media',
    },
  ]

  const stats = [
    { label: 'Events', value: '500+', icon: <Calendar className="h-4 w-4" /> },
    { label: 'Users', value: '10K+', icon: <Users className="h-4 w-4" /> },
    { label: 'Tickets Sold', value: '50K+', icon: <Ticket className="h-4 w-4" /> },
    { label: 'Promoters', value: '500+', icon: <TrendingUp className="h-4 w-4" /> },
  ]

  const handleFeatureClick = (link: string) => {
    hapticImpact('light')
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Welcome Section */}
      <motion.div variants={itemVariants} className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gradient">
          Welcome to EventConnect
        </h1>
        <p className="text-lg text-muted-foreground">
          {user 
            ? `Hello, ${user.first_name || user.username}! 🎉`
            : 'Book tickets, meet people, discover events'
          }
        </p>
      </motion.div>

      {/* Stats Section */}
      <motion.div variants={itemVariants}>
        <Card className="p-6">
          <div className="grid grid-cols-2 gap-4">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex items-center justify-center gap-2 text-primary mb-1">
                  {stat.icon}
                  <span className="text-2xl font-bold">{stat.value}</span>
                </div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Features Grid */}
      <motion.div variants={itemVariants} className="space-y-4">
        <h2 className="text-2xl font-semibold">What would you like to do?</h2>
        <div className="grid gap-4">
          {features.map((feature, index) => (
            <Link
              key={index}
              to={feature.link}
              onClick={() => handleFeatureClick(feature.link)}
            >
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group"
              >
                <Card className="p-6 hover:shadow-xl transition-all duration-300 cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      'p-3 rounded-xl bg-gradient-to-r text-white',
                      feature.color
                    )}>
                      {feature.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {feature.description}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </Card>
              </motion.div>
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Quick Actions */}
      {user?.role === 'promoter' && (
        <motion.div variants={itemVariants} className="space-y-4">
          <h2 className="text-2xl font-semibold">Promoter Dashboard</h2>
          <div className="grid gap-4">
            <Link to="/promoter">
              <Card className="p-6 hover:shadow-xl transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">View Sales</h3>
                    <p className="text-sm text-muted-foreground">
                      Track your commissions and sales
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </Card>
            </Link>
          </div>
        </motion.div>
      )}

      {(user?.role === 'admin' || user?.role === 'manager') && (
        <motion.div variants={itemVariants} className="space-y-4">
          <h2 className="text-2xl font-semibold">Admin Panel</h2>
          <div className="grid gap-4">
            <Link to="/admin">
              <Card className="p-6 hover:shadow-xl transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white">
                    <Star className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">Admin Dashboard</h3>
                    <p className="text-sm text-muted-foreground">
                      Manage users, events, and view analytics
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </Card>
            </Link>
          </div>
        </motion.div>
      )}

      {/* Location Info */}
      <motion.div variants={itemVariants}>
        <Card className="p-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <MapPin className="h-5 w-5" />
            <span className="text-sm">
              Enable location to find events and people near you
            </span>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  )
}