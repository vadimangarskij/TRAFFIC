import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { GetNearbyUsersDto } from './dto/get-nearby-users.dto';
import { SwipeDto, GetMatchesDto } from './dto/swipe.dto';

@Injectable()
export class TinderService {
  constructor(private supabaseService: SupabaseService) {}

  async getNearbyUsers(userId: string, filters: GetNearbyUsersDto) {
    // Get user's location if not provided
    if (!filters.lat || !filters.lng) {
      const supabase = this.supabaseService.getClient();
      const { data: user } = await supabase
        .from('users')
        .select('location')
        .eq('id', userId)
        .single();

      if (!user?.location) {
        throw new NotFoundException('User location not found');
      }

      filters.lat = user.location.lat;
      filters.lng = user.location.lng;
    }

    const { data, error } = await this.supabaseService.rpc('get_nearby_users', {
      p_user_id: userId,
      p_lat: filters.lat,
      p_lng: filters.lng,
      p_radius_km: filters.radius_km,
      p_limit: filters.limit,
    });

    if (error) {
      throw new Error(`Failed to get nearby users: ${error.message}`);
    }

    return data;
  }

  async swipe(userId: string, swipeDto: SwipeDto) {
    const { data, error } = await this.supabaseService.rpc('handle_swipe', {
      p_sender_id: userId,
      p_receiver_id: swipeDto.receiver_id,
      p_action: swipeDto.action,
    });

    if (error || !data?.success) {
      throw new Error(`Failed to process swipe: ${data?.error || error.message}`);
    }

    return data;
  }

  async getMatches(userId: string, options: GetMatchesDto) {
    const supabase = this.supabaseService.getClient();
    
    let query = supabase
      .from('matches')
      .select(`
        *,
        sender:users!matches_sender_id_fkey(id, telegram_id, username, first_name, last_name, avatar_url, bio),
        receiver:users!matches_receiver_id_fkey(id, telegram_id, username, first_name, last_name, avatar_url, bio)
      `)
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

    if (options.type === 'mutual') {
      query = query.eq('is_mutual', true);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get matches: ${error.message}`);
    }

    // Filter out self and format response
    return data.map(match => {
      const otherUser = match.sender_id === userId ? match.receiver : match.sender;
      return {
        id: match.id,
        user: otherUser,
        action: match.sender_id === userId ? match.action : null,
        is_mutual: match.is_mutual,
        created_at: match.created_at,
      };
    });
  }

  async getMutualMatches(userId: string) {
    return this.getMatches(userId, { type: 'mutual' });
  }

  async getSwipeStats(userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('matches')
      .select('action, is_mutual')
      .eq('sender_id', userId);

    if (error) {
      throw new Error(`Failed to get swipe stats: ${error.message}`);
    }

    const stats = {
      total_swipes: data.length,
      likes: data.filter(m => m.action === 'like').length,
      passes: data.filter(m => m.action === 'pass').length,
      mutual_matches: data.filter(m => m.is_mutual).length,
      like_rate: data.length > 0 ? (data.filter(m => m.action === 'like').length / data.length) * 100 : 0,
    };

    return stats;
  }

  async unmatch(userId: string, matchId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if match belongs to user
    const { data: match } = await supabase
      .from('matches')
      .select('*')
      .eq('id', matchId)
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .single();

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    // Delete the match
    const { error } = await supabase
      .from('matches')
      .delete()
      .eq('id', matchId);

    if (error) {
      throw new Error(`Failed to unmatch: ${error.message}`);
    }

    return { message: 'Match removed successfully' };
  }

  async blockUser(userId: string, blockedUserId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Remove any existing matches
    await supabase
      .from('matches')
      .delete()
      .or(`(sender_id.eq.${userId},receiver_id.eq.${blockedUserId}),(sender_id.eq.${blockedUserId},receiver_id.eq.${userId})`);

    // Create a "pass" record to prevent future matches
    await supabase
      .from('matches')
      .upsert({
        sender_id: userId,
        receiver_id: blockedUserId,
        action: 'pass',
        is_mutual: false,
      });

    return { message: 'User blocked successfully' };
  }
}