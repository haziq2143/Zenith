'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';

export function LoginForm() {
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
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.ok) {
        setError(payload?.error ?? `Gagal masuk (HTTP ${response.status}).`);
        return;
      }

      const nextPath = searchParams.get('next');
      const safeNext =
        nextPath &&
        nextPath.startsWith('/') &&
        !nextPath.startsWith('//') &&
        !nextPath.startsWith('/login')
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
