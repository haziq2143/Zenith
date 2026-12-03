import * as React from 'react';
import { getSupabaseEnvStatus } from '@/lib/supabase/env';
import { LoginForm } from '@/components/auth/login-form';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const envStatus = getSupabaseEnvStatus();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-md border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-7 shadow-[0_2px_10px_rgba(20,33,61,0.04)] sm:p-9">
        <header className="mb-7 border-b border-[var(--border-hairline)] pb-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--gold-700)]">
            Akses Privat · Single User
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-[0.08em] text-[var(--navy-900)]">
            ZENITH
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Sistem pribadi untuk menata waktu, menumbuhkan pengetahuan, membangun disiplin, dan mengukur perkembangan bermakna.
          </p>
        </header>

        {!envStatus.configured || !envStatus.url || !envStatus.anonKey ? (
          <div className="space-y-4">
            <div className="rounded-[2px] border border-[var(--gold-600)]/40 bg-[var(--gold-100)] px-4 py-3 text-xs leading-relaxed text-[var(--navy-900)]">
              <p className="font-semibold">Konfigurasi Supabase Belum Tersedia</p>
              <p className="mt-1 text-[var(--ink-secondary)]">
                Aplikasi belum terhubung ke proyek Supabase Anda. Lengkapi variabel berikut di{' '}
                <code className="font-mono text-[11px]">.env.local</code> lalu jalankan migrasi SQL di folder{' '}
                <code className="font-mono text-[11px]">supabase/migrations/</code>:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 font-mono text-[11px] text-[var(--navy-900)]">
                {envStatus.missing.map((key) => (
                  <li key={key}>{key}</li>
                ))}
              </ul>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Catatan keamanan: Registrasi publik dinonaktifkan sesuai desain privat. Buat akun tunggal Anda langsung melalui Supabase Auth Dashboard setelah menjalankan migrasi.
            </p>
          </div>
        ) : (
          <>
            <React.Suspense fallback={<div className="py-6 text-xs text-[var(--ink-muted)]">Memuat formulir...</div>}>
              <LoginForm
                supabaseUrl={envStatus.url}
                supabaseAnonKey={envStatus.anonKey}
              />
            </React.Suspense>
            <p className="mt-6 border-t border-[var(--border-hairline)] pt-4 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Akses bersifat tertutup. Tidak tersedia pendaftaran publik untuk menjaga privasi penuh data pribadi Anda.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
