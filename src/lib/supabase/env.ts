export interface SupabaseEnvStatus {
  configured: boolean;
  url: string | null;
  anonKey: string | null;
  missing: string[];
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim() ||
    null;
  const missing: string[] = [];

  const isPlaceholderUrl = !url || url.includes('your-project-ref.supabase.co');
  const isPlaceholderKey = !anonKey || anonKey === 'your-supabase-anon-key';

  if (isPlaceholderUrl) {
    missing.push('NEXT_PUBLIC_SUPABASE_URL');
  } else {
    try {
      new URL(url);
    } catch {
      missing.push('NEXT_PUBLIC_SUPABASE_URL (format URL tidak valid)');
    }
  }

  if (isPlaceholderKey) {
    missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }

  return {
    configured: missing.length === 0,
    url: missing.length === 0 ? url : null,
    anonKey: missing.length === 0 ? anonKey : null,
    missing,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnvStatus().configured;
}
