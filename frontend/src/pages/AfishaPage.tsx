import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { 
  Search, 
  Filter, 
  Calendar, 
  MapPin, 
  Clock,
  DollarSign,
  Users,
  Heart,
  Share2,
  ExternalLink
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { eventsApi } from '@/lib/api'
import { Event } from '@/types'
import { formatCurrency, formatDate, truncateText } from '@/lib/utils'
import { useTelegram } from '@/contexts/TelegramContext'
import Fuse from 'fuse.js'

export function AfishaPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const { openLink, hapticImpact } = useTelegram()

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventsApi.getAll().then(res => res.data),
  })

  // Fuse.js for fuzzy search
  const fuse = new Fuse(events, {
    keys: ['title', 'description', 'venue_name', 'category'],
    threshold: 0.3,
  })

  const filteredEvents = React.useMemo(() => {
    let filtered = events

    if (searchQuery) {
      const searchResults = fuse.search(searchQuery)
      filtered = searchResults.map(result => result.item)
    }

    if (selectedCategory) {
      filtered = filtered.filter(event => event.category === selectedCategory)
    }

    return filtered
  }, [events, searchQuery, selectedCategory])

  const categories = React.useMemo(() => {
    const cats = [...new Set(events.map(event => event.category).filter(Boolean))]
    return cats
  }, [events])

  const handleShareEvent = (event: Event) => {
    hapticImpact('light')
    const text = `Check out this event: ${event.title} - ${formatDate(event.date)}`
    if (navigator.share) {
      navigator.share({
        title: event.title,
        text,
        url: window.location.origin + `/event/${event.id}`,
      })
    } else {
      openLink(`https://t.me/share/url?url=${window.location.origin}/event/${event.id}&text=${encodeURIComponent(text)}`)
    }
  }

  const EventCard = ({ event, index }: { event: Event; index: number }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ y: -5 }}
      className="group"
    >
      <Link to={`/event/${event.id}`}>
        <Card className="overflow-hidden hover:shadow-xl transition-all duration-300">
          {event.image_url && (
            <div className="h-48 overflow-hidden">
              <img
                src={event.image_url}
                alt={event.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          )}
          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                  {truncateText(event.title, 50)}
                </h3>
                {event.category && (
                  <span className="inline-block px-2 py-1 text-xs rounded-full bg-primary/10 text-primary mt-1">
                    {event.category}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.preventDefault()
                  handleShareEvent(event)
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {formatDate(event.date)}
              </div>
              {event.venue_name && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {truncateText(event.venue_name, 30)}
                </div>
              )}
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                {event.price > 0 ? formatCurrency(event.price) : 'Free'}
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                {event.available_seats} seats available
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button className="w-full">
                {event.price > 0 ? 'Book Tickets' : 'Register'}
              </Button>
            </div>
          </div>
        </Card>
      </Link>
    </motion.div>
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Events</h1>
        <p className="text-muted-foreground">
          Discover amazing events near you
        </p>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
          </Button>

          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(
                selectedCategory === category ? '' : category
              )}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="space-y-4">
        {filteredEvents.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} found
            </p>
            <div className="grid gap-4">
              {filteredEvents.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} />
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No events found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search or filters
            </p>
          </div>
        )}
      </div>
    </div>
  )
}