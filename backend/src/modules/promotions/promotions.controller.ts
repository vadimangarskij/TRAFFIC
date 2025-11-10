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
import { PromotionsService } from './promotions.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('promotions')
@Controller('promotions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new promotion' })
  create(
    @Request() req,
    @Body() createPromotionDto: {
      event_id: string;
      commission_rate?: number;
    },
  ) {
    return this.promotionsService.create(
      req.user.sub,
      createPromotionDto.event_id,
      createPromotionDto.commission_rate,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all promotions' })
  findAll(
    @Query('promoter_id') promoterId?: string,
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
  ) {
    return this.promotionsService.findAll(
      promoterId,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'Get current user promotions' })
  getMyPromotions(
    @Request() req,
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
  ) {
    return this.promotionsService.findAll(
      req.user.sub,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get promoter statistics' })
  getStats(@Request() req) {
    return this.promotionsService.getPromoterStats(req.user.sub);
  }

  @Get('event/:eventId')
  @ApiOperation({ summary: 'Get promotions for a specific event' })
  getEventPromotions(@Param('eventId') eventId: string) {
    return this.promotionsService.getEventPromotions(eventId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get promotion by ID' })
  findOne(@Param('id') id: string) {
    return this.promotionsService.findOne(id);
  }

  @Post(':id/sale')
  @ApiOperation({ summary: 'Record a sale for promotion' })
  recordSale(
    @Param('id') id: string,
    @Body() saleData: {
      tickets_sold: number;
      ticket_price: number;
    },
  ) {
    return this.promotionsService.recordSale(
      id,
      saleData.tickets_sold,
      saleData.ticket_price,
    );
  }

  @Post(':id')
  @ApiOperation({ summary: 'Update promotion' })
  update(
    @Param('id') id: string,
    @Body() updateData: any,
    @Request() req,
  ) {
    return this.promotionsService.update(id, updateData, req.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete promotion' })
  remove(@Param('id') id: string, @Request() req) {
    return this.promotionsService.delete(id, req.user.sub);
  }
}