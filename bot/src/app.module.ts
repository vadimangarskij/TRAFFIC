import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegramBotService } from './telegram-bot.service';

@Module({
  imports: [ConfigModule.forRoot()],
  controllers: [],
  providers: [TelegramBotService],
  exports: [TelegramBotService],
})
export class AppModule {}