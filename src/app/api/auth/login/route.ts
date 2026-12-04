import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { z } from 'zod';
import { getSupabaseEnvStatus } from '@/lib/supabase/env';

const loginBodySchema = z.object({
  email: z.string().trim().email('Format email tidak valid.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('email not confirmed')) {
    return 'Email akun Anda belum dikonfirmasi di Supabase. Buka Supabase → Authentication → Users, klik user Anda lalu konfirmasi emailnya (atau buat ulang user dengan mencentang "Auto Confirm User").';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah. Pastikan email dan password cocok dengan akun di Supabase → Authentication → Users.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Terlalu banyak percobaan login. Tunggu beberapa saat lalu coba lagi.';
  }
  return `Gagal masuk (${message}).`;
}

export async function POST(request: NextRequest) {
  const { configured, url, anonKey } = getSupabaseEnvStatus();
  if (!configured || !url || !anonKey) {
    return NextResponse.json(
      { error: 'Konfigurasi Supabase belum tersedia di server.' },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Permintaan login tidak valid.' }, { status: 400 });
  }

  const parsed = loginBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Email dan kata sandi wajib diisi.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const pendingCookies = new Map<
    string,
    { name: string; value: string; options: CookieOptions }
  >();

  // Jangan teruskan cookie sb-* lama yang mungkin korup saat login baru;
  // simpan semua Set-Cookie baru untuk dikirim di respons HTTP.
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return Array.from(pendingCookies.values()).map(({ name, value }) => ({
          name,
          value,
        }));
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.set(name, { name, value, options });
        });
      },
    },
  });

  const { data, error: authError } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (authError) {
    return NextResponse.json(
      { error: translateAuthError(authError.message) },
      { status: 401 }
    );
  }

  if (!data.session || !data.user) {
    return NextResponse.json(
      { error: 'Login berhasil tetapi sesi tidak terbentuk di server.' },
      { status: 401 }
    );
  }

  // Pastikan cookie sesi baru terbaca dan lolos validasi getUser() di server
  // sebelum browser diarahkan ke halaman workspace.
  const sessionCookies = Array.from(pendingCookies.values()).filter((c) => Boolean(c.value));
  const verifier = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return sessionCookies.map(({ name, value }) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.set(name, { name, value, options });
        });
      },
    },
  });

  const { data: verifiedData, error: verifyError } = await verifier.auth.getUser();
  if (verifyError || !verifiedData.user) {
    return NextResponse.json(
      {
        error: `Sesi login terbentuk tetapi gagal diverifikasi server (${verifyError?.message ?? 'User tidak terbaca'}).`,
      },
      { status: 500 }
    );
  }

  const response = NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store, no-cache, must-revalidate',
      },
    }
  );

  // Bersihkan sisa cookie auth lama yang mungkin masih menempel di browser
  for (const existing of request.cookies.getAll()) {
    if (existing.name.startsWith('sb-') && existing.name.includes('-auth-token') && !pendingCookies.has(existing.name)) {
      response.cookies.set(existing.name, '', { path: '/', maxAge: 0 });
    }
  }

  for (const cookie of pendingCookies.values()) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }

  return response;
}
