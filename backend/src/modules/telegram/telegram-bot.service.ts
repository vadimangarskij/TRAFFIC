import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf } from 'telegraf';
import { Context } from 'telegraf';

@Injectable()
export class TelegramBotService implements OnModuleInit {
  private bot: Telegraf<Context>;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    await this.initialize();
  }

  async initialize() {
    const token = this.configService.get<string>('TELEGRAM_TOKEN');
    if (!token) {
      console.warn('TELEGRAM_TOKEN not provided, bot will not be initialized');
      return;
    }

    this.bot = new Telegraf(token);
    this.setupHandlers();
    
    console.log('✅ Telegram Bot initialized');
  }

  private setupHandlers() {
    // Start command
    this.bot.start(async (ctx) => {
      const webAppUrl = this.configService.get<string>('APP_URL');
      
      await ctx.reply(
        '🎉 Welcome to EventConnect!\n\n' +
        'Book tickets for events, meet new people, and discover amazing experiences near you.\n\n' +
        'Click the button below to open the app:',
        {
          reply_markup: {
            inline_keyboard: [[
              {
                text: '🚀 Open EventConnect',
                web_app: { url: webAppUrl }
              }
            ]]
          }
        }
      );
    });

    // Help command
    this.bot.help(async (ctx) => {
      await ctx.reply(
        '📖 *EventConnect Help*\n\n' +
        '🎫 *Events*: Browse and book tickets for events near you\n' +
        '👥 *Social*: Match with people nearby using our swipe feature\n' +
        '💼 *Jobs*: Find and apply for event-related positions\n' +
        '📊 *Promoter*: Sell tickets and earn commissions\n\n' +
        'Use /start to open the app!',
        { parse_mode: 'Markdown' }
      );
    });

    // Web App data handler
    this.bot.on('web_app_data', async (ctx) => {
      const data = JSON.parse(ctx.webAppData.data);
      
      switch (data.action) {
        case 'book_tickets':
          await this.handleBookTickets(ctx, data);
          break;
        case 'purchase_completed':
          await this.handlePurchaseCompleted(ctx, data);
          break;
        default:
          await ctx.reply('Unknown action received');
      }
    });

    // Error handler
    this.bot.catch((err, ctx) => {
      console.error('Telegram Bot Error:', err);
      ctx.reply('An error occurred. Please try again later.');
    });
  }

  private async handleBookTickets(ctx: Context, data: any) {
    try {
      // Create Telegram invoice
      await ctx.replyWithInvoice({
        title: `EventConnect - ${data.eventTitle}`,
        description: `${data.ticketCount} ticket(s) for ${data.eventTitle}`,
        payload: JSON.stringify({
          orderId: data.orderId,
          userId: data.userId,
        }),
        provider_token: '', // Use Telegram Payments provider
        start_parameter: 'eventconnect-payment',
        currency: 'USD',
        prices: [{
          label: 'Tickets',
          amount: Math.round(data.totalAmount * 100), // Convert to cents
        }],
      });
    } catch (error) {
      console.error('Invoice creation error:', error);
      await ctx.reply('Failed to create payment invoice. Please try again.');
    }
  }

  private async handlePurchaseCompleted(ctx: Context, data: any) {
    await ctx.reply(
      '🎉 *Payment Successful!*\n\n' +
      `Your tickets for ${data.eventTitle} have been booked.\n` +
      'You can view your tickets in the app.\n\n' +
      'Thank you for using EventConnect!',
      { parse_mode: 'Markdown' }
    );
  }

  // Payment handler
  async handlePreCheckoutQuery(ctx: Context) {
    await ctx.answerPreCheckoutQuery(true);
  }

  // Successful payment handler
  async handleSuccessfulPayment(ctx: Context) {
    const payload = JSON.parse(ctx.message.successful_payment.invoice_payload);
    
    // Update order status in database
    // This would be handled by the webhook as well
    
    await ctx.reply(
      '✅ *Payment Successful!*\n\n' +
      'Your tickets have been confirmed. Check the app to view your tickets.',
      { parse_mode: 'Markdown' }
    );
  }

  getBot(): Telegraf<Context> {
    return this.bot;
  }

  // Send message to user
  async sendMessage(telegramId: string, message: string, options?: any) {
    if (!this.bot) return;
    
    try {
      await this.bot.telegram.sendMessage(telegramId, message, options);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }

  // Send document (PDF ticket)
  async sendDocument(telegramId: string, documentUrl: string, caption?: string) {
    if (!this.bot) return;
    
    try {
      await this.bot.telegram.sendDocument(telegramId, documentUrl, {
        caption,
      });
    } catch (error) {
      console.error('Failed to send document:', error);
    }
  }

  // Set webhook
  async setWebhook(webhookUrl: string) {
    if (!this.bot) return;
    
    try {
      await this.bot.telegram.setWebhook(webhookUrl);
      console.log(`✅ Webhook set to: ${webhookUrl}`);
    } catch (error) {
      console.error('Failed to set webhook:', error);
    }
  }
}