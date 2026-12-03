'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, Search, X } from 'lucide-react';
import { PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM } from './nav-items';
import { CommandPalette } from './command-palette';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { StudyTimerProvider } from '@/modules/learning/components/study-timer-context';
import { StudyTimerBar } from '@/modules/learning/components/study-timer-bar';

interface AppShellProps {
  userDisplayName: string;
  userEmail: string;
  timezone: string;
  learningSubjects: Array<{ id: string; name: string }>;
  children: React.ReactNode;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  userDisplayName,
  userEmail,
  timezone,
  learningSubjects,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const allItems = [...PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM];
  const mobileBottomItems = PRIMARY_NAV_ITEMS.slice(0, 4);

  return (
    <StudyTimerProvider subjects={learningSubjects} timezone={timezone}>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] lg:flex">
      {/* Sidebar Desktop */}
      <aside
        aria-label="Navigasi utama"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-hairline)] lg:bg-[var(--bg-paper)] lg:sticky lg:top-0 lg:h-screen"
      >
        <div className="border-b border-[var(--border-hairline)] px-6 py-6 space-y-4">
          <Link href="/" className="block group">
            <span className="block font-serif text-2xl font-semibold tracking-[0.14em] text-[var(--navy-900)]">
              ZENITH
            </span>
            <span className="mt-1 block text-[11px] uppercase tracking-[0.12em] text-[var(--gold-700)]">
              Sistem Hidup Pribadi
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex w-full items-center justify-between rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--navy-900)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Cari cepat...</span>
            </span>
            <kbd className="font-mono text-[10px] text-[var(--ink-muted)]">Ctrl K</kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <ul className="space-y-0.5">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 rounded-[2px] border-l-2 px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? 'border-[var(--gold-600)] bg-[var(--bg-subtle)] font-medium text-[var(--navy-900)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[var(--navy-900)]' : 'text-[var(--ink-muted)]'
                      }`}
                      strokeWidth={1.5}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="my-4 border-t border-[var(--border-hairline)]" />

          <Link
            href={SETTINGS_NAV_ITEM.href}
            className={`flex items-center gap-3 rounded-[2px] border-l-2 px-3 py-2.5 text-sm transition-colors ${
              isRouteActive(pathname, SETTINGS_NAV_ITEM.href)
                ? 'border-[var(--gold-600)] bg-[var(--bg-subtle)] font-medium text-[var(--navy-900)]'
                : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <SETTINGS_NAV_ITEM.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{SETTINGS_NAV_ITEM.label}</span>
          </Link>
        </nav>

        <div className="border-t border-[var(--border-hairline)] px-5 py-4">
          <div className="mb-3">
            <p className="truncate text-xs font-medium text-[var(--navy-900)]">
              {userDisplayName || 'Pemilik Akun'}
            </p>
            <p className="truncate text-[11px] text-[var(--ink-muted)]">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2 rounded-[2px] border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{signingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </aside>

      {/* Header Mobile & Tablet */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-xl font-semibold tracking-[0.14em] text-[var(--navy-900)]">
            ZENITH
          </span>
          <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--gold-700)]">
            Pribadi
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Cari cepat"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] text-[var(--navy-900)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Search className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] text-[var(--navy-900)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" strokeWidth={1.5} /> : <Menu className="h-4 w-4" strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {/* Drawer Mobile */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[var(--navy-950)]/40 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="h-full w-72 max-w-[85vw] overflow-y-auto border-r border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div>
                <p className="font-serif text-lg font-semibold tracking-[0.14em] text-[var(--navy-900)]">
                  ZENITH
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] truncate">{userEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-1 text-[var(--ink-muted)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <nav aria-label="Menu seluler">
              <ul className="space-y-1">
                {allItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm ${
                          active
                            ? 'bg-[var(--bg-subtle)] font-medium text-[var(--navy-900)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] border border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{signingOut ? 'Keluar...' : 'Keluar Akun'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Konten Utama */}
      <main className="min-w-0 flex-1 pb-24 lg:pb-12">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </div>
      </main>

      {/* Bottom Nav Mobile */}
      <nav
        aria-label="Navigasi cepat seluler"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-sm lg:hidden"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] ${
                active
                  ? 'font-semibold text-[var(--navy-900)]'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={active ? 2 : 1.5} />
              <span className="truncate">{item.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] text-[var(--ink-muted)] cursor-pointer"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} />
          <span>Menu</span>
        </button>
      </nav>
      <StudyTimerBar />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        learningSubjects={learningSubjects}
      />
    </div>
    </StudyTimerProvider>
  );
}
