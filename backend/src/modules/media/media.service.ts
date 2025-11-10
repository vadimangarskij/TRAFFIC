import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateMediaDto } from './dto/create-media.dto';

@Injectable()
export class MediaService {
  constructor(private supabaseService: SupabaseService) {}

  async create(createMediaDto: CreateMediaDto, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user is event organizer
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', createMediaDto.event_id)
      .single();

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const { data, error } = await supabase
      .from('media_files')
      .insert(createMediaDto)
      .select(`
        *,
        event:events(id, title, date, venue_name)
      `)
      .single();

    if (error) {
      throw new Error(`Failed to create media: ${error.message}`);
    }

    return data;
  }

  async findAll(eventId?: string, type?: string, limit = 50, offset = 0) {
    const supabase = this.supabaseService.getClient();
    
    let query = supabase
      .from('media_files')
      .select(`
        *,
        event:events(id, title, date, venue_name, image_url)
      `)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (eventId) {
      query = query.eq('event_id', eventId);
    }

    if (type) {
      query = query.eq('type', type);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch media: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('media_files')
      .select(`
        *,
        event:events(id, title, date, venue_name, organizer_id)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Media with ID ${id} not found`);
    }

    return data;
  }

  async update(id: string, updateData: any, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user is event organizer
    const { data: media } = await supabase
      .from('media_files')
      .select(`
        event:events(organizer_id)
      `)
      .eq('id', id)
      .single();

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    const { data, error } = await supabase
      .from('media_files')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update media: ${error.message}`);
    }

    return data;
  }

  async remove(id: string, userId: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Check if user is event organizer
    const { data: media } = await supabase
      .from('media_files')
      .select(`
        event:events(organizer_id)
      `)
      .eq('id', id)
      .single();

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    const { error } = await supabase
      .from('media_files')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete media: ${error.message}`);
    }

    return { message: 'Media deleted successfully' };
  }

  async getEventMedia(eventId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('media_files')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get event media: ${error.message}`);
    }

    return data;
  }

  async uploadFile(file: Buffer, fileName: string, contentType: string): Promise<string> {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase.storage
      .from('media')
      .upload(fileName, file, {
        contentType,
        upsert: true,
      });

    if (error) {
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('media')
      .getPublicUrl(fileName);

    return publicUrl;
  }

  async getStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('media_files')
      .select('type, created_at');

    if (error) {
      throw new Error(`Failed to get media stats: ${error.message}`);
    }

    const stats = {
      total_files: data.length,
      by_type: data.reduce((acc, media) => {
        acc[media.type] = (acc[media.type] || 0) + 1;
        return acc;
      }, {}),
      recent_uploads: data.filter(m => 
        new Date(m.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      ).length,
    };

    return stats;
  }
}