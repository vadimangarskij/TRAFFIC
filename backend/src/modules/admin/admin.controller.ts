import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  getDashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  @ApiOperation({ summary: 'Get user statistics' })
  getUsersStats() {
    return this.adminService.getUsersByRole();
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue statistics' })
  getRevenueStats() {
    return this.adminService.getRevenueStats();
  }

  @Get('events')
  @ApiOperation({ summary: 'Get event statistics' })
  getEventStats() {
    return this.adminService.getEventStats();
  }

  @Get('promoters')
  @ApiOperation({ summary: 'Get promoter statistics' })
  getPromoterStats() {
    return this.adminService.getPromoterStats();
  }

  @Get('health')
  @ApiOperation({ summary: 'Get system health status' })
  getSystemHealth() {
    return this.adminService.getSystemHealth();
  }
}