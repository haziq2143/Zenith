import { NextResponse } from 'next/server';
import { getSupabaseEnvStatus } from '@/lib/supabase/env';

export async function GET() {
  const envStatus = getSupabaseEnvStatus();
  return NextResponse.json({
    status: 'ok',
    service: 'zenith',
    supabaseConfigured: envStatus.configured,
    timestamp: new Date().toISOString(),
  });
}
