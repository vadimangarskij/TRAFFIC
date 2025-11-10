import { Module } from '@nestjs/common';
import { TinderService } from './tinder.service';
import { TinderController } from './tinder.controller';

@Module({
  controllers: [TinderController],
  providers: [TinderService],
  exports: [TinderService],
})
export class TinderModule {}