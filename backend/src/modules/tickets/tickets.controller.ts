import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { BookTicketsDto } from './dto/book-tickets.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('tickets')
@Controller('tickets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post('book')
  @ApiOperation({ summary: 'Book tickets for an event' })
  async bookTickets(@Request() req, @Body() bookTicketsDto: BookTicketsDto) {
    return this.ticketsService.bookTickets(req.user.sub, bookTicketsDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get user tickets' })
  findAll(
    @Request() req,
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
  ) {
    return this.ticketsService.findAll(
      req.user.sub,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ticket by ID' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.ticketsService.findOne(id, req.user.sub);
  }

  @Post(':id/pdf')
  @ApiOperation({ summary: 'Generate ticket PDF' })
  async generatePDF(@Param('id') id: string, @Request() req) {
    try {
      const pdfUrl = await this.ticketsService.generateTicketPDF(id, req.user.sub);
      return { pdf_url: pdfUrl };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post(':id/use')
  @ApiOperation({ summary: 'Mark ticket as used' })
  useTicket(@Param('id') id: string, @Request() req) {
    return this.ticketsService.useTicket(id, req.user.sub);
  }

  @Get('event/:eventId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'manager', 'promoter')
  @ApiOperation({ summary: 'Get all tickets for an event (admin/manager/promoter only)' })
  getEventTickets(@Param('eventId') eventId: string, @Request() req) {
    return this.ticketsService.getEventTickets(eventId, req.user.sub);
  }
}