import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  Users,
  Share2,
  Heart,
  Ticket,
  Play,
  Music,
  Image as ImageIcon
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { eventsApi } from '@/lib/api'
import { Event } from '@/types'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { useTelegram } from '@/contexts/TelegramContext'
import ReactPlayer from 'react-player'

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { openLink, hapticImpact, showAlert } = useTelegram()
  const [isLiked, setIsLiked] = useState(false)

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!).then(res => res.data),
    enabled: !!id,
  })

  const handleBookTickets = () => {
    hapticImpact('medium')
    navigate(`/booking/${id}`)
  }

  const handleShare = () => {
    hapticImpact('light')
    const text = `Check out this event: ${event?.title} - ${formatDate(event?.date || '')}`
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        text,
        url: window.location.href,
      })
    } else {
      openLink(`https://t.me/share/url?url=${window.location.href}&text=${encodeURIComponent(text)}`)
    }
  }

  const handleLike = () => {
    hapticImpact('light')
    setIsLiked(!isLiked)
  }

  const handlePlayMedia = (url: string, type: 'video' | 'audio') => {
    hapticImpact('light')
    // Open media player or navigate to media page
    navigate(`/media?file=${encodeURIComponent(url)}&type=${type}`)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-semibold mb-2">Event not found</h3>
        <Button onClick={() => navigate('/afisha')}>
          Back to Events
        </Button>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/afisha')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold flex-1">Event Details</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLike}
            className={isLiked ? 'text-red-500' : ''}
          >
            <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleShare}
          >
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Event Image */}
      {event.image_url && (
        <Card className="overflow-hidden">
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full h-64 object-cover"
          />
        </Card>
      )}

      {/* Event Info */}
      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">{event.title}</h2>
          {event.category && (
            <span className="inline-block px-3 py-1 text-sm rounded-full bg-primary/10 text-primary">
              {event.category}
            </span>
          )}
        </div>

        {event.description && (
          <p className="text-muted-foreground leading-relaxed">
            {event.description}
          </p>
        )}

        <div className="grid gap-3">
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-primary" />
            <span>{formatDate(event.date)}</span>
          </div>
          
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-primary" />
            <span>{formatDateTime(event.date)}</span>
          </div>

          {event.venue_name && (
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" />
              <span>{event.venue_name}</span>
            </div>
          )}

          {event.venue_address && (
            <div className="flex items-center gap-3 ml-8">
              <span className="text-muted-foreground text-sm">
                {event.venue_address}
              </span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-primary" />
            <span className="font-semibold">
              {event.price > 0 ? formatCurrency(event.price) : 'Free'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" />
            <span>
              {event.available_seats} of {event.total_seats} seats available
            </span>
          </div>
        </div>
      </Card>

      {/* Media Content */}
      {(event.video_url || event.audio_url) && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Media</h3>
          <div className="grid gap-4">
            {event.video_url && (
              <div className="relative">
                <ReactPlayer
                  url={event.video_url}
                  width="100%"
                  height={200}
                  light={event.image_url}
                  playing={false}
                  controls={true}
                  className="rounded-lg overflow-hidden"
                />
              </div>
            )}
            
            {event.audio_url && (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/5">
                <Music className="h-6 w-6 text-primary" />
                <div className="flex-1">
                  <p className="font-medium">Audio Available</p>
                  <p className="text-sm text-muted-foreground">Listen to event audio</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handlePlayMedia(event.audio_url!, 'audio')}
                >
                  <Play className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Organizer Info */}
      {event.organizer && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Organizer</h3>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gradient-to-r from-primary to-accent flex items-center justify-center text-white font-bold">
              {event.organizer.first_name?.[0] || event.organizer.username?.[0] || 'O'}
            </div>
            <div>
              <p className="font-medium">
                {event.organizer.first_name} {event.organizer.last_name}
              </p>
              <p className="text-sm text-muted-foreground">
                @{event.organizer.username}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Book Tickets Button */}
      <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm p-4 -mx-4">
        <Button
          onClick={handleBookTickets}
          className="w-full"
          size="lg"
          disabled={event.available_seats === 0}
        >
          <Ticket className="h-5 w-5 mr-2" />
          {event.available_seats === 0 
            ? 'Sold Out' 
            : event.price > 0 
              ? `Book Tickets - ${formatCurrency(event.price)}` 
              : 'Register for Free'
          }
        </Button>
      </div>
    </motion.div>
  )
}