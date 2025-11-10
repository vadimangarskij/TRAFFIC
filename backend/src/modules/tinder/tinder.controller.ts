import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TinderService } from './tinder.service';
import { GetNearbyUsersDto } from './dto/get-nearby-users.dto';
import { SwipeDto, GetMatchesDto } from './dto/swipe.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('tinder')
@Controller('tinder')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TinderController {
  constructor(private readonly tinderService: TinderService) {}

  @Get('nearby')
  @ApiOperation({ summary: 'Get nearby users for matching' })
  getNearbyUsers(@Request() req, @Query() filters: GetNearbyUsersDto) {
    return this.tinderService.getNearbyUsers(req.user.sub, filters);
  }

  @Post('swipe')
  @ApiOperation({ summary: 'Swipe on a user (like or pass)' })
  swipe(@Request() req, @Body() swipeDto: SwipeDto) {
    return this.tinderService.swipe(req.user.sub, swipeDto);
  }

  @Get('matches')
  @ApiOperation({ summary: 'Get user matches' })
  getMatches(@Request() req, @Query() options: GetMatchesDto) {
    return this.tinderService.getMatches(req.user.sub, options);
  }

  @Get('matches/mutual')
  @ApiOperation({ summary: 'Get mutual matches only' })
  getMutualMatches(@Request() req) {
    return this.tinderService.getMutualMatches(req.user.sub);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get swipe statistics' })
  getSwipeStats(@Request() req) {
    return this.tinderService.getSwipeStats(req.user.sub);
  }

  @Delete('matches/:matchId')
  @ApiOperation({ summary: 'Unmatch with a user' })
  unmatch(@Request() req, @Param('matchId') matchId: string) {
    return this.tinderService.unmatch(req.user.sub, matchId);
  }

  @Post('block/:userId')
  @ApiOperation({ summary: 'Block a user' })
  blockUser(@Request() req, @Param('userId') userId: string) {
    return this.tinderService.blockUser(req.user.sub, userId);
  }
}