'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

interface LoginFormProps {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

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

export function LoginForm({ supabaseUrl, supabaseAnonKey }: LoginFormProps) {
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(translateAuthError(authError.message));
        return;
      }

      if (!data.session) {
        setError('Login berhasil tetapi sesi tidak terbentuk. Pastikan cookie browser diizinkan.');
        return;
      }

      const nextPath = searchParams.get('next');
      const safeNext =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
          ? nextPath
          : '/';
      window.location.assign(safeNext);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Kesalahan tidak diketahui';
      setError(`Terjadi kendala saat menghubungi layanan autentikasi (${detail}).`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? (
        <div
          role="alert"
          className="rounded-[2px] border border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--burgundy-700)]"
        >
          {error}
        </div>
      ) : null}

      <Field label="Alamat Email" htmlFor="login-email" required>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          placeholder="nama@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>

      <Field label="Kata Sandi" htmlFor="login-password" required>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>

      <Button type="submit" loading={loading} className="w-full" size="lg">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span>Masuk ke Ruang Pribadi</span>
      </Button>
    </form>
  );
}
