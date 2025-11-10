import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppModule } from './app.module';
import { SupabaseService } from './modules/supabase/supabase.service';
import { TelegramBotService } from './modules/telegram/telegram-bot.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  
  // Enable CORS for Telegram Mini App
  app.enableCors({
    origin: [
      'https://web.telegram.org',
      'https://t.me',
      configService.get('APP_URL'),
    ],
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Initialize Telegram Bot
  const telegramBotService = app.get(TelegramBotService);
  await telegramBotService.initialize();

  // Initialize Supabase
  const supabaseService = app.get(SupabaseService);
  await supabaseService.initialize();

  const port = configService.get('PORT') || 3000;
  await app.listen(port);
  
  console.log(`🚀 EventConnect Backend running on port ${port}`);
}

bootstrap();