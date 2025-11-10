import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { TelegramBotService } from './telegram-bot.service';
import { ConfigService } from '@nestjs/config';

@Controller('api/webhook')
export class TelegramController {
  constructor(
    private telegramBotService: TelegramBotService,
    private configService: ConfigService,
  ) {}

  @Post()
  async webhook(@Body() update: any, @Res() res: Response) {
    const bot = this.telegramBotService.getBot();
    
    if (bot) {
      // Verify webhook secret if configured
      const webhookSecret = this.configService.get<string>('TELEGRAM_WEBHOOK_SECRET');
      if (webhookSecret && update.webhook_secret !== webhookSecret) {
        return res.status(401).send('Unauthorized');
      }

      // Process the update
      bot.handleUpdate(update);
    }
    
    res.status(200).send('OK');
  }

  @Post('payment-webhook')
  async paymentWebhook(@Body() paymentData: any) {
    // Handle payment webhooks from Telegram
    // Update order status, send tickets, etc.
    
    if (paymentData.event_type === 'payment_succeeded') {
      // Process successful payment
      // This would typically update the database and send tickets
    }
    
    return { status: 'ok' };
  }
}