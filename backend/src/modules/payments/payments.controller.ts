import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-invoice')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create payment invoice' })
  createInvoice(@Body() orderData: any) {
    return this.paymentsService.createInvoice(orderData);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Payment provider webhook' })
  async webhook(@Body() webhookData: any) {
    await this.paymentsService.processWebhook(webhookData);
    return { status: 'ok' };
  }

  @Post('refund/:orderId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund payment (admin/manager only)' })
  async refundPayment(
    @Param('orderId') orderId: string,
    @Body('reason') reason?: string,
  ) {
    return this.paymentsService.refundPayment(orderId, reason);
  }

  @Post('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'manager')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment statistics (admin/manager only)' })
  getStats() {
    return this.paymentsService.getPaymentStats();
  }
}