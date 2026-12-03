import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnvStatus } from './env';

export function createBrowserSupabaseClient() {
  const { configured, url, anonKey } = getSupabaseEnvStatus();
  if (!configured || !url || !anonKey) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
  return createBrowserClient(url, anonKey);
}
