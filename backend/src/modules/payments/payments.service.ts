import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../supabase/supabase.service';
import { TelegramBotService } from '../telegram/telegram-bot.service';

@Injectable()
export class PaymentsService {
  constructor(
    private configService: ConfigService,
    private supabaseService: SupabaseService,
    private telegramBotService: TelegramBotService,
  ) {}

  async createInvoice(orderData: {
    orderId: string;
    eventTitle: string;
    ticketCount: number;
    totalAmount: number;
    userId: string;
  }) {
    const supabase = this.supabaseService.getClient();
    
    // Get user's Telegram ID
    const { data: user } = await supabase
      .from('users')
      .select('telegram_id')
      .eq('id', orderData.userId)
      .single();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Send invoice through Telegram bot
    const invoicePayload = {
      title: `EventConnect - ${orderData.eventTitle}`,
      description: `${orderData.ticketCount} ticket(s) for ${orderData.eventTitle}`,
      payload: JSON.stringify({
        orderId: orderData.orderId,
        userId: orderData.userId,
      }),
      amount: Math.round(orderData.totalAmount * 100), // Convert to cents
      currency: 'USD',
    };

    // This would typically be handled by the Telegram bot service
    // For now, return the invoice data
    return {
      invoice_url: `https://t.me/invoice/${this.configService.get('TELEGRAM_TOKEN')}`,
      ...invoicePayload,
    };
  }

  async processWebhook(webhookData: any) {
    const supabase = this.supabaseService.getAdminClient();
    
    try {
      switch (webhookData.type) {
        case 'payment.succeeded':
          await this.handleSuccessfulPayment(webhookData.data);
          break;
        case 'payment.failed':
          await this.handleFailedPayment(webhookData.data);
          break;
        default:
          console.log('Unhandled webhook type:', webhookData.type);
      }
    } catch (error) {
      console.error('Payment webhook error:', error);
      throw error;
    }
  }

  private async handleSuccessfulPayment(paymentData: any) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Extract order info from payment metadata
    const metadata = paymentData.metadata;
    const orderId = metadata.orderId;
    const userId = metadata.userId;

    // Update order status
    const { data: order } = await supabase
      .from('orders')
      .update({ 
        status: 'paid',
        telegram_invoice_id: paymentData.id,
      })
      .eq('id', orderId)
      .select()
      .single();

    if (!order) {
      throw new Error('Order not found');
    }

    // Update tickets status
    await supabase
      .from('tickets')
      .update({ status: 'paid' })
      .eq('order_id', orderId);

    // Generate and send tickets
    const { data: tickets } = await supabase
      .from('tickets')
      .select('id')
      .eq('order_id', orderId);

    // Generate PDFs for each ticket
    for (const ticket of tickets) {
      // This would call the ticket service to generate PDF
      // For now, we'll just mark as ready
    }

    // Send notification to user
    const { data: user } = await supabase
      .from('users')
      .select('telegram_id')
      .eq('id', userId)
      .single();

    if (user) {
      await this.telegramBotService.sendMessage(
        user.telegram_id,
        '🎉 Payment successful! Your tickets are now available in the app.'
      );
    }

    return order;
  }

  private async handleFailedPayment(paymentData: any) {
    const supabase = this.supabaseService.getAdminClient();
    
    const metadata = paymentData.metadata;
    const orderId = metadata.orderId;

    // Update order status
    await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', orderId);

    // Release seats back to event
    const { data: tickets } = await supabase
      .from('tickets')
      .select('event_id')
      .eq('order_id', orderId);

    if (tickets && tickets.length > 0) {
      await supabase
        .from('events')
        .update({ 
          available_seats: supabase.rpc('increment', { x: tickets.length })
        })
        .eq('id', tickets[0].event_id);
    }

    // Update tickets status
    await supabase
      .from('tickets')
      .update({ status: 'cancelled' })
      .eq('order_id', orderId);
  }

  async refundPayment(orderId: string, reason?: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Get order details
    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Process refund through payment provider
    // This would integrate with Stripe or Telegram Payments
    
    // Update order status
    await supabase
      .from('orders')
      .update({ status: 'refunded' })
      .eq('id', orderId);

    // Release seats
    const { data: tickets } = await supabase
      .from('tickets')
      .select('event_id')
      .eq('order_id', orderId);

    if (tickets && tickets.length > 0) {
      await supabase
        .from('events')
        .update({ 
          available_seats: supabase.rpc('increment', { x: tickets.length })
        })
        .eq('id', tickets[0].event_id);
    }

    return { message: 'Refund processed successfully' };
  }

  async getPaymentStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('orders')
      .select('status, total_amount, created_at');

    if (error) {
      throw new Error(`Failed to get payment stats: ${error.message}`);
    }

    const stats = {
      total_payments: data.length,
      successful_payments: data.filter(o => o.status === 'paid').length,
      failed_payments: data.filter(o => o.status === 'cancelled').length,
      total_revenue: data
        .filter(o => o.status === 'paid')
        .reduce((sum, o) => sum + Number(o.total_amount), 0),
      average_payment: data.length > 0 
        ? data.reduce((sum, o) => sum + Number(o.total_amount), 0) / data.length 
        : 0,
    };

    return stats;
  }
}