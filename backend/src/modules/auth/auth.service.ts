import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateUserDto } from '../users/dto/create-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private supabaseService: SupabaseService,
  ) {}

  async validateTelegramUser(telegramData: any): Promise<any> {
    const supabase = this.supabaseService.getAdminClient();
    
    // Check if user exists
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegramData.id.toString())
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new UnauthorizedException('Database error');
    }

    if (!user) {
      // Create new user
      const createUserDto: CreateUserDto = {
        telegram_id: telegramData.id.toString(),
        username: telegramData.username,
        first_name: telegramData.first_name,
        last_name: telegramData.last_name,
      };

      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert(createUserDto)
        .select()
        .single();

      if (createError) {
        throw new UnauthorizedException('Failed to create user');
      }

      return newUser;
    }

    return user;
  }

  async login(user: any) {
    const payload = {
      sub: user.id,
      telegram_id: user.telegram_id,
      role: user.role,
      username: user.username,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        telegram_id: user.telegram_id,
        role: user.role,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        is_verified: user.is_verified,
      },
    };
  }

  async verifyToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      return payload;
    } catch {
      return null;
    }
  }
}