export interface User {
  id: string
  telegram_id: string
  username?: string
  first_name?: string
  last_name?: string
  role: 'user' | 'promoter' | 'manager' | 'admin'
  is_verified: boolean
  location?: {
    lat: number
    lng: number
  }
  avatar_url?: string
  bio?: string
  phone?: string
  email?: string
  created_at: string
  updated_at: string
}

export interface Event {
  id: string
  title: string
  description?: string
  category?: string
  date: string
  venue_name?: string
  venue_address?: string
  venue_location?: {
    lat: number
    lng: number
  }
  price: number
  available_seats: number
  total_seats: number
  image_url?: string
  video_url?: string
  audio_url?: string
  organizer_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  organizer?: User
}

export interface Ticket {
  id: string
  event_id: string
  user_id: string
  order_id?: string
  seat_number?: string
  price: number
  status: 'reserved' | 'paid' | 'used' | 'cancelled'
  qr_code?: string
  pdf_url?: string
  used_at?: string
  created_at: string
  updated_at: string
  event?: Event
  order?: Order
}

export interface Order {
  id: string
  user_id: string
  total_amount: number
  status: 'pending' | 'paid' | 'cancelled' | 'refunded'
  telegram_invoice_id?: string
  payment_method: string
  created_at: string
  updated_at: string
  tickets?: Ticket[]
}

export interface Vacancy {
  id: string
  title: string
  description?: string
  role: 'promoter' | 'manager' | 'security' | 'staff' | 'other'
  location?: string
  salary_min?: number
  salary_max?: number
  requirements?: string
  is_active: boolean
  created_by: string
  created_at: string
  updated_at: string
  creator?: User
}

export interface VacancyApplication {
  id: string
  vacancy_id: string
  user_id: string
  status: 'pending' | 'reviewed' | 'accepted' | 'rejected'
  message?: string
  created_at: string
  updated_at: string
  vacancy?: Vacancy
  user?: User
}

export interface Match {
  id: string
  sender_id: string
  receiver_id: string
  action: 'like' | 'pass'
  is_mutual: boolean
  created_at: string
  user?: User
}

export interface Promotion {
  id: string
  promoter_id: string
  event_id: string
  tickets_sold: number
  commission_rate: number
  total_commission: number
  created_at: string
  updated_at: string
  promoter?: User
  event?: Event
}

export interface MediaFile {
  id: string
  event_id?: string
  type: 'video' | 'audio' | 'image'
  url: string
  title?: string
  description?: string
  duration?: number
  created_at: string
  event?: Event
}

export interface NearbyUser extends Omit<User, 'location'> {
  distance_km: number
}

export interface SwipeAction {
  receiver_id: string
  action: 'like' | 'pass'
}

export interface BookingData {
  event_id: string
  seat_count?: number
  seat_numbers?: string[]
}

export interface CartItem {
  event: Event
  quantity: number
  seatNumbers?: string[]
}

export interface FilterOptions {
  category?: string
  date_from?: string
  date_to?: string
  price_min?: number
  price_max?: number
  location_lat?: number
  location_lng?: number
  radius_km?: number
  limit?: number
  offset?: number
}

export interface ApiResponse<T> {
  data: T
  error?: string
  success: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  total?: number
  page?: number
  limit?: number
  hasMore?: boolean
}

export interface DashboardStats {
  total_users: number
  verified_users: number
  total_events: number
  upcoming_events: number
  total_revenue: number
  total_tickets_sold: number
  active_promoters: number
  total_commissions: number
  open_vacancies: number
  pending_applications: number
}

export interface PromoterStats {
  total_sales: number
  total_commission: number
  active_events: number
  commission_rate: number
  recent_sales: number
}

export interface SwipeStats {
  total_swipes: number
  likes: number
  passes: number
  mutual_matches: number
  like_rate: number
}

export interface NotificationData {
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  duration?: number
}