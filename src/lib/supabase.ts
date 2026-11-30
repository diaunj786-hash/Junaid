import { createClient, SupabaseClient } from '@supabase/supabase-js';

const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const envAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

const localUrl = typeof window !== 'undefined' ? localStorage.getItem('ptcl_supabase_url') || '' : '';
const localAnonKey = typeof window !== 'undefined' ? localStorage.getItem('ptcl_supabase_anon_key') || '' : '';

export const SUPABASE_URL = (localUrl || envUrl || '').trim();
export const SUPABASE_ANON_KEY = (localAnonKey || envAnonKey || '').trim();

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL && 
    SUPABASE_URL.startsWith('http') && 
    !SUPABASE_URL.includes('your-project') &&
    SUPABASE_ANON_KEY && 
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('your-anon-key')
  );
}

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseInstance;
}

export function saveSupabaseCredentials(url: string, key: string): void {
  localStorage.setItem('ptcl_supabase_url', url.trim());
  localStorage.setItem('ptcl_supabase_anon_key', key.trim());
  supabaseInstance = null; // Recreate
  window.location.reload();
}

export function clearSupabaseCredentials(): void {
  localStorage.removeItem('ptcl_supabase_url');
  localStorage.removeItem('ptcl_supabase_anon_key');
  supabaseInstance = null;
  window.location.reload();
}
