import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AdminService {
  constructor(private supabaseService: SupabaseService) {}

  async getDashboardStats() {
    const { data, error } = await this.supabaseService.adminRpc('get_admin_dashboard_stats');

    if (error) {
      throw new Error(`Failed to get dashboard stats: ${error.message}`);
    }

    return data;
  }

  async getUsersByRole() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('users')
      .select('role, is_verified, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get users by role: ${error.message}`);
    }

    const stats = {
      total: data.length,
      by_role: data.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {}),
      verified: data.filter(u => u.is_verified).length,
      unverified: data.filter(u => !u.is_verified).length,
      recent: data.filter(u => new Date(u.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length,
    };

    return stats;
  }

  async getRevenueStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('orders')
      .select('total_amount, status, created_at')
      .eq('status', 'paid')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get revenue stats: ${error.message}`);
    }

    const totalRevenue = data.reduce((sum, order) => sum + Number(order.total_amount), 0);
    
    const monthlyRevenue = data.reduce((acc, order) => {
      const month = new Date(order.created_at).toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + Number(order.total_amount);
      return acc;
    }, {});

    const stats = {
      total_revenue: totalRevenue,
      total_orders: data.length,
      average_order_value: data.length > 0 ? totalRevenue / data.length : 0,
      monthly_revenue: monthlyRevenue,
      recent_revenue: data
        .filter(o => new Date(o.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
        .reduce((sum, o) => sum + Number(o.total_amount), 0),
    };

    return stats;
  }

  async getEventStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('events')
      .select('category, date, is_active, available_seats, total_seats, price');

    if (error) {
      throw new Error(`Failed to get event stats: ${error.message}`);
    }

    const stats = {
      total_events: data.length,
      active_events: data.filter(e => e.is_active).length,
      upcoming_events: data.filter(e => new Date(e.date) > new Date()).length,
      past_events: data.filter(e => new Date(e.date) <= new Date()).length,
      by_category: data.reduce((acc, event) => {
        acc[event.category] = (acc[event.category] || 0) + 1;
        return acc;
      }, {}),
      total_seats: data.reduce((sum, e) => sum + e.total_seats, 0),
      available_seats: data.reduce((sum, e) => sum + e.available_seats, 0),
      sold_seats: data.reduce((sum, e) => sum + (e.total_seats - e.available_seats), 0),
      average_price: data.length > 0 ? data.reduce((sum, e) => sum + Number(e.price), 0) / data.length : 0,
    };

    return stats;
  }

  async getPromoterStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('promotions')
      .select(`
        promoter_id,
        tickets_sold,
        total_commission,
        commission_rate,
        created_at,
        promoter:users(id, telegram_id, username, first_name, last_name)
      `);

    if (error) {
      throw new Error(`Failed to get promoter stats: ${error.message}`);
    }

    const stats = {
      total_promoters: new Set(data.map(p => p.promoter_id)).size,
      active_promoters: data.filter(p => p.tickets_sold > 0).length,
      total_tickets_sold: data.reduce((sum, p) => sum + p.tickets_sold, 0),
      total_commissions: data.reduce((sum, p) => sum + Number(p.total_commission), 0),
      average_commission: data.length > 0 ? data.reduce((sum, p) => sum + Number(p.total_commission), 0) / data.length : 0,
      top_promoters: data
        .sort((a, b) => b.tickets_sold - a.tickets_sold)
        .slice(0, 10)
        .map(p => ({
          ...p.promoter,
          tickets_sold: p.tickets_sold,
          total_commission: p.total_commission,
        })),
    };

    return stats;
  }

  async getSystemHealth() {
    const supabase = this.supabaseService.getAdminClient();
    
    // Check database connectivity
    const { data: healthCheck, error } = await supabase
      .from('users')
      .select('count')
      .limit(1);

    const isHealthy = !error;

    const stats = {
      database_status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error?.message || null,
    };

    return stats;
  }
}