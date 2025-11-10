import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateVacancyDto } from './dto/create-vacancy.dto';
import { UpdateVacancyDto } from './dto/update-vacancy.dto';
import { ApplyVacancyDto, UpdateApplicationDto } from './dto/apply-vacancy.dto';

@Injectable()
export class VacanciesService {
  constructor(private supabaseService: SupabaseService) {}

  async create(createVacancyDto: CreateVacancyDto, createdBy: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('vacancies')
      .insert({ ...createVacancyDto, created_by: createdBy })
      .select(`
        *,
        creator:users(id, telegram_id, username, first_name, last_name)
      `)
      .single();

    if (error) {
      throw new Error(`Failed to create vacancy: ${error.message}`);
    }

    return data;
  }

  async findAll(limit = 50, offset = 0, role?: string) {
    const supabase = this.supabaseService.getClient();
    
    let query = supabase
      .from('vacancies')
      .select(`
        *,
        creator:users(id, telegram_id, username, first_name, last_name)
      `)
      .eq('is_active', true)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (role) {
      query = query.eq('role', role);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch vacancies: ${error.message}`);
    }

    return data;
  }

  async findOne(id: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('vacancies')
      .select(`
        *,
        creator:users(id, telegram_id, username, first_name, last_name)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Vacancy with ID ${id} not found`);
    }

    return data;
  }

  async update(id: string, updateVacancyDto: UpdateVacancyDto, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user created this vacancy or is admin
    const { data: vacancy } = await supabase
      .from('vacancies')
      .select('created_by')
      .eq('id', id)
      .single();

    if (!vacancy) {
      throw new NotFoundException('Vacancy not found');
    }

    const { data, error } = await supabase
      .from('vacancies')
      .update(updateVacancyDto)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update vacancy: ${error.message}`);
    }

    return data;
  }

  async remove(id: string, userId: string) {
    const supabase = this.supabaseService.getAdminClient();
    
    // Check if user created this vacancy or is admin
    const { data: vacancy } = await supabase
      .from('vacancies')
      .select('created_by')
      .eq('id', id)
      .single();

    if (!vacancy) {
      throw new NotFoundException('Vacancy not found');
    }

    const { error } = await supabase
      .from('vacancies')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete vacancy: ${error.message}`);
    }

    return { message: 'Vacancy deleted successfully' };
  }

  async apply(vacancyId: string, userId: string, applyDto: ApplyVacancyDto) {
    const supabase = this.supabaseService.getClient();
    
    // Check if already applied
    const { data: existing } = await supabase
      .from('vacancy_applications')
      .select('*')
      .eq('vacancy_id', vacancyId)
      .eq('user_id', userId)
      .single();

    if (existing) {
      throw new BadRequestException('Already applied to this vacancy');
    }

    const { data, error } = await supabase
      .from('vacancy_applications')
      .insert({
        vacancy_id: vacancyId,
        user_id: userId,
        message: applyDto.message,
      })
      .select(`
        *,
        vacancy:vacancies(id, title, role),
        user:users(id, telegram_id, username, first_name, last_name)
      `)
      .single();

    if (error) {
      throw new Error(`Failed to apply: ${error.message}`);
    }

    return data;
  }

  async getApplications(vacancyId: string, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user created this vacancy or is admin
    const { data: vacancy } = await supabase
      .from('vacancies')
      .select('created_by')
      .eq('id', vacancyId)
      .single();

    if (!vacancy) {
      throw new NotFoundException('Vacancy not found');
    }

    const { data, error } = await supabase
      .from('vacancy_applications')
      .select(`
        *,
        user:users(id, telegram_id, username, first_name, last_name, avatar_url, bio)
      `)
      .eq('vacancy_id', vacancyId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get applications: ${error.message}`);
    }

    return data;
  }

  async getUserApplications(userId: string) {
    const supabase = this.supabaseService.getClient();
    
    const { data, error } = await supabase
      .from('vacancy_applications')
      .select(`
        *,
        vacancy:vacancies(id, title, role, location, salary_min, salary_max)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get user applications: ${error.message}`);
    }

    return data;
  }

  async updateApplication(applicationId: string, updateDto: UpdateApplicationDto, userId: string) {
    const supabase = this.supabaseService.getClient();
    
    // Check if user can update this application (vacancy creator or admin)
    const { data: application } = await supabase
      .from('vacancy_applications')
      .select(`
        vacancy_id,
        vacancy:vacancies(created_by)
      `)
      .eq('id', applicationId)
      .single();

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const { data, error } = await supabase
      .from('vacancy_applications')
      .update(updateDto)
      .eq('id', applicationId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update application: ${error.message}`);
    }

    return data;
  }

  async getStats() {
    const supabase = this.supabaseService.getAdminClient();
    
    const { data, error } = await supabase
      .from('vacancies')
      .select('role, is_active')
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to get vacancy stats: ${error.message}`);
    }

    const { data: applications, error: appError } = await supabase
      .from('vacancy_applications')
      .select('status');

    if (appError) {
      throw new Error(`Failed to get application stats: ${appError.message}`);
    }

    const stats = {
      total_vacancies: data.length,
      vacancies_by_role: data.reduce((acc, v) => {
        acc[v.role] = (acc[v.role] || 0) + 1;
        return acc;
      }, {}),
      total_applications: applications.length,
      applications_by_status: applications.reduce((acc, a) => {
        acc[a.status] = (acc[a.status] || 0) + 1;
        return acc;
      }, {}),
    };

    return stats;
  }
}