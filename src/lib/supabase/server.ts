import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnvStatus } from './env';

export const createServerSupabaseClient = cache(async () => {
  const { configured, url, anonKey } = getSupabaseEnvStatus();
  if (!configured || !url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Dipanggil dari Server Component yang tidak mengizinkan mutasi cookie;
          // refresh session ditangani oleh middleware.
        }
      },
    },
  });
});

export const requireAuthenticatedUser = cache(async () => {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { supabase: null, user: null, unconfigured: true as const };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, unconfigured: false as const };
  }

  return { supabase, user, unconfigured: false as const };
});
