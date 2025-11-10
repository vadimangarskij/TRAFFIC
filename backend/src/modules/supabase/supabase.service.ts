import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabase: SupabaseClient;
  private adminClient: SupabaseClient;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    await this.initialize();
  }

  async initialize() {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_SERVICE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase URL and Service Key are required');
    }

    // Client for user operations (uses RLS)
    this.supabase = createClient(supabaseUrl, supabaseKey);

    // Admin client (bypasses RLS)
    this.adminClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log('✅ Supabase initialized');
  }

  getClient(): SupabaseClient {
    return this.supabase;
  }

  getAdminClient(): SupabaseClient {
    return this.adminClient;
  }

  // RPC wrapper
  async rpc<T = any>(functionName: string, params?: any): Promise<{ data: T | null; error: any }> {
    try {
      const { data, error } = await this.supabase.rpc(functionName, params);
      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  }

  // Admin RPC wrapper
  async adminRpc<T = any>(functionName: string, params?: any): Promise<{ data: T | null; error: any }> {
    try {
      const { data, error } = await this.adminClient.rpc(functionName, params);
      return { data, error };
    } catch (error) {
      return { data: null, error };
    }
  }
}