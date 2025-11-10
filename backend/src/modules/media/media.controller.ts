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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@ApiTags('media')
@Controller('media')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post()
  @ApiOperation({ summary: 'Create media entry' })
  create(@Body() createMediaDto: CreateMediaDto, @Request() req) {
    return this.mediaService.create(createMediaDto, req.user.sub);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload media file' })
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('fileName') fileName?: string,
    @Body('contentType') contentType?: string,
  ) {
    const name = fileName || file.originalname;
    const type = contentType || file.mimetype;
    
    const url = await this.mediaService.uploadFile(
      file.buffer,
      name,
      type,
    );
    
    return { url, fileName: name };
  }

  @Get()
  @ApiOperation({ summary: 'Get all media' })
  findAll(
    @Query('event_id') eventId?: string,
    @Query('type') type?: string,
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
  ) {
    return this.mediaService.findAll(
      eventId,
      type,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get('event/:eventId')
  @ApiOperation({ summary: 'Get media for specific event' })
  getEventMedia(@Param('eventId') eventId: string) {
    return this.mediaService.getEventMedia(eventId);
  }

  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles('admin', 'manager')
  @ApiOperation({ summary: 'Get media statistics (admin/manager only)' })
  getStats() {
    return this.mediaService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get media by ID' })
  findOne(@Param('id') id: string) {
    return this.mediaService.findOne(id);
  }

  @Post(':id')
  @ApiOperation({ summary: 'Update media' })
  update(
    @Param('id') id: string,
    @Body() updateData: any,
    @Request() req,
  ) {
    return this.mediaService.update(id, updateData, req.user.sub);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete media' })
  remove(@Param('id') id: string, @Request() req) {
    return this.mediaService.remove(id, req.user.sub);
  }
}