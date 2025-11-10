import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class OrdersService {
  constructor(private supabaseService: SupabaseService) {}

  async findAll(userId: string, limit = 50, offset = 0) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        tickets:ticket_orders(
          ticket:events(id, title, date, venue_name)
        )
      `)
      .eq('user_id', userId)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch orders: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        tickets:ticket_orders(
          ticket:events(id, title, date, venue_name, image_url)
        )
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return data;
  }

  async updateStatus(id: string, status: string, invoiceId?: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    const updateData: any = { status };
    if (invoiceId) {
      updateData.telegram_invoice_id = invoiceId;
    }

    const { data, error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update order status: ${error.message}`);
    }

    // Update associated tickets status
    if (status === 'paid') {
      await supabase
        .from('tickets')
        .update({ status: 'paid' })
        .eq('order_id', id);
    }

    return data;
  }

  async processPayment(invoiceId: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Find order by invoice ID
    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('telegram_invoice_id', invoiceId)
      .single();

    if (error || !order) {
      throw new NotFoundException(`Order with invoice ID ${invoiceId} not found`);
    }

    // Update order status to paid
    const updatedOrder = await this.updateStatus(order.id, 'paid');

    return updatedOrder;
  }

  async cancelOrder(id: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .eq('user_id', userId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to cancel order: ${error.message}`);
    }

    // Release seats back to event
    const { data: tickets } = await supabase
      .from('tickets')
      .select('event_id, seat_count')
      .eq('order_id', id);

    if (tickets && tickets.length > 0) {
      const totalSeats = tickets.reduce((sum, ticket) => sum + (ticket.seat_count || 1), 0);
      
      await supabase
        .from('events')
        .update({ available_seats: supabase.rpc('increment', { x: totalSeats }) })
        .eq('id', tickets[0].event_id);
    }

    // Update tickets status
    await supabase
      .from('tickets')
      .update({ status: 'cancelled' })
      .eq('order_id', id);

    return data;
  }

  async getStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('orders')
      .select('status, total_amount, created_at');

    if (error) {
      throw new Error(`Failed to get order stats: ${error.message}`);
    }

    const stats = {
      total_orders: data.length,
      paid_orders: data.filter(o => o.status === 'paid').length,
      pending_orders: data.filter(o => o.status === 'pending').length,
      cancelled_orders: data.filter(o => o.status === 'cancelled').length,
      total_revenue: data
        .filter(o => o.status === 'paid')
        .reduce((sum, o) => sum + Number(o.total_amount), 0),
      average_order_value: data.length > 0
        ? data.reduce((sum, o) => sum + Number(o.total_amount), 0) / data.length
        : 0,
    };

    return stats;
  }
}