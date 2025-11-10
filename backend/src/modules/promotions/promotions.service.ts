import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class PromotionsService {
  constructor(private supabaseService: SupabaseService) {}

  async create(promoterId: string, eventId: string, commissionRate: number = 10) {
    const supabase = this.supabaseService.getClient();
    
    // Check if event exists
    const { data: event } = await supabase
      .from('events')
      .select('id, title')
      .eq('id', eventId)
      .single();

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Check if promotion already exists
    const { data: existing } = await supabase
      .from('promotions')
      .select('*')
      .eq('promoter_id', promoterId)
      .eq('event_id', eventId)
      .single();

    if (existing) {
      throw new BadRequestException('Promotion already exists for this event');
    }

    const { data, error } = await supabase
      .from('promotions')
      .insert({
        promoter_id: promoterId,
        event_id: eventId,
        commission_rate: commissionRate,
      })
      .select(`
        *,
        event:events(id, title, date, venue_name, price, image_url)
      `)
      .single();

    if (error) {
      throw new Error(`Failed to create promotion: ${error.message}`);
    }

    return data;
  }

  async findAll(promoterId?: string, limit = 50, offset = 0) {
    const supabase = this.supabaseService.getClient();
    
    let query = supabase
      .from('promotions')
      .select(`
        *,
        promoter:users(id, telegram_id, username, first_name, last_name),
        event:events(id, title, date, venue_name, price, image_url)
      `)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (promoterId) {
      query = query.eq('promoter_id', promoterId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch promotions: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('promotions')
      .select(`
        *,
        promoter:users(id, telegram_id, username, first_name, last_name),
        event:events(id, title, date, venue_name, price, image_url)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Promotion with ID ${id} not found`);
    }

    return data;
  }

  async update(id: string, updateData: any, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user owns this promotion or is admin
    const { data: promotion } = await supabase
      .from('promotions')
      .select('promoter_id')
      .eq('id', id)
      .single();

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    const { data, error } = await supabase
      .from('promotions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update promotion: ${error.message}`);
    }

    return data;
  }

  async recordSale(promotionId: string, ticketsSold: number, ticketPrice: number) {
    const supabase = this.supabaseService.getAdminClient();
    
    const commission = (ticketsSold * ticketPrice) * 0.10; // 10% commission
    
    const { data, error } = await supabase
      .from('promotions')
      .update({
        tickets_sold: supabase.rpc('increment', { x: ticketsSold }),
        total_commission: supabase.rpc('increment', { x: commission }),
      })
      .eq('id', promotionId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to record sale: ${error.message}`);
    }

    return data;
  }

  async getPromoterStats(promoterId: string) {
    const { data, error } = await this.supabaseService.rpc('get_promoter_stats', {
      p_promoter_id: promoterId,
    });

    if (error) {
      throw new Error(`Failed to get promoter stats: ${error.message}`);
    }

    return data;
  }

  async getEventPromotions(eventId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('promotions')
      .select(`
        *,
        promoter:users(id, telegram_id, username, first_name, last_name, avatar_url)
      `)
      .eq('event_id', eventId)
      .order('tickets_sold', { ascending: false });

    if (error) {
      throw new Error(`Failed to get event promotions: ${error.message}`);
    }

    return data;
  }

  async delete(id: string, userId: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Check if user owns this promotion or is admin
    const { data: promotion } = await supabase
      .from('promotions')
      .select('promoter_id')
      .eq('id', id)
      .single();

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    const { error } = await supabase
      .from('promotions')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete promotion: ${error.message}`);
    }

    return { message: 'Promotion deleted successfully' };
  }
}