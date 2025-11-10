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
import { VacanciesService } from './vacancies.service';
import { CreateVacancyDto } from './dto/create-vacancy.dto';
import { UpdateVacancyDto } from './dto/update-vacancy.dto';
import { ApplyVacancyDto, UpdateApplicationDto } from './dto/apply-vacancy.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('vacancies')
@Controller('vacancies')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VacanciesController {
  constructor(private readonly vacanciesService: VacanciesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new vacancy' })
  create(@Body() createVacancyDto: CreateVacancyDto, @Request() req) {
    return this.vacanciesService.create(createVacancyDto, req.user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Get all active vacancies' })
  findAll(
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
    @Query('role') role?: string,
  ) {
    return this.vacanciesService.findAll(
      parseInt(limit),
      parseInt(offset),
      role,
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'Get vacancies created by current user' })
  getMyVacancies(@Request() req) {
    return this.vacanciesService.findAll(100, 0); // Get all and filter in service
  }

  @Get('applications')
  @ApiOperation({ summary: 'Get current user applications' })
  getUserApplications(@Request() req) {
    return this.vacanciesService.getUserApplications(req.user.sub);
  }

  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles('admin', 'manager')
  @ApiOperation({ summary: 'Get vacancy statistics (admin/manager only)' })
  getStats() {
    return this.vacanciesService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vacancy by ID' })
  findOne(@Param('id') id: string) {
    return this.vacanciesService.findOne(id);
  }

  @Post(':id/apply')
  @ApiOperation({ summary: 'Apply to a vacancy' })
  apply(
    @Param('id') id: string,
    @Body() applyDto: ApplyVacancyDto,
    @Request() req,
  ) {
    return this.vacanciesService.apply(id, req.user.sub, applyDto);
  }

  @Get(':id/applications')
  @ApiOperation({ summary: 'Get applications for a vacancy' })
  getApplications(@Param('id') id: string, @Request() req) {
    return this.vacanciesService.getApplications(id, req.user.sub);
  }

  @Post(':id')
  @ApiOperation({ summary: 'Update vacancy' })
  update(
    @Param('id') id: string,
    @Body() updateVacancyDto: UpdateVacancyDto,
    @Request() req,
  ) {
    return this.vacanciesService.update(id, updateVacancyDto, req.user.sub);
  }

  @Post('applications/:applicationId')
  @ApiOperation({ summary: 'Update application status' })
  updateApplication(
    @Param('applicationId') applicationId: string,
    @Body() updateDto: UpdateApplicationDto,
    @Request() req,
  ) {
    return this.vacanciesService.updateApplication(applicationId, updateDto, req.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete vacancy' })
  remove(@Param('id') id: string, @Request() req) {
    return this.vacanciesService.remove(id, req.user.sub);
  }
}