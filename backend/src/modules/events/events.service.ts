import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { GetEventsDto } from './dto/get-events.dto';

@Injectable()
export class EventsService {
  constructor(private supabaseService: SupabaseService) {}

  async create(createEventDto: CreateEventDto, organizerId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('events')
      .insert({ ...createEventDto, organizer_id: organizerId })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create event: ${error.message}`);
    }

    return data;
  }

  async findAll(filters: GetEventsDto) {
    const { data, error } = await this.supabaseService.rpc('get_events_filtered', {
      p_category: filters.category,
      p_date_from: filters.date_from,
      p_date_to: filters.date_to,
      p_price_min: filters.price_min,
      p_price_max: filters.price_max,
      p_location_lat: filters.location_lat,
      p_location_lng: filters.location_lng,
      p_radius_km: filters.radius_km,
      p_limit: filters.limit,
      p_offset: filters.offset,
    });

    if (error) {
      throw new Error(`Failed to fetch events: ${error.message}`);
    }

    return data;
  }

  async searchEvents(searchTerm: string) {
    const { data, error } = await this.supabaseService.rpc('search_events', {
      p_search_term: searchTerm,
    });

    if (error) {
      throw new Error(`Failed to search events: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        organizer:users(id, username, first_name, last_name)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    return data;
  }

  async update(id: string, updateEventDto: UpdateEventDto, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // First check if user is organizer or admin
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', id)
      .single();

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    const { data, error } = await supabase
      .from('events')
      .update(updateEventDto)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update event: ${error.message}`);
    }

    return data;
  }

  async remove(id: string, userId: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // First check if user is organizer or admin
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', id)
      .single();

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete event: ${error.message}`);
    }

    return { message: 'Event deleted successfully' };
  }

  async getStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('events')
      .select('id, category, price, available_seats, total_seats, date')
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to get event stats: ${error.message}`);
    }

    const stats = {
      total_events: data.length,
      upcoming_events: data.filter(e => new Date(e.date) > new Date()).length,
      total_seats: data.reduce((sum, e) => sum + e.total_seats, 0),
      available_seats: data.reduce((sum, e) => sum + e.available_seats, 0),
      categories: data.reduce((acc, e) => {
        acc[e.category] = (acc[e.category] || 0) + 1;
        return acc;
      }, {}),
      average_price: data.length > 0 
        ? data.reduce((sum, e) => sum + Number(e.price), 0) / data.length 
        : 0,
    };

    return stats;
  }
}